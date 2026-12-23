// Dataset shared by the database file fixtures generator and the integration test that
// reopens those fixtures with the current native build (see native/androidTest/README.md).
// Changing it requires regenerating the fixtures with the SQLite version they are named after.

import { sortBy, prop } from 'rambdax'
import naughtyStrings from '../../../__tests__/utils/naughtyStrings'
import { sanitizedRaw } from '../../../RawRecord'
import {
  testSchema,
  taskQuery,
  projectQuery,
  mockTaskRaw,
  mockProjectRaw,
} from '../../__tests__/helpers'

// SQLite compiled into the JSI adapter (native/android-jsi/sqlite), updated by
// scripts/update-sqlite.mjs. The test checks it so it cannot silently run another version.
export const VENDORED_SQLITE_VERSION = '3.54.1'

// Fixtures in native/androidTest/android/app/src/main/assets/fixtures, written by the JSI adapter
export const FIXTURES = [
  { asset: 'fixtures/sqlite-3.46.0-checkpointed', description: 'SQLite 3.46.0, checkpointed' },
  { asset: 'fixtures/sqlite-3.46.0-pending-wal', description: 'SQLite 3.46.0, pending WAL' },
]

// Written by the main integration suite (JSI mode) and reopened after a JS runtime reload
export const RELOAD_TEST_DB_NAME = 'reload-test'

const TASK_COUNT = 500
const PROJECT_COUNT = 50

// Values whose storage is easy to get subtly wrong: sign, fractions, int64 and double limits
const NUMBERS = [
  0,
  1,
  -1,
  3.5,
  -0.000123,
  2 ** 31,
  2 ** 53 - 1,
  -(2 ** 53 - 1),
  1e21,
  123456789.123,
]

export const fixtureLocalStorage = {
  __watermelon_last_pulled_at: '1733500000000',
  'naughty value': naughtyStrings[42],
}

export const fixtureTasks = () =>
  Array.from({ length: TASK_COUNT }, (_, i) =>
    mockTaskRaw({
      id: `task${i}`,
      project_id: `project${i % PROJECT_COUNT}`,
      num1: NUMBERS[i % NUMBERS.length],
      num2: i,
      text1: naughtyStrings[i % naughtyStrings.length],
      text2: i % 3 ? `text ${i}` : null,
      bool1: i % 2 === 0,
      bool2: i % 5 !== 0,
      order: i,
    }),
  )

export const fixtureProjects = () =>
  Array.from({ length: PROJECT_COUNT }, (_, i) =>
    mockProjectRaw({ id: `project${i}`, num1: i, text1: `project ${i}`, bool1: i % 2 === 1 }),
  )

export async function writeFixture(adapter) {
  await adapter.batch([
    ...fixtureTasks().map((raw) => ['create', 'tasks', raw]),
    ...fixtureProjects().map((raw) => ['create', 'projects', raw]),
  ])
  for (const [key, value] of Object.entries(fixtureLocalStorage)) {
    await adapter.setLocal(key, value)
  }
}

const sortedRaws = (raws, table) =>
  sortBy(
    prop('id'),
    raws.map((raw) => sanitizedRaw(raw, testSchema.tables[table])),
  )

// unsafeQueryRaw always returns rows; query() returns bare ids for records the adapter caches.
export async function expectFixture(adapter) {
  expect(sortedRaws(await adapter.unsafeQueryRaw(taskQuery()), 'tasks')).toEqual(
    sortedRaws(fixtureTasks(), 'tasks'),
  )
  expect(sortedRaws(await adapter.unsafeQueryRaw(projectQuery()), 'projects')).toEqual(
    sortedRaws(fixtureProjects(), 'projects'),
  )
  for (const [key, value] of Object.entries(fixtureLocalStorage)) {
    expect(await adapter.getLocal(key)).toBe(value)
  }
}
