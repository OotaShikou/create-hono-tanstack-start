import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'

const DIRECTIVE = /^[\s*]*(eslint|@ts-|prettier-ignore|<reference\s|@vite-ignore)/
const JSDOC_TYPE = /@(type|typedef|param|returns?|satisfies|import|template)\b/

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

export default tseslint.config(
  { ignores: ['**/node_modules/**', 'template/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { local: { rules: { 'no-comments': noComments } } },
    rules: {
      'local/no-comments': 'error',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: {
      globals: {
        module: 'writable',
        console: 'readonly',
        process: 'readonly',
        fetch: 'readonly',
        Buffer: 'readonly',
        URL: 'readonly',
        AbortSignal: 'readonly',
      },
    },
  },
  prettier,
)
