import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'
import expo from 'eslint-config-expo/flat.js'
import reactHooks from 'eslint-plugin-react-hooks'

const DIRECTIVE = /^[\s*]*(eslint|@ts-|prettier-ignore|<reference\s|@vite-ignore)/
const JSDOC_TYPE = /@(type|typedef|param|returns?|satisfies|import|template)\b/
const webFiles = ['apps/web/src/**/*.{ts,tsx}']
const rpcFiles = ['packages/rpc/src/**/*.{ts,tsx}']
const hookFiles = [...webFiles, ...rpcFiles]
const mobileFiles = ['apps/mobile/**/*.{ts,tsx}']
const mobileSettings = (config) => ({ ...config.settings, react: { version: '19' } })

const throughRpc = [
  'error',
  {
    patterns: [
      { group: ['@app/api', 'hono/client'], message: 'API は @app/rpc のフックから呼びます' },
    ],
  },
]

const noComments = {
  meta: {
    type: 'suggestion',
    fixable: 'code',
    messages: { noComments: 'コメントは書かない（必要なら名前や構造で表現する）' },
    schema: [],
  },
  create(context) {
    const { sourceCode, filename } = context
    const text = sourceCode.text
    const isJs = /\.[cm]?js$/.test(filename)

    function removeRange([start, end]) {
      const lineStart = text.lastIndexOf('\n', start - 1) + 1
      const nl = text.indexOf('\n', end)
      const lineEnd = nl === -1 ? text.length : nl
      const ownLine =
        text.slice(lineStart, start).trim() === '' && text.slice(end, lineEnd).trim() === ''
      if (ownLine) return [lineStart, Math.min(lineEnd + 1, text.length)]
      let s = start
      while (s > lineStart && /[ \t]/.test(text[s - 1])) s--
      return [s, end]
    }

    return {
      Program() {
        for (const comment of sourceCode.getAllComments()) {
          if (comment.type === 'Shebang') continue
          if (DIRECTIVE.test(comment.value)) continue
          if (isJs && JSDOC_TYPE.test(comment.value)) continue
          const holder = sourceCode.getNodeByRangeIndex(comment.range[0])
          const target = holder?.type === 'JSXEmptyExpression' ? holder.parent.range : comment.range
          context.report({
            loc: comment.loc,
            messageId: 'noComments',
            fix: (fixer) => fixer.removeRange(removeRange(target)),
          })
        }
      },
    }
  },
}

const TEST_ID_PARTS = {
  'data-testid': [
    'a',
    'button',
    'input',
    'select',
    'textarea',
    'Button',
    'Input',
    'Link',
    'PasswordInput',
    'SubmitButton',
    'Textarea',
  ],
  testID: ['Button', 'Input', 'Pressable', 'Switch', 'TextInput', 'TouchableOpacity'],
}

const testIds = {
  meta: {
    type: 'problem',
    messages: {
      missing: '押す・入力する部品（{{name}}）には、E2E 用の ID（{{attribute}}）を付ける',
    },
    schema: [{ enum: Object.keys(TEST_ID_PARTS) }],
  },
  create(context) {
    const [attribute] = context.options
    const parts = TEST_ID_PARTS[attribute]
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier' || !parts.includes(node.name.name)) return
        const given = node.attributes.some(
          (item) =>
            item.type === 'JSXSpreadAttribute' || [attribute, 'asChild'].includes(item.name.name),
        )
        if (!given)
          context.report({ node, messageId: 'missing', data: { name: node.name.name, attribute } })
      },
    }
  },
}

const onlyModelsTouchDb = { group: ['drizzle-orm'], message: 'DB に触るのは models/ だけです' }

const hooksOf = (files) => [
  { ...reactHooks.configs.flat.recommended, files },
  {
    files,
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      'no-void': ['error', { allowAsStatement: true }],
      '@typescript-eslint/no-floating-promises': [
        'error',
        {
          ignoreVoid: false,
          allowForKnownSafeCalls: [
            { from: 'package', package: '@tanstack/router-core', name: 'UseNavigateResult' },
          ],
        },
      ],
    },
  },
]

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/.tanstack/**',
      '**/.cloudflare/**',
      '**/.expo/**',
      '**/.turbo/**',
      '**/dist/**',
      '**/cdk.out/**',
      '.claude/**',
      'apps/web/src/routeTree.gen.ts',
      'apps/web/src/components/ui/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { local: { rules: { 'no-comments': noComments, 'test-ids': testIds } } },
    rules: {
      'local/no-comments': 'error',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
    },
  },
  ...hooksOf(hookFiles),
  { files: webFiles, rules: { 'no-restricted-imports': throughRpc } },
  { files: webFiles, rules: { 'local/test-ids': ['error', 'data-testid'] } },
  {
    files: rpcFiles,
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@app/api(?!/limits$)',
              allowTypeImports: true,
              message: '@app/api は型でしか読みません（import type で書きます）',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/src/resources/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [onlyModelsTouchDb] }] },
  },
  {
    files: ['apps/api/src/routes/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            onlyModelsTouchDb,
            {
              group: ['**/models/*'],
              message:
                'モデルは c.var.di.get(...) で受け取ります（足すのは apps/api/src/container.ts）',
            },
          ],
        },
      ],
    },
  },
  ...expo.map((config) => ({ ...config, files: mobileFiles, settings: mobileSettings(config) })),
  { files: mobileFiles, rules: { 'no-restricted-imports': throughRpc } },
  { files: mobileFiles, rules: { 'local/test-ids': ['error', 'testID'] } },
  ...hooksOf(mobileFiles),
  {
    files: ['**/*.config.{js,mjs,cjs}', 'tools/**/*.{js,mjs}'],
    languageOptions: {
      globals: {
        module: 'writable',
        require: 'readonly',
        __dirname: 'readonly',
        process: 'readonly',
        console: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  prettier,
)
