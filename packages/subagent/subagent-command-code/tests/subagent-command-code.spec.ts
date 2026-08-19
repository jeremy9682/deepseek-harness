import { PassThrough } from 'node:stream'
import { Context } from '@deepseek-ai/cordis'
import Loader from '@deepseek-ai/cordis-plugin-loader'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { InvariantInstaller } from '@deepseek-ai/dsh-invariants'
import type { ContentBlock } from '@deepseek-ai/dsh-llm'
import SubagentRuntime from '@deepseek-ai/dsh-subagent'
import type {
  SubprocessHandle,
  SubprocessOutcome,
  SubprocessSpawnSpec,
} from '@deepseek-ai/dsh-subprocess'
import LocalSubprocessRuntime from '@deepseek-ai/dsh-subprocess-local'
import { MAX_TIMER_DELAY_MS } from '@deepseek-ai/dsh-timeout'
import * as commandCode from '../src/index.ts'
import * as invariant from '../src/invariant.ts'
import {
  commandCodeArgv,
  commandCodeExecutableName,
  disposeCommandCodeChild,
  exitOutcomeError,
  headlessResult,
  parseHeadlessLine,
  startCommandCodeRun,
  textTask,
  type CommandCodeRunSpec,
} from '../src/run.ts'

const fakeParent = {
  id: 'parent',
  session: { header: { cwd: process.cwd() } },
} as unknown as Agent

function request(
  prompt: ContentBlock[] = [{ type: 'text', text: 'do the task' }],
  signal = new AbortController().signal,
) {
  return { prompt, parent: fakeParent, signal }
}

async function nextTask(): Promise<void> {
  await new Promise<void>((resolve) => { setImmediate(resolve) })
}

interface FakeChildOptions {
  readonly pid?: number
  readonly exitOnTerminate?: boolean
  readonly doneError?: Error
}

interface FakeChild {
  readonly handle: SubprocessHandle
  readonly stdout: PassThrough
  readonly stderr: PassThrough
  readonly settle: (outcome?: SubprocessOutcome) => void
  readonly fail: (error: Error) => void
  readonly terminate: ReturnType<typeof vi.fn>
}

function fakeChild(options: FakeChildOptions = {}): FakeChild {
  const stdout = new PassThrough()
  const stderr = new PassThrough()
  let exited = false
  let resolveDone!: (outcome: SubprocessOutcome) => void
  let rejectDone!: (error: Error) => void
  const done = new Promise<SubprocessOutcome>((resolve, reject) => {
    resolveDone = resolve
    rejectDone = reject
  })
  // Individual tests deliberately exercise rejected and still-pending handles.
  void done.catch(() => {})
  const settle = (
    outcome: SubprocessOutcome = { exitCode: 0, signal: null },
  ): void => {
    if (exited) return
    exited = true
    resolveDone(outcome)
  }
  const fail = (error: Error): void => {
    if (exited) return
    exited = true
    rejectDone(error)
  }
  if (options.doneError !== undefined) fail(options.doneError)
  const terminate = vi.fn<SubprocessHandle['terminate']>(() => {
    if (options.exitOnTerminate !== false) settle()
  })
  const waitForExit = vi.fn<SubprocessHandle['waitForExit']>(
    async (): Promise<boolean> => {
      await done.catch(() => {})
      return true
    },
  )
  const handle: SubprocessHandle = {
    pid: options.pid ?? 1234,
    stdin: undefined,
    stdout,
    stderr,
    collected: {},
    done,
    terminate,
    waitForExit,
  }
  return { handle, stdout, stderr, settle, fail, terminate }
}

function spec(
  child: FakeChild,
  overrides: Partial<CommandCodeRunSpec> = {},
): CommandCodeRunSpec {
  return {
    cwd: '/workspace',
    executable: '/native/cmd',
    env: {},
    disposeGraceMs: 5,
    spawn: () => child.handle,
    ...overrides,
  }
}

function eventLine(event: Record<string, unknown>): string {
  return JSON.stringify({ type: 'event', event })
}

function resultLine(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    type: 'result',
    subtype: 'success',
    stopReason: 'end_turn',
    finalText: 'answer',
    sessionId: 'session-fixture',
    ...overrides,
  })
}

function emit(child: FakeChild, lines: readonly string[]): void {
  for (const line of lines) child.stdout.write(`${line}\n`)
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('task admission and package contracts', () => {
  it('preserves text sequences and rejects empty, blank, and non-text tasks', () => {
    expect(textTask([
      { type: 'text', text: 'one' },
      { type: 'text', text: 'two' },
    ])).toBe('onetwo')
    expect(() => textTask([])).toThrow('only text blocks')
    expect(() => textTask([{ type: 'reasoning', text: 'hidden' }]))
      .toThrow('only text blocks')
    expect(() => textTask([{ type: 'text', text: ' \n ' }]))
      .toThrow('must not be empty')
  })

  it('registers one fixed descriptor, validates config, and unregisters on HMR', async () => {
    const ctx = new Context()
    await ctx.plugin(SubagentRuntime)
    await ctx.plugin(LocalSubprocessRuntime)
    const fiber = await ctx.plugin(commandCode, {})
    expect(ctx.subagents.getProvider('command-code')).toMatchObject({
      name: 'command-code',
      capabilities: {
        outputSchema: false,
        depthLimit: false,
        toolFilter: false,
        persona: false,
      },
      inheritsParentContext: false,
    })
    expect(ctx.subagents.list()).toEqual(['command-code'])
    await fiber.dispose()
    expect(ctx.subagents.list()).toEqual([])

    for (const disposeGraceMs of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      await expect(ctx.plugin(commandCode, { disposeGraceMs }))
        .rejects.toThrow('disposeGraceMs must be a positive finite number')
    }
    await expect(ctx.plugin(commandCode, {
      disposeGraceMs: MAX_TIMER_DELAY_MS + 1,
    })).rejects.toThrow(
      `disposeGraceMs must be no greater than ${MAX_TIMER_DELAY_MS}`,
    )
    await ctx.fiber.dispose()
  })

  it('starts through the registered provider with its resolved config and diagnostics', async () => {
    const ctx = new Context()
    await ctx.plugin(SubagentRuntime)
    await ctx.plugin(LocalSubprocessRuntime)
    const child = fakeChild()
    const spawn = vi.spyOn(ctx.subprocess, 'spawn')
      .mockImplementation(() => child.handle)
    const resolveExecutable = vi.spyOn(ctx.subprocess, 'resolveExecutable')
      .mockResolvedValue('/native/cmd')
    const warn = vi.spyOn(ctx.logger, 'warn').mockImplementation(() => {})
    await ctx.plugin(commandCode, {
      env: { CMD_TOOLS_ALL_ENABLE: 'true' },
      disposeGraceMs: 29,
    })

    await expect(ctx.subagents.start('command-code', {
      ...request(),
      parent: {
        id: 'parent-without-cwd',
        session: { header: {} },
      } as unknown as Agent,
    })).rejects.toThrow(
      'subagent-command-code: no working directory for the child — delegate from a parent session that has one',
    )

    resolveExecutable.mockRejectedValueOnce(new Error('cmd missing from PATH'))
    await expect(ctx.subagents.start('command-code', request()))
      .rejects.toThrow('cmd missing from PATH')

    const run = await ctx.subagents.start('command-code', request())
    emit(child, [resultLine()])
    child.settle({ exitCode: 0, signal: null })
    child.stdout.end()
    await expect(run.result).resolves.toEqual({
      output: [{ type: 'text', text: 'answer' }],
      stopReason: 'completed',
    })
    expect(resolveExecutable).toHaveBeenCalledWith(
      'cmd',
      expect.objectContaining({ CMD_TOOLS_ALL_ENABLE: 'true' }),
      expect.any(AbortSignal),
    )
    expect(spawn).toHaveBeenCalledWith(expect.objectContaining({
      cwd: process.cwd(),
      graceMs: 29,
      env: { CMD_TOOLS_ALL_ENABLE: 'true' },
    }))
    void warn
    await run.dispose()
    await ctx.fiber.dispose()
  })

  it('keeps the Loader namespace shape and package-owned empty invariant', async () => {
    expect('default' in commandCode).toBe(false)
    expect(commandCode.name).toBe('subagent-command-code')
    expect(commandCode.inject).toEqual(['subagents', 'subprocess'])
    const loader = Object.create(Loader.prototype) as Loader
    expect(loader.unwrapExports(commandCode)).toBe(commandCode)

    const dispose = vi.fn()
    const register = vi.fn((
      _packageName: string,
      _installer: InvariantInstaller,
    ) => dispose)
    const ctx = { invariants: { register } } as unknown as Context
    await expect(invariant.apply(ctx)).resolves.toBe(dispose)
    expect(register).toHaveBeenCalledWith(
      '@deepseek-ai/dsh-subagent-command-code',
      expect.any(Function),
    )
    const install = register.mock.calls[0]![1]
    await install(new Context(), (message) => { throw new Error(message) })
    expect(invariant.name).toBe('subagent-command-code-invariant')
    expect(invariant.inject).toEqual(['invariants'])
  })
})

describe('fixed headless invocation', () => {
  it('names the Windows alias and builds the fixed unattended argv', () => {
    expect(commandCodeExecutableName('darwin')).toBe('cmd')
    expect(commandCodeExecutableName('linux')).toBe('cmd')
    expect(commandCodeExecutableName('win32')).toBe('cmdc')

    const { argv, env } = commandCodeArgv('/native/cmd', 'do the task')
    expect(argv).toEqual([
      '/native/cmd', '-p', 'do the task',
      '--output-format', 'json',
      '--skip-onboarding',
      '--no-session',
      '--no-auto-update',
      '-t',
      '--permission-mode', 'auto-accept',
    ])
    expect(env).toEqual({})
  })

  it('routes a Windows batch shim through cmd.exe', () => {
    const { argv, env } = commandCodeArgv(
      String.raw`C:\npm\cmdc.cmd`,
      'do the task',
      'win32',
    )
    expect(argv[0]).toBe('cmd.exe')
    expect(argv).toContain('%DSH_COMMAND_CODE_EXECUTABLE%')
    expect(argv).toContain('-p')
    expect(env).toEqual({
      DSH_COMMAND_CODE_EXECUTABLE: String.raw`"C:\npm\cmdc.cmd"`,
    })
  })
})

describe('headless frame parsing and result mapping', () => {
  it('classifies blank lines, events, and the terminal frame', () => {
    expect(parseHeadlessLine('')).toEqual({ kind: 'blank' })
    expect(parseHeadlessLine('  ')).toEqual({ kind: 'blank' })
    expect(parseHeadlessLine(eventLine({ type: 'run_start', sessionId: 's' })))
      .toEqual({ kind: 'event', text: undefined })
    expect(parseHeadlessLine(eventLine({
      type: 'message_end',
      content: [{ type: 'text', text: 'partial' }],
    }))).toEqual({ kind: 'event', text: 'partial' })
    expect(parseHeadlessLine(resultLine())).toEqual({
      kind: 'result',
      frame: {
        type: 'result',
        subtype: 'success',
        finalText: 'answer',
        stopReason: 'end_turn',
      },
    })
  })

  it('rejects non-JSON stdout and non-object lines', () => {
    expect(() => parseHeadlessLine('not json')).toThrow('is not JSON')
    expect(() => parseHeadlessLine('[1,2]')).toThrow('not a JSON object')
    expect(() => parseHeadlessLine('"string"')).toThrow('not a JSON object')
  })

  it('accepts only a non-blank success frame with an answer', () => {
    expect(headlessResult({
      type: 'result',
      subtype: 'success',
      finalText: 'exact final',
      stopReason: 'end_turn',
    })).toEqual({
      output: [{ type: 'text', text: 'exact final' }],
      stopReason: 'completed',
    })
    expect(() => headlessResult({
      type: 'result',
      subtype: 'success',
      finalText: ' \n ',
      stopReason: 'end_turn',
    })).toThrow('without an answer')
    expect(() => headlessResult({
      type: 'result',
      subtype: 'error_max_turns',
      finalText: '',
      stopReason: 'max_turns',
    })).toThrow('error_max_turns')
    expect(() => headlessResult({
      type: 'result',
      subtype: '',
      finalText: '',
      stopReason: '',
    })).toThrow('empty subtype')
  })

  it('maps documented exit codes to actionable diagnostics', () => {
    expect(exitOutcomeError({ exitCode: 3, signal: null }, '').message)
      .toContain('not authenticated — run `cmd login`')
    expect(exitOutcomeError({ exitCode: 10, signal: null }, '').message)
      .toContain('insufficient credits')
    expect(exitOutcomeError({ exitCode: 42, signal: null }, '').message)
      .toContain('code 42')
    expect(exitOutcomeError({ exitCode: 42, signal: null }, 'boom detail\n').message)
      .toContain('boom detail')
    expect(exitOutcomeError({ exitCode: null, signal: 'SIGKILL' }, '').message)
      .toContain('SIGKILL')
  })
})

describe('run publication, cancellation, and settlement', () => {
  it('settles completed runs from the terminal frame', async () => {
    const child = fakeChild()
    const run = await startCommandCodeRun(request(), spec(child))
    emit(child, [
      eventLine({ type: 'run_start', sessionId: 's' }),
      eventLine({
        type: 'message_end',
        content: [{ type: 'text', text: 'partial' }],
      }),
      resultLine(),
    ])
    child.settle()
    child.stdout.end()
    await expect(run.result).resolves.toEqual({
      output: [{ type: 'text', text: 'answer' }],
      stopReason: 'completed',
    })
    await run.dispose()
    expect(child.terminate).toHaveBeenCalledOnce()
  })

  it('keeps the latest message_end text as the partial snapshot on failure', async () => {
    const child = fakeChild()
    const onError = vi.fn()
    const run = await startCommandCodeRun(request(), { ...spec(child), onError })
    emit(child, [
      eventLine({
        type: 'message_end',
        content: [{ type: 'text', text: 'partial answer' }],
      }),
      resultLine({ subtype: 'error_during_execution', finalText: '' }),
    ])
    child.settle()
    child.stdout.end()
    await expect(run.result).resolves.toEqual({
      output: [{ type: 'text', text: 'partial answer' }],
      stopReason: 'error',
    })
    expect(onError).toHaveBeenCalledWith(expect.any(Error), 'error')
    await run.dispose()
  })

  it('maps an authorizing exit without a frame to the documented diagnostic', async () => {
    const child = fakeChild()
    const run = await startCommandCodeRun(request(), spec(child))
    child.stderr.write('cli: not logged in\n')
    child.settle({ exitCode: 3, signal: null })
    child.stdout.end()
    child.stderr.end()
    await expect(run.result).resolves.toEqual({
      output: [],
      stopReason: 'error',
    })
    await run.dispose()
  })

  it('fails a run whose stdout is not framed JSON', async () => {
    const child = fakeChild()
    const onError = vi.fn()
    const run = await startCommandCodeRun(request(), { ...spec(child), onError })
    emit(child, ['welcome to command code'])
    child.settle()
    child.stdout.end()
    await expect(run.result).resolves.toMatchObject({ stopReason: 'error' })
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('is not JSON') }),
      'error',
    )
    await run.dispose()
  })

  it('gives local cancellation precedence and aborts the result', async () => {
    const parentAbort = new AbortController()
    const child = fakeChild()
    const run = await startCommandCodeRun(
      request(undefined, parentAbort.signal),
      spec(child),
    )
    parentAbort.abort(new Error('parent cancelled'))
    await nextTask()
    expect(child.terminate).toHaveBeenCalledOnce()
    await expect(run.result).resolves.toEqual({
      output: [],
      stopReason: 'aborted',
    })
    await run.dispose()
  })

  it('rejects pre-abort and disposes once', async () => {
    const preAborted = new AbortController()
    preAborted.abort()
    await expect(startCommandCodeRun(
      request(undefined, preAborted.signal),
      spec(fakeChild()),
    )).rejects.toThrow('aborted before headless startup')

    const child = fakeChild()
    const run = await startCommandCodeRun(request(), spec(child))
    emit(child, [resultLine()])
    child.settle()
    child.stdout.end()
    await run.result
    const first = run.dispose()
    const second = run.dispose()
    expect(second).toBe(first)
    await first
    expect(child.terminate).toHaveBeenCalledOnce()
  })
})

describe('process disposal', () => {
  it('terminates the tree and waits for whole-tree exit', async () => {
    const child = fakeChild()
    const stream = { close: vi.fn() }
    const terminate = vi.fn(() => child.terminate())
    await disposeCommandCodeChild(stream, child.handle, terminate)
    expect(stream.close).toHaveBeenCalledOnce()
    expect(terminate).toHaveBeenCalledOnce()
    expect(child.handle.waitForExit).toHaveBeenCalledOnce()
    await expect(child.handle.done).resolves.toEqual({
      exitCode: 0,
      signal: null,
    })
  })

  it('awaits a spawn-failed handle without termination', async () => {
    const child = fakeChild({ pid: -1, doneError: new Error('spawn boom') })
    const terminate = vi.fn(() => child.terminate())
    await expect(disposeCommandCodeChild(
      { close: vi.fn() },
      child.handle,
      terminate,
    )).resolves.toBeUndefined()
    expect(terminate).not.toHaveBeenCalled()
  })
})
