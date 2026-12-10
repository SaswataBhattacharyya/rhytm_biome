#!/usr/bin/env node
/**
 * Local debug log collector (development only, never deployed).
 *
 *   node design-lab/tools/debug-collector.mjs            # port 8199
 *   adb reverse tcp:8199 tcp:8199                        # Android emulator
 *
 * Receives batches of debug entries from the app (and later the website),
 * prints them live and appends them to design-lab/.debug-logs/YYYY-MM-DD.ndjson
 * (git-ignored). Entries were already stripped of personal data on the device.
 * Binds to 127.0.0.1 unless RB_DEBUG_COLLECTOR_HOST is set (e.g. 0.0.0.0 for the Mac on the LAN).
 */
import { createServer } from 'node:http';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.RB_DEBUG_COLLECTOR_PORT || 8199);
const host = process.env.RB_DEBUG_COLLECTOR_HOST || '127.0.0.1';
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.debug-logs');
const colour = { debug: 90, info: 36, warn: 33, error: 31 };
const MAX_BODY = 512 * 1024;

await mkdir(dir, { recursive: true });

const server = createServer((req, res) => {
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-headers', 'content-type');
  if (req.method === 'OPTIONS') { res.writeHead(204).end(); return; }
  if (req.method === 'GET' && req.url === '/health') { res.writeHead(200).end('ok'); return; }
  if (req.method !== 'POST' || req.url !== '/log') { res.writeHead(404).end(); return; }
  let body = '';
  req.on('data', (chunk) => {
    body += chunk;
    if (body.length > MAX_BODY) { res.writeHead(413).end(); req.destroy(); }
  });
  req.on('end', async () => {
    let entries;
    try { entries = JSON.parse(body); } catch { res.writeHead(400).end(); return; }
    if (!Array.isArray(entries)) { res.writeHead(400).end(); return; }
    const file = path.join(dir, `${new Date().toISOString().slice(0, 10)}.ndjson`);
    await appendFile(file, entries.map((e) => JSON.stringify(e)).join('\n') + '\n');
    for (const e of entries) {
      const ms = e.ms !== undefined ? ` ${e.ms}ms` : '';
      const data = e.data ? ` ${JSON.stringify(e.data)}` : '';
      const where = [e.platform, e.screen].filter(Boolean).join(' · ');
      console.log(`\x1b[${colour[e.level] ?? 0}m${(e.t ?? '').slice(11, 23)} ${String(e.level).padEnd(5)} ${String(e.area).padEnd(10)}\x1b[0m ${e.event}${ms}${data}${where ? `  \x1b[90m(${where})\x1b[0m` : ''}`);
    }
    res.writeHead(204).end();
  });
});
server.listen(port, host, () => console.log(`Rhythm Biome debug collector on http://${host}:${port} → ${dir}`));
