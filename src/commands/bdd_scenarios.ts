import { BaseCommand, args } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { join } from 'node:path'
import { exportScenariosList } from '../extractor.js'

interface BddConfig {
  scenariosDirectory: string
}

export default class BddScenarios extends BaseCommand {
  static commandName = 'bdd:scenarios'
  static description = 'List all BDD scenarios'

  static options: CommandOptions = {
    startApp: true,
  }

  @args.string({ description: 'Filter by feature name (case-insensitive partial match)', required: false })
  declare feature: string

  async run() {
    const config = this.app.config.get<BddConfig>('bdd', {
      scenariosDirectory: 'tests/browser/scenarios',
    })

    const scenariosDir = join(this.app.appRoot.pathname, config.scenariosDirectory)
    const content = await exportScenariosList(scenariosDir, this.feature)
    console.log(content)
  }
}
