// Prints "true" if the npm packages that back CocoaPods pods changed between two package-lock.json files.
// Usage: node pod-packages-changed.mjs <base-lock.json> <head-lock.json> <Podfile.lock>
import {readFileSync} from 'node:fs';

const [baseLockPath, headLockPath, podfileLockPath] = process.argv.slice(2);

// Pods that come from npm are listed as ':path: "../node_modules/<package>/..."'.
const podfileLock = readFileSync(podfileLockPath, 'utf8');
const packages = new Set(
  [...podfileLock.matchAll(/\.\.\/node_modules\/((?:@[^/"]+\/)?[^/"]+)/g)].map((m) => m[1]),
);

const versionOf = (lockPath, name) =>
  JSON.parse(readFileSync(lockPath, 'utf8')).packages?.[`node_modules/${name}`]?.version;

const changed = [...packages].filter(
  (name) => versionOf(baseLockPath, name) !== versionOf(headLockPath, name),
);

console.error(`pod-backing packages: ${packages.size}; changed: ${changed.join(', ') || 'none'}`);
console.log(changed.length > 0);
