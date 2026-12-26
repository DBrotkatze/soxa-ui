import { defineConfig } from 'vitest/config'
import setup from '../../packages/setup/vitest.config.ts'

export default defineConfig({
	resolve: setup.resolve,
	test: { include: ['tools/collection-lifecycle/*.spec.ts'] },
})
