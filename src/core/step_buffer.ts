import type { StepType, StepRecord } from '../types.js'

export abstract class StepBuffer {
  protected steps: StepRecord[] = []
  protected lastStepType: StepType = 'given'

  Given(text: string): this {
    this.steps.push({ type: 'given', text })
    this.lastStepType = 'given'
    return this
  }

  When(text: string): this {
    this.steps.push({ type: 'when', text })
    this.lastStepType = 'when'
    return this
  }

  Then(text: string): this {
    this.steps.push({ type: 'then', text })
    this.lastStepType = 'then'
    return this
  }

  And(text: string): this {
    this.steps.push({ type: this.lastStepType, text })
    return this
  }

  loadSteps(steps: StepRecord[]): void {
    this.steps.push(...steps)
  }
}
