const eslint = require('@eslint/js')
const { defineConfig } = require('eslint/config')
const pluginStylistic = require('@stylistic/eslint-plugin')
const pluginImport = require('eslint-plugin-import-x')
const { createTypeScriptImportResolver } = require('eslint-import-resolver-typescript')
const { default: jsdoc } = require('eslint-plugin-jsdoc') // ESM-only; require(esm) returns the module namespace
const perfectionist = require('eslint-plugin-perfectionist')
const prettier = require('eslint-plugin-prettier')
const tsEslint = require('typescript-eslint')

const { namingConvention, off } = require('./constants.js')
const { rules } = require('./rules.js')
const { buildStructureConfig } = require('./structure.js')
const { getTsConfigFile } = require('./utils.js')

const DEFAULT_IGNORES = ['dist/**', 'test/**']

/**
 * Creates the ESLint flat config. Call with no args for default behavior, or pass options to customize.
 *
 * @param {object} [options] - Optional configuration.
 * @param {readonly string[]} [options.ignores] - Extra ignore patterns (merged with default `['dist/**', 'test/**']`). Pass a full array to replace.
 * @param {boolean} [options.projectService] - If true, use type-checked linting per file from nearest tsconfig (recommended for monorepos). When false/omitted, use a single tsconfig.
 * @param {string} [options.tsconfig] - Path to tsconfig for type-aware linting. Ignored when projectService is true. If omitted, uses getTsConfigFile() (env vars supported).
 * @param {{ appPath?: string, appStructure?: string | string[] | object, workspaces?: string[] } | null} [options.structure] - Optional folder structure enforcement. Requires eslint-plugin-project-structure. Use { workspaces: ['nextjs','aws/infra','shared'], appStructure: 'nextjs', appPath: 'nextjs' } for monorepos.
 * @returns {import('eslint').Linter.Config[]} Flat config array for use with ESLint.
 */
function createConfig(options = {}) {
	const {
		ignores = DEFAULT_IGNORES,
		projectService = false,
		structure: structureOpts = null,
		tsconfig = getTsConfigFile(),
	} = options

	const parserOptions = projectService
		? { projectService: true, sourceType: 'unambiguous' }
		: { project: tsconfig, sourceType: 'unambiguous' }

	let projectStructureBlock = null
	if (structureOpts) {
		try {
			const {
				createFolderStructure,
				projectStructureParser,
				projectStructurePlugin,
			} = require('eslint-plugin-project-structure')
			const folderConfig = buildStructureConfig(structureOpts)
			if (folderConfig) {
				projectStructureBlock = {
					files: ['**'],
					ignores: ['projectStructure.cache.json'],
					languageOptions: { parser: projectStructureParser },
					name: '@creo-team/project-structure',
					plugins: { 'project-structure': projectStructurePlugin },
					rules: {
						'project-structure/folder-structure': ['error', createFolderStructure(folderConfig)],
					},
				}
			}
		} catch {
			throw new Error(
				'@creo-team/eslint-config: structure option requires eslint-plugin-project-structure. Run: npm install eslint-plugin-project-structure --save-dev',
			)
		}
	}

	const configBlocks = [
		{ ignores, name: '@creo-team/ignores' },
		...(projectStructureBlock ? [projectStructureBlock] : []),
		eslint.configs.recommended,
		...tsEslint.configs.recommendedTypeChecked,
		...tsEslint.configs.stylisticTypeChecked,
		...tsEslint.configs.strictTypeChecked,
		perfectionist.configs['recommended-alphabetical'],
		{
			languageOptions: {
				globals: {
					console: 'readonly',
					module: 'readonly',
					process: 'readonly',
					require: 'readonly',
				},
				parser: tsEslint.parser,
				parserOptions,
			},
			name: '@creo-team/rules',
			plugins: {
				'@stylistic': pluginStylistic,
				'import-x': pluginImport,
				jsdoc,
				prettier,
			},
			rules,
			settings: {
				'import-x/resolver-next': [createTypeScriptImportResolver()],
			},
		},

		// After the main rules block, which would otherwise switch the parser project and type-aware rules back on.
		{
			files: ['**/*.{js,jsx,cjs,mjs}'],
			...tsEslint.configs.disableTypeChecked,
			name: '@creo-team/js-without-type-checking',
		},
		{
			files: ['**/*.tsx'],
			name: '@creo-team/tsx-overrides',
			rules: {
				'@typescript-eslint/naming-convention': ['error', ...namingConvention.default],
				'@typescript-eslint/no-unsafe-return': off,
			},
		},
		{
			files: ['constants.js', 'rules.js'],
			name: '@creo-team/config-file-overrides',
			rules: {
				'@typescript-eslint/naming-convention': off,
				'perfectionist/sort-objects': off,
			},
		},
	]

	return defineConfig(...configBlocks)
}

// One assignment: TypeScript 7 emits an invalid .d.ts for `module.exports.x =` after `module.exports =`.
// The ESM named export of createConfig lives in index.mjs.
module.exports = Object.assign(createConfig({ ignores: ['dist/**', 'test/**', 'examples/**'] }), { createConfig })
