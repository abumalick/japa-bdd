import { test } from '@japa/runner'
import { ScenarioContext } from '../src/core/scenario_context.js'
import type { TestContext } from '@japa/runner/core'

test.group('ScenarioContext - Basic operations', () => {
  test('stores and retrieves data from world', ({ assert }) => {
    const mockJapaContext = {} as TestContext
    const ctx = new ScenarioContext(mockJapaContext)

    ctx.set('user', { id: 1, name: 'John' })
    const user = ctx.get('user')

    assert.deepEqual(user, { id: 1, name: 'John' })
  })

  test('returns undefined for non-existent key', ({ assert }) => {
    const mockJapaContext = {} as TestContext
    const ctx = new ScenarioContext(mockJapaContext)

    const value = ctx.get('nonExistent')

    assert.isUndefined(value)
  })

  test('checks if key exists in world', ({ assert }) => {
    const mockJapaContext = {} as TestContext
    const ctx = new ScenarioContext(mockJapaContext)

    ctx.set('article', { id: 1 })

    assert.isTrue(ctx.has('article'))
    assert.isFalse(ctx.has('nonExistent'))
  })

  test('requires existing key', ({ assert }) => {
    const mockJapaContext = {} as TestContext
    const ctx = new ScenarioContext(mockJapaContext)

    ctx.set('order', { id: 42 })
    const order = ctx.require('order')

    assert.deepEqual(order, { id: 42 })
  })

  test('throws error when requiring non-existent key', ({ assert }) => {
    const mockJapaContext = {} as TestContext
    const ctx = new ScenarioContext(mockJapaContext)

    assert.throws(() => ctx.require('missingKey'), 'Required scenario data not found: missingKey')
  })

  test('clears all data from world', ({ assert }) => {
    const mockJapaContext = {} as TestContext
    const ctx = new ScenarioContext(mockJapaContext)

    ctx.set('key1', 'value1')
    ctx.set('key2', 'value2')

    assert.isTrue(ctx.has('key1'))
    assert.isTrue(ctx.has('key2'))

    ctx.clear()

    assert.isFalse(ctx.has('key1'))
    assert.isFalse(ctx.has('key2'))
  })
})

test.group('ScenarioContext - Type safety', () => {
  test('supports typed get with generic', ({ assert }) => {
    const mockJapaContext = {} as TestContext
    const ctx = new ScenarioContext(mockJapaContext)

    interface User {
      id: number
      email: string
    }

    ctx.set('user', { id: 1, email: 'test@example.com' })
    const user = ctx.get<User>('user')

    assert.equal(user?.id, 1)
    assert.equal(user?.email, 'test@example.com')
  })

  test('supports typed require with generic', ({ assert }) => {
    const mockJapaContext = {} as TestContext
    const ctx = new ScenarioContext(mockJapaContext)

    interface Article {
      title: string
      price: number
    }

    ctx.set('article', { title: 'Camera', price: 120.0 })
    const article = ctx.require<Article>('article')

    assert.equal(article.title, 'Camera')
    assert.equal(article.price, 120.0)
  })
})

test.group('ScenarioContext - Data isolation', () => {
  test('each instance has isolated world', ({ assert }) => {
    const mockJapaContext1 = {} as TestContext
    const mockJapaContext2 = {} as TestContext

    const ctx1 = new ScenarioContext(mockJapaContext1)
    const ctx2 = new ScenarioContext(mockJapaContext2)

    ctx1.set('user', 'User 1')
    ctx2.set('user', 'User 2')

    assert.equal(ctx1.get('user'), 'User 1')
    assert.equal(ctx2.get('user'), 'User 2')
  })

  test('overwriting value updates it', ({ assert }) => {
    const mockJapaContext = {} as TestContext
    const ctx = new ScenarioContext(mockJapaContext)

    ctx.set('counter', 1)
    assert.equal(ctx.get('counter'), 1)

    ctx.set('counter', 2)
    assert.equal(ctx.get('counter'), 2)
  })
})

test.group('ScenarioContext - Complex data types', () => {
  test('stores arrays', ({ assert }) => {
    const mockJapaContext = {} as TestContext
    const ctx = new ScenarioContext(mockJapaContext)

    const items = [1, 2, 3, 4, 5]
    ctx.set('items', items)

    const retrieved = ctx.get<number[]>('items')
    assert.deepEqual(retrieved, [1, 2, 3, 4, 5])
  })

  test('stores nested objects', ({ assert }) => {
    const mockJapaContext = {} as TestContext
    const ctx = new ScenarioContext(mockJapaContext)

    const data = {
      user: {
        profile: {
          name: 'John',
          address: {
            city: 'Riyadh',
          },
        },
      },
    }

    ctx.set('userData', data)
    const retrieved = ctx.get('userData')

    assert.deepEqual(retrieved, data)
  })

  test('stores functions', ({ assert }) => {
    const mockJapaContext = {} as TestContext
    const ctx = new ScenarioContext(mockJapaContext)

    const fn = (x: number) => x * 2
    ctx.set('doubler', fn)

    const retrieved = ctx.get<typeof fn>('doubler')
    assert.equal(retrieved?.(5), 10)
  })
})

test.group('ScenarioContext - Japa context access', () => {
  test('provides access to wrapped Japa context', ({ assert }) => {
    const mockJapaContext = { testValue: 'from japa' } as TestContext & { testValue: string }
    const ctx = new ScenarioContext(mockJapaContext)

    assert.equal((ctx.japaContext as any).testValue, 'from japa')
  })
})

test.group('ScenarioContext - Proxy delegation', () => {
  test('delegates method calls to japaContext', ({ assert }) => {
    const mockJapaContext = {
      customMethod: () => 'custom result',
    } as unknown as TestContext

    const ctx = new ScenarioContext(mockJapaContext)

    assert.equal((ctx as any).customMethod(), 'custom result')
  })

  test('delegates property access to japaContext', ({ assert }) => {
    const mockJapaContext = {
      customProperty: 'test value',
    } as unknown as TestContext

    const ctx = new ScenarioContext(mockJapaContext)

    assert.equal((ctx as any).customProperty, 'test value')
  })

  test('ScenarioContext methods take priority over japaContext', ({ assert }) => {
    const mockJapaContext = {
      set: () => 'from japa', // This should be shadowed
    } as unknown as TestContext

    const ctx = new ScenarioContext(mockJapaContext)

    ctx.set('key', 'value')
    assert.equal(ctx.get('key'), 'value')
  })
})
