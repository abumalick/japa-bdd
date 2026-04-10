import { test } from '@japa/runner'
import { StepRegistry } from '../src/core/registry.js'
import type { ScenarioContextInterface } from '../src/types.js'

test.group('StepRegistry - Registration', () => {
  test('registers a step definition', ({ assert }) => {
    const registry = new StepRegistry()

    const handler = async (_ctx: ScenarioContextInterface) => {}

    registry.register('given', 'I am on the home page', handler)

    const steps = registry.getAll()
    assert.lengthOf(steps, 1)
    assert.equal(steps[0]!.type, 'given')
    assert.equal(steps[0]!.pattern, 'I am on the home page')
  })

  test('registers multiple steps', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('given', 'I am logged in', async () => {})
    registry.register('when', 'I click the button', async () => {})
    registry.register('then', 'I should see a message', async () => {})

    const steps = registry.getAll()
    assert.lengthOf(steps, 3)
  })

  test('registers step with metadata', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('given', 'I am logged in as a {userRole}', async () => {}, {
      feature: 'Authentication',
      description: 'Authenticates a user',
      tags: ['auth', 'critical'],
    })

    const steps = registry.getAll()
    assert.equal(steps[0]!.metadata?.feature, 'Authentication')
    assert.equal(steps[0]!.metadata?.description, 'Authenticates a user')
    assert.deepEqual(steps[0]!.metadata?.tags, ['auth', 'critical'])
  })
})

test.group('StepRegistry - Pattern matching', () => {
  test('finds step by exact text match', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('given', 'I am on the home page', async () => {})

    const match = registry.find('given', 'I am on the home page')

    assert.isNotNull(match)
    assert.equal(match?.definition.pattern, 'I am on the home page')
    assert.deepEqual(match?.params, [])
  })

  test('finds step with {string} parameter', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('when', 'I enter {string}', async () => {})

    const match = registry.find('when', 'I enter "john@example.com"')

    assert.isNotNull(match)
    assert.deepEqual(match?.params, ['john@example.com'])
  })

  test('finds step with multiple parameters', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('given', 'article titled {string} costs {float}', async () => {})

    const match = registry.find('given', 'article titled "Vintage Camera" costs 120.50')

    assert.isNotNull(match)
    assert.deepEqual(match?.params, ['Vintage Camera', 120.5])
  })

  test('returns null when no step matches', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('given', 'I am logged in', async () => {})

    const match = registry.find('given', 'I am not logged in')

    assert.isNull(match)
  })

  test('returns null when step type does not match', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('given', 'I am on the home page', async () => {})

    const match = registry.find('when', 'I am on the home page')

    assert.isNull(match)
  })

  test('finds first matching step when multiple match', ({ assert }) => {
    const registry = new StepRegistry()

    const handler1 = async () => {}
    const handler2 = async () => {}

    registry.register('given', 'I have {int} items', handler1)
    registry.register('given', 'I have {int} items', handler2)

    const match = registry.find('given', 'I have 5 items')

    assert.isNotNull(match)
    assert.equal(match?.definition.handler, handler1)
  })
})

test.group('StepRegistry - Regex patterns', () => {
  test('supports regex pattern', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('given', /^I have (\d+) cucumbers$/, async () => {})

    const match = registry.find('given', 'I have 42 cucumbers')

    assert.isNotNull(match)
    assert.deepEqual(match?.params, ['42'])
  })

  test('regex pattern with named groups', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('when', /^I enter "(?<email>[^"]+)"$/, async () => {})

    const match = registry.find('when', 'I enter "john@example.com"')

    assert.isNotNull(match)
    assert.deepEqual(match?.params, ['john@example.com'])
  })
})

test.group('StepRegistry - Query', () => {
  test('gets all steps', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('given', 'step 1', async () => {})
    registry.register('when', 'step 2', async () => {})
    registry.register('then', 'step 3', async () => {})

    const steps = registry.getAll()

    assert.lengthOf(steps, 3)
  })

  test('filters steps by type', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('given', 'step 1', async () => {})
    registry.register('given', 'step 2', async () => {})
    registry.register('when', 'step 3', async () => {})

    const givenSteps = registry.getAllByType('given')

    assert.lengthOf(givenSteps, 2)
    assert.equal(givenSteps[0]!.type, 'given')
    assert.equal(givenSteps[1]!.type, 'given')
  })

  test('filters steps by feature metadata', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('given', 'auth step', async () => {}, {
      feature: 'Authentication',
    })
    registry.register('when', 'article step', async () => {}, {
      feature: 'Articles',
    })
    registry.register('then', 'another auth step', async () => {}, {
      feature: 'Authentication',
    })

    const authSteps = registry.getAllByFeature('Authentication')

    assert.lengthOf(authSteps, 2)
  })

  test('clears all steps', ({ assert }) => {
    const registry = new StepRegistry()

    registry.register('given', 'step 1', async () => {})
    registry.register('when', 'step 2', async () => {})

    assert.lengthOf(registry.getAll(), 2)

    registry.clear()

    assert.lengthOf(registry.getAll(), 0)
  })
})

test.group('StepRegistry - Singleton', () => {
  test('provides a global singleton instance', async ({ assert }) => {
    const { globalStepRegistry } = await import('../src/core/registry.js')

    assert.isDefined(globalStepRegistry)
    assert.instanceOf(globalStepRegistry, StepRegistry)
  })

  test('singleton is shared across imports', async ({ assert }) => {
    const mod1 = await import('../src/core/registry.js')
    const mod2 = await import('../src/core/registry.js')

    assert.equal(mod1.globalStepRegistry, mod2.globalStepRegistry)
  })
})
