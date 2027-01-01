import {readdir, readFile, mkdir, writeFile} from 'node:fs/promises';

const assets = {};
const types = {html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp'};
for (const name of (await readdir('public')).sort()) {
  const type = types[name.split('.').at(-1)];
  if (!type) throw new Error('Unsupported asset: ' + name);
  const data = await readFile('public/' + name);
  assets['/' + name] = type === 'image/webp'
    ? [type, data.toString('base64'), true]
    : [type + '; charset=utf-8', data.toString('utf8')];
}
// Share published class and subclass rules with the character sheet.
const characterRules = [...assets['/reference.html'][1].matchAll(
  /<template id="([^"]+-rules|warlock-invocations)">[\s\S]*?<\/template>/g
)]
  .filter(([, name]) => !name.endsWith('-extra-rules') && name !== 'spell-points-rules')
  .map(([template]) => template).join('\n');
assets['/index.html'][1] = assets['/index.html'][1].replace('</body>', () => characterRules + '\n</body>');

if (process.argv.includes('--static')) {
  const output = 'dist/static';
  await mkdir(output, {recursive: true});
  for (const [path, [, data, binary]] of Object.entries(assets)) {
    const content = path === '/characters.html'
      ? data.replace('<details>\n<summary>Open a previous account save', '<details hidden>\n<summary>Open a previous account save')
      : data;
    await writeFile(output + path, content, binary ? 'base64' : 'utf8');
  }
  await writeFile(output + '/.nojekyll', '');
  process.exit(0);
}

await mkdir('dist/server', {recursive: true});
await writeFile('dist/server/index.js', 'const assets = ' + JSON.stringify(assets) + ';\n' + await readFile('worker/index.js', 'utf8'));
