// Writes the database file fixtures used by the "opens database files written by an older
// SQLite" integration test. Run it on a build of the SQLite version to freeze, see README.md.
import React from 'react'
import { AppRegistry, Text } from 'react-native'

import SQLiteAdapter from '../../src/adapters/sqlite'
import DatabaseAdapterCompat from '../../src/adapters/compat'
import * as Q from '../../src/QueryDescription'
import { testSchema, taskQuery } from '../../src/adapters/__tests__/helpers'
import { writeFixture } from '../../src/adapters/sqlite/__tests__/fileCompatibility'

const openJsiAdapter = (dbName) =>
  new DatabaseAdapterCompat(new SQLiteAdapter({ schema: testSchema, dbName, jsi: true }))

async function generate() {
  // Main database file only: everything checkpointed, as after a clean app exit
  const checkpointed = openJsiAdapter('fixture-checkpointed')
  await writeFixture(checkpointed)
  await checkpointed.unsafeExecute({ sqlString: 'pragma wal_checkpoint(TRUNCATE);' })

  // Main file plus pending WAL content, as when the app process is killed
  const pendingWal = openJsiAdapter('fixture-pending-wal')
  await writeFixture(pendingWal)

  const [{ version }] = await pendingWal.unsafeQueryRaw(
    taskQuery(Q.unsafeSqlQuery('select sqlite_version() as version')),
  )
  // eslint-disable-next-line no-console
  console.log(`WATERMELON_FIXTURES_READY sqlite=${version}`)
}

function FixturesGenerator() {
  const [status, setStatus] = React.useState('generating')
  React.useEffect(() => {
    generate().then(
      () => setStatus('done'),
      (error) => {
        // eslint-disable-next-line no-console
        console.error('WATERMELON_FIXTURES_FAILED', error)
        setStatus('failed')
      },
    )
  }, [])
  return <Text style={{ paddingTop: 100 }}>Fixtures: {status}</Text>
}

AppRegistry.registerComponent('watermelonTest', () => FixturesGenerator)
