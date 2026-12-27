import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function loadFiles(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name, 'fr'))) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await loadFiles(full)));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(full);
    }
  }
  return files;
}

export async function importDefault(path) {
  const imported = await import(`${pathToFileURL(path).href}?t=${Date.now()}`);
  return imported.default;
}
