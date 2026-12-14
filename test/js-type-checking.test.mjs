import { ESLint } from 'eslint'
import { createRequire } from 'module'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, expect, it } from 'vitest'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const { createConfig } = require('../eslint.config.js')
const typeAwareRule = '@typescript-eslint/no-unsafe-return'
const off = 0
const timeoutMs = 30_000

/**
 * Resolves the config ESLint applies to one file path under the given options.
 *
 * @param {string} file - Path, relative to the repo root, that selects the config blocks.
 * @param {object} options - Options passed to createConfig.
 * @returns {Promise<import('eslint').Linter.Config>} The merged config for that file.
 */
async function getConfigFor(file, options) {
	const eslint = new ESLint({ cwd: repoRoot, overrideConfig: createConfig(options), overrideConfigFile: true })

	return eslint.calculateConfigForFile(file)
}

describe('plain JavaScript', () => {
	for (const file of ['config.js', 'scripts/build.js', 'scripts/build.mjs', 'scripts/build.cjs']) {
		for (const options of [{}, { projectService: true }]) {
			it(`lints ${file} without type information (${JSON.stringify(options)})`, { timeout: timeoutMs }, async () => {
				const config = await getConfigFor(file, options)

				expect(config.languageOptions.parserOptions.project).toBe(false)
				expect(config.languageOptions.parserOptions.projectService).toBe(false)
				expect(config.rules[typeAwareRule]).toEqual([off])
			})
		}
	}

	it('keeps type information for TypeScript', { timeout: timeoutMs }, async () => {
		const config = await getConfigFor('src/index.ts', {})

		expect(config.languageOptions.parserOptions.project).toBeTruthy()
		expect(config.rules[typeAwareRule]).not.toEqual([off])
	})
})
