import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import { reactRefresh } from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const restrictImports = (files, group, message) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns: [{ group, message }] }] },
})

export default defineConfig(
  globalIgnores(['dist', 'coverage']),
  {
    files: ['**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: { globals: globals.browser },
  },
  // Tests may combine layers, such as running the engine against the seed data
  {
    ...restrictImports(
      ['src/domain/**/*.{ts,tsx}'],
      [
        'react',
        'react-*',
        'dexie',
        '**/ai/**',
        '**/data/**',
        '**/features/**',
        '**/storage/**',
        '**/ui/**',
      ],
      'src/domain is pure TypeScript: pass data in instead of importing it.',
    ),
    ignores: ['**/*.test.{ts,tsx}'],
  },
  restrictImports(
    ['src/ai/**/*.{ts,tsx}'],
    ['dexie', '**/storage/**'],
    'AI code only proposes changes. The app validates and applies approved ones.',
  ),
  prettier,
)
