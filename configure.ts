import type Configure from '@adonisjs/core/commands/configure'
import { stubsRoot } from './stubs/main.js'

export async function configure(command: Configure) {
  const codemods = await command.createCodemods()

  // Register commands
  await codemods.updateRcFile((rcFile) => {
    rcFile.addCommand('japa-bdd/commands')
  })

  // Publish config stub
  await codemods.makeUsingStub(stubsRoot, 'config/bdd.stub', {})

  // Create step definitions directory structure
  await codemods.makeUsingStub(stubsRoot, 'tests/steps/definitions/common/given.steps.stub', {})
  await codemods.makeUsingStub(stubsRoot, 'tests/steps/definitions/common/when.steps.stub', {})
  await codemods.makeUsingStub(stubsRoot, 'tests/steps/definitions/common/then.steps.stub', {})
}
