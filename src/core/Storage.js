import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export class Storage {
  constructor(baseDir) {
    this.baseDir = baseDir;
    this.chains = new Map();
  }

  #path(key) {
    return join(this.baseDir, 'modules', `${key}.json`);
  }

  #enqueue(key, job) {
    const previous = this.chains.get(key) ?? Promise.resolve();
    const next = previous.catch(() => {}).then(job);
    this.chains.set(key, next);
    next.finally(() => {
      if (this.chains.get(key) === next) this.chains.delete(key);
    });
    return next;
  }

  async read(key, fallback = {}) {
    return this.#enqueue(key, async () => {
      try {
        const raw = await readFile(this.#path(key), 'utf8');
        return JSON.parse(raw);
      } catch (error) {
        if (error.code === 'ENOENT') return structuredClone(fallback);
        throw error;
      }
    });
  }

  async write(key, data) {
    return this.#enqueue(key, async () => {
      const target = this.#path(key);
      await mkdir(join(this.baseDir, 'modules'), { recursive: true });
      const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
      await writeFile(temp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
      await rename(temp, target);
      return data;
    });
  }

  async update(key, mutator, fallback = {}) {
    return this.#enqueue(key, async () => {
      let data;
      try {
        data = JSON.parse(await readFile(this.#path(key), 'utf8'));
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        data = structuredClone(fallback);
      }
      const result = await mutator(data);
      const value = result === undefined ? data : result;
      await mkdir(join(this.baseDir, 'modules'), { recursive: true });
      const target = this.#path(key);
      const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
      await writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
      await rename(temp, target);
      return value;
    });
  }
}
