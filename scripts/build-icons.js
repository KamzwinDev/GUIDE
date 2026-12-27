import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'assets', 'icons');

const icons = [
  { name: 'crown', color: '#F5C451', size: 128 },
  { name: 'book', color: '#60A5FA', size: 128 },
  { name: 'download', color: '#4ADE80', size: 128 },
  { name: 'settings', color: '#C084FC', size: 128 },
  { name: 'shield', color: '#EF4444', size: 128 },
  { name: 'logs', color: '#F59E0B', size: 128 },
  { name: 'divider', color: '#4E5058' },
];

await mkdir(dir, { recursive: true });

for (const { name, color, size } of icons) {
  const svg = await readFile(join(dir, `${name}.svg`), 'utf8');
  const colored = svg.replace(/currentColor/g, color);
  const options = size ? { fitTo: { mode: 'width', value: size } } : {};
  const resvg = new Resvg(colored, options);
  const png = resvg.render().asPng();
  await writeFile(join(dir, `${name}.png`), png);
  console.log(`${name}.png (${png.length} octets)`);
}
