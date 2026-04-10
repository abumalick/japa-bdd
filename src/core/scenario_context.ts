import type { TestContext } from '@japa/runner/core'
import type { ScenarioContextInterface } from '../types.js'

export class ScenarioContext<T extends TestContext = TestContext>
  implements ScenarioContextInterface<T>
{
  private world = new Map<string, any>()

  constructor(public japaContext: T) {
    return new Proxy(this, {
      get(target, prop, receiver) {
        // First check if prop exists on ScenarioContext itself
        if (prop in target) {
          const value = Reflect.get(target, prop, receiver)
          return typeof value === 'function' ? value.bind(target) : value
        }

        // Then delegate to japaContext
        if (prop in target.japaContext) {
          const value = (target.japaContext as any)[prop]
          return typeof value === 'function' ? value.bind(target.japaContext) : value
        }

        return undefined
      },
    }) as this
  }

  set(key: string, value: any): void {
    this.world.set(key, value)
  }

  get<V = any>(key: string): V | undefined {
    return this.world.get(key)
  }

  has(key: string): boolean {
    return this.world.has(key)
  }

  require<V = any>(key: string): V {
    const value = this.world.get(key)
    if (value === undefined) {
      throw new Error(`Required scenario data not found: ${key}`)
    }
    return value
  }

  clear(): void {
    this.world.clear()
  }
}
