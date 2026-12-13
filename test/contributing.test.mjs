import { readFileSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, expect, it } from 'vitest'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/**
 * Reads a file from the repo root.
 *
 * @param {string} file - Path relative to the repo root.
 * @returns {string} The file's text.
 */
function readRepoFile(file) {
	return readFileSync(path.join(repoRoot, file), 'utf8')
}

const contributing = readRepoFile('CONTRIBUTING.md')

describe('CONTRIBUTING.md release section', () => {
	it('names the secret the Release workflow uses', () => {
		const secret = /secrets\.(\w+)/.exec(readRepoFile('.github/workflows/github-release.yaml'))?.[1]

		expect(secret).toBeDefined()
		expect(contributing).toContain(`**${String(secret)}:**`)
	})

	it('names the release event type that starts Publish', () => {
		const type = /release:\s*\n\s*types: \[(\w+)\]/.exec(readRepoFile('.github/workflows/npm-publish.yaml'))?.[1]

		expect(contributing).toContain(`release: ${String(type)}`)
	})

	it('does not promise a Publish dry run', () => {
		expect(readRepoFile('.github/workflows/npm-publish.yaml')).not.toMatch(/dry-run/)
		expect(contributing).toContain('Publish has no dry run')
	})

	it('lists every published file outside dist/', () => {
		const { files } = JSON.parse(readRepoFile('package.json'))
		const outsideDist = files.filter((/** @type {string} */ file) => !file.startsWith('dist/'))

		for (const file of outsideDist) expect(contributing).toContain(`\`${file}\``)
	})
})
