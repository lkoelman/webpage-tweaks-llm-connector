module.exports = {
  env: {
    browser: true,
    es6: true,
    webextensions: true,
    node: true
  },
  extends: ['eslint:recommended'],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module'
  },
  plugins: ['@typescript-eslint'],
  globals: {
    chrome: 'readonly'
  },
  rules: {
    'no-console': 'warn',
    'no-unused-vars': 'off',
    '@typescript-eslint/no-unused-vars': 'warn',
    'prefer-const': 'error',
    'no-var': 'error',
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off'
  },
  overrides: [
    {
      files: ['src/background/**/*.ts'],
      env: {
        serviceworker: true
      }
    },
    {
      files: ['src/content/**/*.ts'],
      env: {
        browser: true
      }
    },
    {
      files: ['src/popup/**/*.ts'],
      env: {
        browser: true
      }
    }
  ]
};
