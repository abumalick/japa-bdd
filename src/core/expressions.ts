export interface ParameterTypeConfig {
  name: string
  regexp: RegExp
  transformer: (value: string) => any
}

export class ParameterType {
  constructor(public config: ParameterTypeConfig) {}

  get name(): string {
    return this.config.name
  }

  get regexp(): RegExp {
    return this.config.regexp
  }

  transform(value: string): any {
    return this.config.transformer(value)
  }
}

export class CucumberExpression {
  private static parameterTypes: Map<string, ParameterType> = new Map()
  private static initialized = false
  private regex: RegExp
  private parameterTypeList: ParameterType[] = []

  constructor(private expression: string) {
    this.ensureBuiltInTypes()
    this.regex = this.buildRegex()
  }

  private ensureBuiltInTypes(): void {
    if (!CucumberExpression.initialized) {
      this.initializeBuiltInTypes()
      CucumberExpression.initialized = true
    }
  }

  private initializeBuiltInTypes(): void {
    const builtIns = [
      new ParameterType({
        name: 'string',
        regexp: /"([^"]*)"/,
        transformer: (value: string) => value,
      }),
      new ParameterType({
        name: 'int',
        regexp: /(-?\d+)/,
        transformer: (value: string) => Number.parseInt(value, 10),
      }),
      new ParameterType({
        name: 'float',
        regexp: /(-?\d*\.?\d+)/,
        transformer: (value: string) => Number.parseFloat(value),
      }),
      new ParameterType({
        name: 'word',
        regexp: /([A-Za-z]+)/,
        transformer: (value: string) => value,
      }),
    ]

    for (const type of builtIns) {
      CucumberExpression.parameterTypes.set(type.name, type)
    }
  }

  private buildRegex(): RegExp {
    let pattern = this.expression

    // Handle optional text: cucumber(s) -> cucumber__OPT_0__
    const optionalTexts: string[] = []
    pattern = pattern.replace(/\(([^)]+)\)/g, (_, text) => {
      optionalTexts.push(text)
      return `__OPT_${optionalTexts.length - 1}__`
    })

    // Handle alternative text: button/link -> __ALT_0__
    const alternativeTexts: string[] = []
    pattern = pattern.replace(/(\w+)\/(\w+)/g, (_, text1, text2) => {
      alternativeTexts.push(`${text1}|${text2}`)
      return `__ALT_${alternativeTexts.length - 1}__`
    })

    // Replace parameter placeholders with regex patterns
    pattern = pattern.replace(/\{(\w+)\}/g, (_, paramName) => {
      const paramType = CucumberExpression.parameterTypes.get(paramName)

      if (!paramType) {
        return `{${paramName}}`
      }

      this.parameterTypeList.push(paramType)
      return `__PARAM_${this.parameterTypeList.length - 1}__`
    })

    // Escape special regex characters
    pattern = pattern.replace(/[.*+?^$|[\]\\]/g, '\\$&')

    // Replace optional text placeholders
    pattern = pattern.replace(/__OPT_(\d+)__/g, (_, index) => {
      return `(?:${optionalTexts[Number.parseInt(index, 10)]})?`
    })

    // Replace alternative text placeholders
    pattern = pattern.replace(/__ALT_(\d+)__/g, (_, index) => {
      return `(?:${alternativeTexts[Number.parseInt(index, 10)]})`
    })

    // Replace parameter placeholders with actual regex patterns
    pattern = pattern.replace(/__PARAM_(\d+)__/g, (_, index) => {
      const paramType = this.parameterTypeList[Number.parseInt(index, 10)]
      if (!paramType) {
        throw new Error(`Parameter type not found at index ${index}`)
      }
      const regexSource = paramType.regexp.source
      const hasCapturingGroup = /\([^?]/.test(regexSource)

      if (hasCapturingGroup) {
        return regexSource
      } else {
        return `(${regexSource})`
      }
    })

    return new RegExp(`^${pattern}$`)
  }

  match(text: string): any[] | null {
    const match = this.regex.exec(text)

    if (!match) {
      return null
    }

    const capturedValues = match.slice(1)
    const transformedValues = capturedValues.map((value, index) => {
      const paramType = this.parameterTypeList[index]
      return paramType ? paramType.transform(value) : value
    })

    return transformedValues
  }

  static defineParameterType(paramType: ParameterType): void {
    this.parameterTypes.set(paramType.name, paramType)
  }

  static resetParameterTypes(): void {
    this.parameterTypes.clear()
    this.initialized = false
    new CucumberExpression('')
  }

  static getParameterTypeNames(): string[] {
    return Array.from(this.parameterTypes.keys())
  }

  static getParameterType(name: string): ParameterType | undefined {
    return this.parameterTypes.get(name)
  }

  getRegex(): RegExp {
    return this.regex
  }
}
