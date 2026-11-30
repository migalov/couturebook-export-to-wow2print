import assert from 'node:assert/strict';
import { mkdtemp, copyFile, mkdir, writeFile, readFile, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const directory = await mkdtemp(join(tmpdir(), 'couturebook-watch-test-'));
let child;
let log = '';
const read = name => readFile(join(directory, name), 'utf8').catch(() => '');
async function until(check, description) {
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    if (await check()) return;
    await delay(40);
  }
  throw new Error(`Timeout: ${description}\n${log}`);
}
const source = text => `<div class="content-html-source"><div>${text}</div></div>`;
const template = '<!doctype html><title>empty</title><div class="content-html-source"></div>';
try {
  await copyFile(new URL('../../build.mjs', import.meta.url), join(directory, 'build.mjs'));
  await mkdir(join(directory, 'pages'));
  await writeFile(join(directory, 'empty.html'), template);
  await writeFile(join(directory, 'pages.json'), JSON.stringify({ 'one.html': { title: 'One' } }));
  await writeFile(join(directory, 'pages/one.html'), source('Initial'));
  child = spawn(process.execPath, ['build.mjs', '--watch'], { cwd: directory, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', chunk => { log += chunk; });
  child.stderr.on('data', chunk => { log += chunk; });
  await until(() => log.includes('Автосборка включена'), 'initial build');
  assert((await read('one.html')).includes('Initial'));

  await writeFile(join(directory, 'pages/one.html'), source('Saved'));
  await until(async () => (await read('one.html')).includes('Saved'), 'saved content');

  // Editors commonly save to a temporary file, then replace the original.
  await writeFile(join(directory, 'pages/replacement.tmp'), source('Atomic save'));
  await rename(join(directory, 'pages/replacement.tmp'), join(directory, 'pages/one.html'));
  await until(async () => (await read('one.html')).includes('Atomic save'), 'atomic save');
  await writeFile(join(directory, 'pages/one.html'), source('After atomic save'));
  await until(async () => (await read('one.html')).includes('After atomic save'), 'watch survives atomic replacement');

  await writeFile(join(directory, 'replacement.tmp'), template + '<footer>Shared footer</footer>');
  await rename(join(directory, 'replacement.tmp'), join(directory, 'empty.html'));
  await until(async () => (await read('one.html')).includes('Shared footer'), 'shared template');

  const previous = await read('one.html');
  await writeFile(join(directory, 'pages.json'), '{broken');
  await until(() => log.includes('Ошибка сборки:'), 'invalid settings reported');
  assert.equal(await read('one.html'), previous);
  await writeFile(join(directory, 'pages.json'), JSON.stringify({ 'one.html': { title: 'Updated' } }));
  await until(async () => (await read('one.html')).includes('<title>Updated</title>'), 'recovery after invalid settings');

  await writeFile(join(directory, 'pages/two.html'), source('New page'));
  await writeFile(join(directory, 'pages.json'), JSON.stringify({ 'one.html': { title: 'Updated' }, 'two.html': { title: 'Two' } }));
  await until(async () => (await read('two.html')).includes('New page'), 'new page');

  // Builder edits must be picked up by the existing process.
  const builderPath = join(directory, 'build.mjs');
  await writeFile(builderPath, (await read('build.mjs')).replace('<!-- CB_PAGE_CONTENT -->', '<!-- reloaded -->' + '<!-- CB_PAGE_CONTENT -->'));
  await until(async () => (await read('one.html')).includes('<!-- reloaded -->'), 'builder hot reload');
  await delay(400);
  const stableLog = log;
  await delay(650);
  assert.equal(log, stableLog, 'Generated files must not trigger rebuild loops');
  assert.equal(child.exitCode, null, 'Watcher stays running');
  assert.equal(log.match(/Автосборка включена/g)?.length, 1, 'Builder reload must not start another watcher');
  console.log('PASS: initial build, saved content, atomic saves, shared template, metadata, error recovery, new pages, builder hot reload, no rebuild loops.');
} finally {
  if (child && child.exitCode === null) {
    const exited = new Promise(done => child.once('exit', done));
    child.kill();
    await exited;
  }
  assert(resolve(directory).startsWith(resolve(tmpdir()) + sep) && directory.includes('couturebook-watch-test-'));
  await rm(directory, { recursive: true, force: true });
}
