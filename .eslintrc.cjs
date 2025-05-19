/** @type {import('eslint').Linter.Config} */
module.exports = {
	root: true,
	parserOptions: {
		EXPERIMENTAL_useProjectService: true,
		ecmaVersion: 'latest',
		sourceType: 'module',
		ecmaFeatures: {
			jsx: true,
		},
	},
	env: {
		browser: true,
		commonjs: true,
		es6: true,
	},
	ignorePatterns: ['!**/.server', '!**/.client', 'prisma/client/**'],
	plugins: ['react-hooks'],
	extends: ['eslint:recommended', 'prettier', 'plugin:react-hooks/recommended'],
	rules: {
		'react/jsx-no-leaked-render': [
			'warn',
			{validStrategies: ['ternary', 'coerce']},
		],
		'react/no-unescaped-entities': 0,
		'react-hooks/rules-of-hooks': 'error',
		'react-hooks/exhaustive-deps': 'warn',
	},

	overrides: [
		{
			files: ['**/*.{js,jsx,ts,tsx}'],
			plugins: ['react', 'jsx-a11y', 'react-hooks'],
			extends: [
				'plugin:react/recommended',
				'plugin:react/jsx-runtime',
				'plugin:jsx-a11y/recommended',
				'prettier',
				'plugin:react-hooks/recommended',
			],
			parserOptions: {
				ecmaFeatures: {
					jsx: true,
				},
			},
			settings: {
				react: {
					version: 'detect',
				},
				formComponents: ['Form'],
				linkComponents: [
					{name: 'Link', linkAttribute: 'to'},
					{name: 'NavLink', linkAttribute: 'to'},
				],
				'import/resolver': {
					typescript: {},
				},
			},
			rules: {
				'jsx-a11y/no-autofocus': 0,
				'import/no-named-as-default': 0,
				'react/prop-types': 0,
				'react-hooks/rules-of-hooks': 'error',
				'react-hooks/exhaustive-deps': 'warn',
			},
		},
		{
			files: ['**/*.{ts,tsx}'],
			plugins: ['@typescript-eslint', 'import', 'react-hooks'],
			parser: '@typescript-eslint/parser',
			parserOptions: {
				project: true,
			},
			settings: {
				'import/internal-regex': '^~/',
				'import/resolver': {
					node: {
						extensions: ['.ts', '.tsx'],
					},
					typescript: {
						alwaysTryTypes: true,
					},
				},
			},
			extends: [
				'plugin:@typescript-eslint/recommended',
				'plugin:import/recommended',
				'plugin:import/typescript',
				'prettier',
				'plugin:react-hooks/recommended',
			],
			rules: {
				'@typescript-eslint/consistent-type-imports': [
					'warn',
					{
						prefer: 'type-imports',
						fixStyle: 'inline-type-imports',
					},
				],
				'@typescript-eslint/no-unused-vars': [
					'warn',
					{
						argsIgnorePattern: '^_',
						varsIgnorePattern: '^_',
					},
				],
				'react/no-unescaped-entities': 0,
				'@typescript-eslint/no-explicit-any': 0,
				'import/no-named-as-default': 0,
				'react/prop-types': 0,
				'import/no-unresolved': [
					'error',
					{
						ignore: ['\\./\\+types'],
					},
				],
				'react-hooks/rules-of-hooks': 'error',
				'react-hooks/exhaustive-deps': 'warn',
			},
		},
		{
			files: ['.eslintrc.cjs'],
			env: {
				node: true,
			},
		},
	],
}
