import { test } from '@japa/runner'
import { CucumberExpression, ParameterType } from '../src/core/expressions.js'

test.group('CucumberExpression - Built-in parameter types', () => {
  test('matches {string} parameter type', ({ assert }) => {
    const expr = new CucumberExpression('I enter {string}')
    const result = expr.match('I enter "john@example.com"')

    assert.isNotNull(result)
    assert.deepEqual(result, ['john@example.com'])
  })

  test('matches {int} parameter type and converts to number', ({ assert }) => {
    const expr = new CucumberExpression('I have {int} cucumbers')
    const result = expr.match('I have 42 cucumbers')

    assert.isNotNull(result)
    assert.deepEqual(result, [42])
    assert.strictEqual(typeof result![0], 'number')
  })

  test('matches {float} parameter type and converts to number', ({ assert }) => {
    const expr = new CucumberExpression('the price is {float}')
    const result = expr.match('the price is 9.99')

    assert.isNotNull(result)
    assert.deepEqual(result, [9.99])
    assert.strictEqual(typeof result![0], 'number')
  })

  test('matches negative numbers for {int}', ({ assert }) => {
    const expr = new CucumberExpression('temperature is {int} degrees')
    const result = expr.match('temperature is -5 degrees')

    assert.isNotNull(result)
    assert.deepEqual(result, [-5])
  })

  test('matches negative floats for {float}', ({ assert }) => {
    const expr = new CucumberExpression('balance is {float}')
    const result = expr.match('balance is -123.45')

    assert.isNotNull(result)
    assert.deepEqual(result, [-123.45])
  })

  test('matches {word} parameter type', ({ assert }) => {
    const expr = new CucumberExpression('I am a {word}')
    const result = expr.match('I am a buyer')

    assert.isNotNull(result)
    assert.deepEqual(result, ['buyer'])
  })

  test('matches multiple parameters', ({ assert }) => {
    const expr = new CucumberExpression('article titled {string} costs {float}')
    const result = expr.match('article titled "Vintage Camera" costs 120.50')

    assert.isNotNull(result)
    assert.deepEqual(result, ['Vintage Camera', 120.5])
  })

  test('returns null when text does not match pattern', ({ assert }) => {
    const expr = new CucumberExpression('I have {int} cucumbers')
    const result = expr.match('I have many cucumbers')

    assert.isNull(result)
  })

  test('matches text without parameters', ({ assert }) => {
    const expr = new CucumberExpression('I am on the home page')
    const result = expr.match('I am on the home page')

    assert.isNotNull(result)
    assert.deepEqual(result, [])
  })
})

test.group('CucumberExpression - Optional text', () => {
  test('matches optional text with parentheses', ({ assert }) => {
    const expr = new CucumberExpression('I have 5 cucumber(s)')

    const singular = expr.match('I have 5 cucumber')
    const plural = expr.match('I have 5 cucumbers')

    assert.isNotNull(singular)
    assert.isNotNull(plural)
  })
})

test.group('CucumberExpression - Alternative text', () => {
  test('matches alternative text with slash', ({ assert }) => {
    const expr = new CucumberExpression('I click the button/link')

    const button = expr.match('I click the button')
    const link = expr.match('I click the link')
    const invalid = expr.match('I click the checkbox')

    assert.isNotNull(button)
    assert.isNotNull(link)
    assert.isNull(invalid)
  })
})

test.group('CucumberExpression - Custom parameter types', () => {
  test('registers and uses custom parameter type', ({ assert }) => {
    const userRole = new ParameterType({
      name: 'userRole',
      regexp: /buyer|seller/,
      transformer: (value: string) => value,
    })

    CucumberExpression.defineParameterType(userRole)

    const expr = new CucumberExpression('I am logged in as a {userRole}')
    const result = expr.match('I am logged in as a buyer')

    assert.isNotNull(result)
    assert.deepEqual(result, ['buyer'])
  })

  test('custom parameter type with transformer', ({ assert }) => {
    const category = new ParameterType({
      name: 'category',
      regexp: /[A-Z][a-z]+/,
      transformer: (value: string) => value.toLowerCase(),
    })

    CucumberExpression.defineParameterType(category)

    const expr = new CucumberExpression('I select {category}')
    const result = expr.match('I select Electronics')

    assert.isNotNull(result)
    assert.deepEqual(result, ['electronics'])
  })

  test('custom parameter overrides built-in type', ({ assert }) => {
    const customString = new ParameterType({
      name: 'string',
      regexp: /"([^"]*)"/,
      transformer: (value: string) => `custom_${value}`,
    })

    CucumberExpression.defineParameterType(customString)

    const expr = new CucumberExpression('I enter {string}')
    const result = expr.match('I enter "test"')

    assert.isNotNull(result)
    assert.deepEqual(result, ['custom_test'])

    CucumberExpression.resetParameterTypes()
  })
})

test.group('CucumberExpression - Edge cases', () => {
  test('handles empty string', ({ assert }) => {
    const expr = new CucumberExpression('')
    const result = expr.match('')

    assert.isNotNull(result)
    assert.deepEqual(result, [])
  })

  test('handles special regex characters in text', ({ assert }) => {
    const expr = new CucumberExpression('I see the price is $99.99')
    const result = expr.match('I see the price is $99.99')

    assert.isNotNull(result)
    assert.deepEqual(result, [])
  })

  test('handles multiple spaces in pattern', ({ assert }) => {
    const expr = new CucumberExpression('I   have   multiple   spaces')
    const result = expr.match('I   have   multiple   spaces')

    assert.isNotNull(result)
  })
})

test.group('CucumberExpression - Parameter Type Registry', () => {
  test('resets parameter types to built-ins only', ({ assert }) => {
    const custom = new ParameterType({
      name: 'custom',
      regexp: /test/,
      transformer: (v) => v,
    })

    CucumberExpression.defineParameterType(custom)
    CucumberExpression.resetParameterTypes()

    const expr = new CucumberExpression('I have {custom}')
    const result = expr.match('I have test')

    assert.isNull(result)
  })

  test('lists all registered parameter types', ({ assert }) => {
    CucumberExpression.resetParameterTypes()

    const types = CucumberExpression.getParameterTypeNames()

    assert.include(types, 'string')
    assert.include(types, 'int')
    assert.include(types, 'float')
    assert.include(types, 'word')
  })
})
