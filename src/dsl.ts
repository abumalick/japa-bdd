import type { TestContext } from '@japa/runner/core'
import { globalStepRegistry } from './core/registry.js'
import type { StepHandler, StepMetadata } from './types.js'

function inferFeature(): string | undefined {
  const stack = new Error().stack
  if (!stack) return undefined

  // Try nested pattern first: definitions/auth/given.steps.ts -> auth
  const nestedMatch = stack.match(/definitions\/([a-z_]+)\/(?:given|when|then)\.steps\.ts/)
  if (nestedMatch) {
    const folderName = nestedMatch[1]!
    return folderName
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }

  // Fall back to flat pattern: auth.steps.ts -> auth
  const flatMatch = stack.match(/([a-z_]+)\.steps\.ts/)
  if (!flatMatch) return undefined

  const filename = flatMatch[1]!
  return filename
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function Given<T extends TestContext = TestContext>(
  pattern: string | RegExp,
  handler: StepHandler<T>,
  metadata?: StepMetadata
): void {
  const feature = metadata?.feature || inferFeature()
  globalStepRegistry.register('given', pattern, handler as StepHandler, { ...metadata, feature })
}

export function When<T extends TestContext = TestContext>(
  pattern: string | RegExp,
  handler: StepHandler<T>,
  metadata?: StepMetadata
): void {
  const feature = metadata?.feature || inferFeature()
  globalStepRegistry.register('when', pattern, handler as StepHandler, { ...metadata, feature })
}

export function Then<T extends TestContext = TestContext>(
  pattern: string | RegExp,
  handler: StepHandler<T>,
  metadata?: StepMetadata
): void {
  const feature = metadata?.feature || inferFeature()
  globalStepRegistry.register('then', pattern, handler as StepHandler, { ...metadata, feature })
}

export const And = {
  Given,
  When,
  Then,
}

export { createScenarioFactory, type TestFunction } from './core/scenario_builder.js'
