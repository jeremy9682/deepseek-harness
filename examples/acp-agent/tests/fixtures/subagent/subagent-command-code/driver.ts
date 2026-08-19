#!/usr/bin/env node
/** Inspect the public Command Code provider composition without invoking the product. */

import { boot, resolveConfigPath } from '@deepseek-ai/dsh-app-boot'
import type {} from '@deepseek-ai/dsh-subagent'
import type {} from '@deepseek-ai/dsh-tools'

const configPath = process.argv[2]
if (configPath === undefined) {
  throw new Error('subagent-command-code Loader composition driver requires a config path')
}

let starts = 0
const ctx = await boot(
  'subagent-command-code-loader-composition',
  resolveConfigPath(configPath, undefined),
  undefined,
  (hostCtx) => {
    hostCtx.on('subagent/start', () => {
      starts += 1
    })
  },
)

try {
  const provider = ctx.subagents.getProvider('command-code')
  if (provider === undefined) throw new Error('Command Code provider was not registered')
  const tool = ctx.tools.schemas().find(schema => schema.name === 'subagent_command_code')
  if (tool === undefined) throw new Error('subagent_command_code tool was not registered')
  const properties = tool.parameters.properties
  if (typeof properties !== 'object' || properties === null || Array.isArray(properties)) {
    throw new Error('subagent_command_code tool has invalid parameter properties')
  }

  process.stdout.write(`${JSON.stringify({
    providers: ctx.subagents.list(),
    provider: {
      name: provider.name,
      capabilities: provider.capabilities,
      inheritsParentContext: provider.inheritsParentContext,
    },
    tool: {
      name: tool.name,
      parameterNames: Object.keys(properties).sort(),
      required: tool.parameters.required,
    },
    starts,
  })}\n`)
} finally {
  await ctx.fiber.dispose()
}
