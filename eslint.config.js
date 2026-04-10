import { configApp } from '@adonisjs/eslint-config'

export default [
  { ignores: ['build/**', 'stubs/**'] },
  ...configApp(
    {
      rules: {
        'prettier/prettier': 'off',
      },
    },
    {
      files: ['**/*.ts'],
      languageOptions: {
        parserOptions: {
          projectService: true,
          tsconfigRootDir: import.meta.dirname,
        },
      },
      rules: {
        '@typescript-eslint/no-floating-promises': 'error',
      },
    }
  ),
]
