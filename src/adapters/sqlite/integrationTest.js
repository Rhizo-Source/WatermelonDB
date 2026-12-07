import { Platform, NativeModules } from 'react-native'
import SQLiteAdapter from './index'
import { testSchema, taskQuery } from '../__tests__/helpers'
import commonTests from '../__tests__/commonTests'
import { invariant } from '../../utils/common'
import DatabaseAdapterCompat from '../compat'
import * as Q from '../../QueryDescription'
import { appSchema, tableSchema } from '../../Schema'
import { schemaMigrations, addColumns } from '../../Schema/migrations'
import {
  FIXTURES,
  VENDORED_SQLITE_VERSION,
  RELOAD_TEST_DB_NAME,
  writeFixture,
  expectFixture,
} from './__tests__/fileCompatibility'

const newTaskColumn = { name: 'added_by_update', type: 'string', isOptional: true }
const updatedSchema = appSchema({
  version: 2,
  tables: Object.values(testSchema.tables).map((table) =>
    tableSchema({
      name: table.name,
      columns: table.name === 'tasks' ? [...table.columnArray, newTaskColumn] : table.columnArray,
    }),
  ),
})
const updateMigrations = schemaMigrations({
  migrations: [{ toVersion: 2, steps: [addColumns({ table: 'tasks', columns: [newTaskColumn] })] }],
})

const SQLiteAdapterTest = (spec) => {
  const configurations = [
    Platform.OS !== 'windows'
      ? {
          name: 'SQLiteAdapter (async mode)',
          options: {},
          expectedDispatcherType: 'asynchronous',
        }
      : null,
    { name: 'SQLiteAdapter (JSI mode)', options: { jsi: true }, expectedDispatcherType: 'jsi' },
  ].filter(Boolean)

  if (Platform.OS === 'android' && NativeModules.TestFixtures) {
    spec.describe('Native modules', () => {
      spec.it('generates record ids from the native random generator', async () => {
        const { randomIdSource } = require('../../utils/common/randomId/randomId.native')
        expect(randomIdSource).toBe('native_v1')

        const bytes = require('../../specs/NativeWMDatabaseBridge').default.getRandomBytes(256)
        expect(bytes.length).toBe(256)
        expect(bytes.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255)).toBe(true)

        const randomId = require('../../utils/common/randomId').default
        const ids = new Set(Array.from({ length: 1000 }, () => randomId()))
        expect(ids.size).toBe(1000)
        ids.forEach((id) => expect(id).toMatch(/^[0-9a-zA-Z]{16}$/))
      })
      ;['WMDatabaseBridge', 'WMDatabaseJSIBridge'].forEach((moduleName) => {
        spec.it(`${moduleName} is a TurboModule`, async () => {
          expect(NativeModules.TestFixtures.nativeModuleKind(moduleName)).toBe('turbo')
        })
      })
    })
  }

  configurations.forEach(({ name: configurationName, options, expectedDispatcherType }) => {
    spec.describe(configurationName, () => {
      spec.it('configures adapter correctly', () => {
        const adapter = new SQLiteAdapter({ schema: testSchema, ...options })
        expect(adapter._dispatcherType).toBe(expectedDispatcherType)
      })

      const testCases = commonTests()
      const onlyTestCases = testCases.filter(([, , isOnly]) => isOnly)
      const testCasesToRun = onlyTestCases.length ? onlyTestCases : testCases

      testCasesToRun.forEach((testCase) => {
        const [name, test] = testCase
        spec.it(name, async () => {
          const dbName = `file:testdb${Math.random()}?mode=memory&cache=shared`
          const adapter = new SQLiteAdapter({ schema: testSchema, dbName, ...options })
          invariant(
            adapter._dispatcherType === expectedDispatcherType,
            `Expected adapter to be ${expectedDispatcherType}`,
          )
          await test(
            new DatabaseAdapterCompat(adapter),
            SQLiteAdapter,
            { dbName, ...options },
            Platform.OS,
          )
        })
      })

      // Devices in the field hold files written by the SQLite of an older build: they must open,
      // read exactly the same, and migrate (see native/androidTest/README.md).
      if (Platform.OS === 'android' && NativeModules.TestFixtures) {
        FIXTURES.forEach(({ asset, description }) => {
          spec.it(`opens and migrates a database file written by ${description}`, async () => {
            const dbName = `fixture${Math.random()}`
            await NativeModules.TestFixtures.installDatabase(asset, dbName)

            const adapter = new DatabaseAdapterCompat(
              new SQLiteAdapter({ schema: testSchema, dbName, ...options }),
            )
            if (expectedDispatcherType === 'jsi') {
              const [{ version }] = await adapter.unsafeQueryRaw(
                taskQuery(Q.unsafeSqlQuery('select sqlite_version() as version')),
              )
              expect(version).toBe(VENDORED_SQLITE_VERSION)
            }
            await expectFixture(adapter)

            const updated = await adapter.testClone({
              schema: updatedSchema,
              migrations: updateMigrations,
            })
            expect(await updated.count(taskQuery(Q.where('added_by_update', null)))).toBe(500)
            await expectFixture(updated)
          })
        })
      }

      if (expectedDispatcherType === 'jsi') {
        // Left open on purpose, like a running app: the instrumented test then reloads the JS
        // runtime and reloadIntegrationTest.js reopens the file.
        spec.it('writes the database file reopened after a runtime reload', async () => {
          const adapter = new DatabaseAdapterCompat(
            new SQLiteAdapter({ schema: testSchema, dbName: RELOAD_TEST_DB_NAME, ...options }),
          )
          await adapter.unsafeResetDatabase()
          await writeFixture(adapter)
          await expectFixture(adapter)
        })
      }

      if (onlyTestCases.length) {
        spec.it('BROKEN SETUP', async () => {
          throw new Error('Do not commit tests with it.only')
        })
      }
    })
  })
}

export default SQLiteAdapterTest
