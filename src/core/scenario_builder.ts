import type { TestContext } from '@japa/runner/core'
import { ScenarioRunner } from './scenario_runner.js'
import { StepBuffer } from './step_buffer.js'

// Type for the Japa test function - matches the signature of @japa/runner's test()
export type TestFunction = (
  name: string,
  callback: (ctx: TestContext) => Promise<void>
) => any

export class ScenarioBuilder extends StepBuffer {
  private testInstance: any
  private sourceFile: string

  constructor(
    testFn: TestFunction,
    private scenarioName: string
  ) {
    super()
    this.sourceFile = this.extractSourceFile()
    this.testInstance = testFn(scenarioName, async (ctx: TestContext) => {
      await this.execute(ctx)
    })
  }

  private extractSourceFile(): string {
    const stack = new Error().stack || ''
    const lines = stack.split('\n')
    for (const line of lines) {
      const match =
        line.match(/\((.+\.spec\.ts):\d+:\d+\)/) || line.match(/at (.+\.spec\.ts):\d+:\d+/)
      if (match?.[1]) {
        return match[1]
      }
    }
    return ''
  }

  tags(tags: string[]): this {
    this.testInstance.tags(tags)
    return this
  }

  retry(count: number): this {
    this.testInstance.retry(count)
    return this
  }

  timeout(ms: number): this {
    this.testInstance.timeout(ms)
    return this
  }

  skip(skip = true, skipReason?: string): this {
    this.testInstance.skip(skip, skipReason)
    return this
  }

  only(): this {
    this.testInstance.only()
    return this
  }

  pin(): this {
    this.testInstance.pin()
    return this
  }

  private async execute(ctx: TestContext): Promise<void> {
    const runner = new ScenarioRunner(ctx, this.scenarioName, this.sourceFile)
    runner.loadSteps(this.steps)
    await runner
  }
}

/**
 * Create a Scenario factory function with the provided test function
 * This allows the host project to use their own @japa/runner instance
 */
export function createScenarioFactory(testFn: TestFunction) {
  return function Scenario(name: string): ScenarioBuilder {
    return new ScenarioBuilder(testFn, name)
  }
}
