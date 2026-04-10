import { readdir, readFile } from 'node:fs/promises'
import { join, basename } from 'node:path'
import { globalStepRegistry } from './core/registry.js'
import type { StepType, ScenarioInfo, StepUsage } from './types.js'

export function exportStepsList(): string {
  const steps = globalStepRegistry.getAll()
  const lines: string[] = []

  const features = new Map<string, { given: string[]; when: string[]; then: string[] }>()

  for (const step of steps) {
    const feature = step.metadata?.feature || 'General'
    const pattern = typeof step.pattern === 'string' ? step.pattern : step.pattern.toString()

    if (!features.has(feature)) {
      features.set(feature, { given: [], when: [], then: [] })
    }

    const group = features.get(feature)!
    group[step.type].push(pattern)
  }

  const sortedFeatures = Array.from(features.keys()).sort()

  for (const feature of sortedFeatures) {
    const group = features.get(feature)!

    lines.push(`# ${feature}`)

    for (const pattern of group.given.sort()) {
      lines.push(`Given('${pattern}')`)
    }
    for (const pattern of group.when.sort()) {
      lines.push(`When('${pattern}')`)
    }
    for (const pattern of group.then.sort()) {
      lines.push(`Then('${pattern}')`)
    }

    lines.push('')
  }

  return lines.join('\n').trim()
}

async function findSpecFiles(dir: string, baseDir: string = dir): Promise<string[]> {
  const specFiles: string[] = []

  try {
    const entries = await readdir(dir, { withFileTypes: true })

    for (const entry of entries) {
      const fullPath = join(dir, entry.name)
      if (entry.isDirectory()) {
        const subFiles = await findSpecFiles(fullPath, baseDir)
        specFiles.push(...subFiles)
      } else if (entry.name.endsWith('.spec.ts')) {
        specFiles.push(fullPath.slice(baseDir.length + 1))
      }
    }
  } catch {
    // Directory doesn't exist or can't be read
  }

  return specFiles
}

export async function extractScenarios(scenariosDir: string): Promise<ScenarioInfo[]> {
  const scenarios: ScenarioInfo[] = []

  const specFiles = await findSpecFiles(scenariosDir)

  for (const file of specFiles) {
    const content = await readFile(join(scenariosDir, file), 'utf-8')
    const fileScenarios = parseScenarios(content, file)
    scenarios.push(...fileScenarios)
  }

  return scenarios
}

function parseScenarios(content: string, filename: string): ScenarioInfo[] {
  const scenarios: ScenarioInfo[] = []

  const scenarioRegex = /Scenario\(['"]([^'"]+)['"]\)([\s\S]*?)(?=Scenario\(|$)/g

  let match
  while ((match = scenarioRegex.exec(content)) !== null) {
    const name = match[1]!
    const body = match[2]!

    const stepRegex = /\.(Given|When|Then|And)\((['"])((?:[^\\]|\\.)*?)\2\)/g
    const steps: string[] = []

    let stepMatch
    while ((stepMatch = stepRegex.exec(body)) !== null) {
      const stepType = stepMatch[1]!
      const stepText = stepMatch[3]!
      steps.push(`${stepType}('${stepText}')`)
    }

    scenarios.push({
      name,
      file: filename,
      steps,
    })
  }

  return scenarios
}

function getFeatureName(filePath: string): string {
  const parts = filePath.split('/')
  return parts.length > 1 ? parts[0]! : basename(filePath, '.spec.ts')
}

export async function exportScenariosList(
  scenariosDir: string,
  featureFilter?: string
): Promise<string> {
  const scenarios = await extractScenarios(scenariosDir)
  const lines: string[] = []

  const byFeature = new Map<string, ScenarioInfo[]>()
  for (const scenario of scenarios) {
    const feature = getFeatureName(scenario.file)
    if (!byFeature.has(feature)) {
      byFeature.set(feature, [])
    }
    byFeature.get(feature)!.push(scenario)
  }

  let sortedFeatures = Array.from(byFeature.keys()).sort()

  if (featureFilter) {
    const filterLower = featureFilter.toLowerCase()
    sortedFeatures = sortedFeatures.filter((f) => f.toLowerCase().includes(filterLower))
  }

  if (sortedFeatures.length === 0) {
    return featureFilter ? `No features matching "${featureFilter}" found.` : 'No scenarios found.'
  }

  for (const feature of sortedFeatures) {
    const featureScenarios = byFeature.get(feature)!

    lines.push(`# ${feature}`)

    for (const scenario of featureScenarios) {
      lines.push(`Scenario('${scenario.name}')`)
      for (const step of scenario.steps) {
        lines.push(`  .${step}`)
      }
      lines.push('')
    }
  }

  return lines.join('\n').trim()
}

export async function findUnusedSteps(scenariosDir: string): Promise<StepUsage[]> {
  const scenarios = await extractScenarios(scenariosDir)
  const allSteps = globalStepRegistry.getAll()

  const usedStepTexts: Array<{ type: StepType; text: string }> = []
  for (const scenario of scenarios) {
    let lastType: StepType = 'given'
    for (const step of scenario.steps) {
      const match = step.match(/^(Given|When|Then|And)\(['"](.+)['"]\)$/)
      if (match) {
        const keyword = match[1]!.toLowerCase()
        const text = match[2]!
        const type: StepType = keyword === 'and' ? lastType : (keyword as StepType)
        usedStepTexts.push({ type, text })
        if (keyword !== 'and') {
          lastType = type as StepType
        }
      }
    }
  }

  const unusedSteps: StepUsage[] = []
  for (const step of allSteps) {
    const pattern = typeof step.pattern === 'string' ? step.pattern : step.pattern.toString()
    const feature = step.metadata?.feature || 'General'

    const isUsed = usedStepTexts.some(
      (used) =>
        used.type === step.type &&
        globalStepRegistry.find(used.type, used.text)?.definition === step
    )

    if (!isUsed) {
      unusedSteps.push({ pattern, type: step.type, feature })
    }
  }

  return unusedSteps
}

export async function exportUnusedStepsList(scenariosDir: string): Promise<string> {
  const unusedSteps = await findUnusedSteps(scenariosDir)

  if (unusedSteps.length === 0) {
    return 'All step definitions are used in scenarios.'
  }

  const lines: string[] = [`Found ${unusedSteps.length} unused step(s):`, '']

  const byFeature = new Map<string, StepUsage[]>()
  for (const step of unusedSteps) {
    if (!byFeature.has(step.feature)) {
      byFeature.set(step.feature, [])
    }
    byFeature.get(step.feature)!.push(step)
  }

  const sortedFeatures = Array.from(byFeature.keys()).sort()

  for (const feature of sortedFeatures) {
    const steps = byFeature.get(feature)!
    lines.push(`# ${feature}`)

    for (const step of steps.sort((a, b) => a.pattern.localeCompare(b.pattern))) {
      const keyword = step.type.charAt(0).toUpperCase() + step.type.slice(1)
      lines.push(`${keyword}('${step.pattern}')`)
    }
    lines.push('')
  }

  return lines.join('\n').trim()
}

export async function autoloadSteps(stepsDir: string): Promise<void> {
  const files = await findStepFiles(stepsDir)
  for (const file of files) {
    await import(file)
  }
}

async function findStepFiles(dir: string): Promise<string[]> {
  const stepFiles: string[] = []

  try {
    const entries = await readdir(dir, { withFileTypes: true })

    for (const entry of entries) {
      const fullPath = join(dir, entry.name)
      if (entry.isDirectory()) {
        const subFiles = await findStepFiles(fullPath)
        stepFiles.push(...subFiles)
      } else if (entry.name.endsWith('.steps.ts') || entry.name.endsWith('.steps.js')) {
        stepFiles.push(fullPath)
      }
    }
  } catch {
    // Directory doesn't exist or can't be read
  }

  return stepFiles
}
