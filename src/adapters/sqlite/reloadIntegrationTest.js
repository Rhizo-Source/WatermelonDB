import SQLiteAdapter from './index'
import { testSchema } from '../__tests__/helpers'
import DatabaseAdapterCompat from '../compat'
import { RELOAD_TEST_DB_NAME, expectFixture } from './__tests__/fileCompatibility'

// Runs in a new JS runtime, after the instrumented test reloaded the one in which the main suite
// wrote RELOAD_TEST_DB_NAME. JSI is installed again and the old runtime's databases are gone.
const SQLiteAdapterReloadTest = (spec) => {
  const configurations = [
    { name: 'JSI mode', options: { jsi: true }, expectedDispatcherType: 'jsi' },
    { name: 'async mode', options: {}, expectedDispatcherType: 'asynchronous' },
  ]

  spec.describe('SQLiteAdapter after a JS runtime reload', () => {
    configurations.forEach(({ name, options, expectedDispatcherType }) => {
      spec.it(`reopens, reads and writes a file written before the reload (${name})`, async () => {
        const sqliteAdapter = new SQLiteAdapter({
          schema: testSchema,
          dbName: RELOAD_TEST_DB_NAME,
          ...options,
        })
        expect(sqliteAdapter._dispatcherType).toBe(expectedDispatcherType)
        const adapter = new DatabaseAdapterCompat(sqliteAdapter)

        await expectFixture(adapter)
        await adapter.setLocal(`written after reload (${name})`, 'ok')
        expect(await adapter.getLocal(`written after reload (${name})`)).toBe('ok')
      })
    })
  })
}

export default SQLiteAdapterReloadTest
