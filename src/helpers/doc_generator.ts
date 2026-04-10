import fs from 'node:fs/promises'
import path from 'node:path'
import type { Page } from 'playwright'
import type { StepType, StepRecord } from '../types.js'

interface StepStatus {
  type: StepType
  text: string
  status: 'passed' | 'failed' | 'skipped'
  error?: Error
}

export interface DocGeneratorOptions {
  scenarioTitle: string
  sourceFile: string
  steps: StepRecord[]
  outputDir?: string
}

export class DocGenerator {
  private featureName: string
  private slug: string
  private stepStatuses: StepStatus[] = []
  private beforeScreenshotPath?: string
  private afterScreenshotPath?: string
  private docDir?: string
  private outputDir: string

  private constructor(
    private scenarioTitle: string,
    sourceFile: string,
    private steps: StepRecord[],
    outputDir?: string
  ) {
    this.featureName = getFeatureFromFilePath(sourceFile)
    this.slug = slugify(scenarioTitle)
    this.outputDir = outputDir || process.cwd()
  }

  static isEnabled(): boolean {
    return process.env.GENERATE_DOCS === 'true'
  }

  static create(options: DocGeneratorOptions): DocGenerator {
    return new DocGenerator(
      options.scenarioTitle,
      options.sourceFile,
      options.steps,
      options.outputDir
    )
  }

  async captureBeforeScreenshot(page: Page): Promise<void> {
    try {
      this.docDir = await ensureDocDir(this.outputDir, this.featureName)
      this.beforeScreenshotPath = path.join(this.docDir, `${this.slug}-before.png`)
      await page.screenshot({ path: this.beforeScreenshotPath, fullPage: true })
    } catch (error) {
      console.error('Failed to capture before screenshot:', error)
    }
  }

  async captureAfterScreenshot(page: Page): Promise<void> {
    try {
      if (!this.docDir) {
        this.docDir = await ensureDocDir(this.outputDir, this.featureName)
      }
      this.afterScreenshotPath = path.join(this.docDir, `${this.slug}-after.png`)
      await page.screenshot({ path: this.afterScreenshotPath, fullPage: true })
    } catch (error) {
      console.error('Failed to capture after screenshot:', error)
    }
  }

  markStepPassed(type: StepType, text: string): void {
    this.stepStatuses.push({ type, text, status: 'passed' })
  }

  markStepFailed(type: StepType, text: string, error: Error): void {
    this.stepStatuses.push({ type, text, status: 'failed', error })
    const executedCount = this.stepStatuses.length
    for (let i = executedCount; i < this.steps.length; i++) {
      const step = this.steps[i]!
      this.stepStatuses.push({ type: step.type, text: step.text, status: 'skipped' })
    }
  }

  async writeMarkdown(hasError: boolean): Promise<void> {
    try {
      if (!this.docDir) {
        this.docDir = await ensureDocDir(this.outputDir, this.featureName)
      }

      const mdPath = path.join(this.docDir, `${this.slug}.md`)
      const content = this.generateMarkdown(hasError)
      await fs.writeFile(mdPath, content)
      console.log(`📝 Documentation: ${mdPath}`)
    } catch (error) {
      console.error('Failed to write markdown:', error)
    }
  }

  private generateMarkdown(hasError: boolean): string {
    const lines: string[] = []

    lines.push(`# ${this.scenarioTitle}`)
    lines.push('')
    lines.push(`**Feature:** ${this.featureName}`)
    lines.push(`**Status:** ${hasError ? 'Failed' : 'Passed'}`)
    lines.push('')
    lines.push('## Steps')
    lines.push('')

    const givenSteps = this.stepStatuses.filter((s) => s.type === 'given')
    const whenSteps = this.stepStatuses.filter((s) => s.type === 'when')
    const thenSteps = this.stepStatuses.filter((s) => s.type === 'then')

    if (givenSteps.length > 0) {
      lines.push('### Preconditions (Given)')
      for (const step of givenSteps) {
        lines.push(this.formatStep(step))
      }
      lines.push('')
    }

    if (whenSteps.length > 0) {
      lines.push('### Actions (When)')
      for (const step of whenSteps) {
        lines.push(this.formatStep(step))
      }
      lines.push('')
    }

    if (thenSteps.length > 0) {
      lines.push('### Assertions (Then)')
      for (const step of thenSteps) {
        lines.push(this.formatStep(step))
      }
      lines.push('')
    }

    const failedStep = this.stepStatuses.find((s) => s.status === 'failed')
    if (failedStep?.error) {
      lines.push('## Error')
      lines.push('')
      lines.push('```')
      lines.push(failedStep.error.message)
      lines.push('```')
      lines.push('')
    }

    lines.push('## Screenshots')
    lines.push('')

    if (this.beforeScreenshotPath) {
      lines.push('### Before (after setup, before actions)')
      lines.push(`![Before](./${this.slug}-before.png)`)
      lines.push('')
    } else {
      lines.push('### Before')
      lines.push('*Not captured*')
      lines.push('')
    }

    if (this.afterScreenshotPath) {
      lines.push('### After (final state)')
      lines.push(`![After](./${this.slug}-after.png)`)
    } else {
      lines.push('### After')
      lines.push('*Not captured*')
    }

    return lines.join('\n')
  }

  private formatStep(step: StepStatus): string {
    const checkbox = step.status === 'passed' ? '[x]' : '[ ]'
    const suffix = step.status === 'skipped' ? ' *(skipped)*' : ''
    return `- ${checkbox} ${step.text}${suffix}`
  }
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function getFeatureFromFilePath(filePath: string): string {
  const basename = path.basename(filePath, '.spec.ts')
  return basename || 'unknown'
}

async function ensureDocDir(outputDir: string, feature: string): Promise<string> {
  const docDir = path.join(outputDir, 'documentation', feature)
  await fs.mkdir(docDir, { recursive: true })
  return docDir
}
