# @deepseek-ai/dsh-subagent-command-code

English | [中文](README.zh.md)

This package registers the fixed `command-code` subagent provider. Each accepted run spawns the product's own headless mode — `cmd -p --output-format json` — in the delegating Session's workspace through [`dsh-subprocess`](../../subprocess/subprocess/README.md), streams its NDJSON event frames, and returns only the terminal `result` frame's answer through the shared [`dsh-subagent`](../subagent/README.md) result contract.

## Start and ownership

`start(request)` accepts only a non-empty sequence of text blocks and derives the child cwd from the parent Session. It resolves the `cmd` binary (the `cmdc` alias on native Windows) from `PATH`, spawns it with the fixed unattended argv, and publishes the run once the child exists under the shared process-tree owner. A failure or cancellation before publication tears the child down and rejects `start()`.

The published `run.result` waits for exactly one terminal frame. A `success` frame with a non-blank `finalText` settles `completed`; every other frame, non-JSON stdout, or a process exit without a frame (with the product's documented exit codes mapped to actionable diagnostics — exit 3 names `cmd login`) settles `error`, keeping the latest `message_end` assistant text as the partial-output snapshot. Local cancellation wins the result race, terminates the process tree, and maps to `aborted`. `dispose()` is idempotent: it settles local cancellation, closes the stdout reader, invokes the shared process-tree termination escalation once, and waits for whole-tree exit.

The fixed argv is `-p <task> --output-format json --skip-onboarding --no-session --no-auto-update -t --permission-mode auto-accept`: `auto-accept` is the product's own unattended permission mode because this seam has no approval round-trip. Windows `.cmd`/`.bat` shims route through `cmd.exe` with the quoted executable carried in an environment variable, matching the sibling product providers.

## Capabilities and context

The provider advertises no optional start-time capabilities and reports `inheritsParentContext: false`. The child receives the standalone text task and the parent Session cwd, but not the parent conversation, persona, tool filter, depth policy, or structured-output contract. Headless sessions are not persisted (`--no-session`), and session ids stay private to the run.

## Configuration

| Key | Default | Meaning |
|---|---|---|
| `env` | `{}` | Explicit child environment layered over the subprocess seam's credential-scrubbed parent environment. |
| `disposeGraceMs` | `3000` | Positive finite grace in milliseconds, no greater than [`MAX_TIMER_DELAY_MS`](../../util/timeout/README.md), between the shared process-tree owner's termination tiers; disposal then waits for whole-tree exit. |

Production resolves `cmd` from `PATH` and uses the host's native Command Code authentication (`~/.commandcode/auth.json`, written by `cmd login`). The plugin does not install Command Code, select a model, log in, or probe a version; model and taste configuration stay with the product's own settings. Credential-shaped ambient variables are removed by the subprocess seam.

Shipped `web` / `headless` / API profiles do **not** load this provider. Full Agent Presets carry the tool row below with `disabled: true`, so ordinary sessions never see `subagent_command_code` and never start `cmd`. Opt in by (1) inserting the provider on the host (`dsh web --patch` or the ACP overlay in [`examples/acp-agent/product-subagent-command-code.cordis.yml`](../../../examples/acp-agent/product-subagent-command-code.cordis.yml)) and (2) copying a preset and removing `disabled` from that tool row. Loading the provider starts no `cmd` process until a tool call.

```yaml
- id: subagent-command-code
  name: '@deepseek-ai/dsh-subagent-command-code'

- id: tool-subagent-command-code
  name: '@deepseek-ai/dsh-tool-subagent'
  disabled: true
  config:
    provider: command-code
    toolName: subagent_command_code
    enableRunInBackground: false
    maxDepth: provider-managed
```

## Product compatibility and evidence

Development evidence is pinned to `command-code@1.27.1` (`cmd -p --output-format json` NDJSON: event frames plus one terminal `{"type":"result"}` frame); deployments supply `cmd` on `PATH`.

## Model Experience

### Child request

#### What the model sees

The Command Code child receives the standalone text task as one headless `cmd -p` query. Its workspace is the parent Session cwd, while its model, tools, permissions, and authentication come from the host's native Command Code installation.

#### Token effect

The child pays for an independent Command Code context and query. Child tokens do not enter the parent's context.

#### KV Cache effect

Independent of the parent request cache. Reuse depends only on Command Code's own model, instructions, tools, native settings, and fresh query.

### Parent tool result, indirectly

#### What the model sees

Through `dsh-tool-subagent`, the parent sees only the strict final Command Code answer or the consumer's exact error for a non-completed result. Command Code reasoning, tool activity, intermediate messages, stderr, workspace diffs, usage, and product ids are not copied into the parent Session.

#### Token effect

Parent input grows only by the final answer or error retained in the tool result. This provider adds no parent tool schema by itself.

#### KV Cache effect

Append-only: the new tool result follows the reusable parent request prefix.

## Known Limitations and Deferred Work

- **One fresh process and query per run** — there is no continuation, resume, pooling, progress stream, or product-session persistence.
- **Host-managed product installation and account state** — a missing or incompatible `cmd`, configuration error, or authentication failure is surfaced as a startup or run error; the plugin provides no installer, login flow, or runtime version gate.
- **No human approval path** — the fixed argv uses the product's `auto-accept` permission mode because this seam has no approval round-trip.
- **Final text only** — reasoning, intermediate messages, tool traffic, usage, stderr, and workspace diffs remain product-local.
- **No optional shared capabilities** — output schemas, child personas, tool filtering, and harness depth enforcement are rejected by the shared service for this provider.
- **No wall-clock timeout or side-effect rollback** — the caller cancels long work, and files or external systems changed before cancellation are not restored.
