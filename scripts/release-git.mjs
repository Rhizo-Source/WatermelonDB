#!/usr/bin/env node
// Publishes the built package to the `release` branch so apps can install the
// fork as a Git dependency: `github:Rhizo-Source/WatermelonDB#v<version>`.
//
// A Git dependency installs the repository as-is, and this repository is the
// source (Flow, build scripts), not the package. The `release` branch holds only
// the content of `dist/` at its root, one commit and one tag per version.
//
// Usage: yarn build && node scripts/release-git.mjs
// Nothing is pushed: push the branch and the tag yourself once checked.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const RELEASE_BRANCH = 'release'
const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const distPath = path.join(repoRoot, 'dist')
// Build leftovers that are not part of the package.
const EXCLUDED = new Set(['yarn.lock', 'node_modules'])

const git = (args, cwd = repoRoot) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim()

const fail = (message) => {
  console.error(`release-git: ${message}`)
  process.exit(1)
}

if (!fs.existsSync(path.join(distPath, 'package.json'))) {
  fail('dist/package.json not found, run `yarn build` first')
}
if (git(['status', '--porcelain'])) {
  fail('working tree is not clean, commit the source first')
}

const { version } = JSON.parse(fs.readFileSync(path.join(distPath, 'package.json'), 'utf8'))
const tag = `v${version}`
if (git(['tag', '--list', tag])) {
  fail(`tag ${tag} already exists, bump the version first`)
}

const sourceCommit = git(['rev-parse', '--short', 'HEAD'])
const worktree = fs.mkdtempSync(path.join(os.tmpdir(), 'wmelon-release-'))
const hasBranch = Boolean(git(['branch', '--list', RELEASE_BRANCH]))

try {
  if (hasBranch) {
    git(['worktree', 'add', worktree, RELEASE_BRANCH])
  } else {
    git(['worktree', 'add', '--detach', worktree])
    git(['checkout', '--orphan', RELEASE_BRANCH], worktree)
  }

  // Start from an empty tree so files removed from the package disappear.
  for (const entry of fs.readdirSync(worktree)) {
    if (entry !== '.git') fs.rmSync(path.join(worktree, entry), { recursive: true, force: true })
  }
  for (const entry of fs.readdirSync(distPath)) {
    if (EXCLUDED.has(entry) || entry.endsWith('.tgz')) continue
    fs.cpSync(path.join(distPath, entry), path.join(worktree, entry), { recursive: true })
  }

  git(['add', '--all'], worktree)
  git(['commit', '--quiet', '-m', `release ${tag} (built from ${sourceCommit})`], worktree)
  git(['tag', '-a', tag, '-m', `${tag} (built from ${sourceCommit})`], worktree)
  console.log(`release-git: ${RELEASE_BRANCH} and ${tag} created locally.`)
  console.log(`Push with: git push origin ${RELEASE_BRANCH} ${tag}`)
} finally {
  git(['worktree', 'remove', '--force', worktree])
}
