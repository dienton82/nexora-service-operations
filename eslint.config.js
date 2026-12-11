import eslint from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

const forbiddenImports = {
  domain: ['application', 'infrastructure', 'presentation'],
  application: ['infrastructure', 'presentation'],
  infrastructure: ['presentation'],
  presentation: ['infrastructure'],
  shared: ['domain', 'application', 'infrastructure', 'presentation'],
}

export default tseslint.config(
  { ignores: ['dist/**', 'coverage/**'] },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  ...Object.entries(forbiddenImports).map(([layer, forbidden]) => ({
    files: ['src/' + layer + '/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: forbidden.map((name) => '**/' + name + '/**') }],
    },
  })),
)
