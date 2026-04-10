import type { TestContext } from '@japa/runner/core'
import { CucumberExpression } from './expressions.js'
import type { StepType, StepHandler, StepMetadata, StepDefinition, StepMatch } from '../types.js'

export class StepRegistry<T extends TestContext = TestContext> {
  private steps: StepDefinition<T>[] = []

  register(
    type: StepType,
    pattern: string | RegExp,
    handler: StepHandler<T>,
    metadata?: StepMetadata
  ): void {
    const step: StepDefinition<T> = {
      type,
      pattern,
      handler,
      metadata,
    }

    if (typeof pattern === 'string') {
      step.expression = new CucumberExpression(pattern)
    } else {
      step.regex = pattern
    }

    this.steps.push(step)
  }

  find(type: StepType, text: string): StepMatch<T> | null {
    for (const step of this.steps) {
      if (step.type !== type) {
        continue
      }

      let params: any[] | null = null

      if (step.expression) {
        params = step.expression.match(text)
      } else if (step.regex) {
        const match = step.regex.exec(text)
        if (match) {
          params = match.slice(1)
        }
      }

      if (params !== null) {
        return {
          definition: step,
          params,
        }
      }
    }

    return null
  }

  getAll(): StepDefinition<T>[] {
    return [...this.steps]
  }

  getAllByType(type: StepType): StepDefinition<T>[] {
    return this.steps.filter((step) => step.type === type)
  }

  getAllByFeature(feature: string): StepDefinition<T>[] {
    return this.steps.filter((step) => step.metadata?.feature === feature)
  }

  clear(): void {
    this.steps = []
  }

  save(): StepDefinition<T>[] {
    return [...this.steps]
  }

  restore(snapshot: StepDefinition<T>[]): void {
    this.steps = [...snapshot]
  }

  count(): number {
    return this.steps.length
  }
}

export const globalStepRegistry = new StepRegistry()
