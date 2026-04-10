import type { TestContext } from '@japa/runner/core'
import type { CucumberExpression } from './core/expressions.js'

export type StepType = 'given' | 'when' | 'then'

export type StepHandler<T extends TestContext = TestContext> = (
  ctx: ScenarioContextInterface<T>,
  ...params: any[]
) => Promise<void>

export interface StepMetadata {
  feature?: string
  description?: string
  tags?: string[]
}

export interface StepDefinition<T extends TestContext = TestContext> {
  type: StepType
  pattern: string | RegExp
  handler: StepHandler<T>
  metadata?: StepMetadata
  expression?: CucumberExpression
  regex?: RegExp
}

export interface StepMatch<T extends TestContext = TestContext> {
  definition: StepDefinition<T>
  params: any[]
}

export interface StepRecord {
  type: StepType
  text: string
}

export interface ScenarioContextInterface<T extends TestContext = TestContext> {
  japaContext: T
  set(key: string, value: any): void
  get<V = any>(key: string): V | undefined
  has(key: string): boolean
  require<V = any>(key: string): V
  clear(): void
}

export interface BddConfig {
  stepsDirectory: string
  scenariosDirectory: string
  outputDirectory: string
}

export interface ScenarioInfo {
  name: string
  file: string
  steps: string[]
}

export interface StepUsage {
  pattern: string
  type: StepType
  feature: string
}
