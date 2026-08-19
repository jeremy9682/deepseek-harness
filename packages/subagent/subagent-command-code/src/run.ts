/**
 * One-shot Command Code lifecycle: spawn the real `cmd -p --output-format
 * json` headless run through the subprocess seam, settle only on the strict
 * terminal result frame, and dispose to whole-tree quiescence.
 *
 * @module @deepseek-ai/dsh-subagent-command-code/run
 */

import { randomUUID } from 'node:crypto'
import * as readline from 'node:readline'
import { extname } from 'node:path'
import type { Readable } from 'node:stream'
import type { ContentBlock } from '@deepseek-ai/dsh-llm'
import { SessionId } from '@deepseek-ai/dsh-session'
import {
  settleRunResult,
  subprocessRunHandle,
  type SubagentResult,
  type SubagentRun,
  type SubagentStartRequest,
  type SubagentStopReason,
} from '@deepseek-ai/dsh-subagent'
import type { SubprocessHandle, SubprocessSpawnSpec } from '@deepseek-ai/dsh-subprocess'

/** Default POSIX grace between subprocess termination tiers. */
export const DEFAULT_DISPOSE_GRACE_MS = 3_000

/** Capped stderr tail retained for diagnostics, in bytes. */
const STDERR_TAIL_BYTES = 8_192

/** Environment variable carrying the quoted executable through cmd.exe. */
const WINDOWS_BATCH_EXECUTABLE_ENV = 'DSH_COMMAND_CODE_EXECUTABLE'

/**
 * Resolve the product binary name for a platform. Native Windows ships the
 * `cmdc` alias because a PATH `cmd` there resolves the system shell.
 * @param platform - host platform selecting the binary name.
 * @returns the executable name to resolve from PATH.
 */
export function commandCodeExecutableName(platform: NodeJS.Platform = process.platform): string {
  return platform === 'win32' ? 'cmdc' : 'cmd'
}

/**
 * The fixed unattended headless invocation. The one-shot task text is the
 * `-p` argument (never shell-interpreted — argv goes to the product binary),
 * NDJSON frames are the machine-readable output, sessions stay unpersisted,
 * onboarding and background updates stay off, and `auto-accept` is the
 * product's own unattended permission mode (the subagent seam has no approval
 * round-trip; interactive-only prompts would deadlock a delegated run).
 * @param executable - exact native binary resolved from the host PATH.
 * @param prompt - the one-shot task text.
 * @param platform - host platform selecting the Windows batch-shim boundary.
 * @returns argv, plus the cmd.exe env expansion when the executable is a shim.
 */
export function commandCodeArgv(
  executable: string,
  prompt: string,
  platform: NodeJS.Platform = process.platform,
): { argv: string[]; env: NodeJS.ProcessEnv } {
  const flags = [
    '-p', prompt,
    '--output-format', 'json',
    '--skip-onboarding',
    '--no-session',
    '--no-auto-update',
    '-t',
    '--permission-mode', 'auto-accept',
  ]
  const extension = extname(executable).toLowerCase()
  const batchShim = platform === 'win32' && (extension === '.cmd' || extension === '.bat')
  if (!batchShim) return { argv: [executable, ...flags], env: {} }
  return {
    argv: ['cmd.exe', '/d', '/v:off', '/s', '/c', `%${WINDOWS_BATCH_EXECUTABLE_ENV}%`, ...flags],
    env: { [WINDOWS_BATCH_EXECUTABLE_ENV]: `"${executable}"` },
  }
}

/** Fully resolved inputs for one Command Code headless run. */
export interface CommandCodeRunSpec {
  /** Parent Session workspace supplied to the headless run. */
  readonly cwd: string
  /** Exact native Command Code executable resolved from the host PATH. */
  readonly executable: string
  /** Explicit deployment/test environment layered after shared scrubbing. */
  readonly env: Record<string, string>
  /** Subprocess termination grace passed to the shared process-tree owner. */
  readonly disposeGraceMs: number
  /** Shared subprocess service spawn operation. */
  readonly spawn: (spec: SubprocessSpawnSpec) => SubprocessHandle
  /** Diagnostic sink for a post-publication error flattened into a result. */
  readonly onError?: (error: Error, stopReason: SubagentStopReason) => void
}

function thrown(value: unknown): Error {
  /* v8 ignore next -- typed subprocess failures reject with Error. */
  return value instanceof Error ? value : new Error(String(value))
}

/**
 * Validate and preserve the one-shot task before crossing the process boundary.
 * @param prompt - task content accepted from the shared subagent service.
 * @returns the exact text sequence as one headless query.
 */
export function textTask(prompt: readonly ContentBlock[]): string {
  if (prompt.length === 0) {
    throw new Error('subagent-command-code: the one-shot task must contain only text blocks')
  }
  const texts: string[] = []
  for (const block of prompt) {
    if (block.type !== 'text') {
      throw new Error('subagent-command-code: the one-shot task must contain only text blocks')
    }
    texts.push(block.text)
  }
  if (texts.every(text => text.trim().length === 0)) {
    throw new Error('subagent-command-code: the one-shot task must not be empty')
  }
  return texts.join('')
}

/** The terminal NDJSON frame a headless run must produce. */
export interface HeadlessResultFrame {
  readonly type: 'result'
  readonly subtype: string
  readonly finalText: string
  readonly stopReason: string
}

/** One parsed NDJSON line: the terminal frame, a progress event, or nothing. */
export type HeadlessFrame =
  | { readonly kind: 'result'; readonly frame: HeadlessResultFrame }
  | { readonly kind: 'event'; readonly text: string | undefined }
  | { readonly kind: 'blank' }

function asObject(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('subagent-command-code: headless output line is not a JSON object')
  }
  return value as Record<string, unknown>
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/**
 * Parse one headless NDJSON line. Terminal `result` frames carry the answer;
 * `message_end` events carry the latest assistant text (the partial-output
 * snapshot); every other event frame is acknowledged and dropped. Blank lines
 * are tolerated; any other non-JSON stdout is a protocol failure.
 * @param line - one raw stdout line without its newline.
 * @returns the classified frame.
 */
export function parseHeadlessLine(line: string): HeadlessFrame {
  if (line.trim().length === 0) return { kind: 'blank' }
  let parsed: unknown
  try {
    parsed = JSON.parse(line)
  } catch {
    throw new Error('subagent-command-code: headless output line is not JSON')
  }
  const envelope = asObject(parsed)
  if (envelope.type === 'result') {
    return {
      kind: 'result',
      frame: {
        type: 'result',
        subtype: asString(envelope.subtype),
        finalText: asString(envelope.finalText),
        stopReason: asString(envelope.stopReason),
      },
    }
  }
  let text: string | undefined
  if (envelope.type === 'event') {
    const event = asObject(envelope.event)
    if (event.type === 'message_end') {
      const blocks = Array.isArray(event.content) ? event.content : []
      const parts: string[] = []
      for (const block of blocks) {
        if (typeof block === 'object' && block !== null
          && (block as Record<string, unknown>).type === 'text') {
          const blockText = (block as Record<string, unknown>).text
          if (typeof blockText === 'string') parts.push(blockText)
        }
      }
      if (parts.length > 0) text = parts.join('')
    }
  }
  return { kind: 'event', text }
}

/**
 * Strictly derive the only frame that can complete a shared run.
 * @param frame - the terminal frame the headless run printed.
 * @returns the completed shared result for a success frame with an answer.
 */
export function headlessResult(frame: HeadlessResultFrame): SubagentResult {
  if (frame.subtype !== 'success' || frame.finalText.trim().length === 0) {
    const detail = frame.subtype === 'success'
      ? 'success frame was marked without an answer'
      : frame.subtype.length > 0 ? frame.subtype : 'empty subtype'
    throw new Error(`subagent-command-code: Command Code failed: ${detail}`)
  }
  return {
    output: [{ type: 'text', text: frame.finalText }],
    stopReason: 'completed',
  }
}

/** Documented headless exit codes with actionable diagnostics. */
const EXIT_CODES: ReadonlyMap<number, string> = new Map([
  [1, 'general error'],
  [3, 'not authenticated — run `cmd login` on this machine'],
  [4, 'permission denied'],
  [5, 'rate limited'],
  [6, 'network failure'],
  [7, 'server error'],
  [8, 'max turns hit'],
  [9, 'no response'],
  [10, 'insufficient credits'],
  [130, 'interrupted'],
])

/**
 * Map a process exit without a terminal frame to a diagnostic error.
 * @param outcome - the shared subprocess exit facts.
 * @param stderrTail - capped stderr text retained for diagnostics.
 * @returns the error for the settlement race.
 */
export function exitOutcomeError(
  outcome: { exitCode: number | null; signal: NodeJS.Signals | null },
  stderrTail: string,
): Error {
  if (outcome.exitCode !== null) {
    const meaning = EXIT_CODES.get(outcome.exitCode)
    const suffix = stderrTail.trim().length > 0 ? `: ${stderrTail.trim()}` : ''
    return new Error(
      `subagent-command-code: headless run exited without a result frame (code ${String(outcome.exitCode)}${meaning === undefined ? '' : `, ${meaning}`})${suffix}`,
    )
  }
  return new Error(
    `subagent-command-code: headless run died from ${String(outcome.signal)} without a result frame`,
  )
}

/** Reader-side state for one headless stream. */
interface HeadlessStream {
  /** Settles with the terminal frame, or undefined when the child ended first. */
  readonly frame: Promise<HeadlessResultFrame | undefined>
  /** Latest non-empty assistant text from `message_end` events. */
  partialText(): string | undefined
  /** Stop reading and drop stream listeners. */
  close(): void
}

function consumeHeadlessStream(
  stdout: Readable,
  exited: Promise<unknown>,
): HeadlessStream {
  const settled = Promise.withResolvers<HeadlessResultFrame | undefined>()
  let partial: string | undefined
  const lines = readline.createInterface({ input: stdout })
  const onLine = (line: string): void => {
    try {
      const frame = parseHeadlessLine(line)
      if (frame.kind === 'result') {
        settled.resolve(frame.frame)
      } else if (frame.kind === 'event' && frame.text !== undefined) {
        partial = frame.text
      }
    } catch (error: unknown) {
      settled.reject(thrown(error))
    }
  }
  const onClose = (): void => { settled.resolve(undefined) }
  const onError = (error: Error): void => { settled.reject(error) }
  lines.on('line', onLine)
  stdout.once('close', onClose)
  stdout.once('error', onError)
  // Process-tree exit is the second way the frame wait can end: a descendant
  // can hold the stdout descriptor past the direct child's death, and a
  // killed tree must settle the wait even if its pipes never drain. Both
  // settlement arms resolve to the same stream-end outcome; a spawn-level
  // rejection is rethrown by the exit-facts read in the attempt.
  void exited.then(
    () => { settled.resolve(undefined) },
    () => { settled.resolve(undefined) },
  )
  return {
    frame: settled.promise,
    partialText: () => partial,
    close: () => {
      lines.off('line', onLine)
      stdout.off('close', onClose)
      stdout.off('error', onError)
      lines.close()
    },
  }
}

/** Cap one buffered stderr chunk stream to the retained diagnostic tail. */
function stderrTailSink(stderr: Readable): () => string {
  let tail = ''
  const onData = (chunk: Buffer | string): void => {
    tail = (tail + chunk.toString('utf8')).slice(-STDERR_TAIL_BYTES)
  }
  stderr.on('data', onData)
  stderr.once('end', () => { stderr.off('data', onData) })
  stderr.once('error', () => { stderr.off('data', onData) })
  return () => tail
}

/**
 * Terminate the managed process tree and wait for the subprocess owner to
 * prove it is gone, releasing the stdout reader either way.
 * @param stream - the headless stdout reader.
 * @param child - shared-service handle that owns the process tree.
 * @param terminate - the run's guarded tree-termination verb.
 */
export async function disposeCommandCodeChild(
  stream: { close(): void },
  child: SubprocessHandle,
  terminate: () => void,
): Promise<void> {
  stream.close()
  if (child.pid <= 0) {
    await child.done.catch(() => {})
    return
  }
  terminate()
  await child.waitForExit()
  await child.done
}

/**
 * Start the real `cmd -p` headless child and publish its one-shot run.
 * @param request - resolved shared subagent request.
 * @param spec - Workspace, environment, process service, and diagnostic policy.
 * @returns the published run after the child process exists.
 */
export async function startCommandCodeRun(
  request: SubagentStartRequest,
  spec: CommandCodeRunSpec,
): Promise<SubagentRun> {
  const prompt = textTask(request.prompt)
  if (request.signal.aborted) {
    throw new Error('subagent-command-code: request was aborted before headless startup')
  }

  const { argv, env: shimEnv } = commandCodeArgv(spec.executable, prompt)
  const child = spec.spawn({
    argv,
    cwd: spec.cwd,
    stdio: { stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' },
    graceMs: spec.disposeGraceMs,
    env: { ...spec.env, ...shimEnv },
  })
  const stdout = child.stdout
  if (stdout === undefined) {
    throw new Error('subagent-command-code: headless child was spawned without piped stdout')
  }
  const stream = consumeHeadlessStream(stdout, child.done)
  const stderrTail = child.stderr === undefined ? () => '' : stderrTailSink(child.stderr)

  // One tree-termination verb for both cancellation and teardown: the run's
  // abort path and the holder's dispose must not stack SIGTERM escalations.
  let terminated = false
  const terminateOnce = (): void => {
    if (terminated) return
    terminated = true
    child.terminate()
  }
  const disposeProcess = (): Promise<void> => disposeCommandCodeChild(
    stream,
    child,
    terminateOnce,
  )

  const runAbort = new AbortController()
  const requestCancel = (): void => {
    if (runAbort.signal.aborted) return
    runAbort.abort(new Error('subagent-command-code: run cancelled locally'))
    terminateOnce()
  }
  const onAbort = (): void => { requestCancel() }
  request.signal.addEventListener('abort', onAbort, { once: true })

  const attempt = async (): Promise<SubagentResult> => {
    const frame = await stream.frame
    if (frame === undefined) {
      throw exitOutcomeError(await child.done, stderrTail())
    }
    return headlessResult(frame)
  }

  const result: Promise<SubagentResult> = settleRunResult({
    attempt,
    collectOutput: () => {
      const partial = stream.partialText()
      return partial === undefined ? [] : [{ type: 'text', text: partial }]
    },
    cancelled: () => runAbort.signal.aborted,
    onError: spec.onError,
    signal: request.signal,
    onAbort,
  })

  return subprocessRunHandle({
    id: SessionId(randomUUID()),
    result,
    signal: request.signal,
    onAbort,
    requestCancel,
    teardown: disposeProcess,
  })
}
