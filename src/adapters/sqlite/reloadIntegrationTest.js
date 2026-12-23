import { TurboModuleRegistry } from 'react-native'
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
    // First test of a fresh runtime: nothing touched the JSI module yet
    spec.it('installs the JSI bindings when the JSI TurboModule is created', async () => {
      expect(global.nativeWatermelonCreateAdapter).toBe(undefined)
      expect(TurboModuleRegistry.get('WMDatabaseJSIBridge')).toBeTruthy()
      expect(typeof global.nativeWatermelonCreateAdapter).toBe('function')
    })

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
