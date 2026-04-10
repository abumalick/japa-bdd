import type { TestContext } from '@japa/runner/core'
import type { Page } from 'playwright'
import { ScenarioContext } from './scenario_context.js'
import { globalStepRegistry } from './registry.js'
import type { StepType } from '../types.js'
import { StepBuffer } from './step_buffer.js'
import type { DocGenerator } from '../helpers/doc_generator.js'

export class ScenarioRunner<T extends TestContext = TestContext> extends StepBuffer {
  private scenarioContext: ScenarioContext<T>
  private executedSteps: string[] = []
  private docGenerator?: DocGenerator

  constructor(
    private japaContext: T,
    private scenarioTitle: string,
    private sourceFile: string = ''
  ) {
    super()
    this.scenarioContext = new ScenarioContext(japaContext)
  }

  then<TResult1 = void, TResult2 = never>(
    onfulfilled?: ((value: void) => TResult1 | PromiseLike<TResult1>) | null | undefined,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null | undefined
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected)
  }

  private async execute(): Promise<void> {
    // Initialize doc generator if enabled (lazy import)
    if (this.isDocGeneratorEnabled() && this.sourceFile) {
      try {
        const { DocGenerator } = await import('../helpers/doc_generator.js')
        if (DocGenerator.isEnabled()) {
          this.docGenerator = DocGenerator.create({
            scenarioTitle: this.scenarioTitle,
            sourceFile: this.sourceFile,
            steps: this.steps,
          })

          this.japaContext.cleanup(async (hasError) => {
            const page = this.getPlaywrightPage()
            if (page && this.docGenerator) {
              await this.docGenerator.captureAfterScreenshot(page)
            }
            await this.docGenerator?.writeMarkdown(hasError)
          })
        }
      } catch {
        // DocGenerator not available, skip
      }
    }

    const lastGivenIndex = this.findLastGivenIndex()

    for (let i = 0; i < this.steps.length; i++) {
      const step = this.steps[i]!

      if (this.docGenerator && i === lastGivenIndex + 1) {
        const page = this.getPlaywrightPage()
        if (page) {
          await this.docGenerator.captureBeforeScreenshot(page)
        }
      }

      await this.executeStep(step.type, step.text)
    }
  }

  private isDocGeneratorEnabled(): boolean {
    return process.env.GENERATE_DOCS === 'true'
  }

  private findLastGivenIndex(): number {
    return this.steps.reduce((last, step, i) => (step.type === 'given' ? i : last), -1)
  }

  private getPlaywrightPage(): Page | undefined {
    const pageObject = this.scenarioContext.get('page')
    if (!pageObject) return undefined
    return 'page' in pageObject ? pageObject.page : pageObject
  }

  getContext(): ScenarioContext<T> {
    return this.scenarioContext
  }

  getExecutedSteps(): string[] {
    return [...this.executedSteps]
  }

  private async executeStep(type: StepType, text: string): Promise<void> {
    const match = globalStepRegistry.find(type, text)

    if (!match) {
      throw new StepNotFoundError(type, text, this.scenarioTitle, this.executedSteps)
    }

    const stepLabel = `${type}: ${text}`
    this.executedSteps.push(stepLabel)
    this.lastStepType = type

    try {
      await match.definition.handler(this.scenarioContext, ...match.params)
      this.docGenerator?.markStepPassed(type, text)
    } catch (error) {
      this.docGenerator?.markStepFailed(type, text, error as Error)

      if (error instanceof TypeError && error.message.includes('is not a function')) {
        const methodMatch = error.message.match(/(\w+)\.(\w+) is not a function/)
        if (methodMatch) {
          const [, objectName, methodName] = methodMatch
          console.error('\n❌ Page Object Method Not Found')
          console.error(`   Object: ${objectName}`)
          console.error(`   Missing method: ${methodName}()`)
          console.error(`   Step: ${type.toUpperCase()} ${text}`)
          console.error(
            `   Hint: Check if the page object has this method or if it's named differently`
          )
          console.error(`   File: ${error.stack?.split('\n')[1]?.trim()}`)
        }
      } else if (error instanceof Error && error.message.includes('not found in context')) {
        console.error('\n❌ Scenario Context Data Missing')
        console.error(`   Step: ${type.toUpperCase()} ${text}`)
        console.error(`   Error: ${error.message}`)
        console.error(
          `   Hint: Ensure previous steps set the required data using ctx.set(key, value)`
        )
      }

      throw new StepExecutionError(
        type,
        text,
        this.scenarioTitle,
        this.executedSteps.slice(0, -1),
        error
      )
    }
  }
}

class StepNotFoundError extends Error {
  constructor(type: StepType, text: string, scenarioTitle: string, previousSteps: string[]) {
    const typeUpper = type.toUpperCase()
    const availableSteps = globalStepRegistry
      .getAllByType(type)
      .map((s) => `  - ${s.pattern}`)
      .slice(0, 5)
      .join('\n')

    const previousStepsText =
      previousSteps.length > 0
        ? `\n\nPrevious steps:\n${previousSteps.map((s) => `  ✓ ${s}`).join('\n')}`
        : ''

    const availableText =
      availableSteps.length > 0
        ? `\n\nAvailable ${typeUpper} steps:\n${availableSteps}\n\n(Showing first 5)`
        : `\n\nNo ${typeUpper} steps have been registered.`

    super(
      `Step not found: ${typeUpper} ${text}\n` +
        `Scenario: ${scenarioTitle}` +
        previousStepsText +
        availableText
    )

    this.name = 'StepNotFoundError'
  }
}

class StepExecutionError extends Error {
  constructor(
    type: StepType,
    text: string,
    scenarioTitle: string,
    previousSteps: string[],
    cause: any
  ) {
    const typeUpper = type.toUpperCase()
    const previousStepsText =
      previousSteps.length > 0
        ? `\n\nPrevious steps:\n${previousSteps.map((s) => `  ✓ ${s}`).join('\n')}`
        : ''

    const causeMessage = cause instanceof Error ? cause.message : String(cause)

    super(
      `Step failed: ${typeUpper} ${text}\n` +
        `Scenario: ${scenarioTitle}` +
        previousStepsText +
        `\n\nError: ${causeMessage}`
    )

    this.name = 'StepExecutionError'
    this.cause = cause
  }
}

export { StepNotFoundError, StepExecutionError }
