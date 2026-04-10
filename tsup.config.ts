import { defineConfig } from 'tsup'

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/extractor.ts',
    'src/helpers/browser_debug.ts',
    'src/helpers/doc_generator.ts',
    'src/commands/bdd_steps.ts',
    'src/commands/bdd_scenarios.ts',
  ],
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  splitting: false,
  treeshake: true,
  outDir: 'build',
  external: ['@japa/runner', '@japa/runner/core', '@adonisjs/core', '@adonisjs/core/ace', '@adonisjs/core/types/ace', 'playwright'],
})
