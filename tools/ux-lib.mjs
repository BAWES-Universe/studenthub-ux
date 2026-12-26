/* What both browser checks need: a browser, and the built design served from this folder. */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '../packages/flows/dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };

export const args = process.argv.slice(2);
export const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);

export const start = async () => {
  let chromium;
  try {
    ({ chromium } = createRequire(import.meta.url)('playwright'));
  } catch {
    console.error('Playwright is needed once: npm i --no-save playwright && npx playwright install chromium');
    process.exit(2);
  }
  let base = opt('--url');
  let server;
  if (!base) {
    if (!existsSync(join(dist, 'app/index.html'))) {
      console.error('Build first: npm run build --prefix packages/flows');
      process.exit(2);
    }
    server = createServer((req, res) => {
      let file = join(dist, normalize(decodeURIComponent(new URL(req.url, 'https://x').pathname)));
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
      if (!file.startsWith(dist) || !existsSync(file)) return res.writeHead(404).end();
      res
        .writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' })
        .end(readFileSync(file));
    });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    base = `http://127.0.0.1:${server.address().port}/app/`;
  }
  const browser = await chromium.launch();
  return { base, browser, stop: async () => (await browser.close(), server?.close()) };
};
