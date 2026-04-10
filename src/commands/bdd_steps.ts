import { BaseCommand, args } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { join } from 'node:path'
import { exportStepsList, exportUnusedStepsList, autoloadSteps } from '../extractor.js'

interface BddConfig {
  stepsDirectory: string
  scenariosDirectory: string
}

export default class BddSteps extends BaseCommand {
  static commandName = 'bdd:steps'
  static description = 'List all BDD step definitions'

  static options: CommandOptions = {
    startApp: true,
  }

  @args.string({ description: 'Show only unused step definitions (pass "unused")', required: false })
  declare mode: string

  async run() {
    const config = this.app.config.get<BddConfig>('bdd', {
      stepsDirectory: 'tests/steps/definitions',
      scenariosDirectory: 'tests/browser/scenarios',
    })

    const stepsDir = join(this.app.appRoot.pathname, config.stepsDirectory)
    await autoloadSteps(stepsDir)

    if (this.mode === 'unused') {
      const scenariosDir = join(this.app.appRoot.pathname, config.scenariosDirectory)
      console.log(await exportUnusedStepsList(scenariosDir))
    } else {
      console.log(exportStepsList())
    }
  }
}
