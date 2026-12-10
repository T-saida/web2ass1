'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const FILE = path.join(__dirname, '..', 'data', 'history.json');

// Promise queue: every operation waits for the previous one,
// so two simultaneous requests cannot overwrite each other.
let queue = Promise.resolve();
function enqueue(task) {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

async function load() {
  let text;
  try {
    text = await fs.readFile(FILE, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return []; // missing file = empty history
    throw err;
  }
  const data = JSON.parse(text); // throws if the file is corrupted
  if (!Array.isArray(data)) throw new Error('history.json is not an array');
  return data;
}

async function save(items) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(items, null, 2));
}

const add = (input, result) =>
  enqueue(async () => {
    const items = await load();
    const entry = { id: crypto.randomUUID(), input, result, createdAt: new Date().toISOString() };
    items.push(entry);
    await save(items);
    return entry;
  });

const list = (limit) =>
  enqueue(async () => (await load()).slice(-limit).reverse()); // newest first

const clear = () => enqueue(() => save([]));

module.exports = { add, list, clear };
