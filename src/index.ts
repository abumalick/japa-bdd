// DSL exports
export { Given, When, Then, And, createScenarioFactory, type TestFunction } from './dsl.js'

// Core exports
export { ScenarioContext } from './core/scenario_context.js'
export { ScenarioRunner, StepNotFoundError, StepExecutionError } from './core/scenario_runner.js'
export { ScenarioBuilder } from './core/scenario_builder.js'
export { StepRegistry, globalStepRegistry } from './core/registry.js'
export { CucumberExpression, ParameterType } from './core/expressions.js'
export { StepBuffer } from './core/step_buffer.js'

// Type exports
export type {
  StepType,
  StepHandler,
  StepMetadata,
  StepDefinition,
  StepMatch,
  StepRecord,
  ScenarioContextInterface,
  BddConfig,
  ScenarioInfo,
  StepUsage,
} from './types.js'

export type { ParameterTypeConfig } from './core/expressions.js'

// Config helper
import type { BddConfig } from './types.js'

export function defineConfig(config: Partial<BddConfig>): BddConfig {
  return {
    stepsDirectory: config.stepsDirectory || 'tests/steps/definitions',
    scenariosDirectory: config.scenariosDirectory || 'tests/browser/scenarios',
    outputDirectory: config.outputDirectory || 'tmp',
  }
}

