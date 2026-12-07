#!/usr/bin/env node
// Replaces the SQLite amalgamation vendored for the Android JSI adapter.
//
// Usage: node scripts/update-sqlite.mjs <version> <sha3-256>
//   e.g. node scripts/update-sqlite.mjs 3.54.1 92281c86e2957f9b9305890f9ac04204caa7b677cc868dc326d942689df28e30
// Take the year and the SHA3-256 hash from https://www.sqlite.org/download.html
// (the line "PRODUCT,<version>,<year>/sqlite-amalgamation-<id>.zip,<size>,<sha3>").
// Then run the native integration tests: yarn test:android

import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const [version, expectedHash] = process.argv.slice(2)
if (!/^\d+\.\d+\.\d+$/.test(version ?? '') || !/^[0-9a-f]{64}$/.test(expectedHash ?? '')) {
  console.error('Usage: node scripts/update-sqlite.mjs <version> <sha3-256>')
  process.exit(1)
}

// 3.54.1 -> 3540100, the amalgamation file naming scheme
const [major, minor, patch] = version.split('.').map(Number)
const versionId = `${major}${String(minor).padStart(2, '0')}${String(patch).padStart(2, '0')}00`

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const targetDir = path.join(repoRoot, 'native/android-jsi/sqlite')
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sqlite-update-'))
const zipPath = path.join(workDir, 'sqlite.zip')

const downloadPage = execFileSync('curl', ['-fsSL', 'https://www.sqlite.org/download.html'], {
  encoding: 'utf8',
})
const listing = downloadPage.match(
  new RegExp(
    `PRODUCT,${version.replace(/\./g, '\\.')},(\\d{4})/sqlite-amalgamation-${versionId}\\.zip`,
  ),
)
if (!listing) {
  console.error(`SQLite ${version} is not on https://www.sqlite.org/download.html`)
  process.exit(1)
}
const url = `https://www.sqlite.org/${listing[1]}/sqlite-amalgamation-${versionId}.zip`

execFileSync('curl', ['-fsSL', url, '-o', zipPath], { stdio: 'inherit' })
const actualHash = crypto.createHash('sha3-256').update(fs.readFileSync(zipPath)).digest('hex')
if (actualHash !== expectedHash) {
  console.error(
    `SHA3-256 mismatch for ${url}\n  expected ${expectedHash}\n  actual   ${actualHash}`,
  )
  process.exit(1)
}

execFileSync('unzip', ['-q', zipPath, '-d', workDir])
const sourceDir = path.join(workDir, `sqlite-amalgamation-${versionId}`)
// shell.c is the command-line shell, not part of the library
for (const file of ['sqlite3.c', 'sqlite3.h', 'sqlite3ext.h']) {
  fs.copyFileSync(path.join(sourceDir, file), path.join(targetDir, file))
}
// Not named VERSION: this folder is on the C/C++ include path, and on case-insensitive file
// systems that file would shadow libc++'s <version> header.
fs.writeFileSync(
  path.join(targetDir, 'SQLITE_SOURCE.txt'),
  `${version}\n${url}\nsha3-256 ${expectedHash}\n`,
)
fs.rmSync(workDir, { recursive: true, force: true })

const fixtureModule = path.join(repoRoot, 'src/adapters/sqlite/__tests__/fileCompatibility.js')
const fixtureSource = fs.readFileSync(fixtureModule, 'utf8')
fs.writeFileSync(
  fixtureModule,
  fixtureSource.replace(
    /export const VENDORED_SQLITE_VERSION = '[^']*'/,
    `export const VENDORED_SQLITE_VERSION = '${version}'`,
  ),
)
console.log(`SQLite ${version} vendored in native/android-jsi/sqlite`)
