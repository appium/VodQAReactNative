// Prints "true" if the npm packages that back CocoaPods pods changed between two package-lock.json files.
// Usage: node pod-packages-changed.mjs <base-lock.json> <head-lock.json> <Podfile.lock>
import {readFile} from 'node:fs/promises';
import {argv, exit} from 'node:process';
import {pathToFileURL} from 'node:url';

/**
 * Pods that come from npm are listed as `:path: "../node_modules/<package>/..."`.
 * @param {string} podfileLockPath
 * @returns {Promise<Set<string>>}
 */
async function getPodPackages(podfileLockPath) {
  const podfileLock = await readFile(podfileLockPath, 'utf8');
  return new Set(
    [...podfileLock.matchAll(/\.\.\/node_modules\/((?:@[^/"'`)\s]+\/)?[^/"'`)\s]+)/g)].map((m) => m[1]),
  );
}

/**
 * @param {string} lockPath
 * @returns {Promise<Record<string, {version?: string}>>}
 */
async function readLockPackages(lockPath) {
  return JSON.parse(await readFile(lockPath, 'utf8')).packages ?? {};
}

/**
 * @param {string} baseLockPath
 * @param {string} headLockPath
 * @param {string} podfileLockPath
 * @returns {Promise<{packages: Set<string>, changed: string[]}>}
 */
export async function findChangedPodPackages(baseLockPath, headLockPath, podfileLockPath) {
  const [packages, base, head] = await Promise.all([
    getPodPackages(podfileLockPath),
    readLockPackages(baseLockPath),
    readLockPackages(headLockPath),
  ]);
  const changed = [...packages].filter(
    (name) => base[`node_modules/${name}`]?.version !== head[`node_modules/${name}`]?.version,
  );
  return {packages, changed};
}

async function main() {
  const [baseLockPath, headLockPath, podfileLockPath] = argv.slice(2);
  if (!baseLockPath || !headLockPath || !podfileLockPath) {
    throw new Error(
      'Usage: node pod-packages-changed.mjs <base-lock.json> <head-lock.json> <Podfile.lock>',
    );
  }
  const {packages, changed} = await findChangedPodPackages(
    baseLockPath,
    headLockPath,
    podfileLockPath,
  );
  console.error(`pod-backing packages: ${packages.size}; changed: ${changed.join(', ') || 'none'}`);
  console.log(changed.length > 0);
}

if (import.meta.url === pathToFileURL(argv[1]).href) {
  try {
    await main();
  } catch (err) {
    console.error(err.message);
    exit(1);
  }
}
