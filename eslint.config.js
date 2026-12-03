// ESLint flat config for the whole monorepo (same rule set as SEM Lab). Workspaces run
// `eslint .` from their own directory and find this file by walking up.
//
// Version notes:
// - TypeScript is pinned to 6.0.x because typescript-eslint 8 declares `typescript <6.1.0`.
// - eslint-plugin-jsx-a11y 6.10.2 declares `eslint ^9` at most. The root package.json carries a
//   scoped `overrides` entry for that one peer range.
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    '**/node_modules/',
    '**/dist/',
    '**/coverage/',
    '**/playwright-report/',
    '**/test-results/',
    'docs/',
  ]),

  {
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
    },
  },

  js.configs.recommended,

  // TypeScript everywhere, with type information.
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
    },
  },

  // Rules that apply to every source language.
  {
    files: ['**/*.{js,mjs,cjs,ts,tsx,mts,cts}'],
    rules: {
      eqeqeq: ['error', 'always'],
      // Imported map text (OWM, JSON) is data, never evaluated.
      'no-eval': 'error',
      'no-new-func': 'error',
      // Map contents stay in the browser: no console.log in application code.
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },

  // Browser application.
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
    languageOptions: {
      globals: globals.browser,
    },
  },

  // Tests and test fixtures.
  {
    files: [
      '**/*.test.{ts,tsx}',
      '**/src/tests/**/*.{ts,tsx}',
      'packages/*/tests/**/*.ts',
      '**/e2e/**/*.ts',
    ],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/unbound-method': 'off',
    },
  },

  // Node-side tooling: config files and maintenance scripts.
  {
    files: ['**/*.config.{js,mjs,ts,mts}', '**/scripts/**/*.{js,mjs,ts}'],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      'no-console': 'off',
    },
  },
);
