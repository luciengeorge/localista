/** @type {import('eslint').Linter.Config} */
module.exports = {
	extends: [
		'@remix-run/eslint-config',
		'@remix-run/eslint-config/node',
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
		'react/jsx-no-leaked-render': [
			'warn',
			{validStrategies: ['ternary', 'coerce']},
		],
	},
}
