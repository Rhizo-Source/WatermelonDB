import { testSchema } from '../../__tests__/helpers'
import DatabaseAdapterCompat from '../../compat'
import SQLiteAdapter from '../index'
import { writeFixture, expectFixture } from './fileCompatibility'

// Guards the fixture dataset itself: what writeFixture stores, expectFixture must read back
// exactly. The device test then reads fixtures written by an older native SQLite build.
describe('database file fixture dataset', () => {
  it('reads back exactly what it writes', async () => {
    const dbName = `${process.cwd()}/test${Math.random()}.db?mode=memory&cache=shared`
    const adapter = new SQLiteAdapter({ dbName, schema: testSchema })
    await adapter.initializingPromise

    const compat = new DatabaseAdapterCompat(adapter)
    await writeFixture(compat)
    await expectFixture(compat)
  })
})
