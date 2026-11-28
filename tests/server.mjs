// A tiny static server for the robot (tests/screens.mjs): serves the repository folder like GitHub Pages.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml'};
export function serve(port = 0) {
  return new Promise(res => {
    const srv = createServer(async (req, rsp) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = normalize(join(root, p));
      if (!file.startsWith(root)) { rsp.writeHead(403).end(); return; }
      try { const b = await readFile(file); rsp.writeHead(200, {'content-type': TYPES[extname(file)] || 'application/octet-stream'}).end(b); }
      catch { rsp.writeHead(404).end('not found'); }
    });
    srv.listen(port, '127.0.0.1', () => res({srv, url: `http://127.0.0.1:${srv.address().port}/`}));
  });
}
