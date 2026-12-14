import { readFileSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, expect, it } from 'vitest'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const packageJson = JSON.parse(readFileSync(path.join(repoRoot, 'package.json'), 'utf8'))

describe('publishing', () => {
	it('runs the full test suite, lint included, before npm publish', () => {
		const steps = packageJson.scripts.prepublishOnly.split('&&').map((step) => step.trim())

		expect(steps).toContain('npm test')
		expect(packageJson.scripts.test).toContain('npm run lint')
	})
})
