/* global __dirname */
/**
 * Dev-only: screenshots of the app's screens on Expo web, with the API mocked in the browser.
 * Nothing reaches a real server: every request that is not for the local app is answered here or blocked.
 *
 *   node dev/ui/shot.cjs dev/ui/scenarios/<area>.cjs [name filter]
 *
 * See dev/ui/README.md for the scenario format.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const ROOT = path.join(__dirname, '../..');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || path.join(ROOT, '../tencoinx-platform-admin/node_modules/playwright-core'));

const BASE = process.env.UI_BASE || 'http://localhost:8099';
const CHROME = process.env.CHROMIUM_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PARALLEL = 2;

const { user, me, overview, settings, tickers } = require('./fixtures.cjs');
/** Answers every area gets unless its scenario overrides them. */
const BASE_API = {
  'GET /user/me': me,
  'GET /user/overview': { data: overview },
  'GET /platform/settings': { data: settings },
  'GET /market/tickers': { success: true, total: tickers.length, start: 1, limit: 100, data: tickers },
};
const logoSvg = (s) => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="32" fill="#3a3b40"/><text x="32" y="42" font-family="sans-serif" font-size="28" font-weight="700" text-anchor="middle" fill="#d9d9dc">${(s[0] || '?').replace(/[<&]/, '')}</text></svg>`;
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

/** The most specific pattern wins: exact path first, then the longest pattern that ends in "*". */
function findAnswer(api, method, pathname) {
  const p = pathname.replace(/^.*?\/api(?=\/)/, '');
  if (`${method} ${p}` in api) return api[`${method} ${p}`];
  const hit = Object.keys(api).filter((k) => k.endsWith('*') && `${method} ${p}`.startsWith(k.slice(0, -1))).sort((a, b) => b.length - a.length)[0];
  return hit ? api[hit] : undefined;
}

async function shoot(browser, outDir, shot, shared) {
  const { name, route, dark = true, width = 393, height = 852, wait = 2500, signedIn = true, act, storage = {}, reducedMotion = false, clock = false } = shot;
  const api = { ...BASE_API, ...(shared.api || {}), ...(shot.api || {}) };
  const calls = {};
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light', reducedMotion: reducedMotion ? 'reduce' : 'no-preference', locale: 'en-NG', timezoneId: 'Africa/Lagos' });
  try {
    // `page.clock.fastForward(ms)` then moves the app's clock and timers
    if (clock) await ctx.clock.install();
    await ctx.addInitScript(([u, theme, on, extra]) => {
      const set = (k, v) => localStorage.setItem(k, v);
      set('tcx_theme', theme);
      if (on) {
        set('tcx_token', 'mock-token'); set('tcx_user', JSON.stringify(u));
        set('tcx_last_email', u.email); set('tcx_user_id', u.id); set('tcx_last_activity_at', String(Date.now()));
      }
      Object.entries(extra).forEach(([k, v]) => set(k, typeof v === 'string' ? v : JSON.stringify(v)));
    }, [user, dark ? 'dark' : 'light', signedIn, { ...(shared.storage || {}), ...(typeof storage === 'function' ? storage() : storage) }]);

    await ctx.route('**/*', async (r) => {
      const req = r.request();
      const url = new URL(req.url());
      if (url.origin === BASE && !url.pathname.startsWith('/api/')) return r.continue();
      if (url.protocol === 'data:' || url.protocol === 'blob:') return r.continue();
      if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
      if (/mock\.logos\.test|cdn\.openxswitch\.com/.test(url.hostname)) {
        return r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: CORS, body: logoSvg((url.pathname.split('/').pop() || '').toUpperCase()) });
      }
      if (!url.pathname.includes('/api/')) return r.abort('blockedbyclient');
      const key = `${req.method()} ${url.pathname.replace(/^.*?\/api(?=\/)/, '')}`;
      calls[key] = (calls[key] || 0) + 1;
      let answer = findAnswer(api, req.method(), url.pathname);
      if (typeof answer === 'function') {
        let body = null;
        try { body = req.postDataJSON(); } catch { body = req.postData(); }
        answer = await answer({ url, method: req.method(), body, count: calls[key] });
      }
      if (answer === undefined) {
        console.log(`[${name}] no mock for ${key}, answered with an empty list`);
        answer = { data: [] };
      }
      if (answer === 'offline') return r.abort('connectionrefused');
      if (answer === 'loading') { await new Promise((ok) => setTimeout(ok, 60000)); return r.abort().catch(() => {}); }
      const { status = 200, body } = answer && answer.$status ? { status: answer.$status, body: answer.body } : { body: answer };
      return r.fulfill({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
    });

    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log(`[${name}] pageerror:`, e.message.slice(0, 300)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) console.log(`[${name}] console.error:`, m.text().slice(0, 250)); });
    await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => (document.getElementById('root')?.innerText || '').trim().length > 0, null, { timeout: 90000 }).catch(() => console.log(`[${name}] the page stayed blank`));
    await page.waitForTimeout(wait);
    if (act) { await act(page, calls); await page.waitForTimeout(700); }
    const file = path.join(outDir, `${name}.png`);
    await page.screenshot({ path: file });
    console.log('saved', path.relative(ROOT, file), `at ${new URL(page.url()).pathname}`);
  } catch (e) {
    console.log(`[${name}] FAILED:`, String(e.message).split('\n')[0]);
    process.exitCode = 1;
  } finally {
    await ctx.close();
  }
}

/**
 * At most RUNS screenshot runs at once across all agents, first come first served. Each run drops a ticket named by its
 * arrival time and pid, and starts when fewer than RUNS live tickets are ahead of it. Tickets of dead runs are removed.
 */
const RUNS = 3;
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
async function takeTurn() {
  const dir = path.join(os.tmpdir(), 'tcx-ui-shots');
  fs.mkdirSync(dir, { recursive: true });
  const mine = `${String(Date.now()).padStart(15, '0')}-${process.pid}`;
  fs.writeFileSync(path.join(dir, mine), '');
  process.on('exit', () => fs.rmSync(path.join(dir, mine), { force: true }));
  ['SIGINT', 'SIGTERM', 'SIGALRM'].forEach((s) => process.on(s, () => process.exit(1)));
  for (let said = false; ; said = true) {
    const ahead = fs.readdirSync(dir).filter((t) => {
      if (t >= mine) return false;
      if (alive(Number(t.split('-')[1]))) return true;
      fs.rmSync(path.join(dir, t), { force: true });
      return false;
    }).length;
    if (ahead < RUNS) return;
    if (!said) console.log(`waiting: ${ahead} runs ahead`);
    await new Promise((ok) => setTimeout(ok, 1500));
  }
}

(async () => {
  const [file, filter] = process.argv.slice(2);
  if (!file) { console.log('Name your scenario file'); process.exit(1); }
  const area = path.basename(file, '.cjs');
  const shared = require(path.resolve(file));
  const shots = shared.shots.filter((s) => !filter || s.name.includes(filter));
  if (!shots.length) { console.log('No shot matches', filter); process.exit(1); }
  const outDir = path.join(ROOT, 'docs/design/screens/app', area);
  fs.mkdirSync(outDir, { recursive: true });
  await takeTurn();
  const browser = await chromium.launch({ executablePath: CHROME });
  const queue = [...shots];
  await Promise.all(Array.from({ length: PARALLEL }, async () => { for (let s = queue.shift(); s; s = queue.shift()) await shoot(browser, outDir, s, shared); }));
  await browser.close();
  process.exit();
})();
