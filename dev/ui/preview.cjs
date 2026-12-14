/* global __dirname, Buffer */
/**
 * Dev-only: the web build of the app in a phone frame, answered with made-up data. Nothing reaches a real server.
 *
 *   npx expo export --platform web --output-dir .expo/preview
 *   node dev/ui/preview.cjs            # http://localhost:8100/__preview
 */
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = path.join(__dirname, '../..');
const DIST = path.join(ROOT, '.expo/preview');
const PORT = Number(process.env.PORT) || 8100;
const { user, me, overview, settings, tickers } = require('./fixtures.cjs');
const mocks = (area) => ({ ...require(`./scenarios/${area}.cjs`).api });
const without = (api, ...keys) => Object.fromEntries(Object.entries(api).filter(([key]) => !keys.includes(key)));

const SETTINGS = 'GET /platform/settings';
const QUOTE = 'GET /crypto/trade-quote';
const TRADES = 'GET /crypto/trade-transactions';
const BUY_ORDER = 'GET /crypto/buy/RAMP_7f3a91c2';
const ME = 'GET /user/me';

const areas = Object.fromEntries(
  ['verification', 'signup', 'login', 'settings', 'crypto-transfer', 'assets', 'pay', 'send-money', 'withdraw', 'sell', 'buy', 'transactions'].map((area) => [area, mocks(area)]),
);
const isAction = (action) => ({ url }) => url.searchParams.get('action') === action;
const run = async (answer, call) => (typeof answer === 'function' ? answer(call) : answer);

/** A bought order moves by itself: waiting for the transfer, then received, then delivered. */
const STEPS = [['PENDING', 25_000], ['PROCESSING', 45_000], ['COMPLETED', Infinity]];
let placedAt = 0;

const api = {
  ...Object.assign({}, ...Object.values(areas).map((area) => without(area, ME, 'GET /user/overview'))),
  [ME]: me,
  // Opens the lock after 5 minutes without a touch
  'POST /auth/unlock': { success: true, data: { expiresAt: '2099-01-01T00:00:00.000Z' } },
  'POST /auth/signin/pin': { success: true, user: me, accessToken: 'mock-token' },
  'GET /user/overview': { data: overview },
  'GET /market/tickers': { success: true, total: tickers.length, start: 1, limit: 100, data: tickers },
  [SETTINGS]: { data: Object.assign({}, settings, ...Object.values(areas).map((area) => area[SETTINGS]?.data ?? {})) },
  [QUOTE]: (call) => run(areas[isAction('sell')(call) ? 'sell' : 'buy'][QUOTE], call),
  'GET /crypto/trade-assets': (call) => run(areas[isAction('sell')(call) ? 'sell' : 'buy']['GET /crypto/trade-assets'], call),
  [TRADES]: (call) => run(areas.transactions[TRADES], call),
  'POST /crypto/buy': (call) => { placedAt = Date.now(); return run(areas.buy['POST /crypto/buy'], call); },
  [BUY_ORDER]: async (call) => {
    const answer = await run(areas.buy[BUY_ORDER], call);
    const status = STEPS.find(([, until]) => Date.now() - placedAt < until)[0];
    return { ...answer, data: { ...answer.data, status } };
  },
};

function findAnswer(method, pathname) {
  const key = `${method} ${pathname.replace(/^\/api/, '')}`;
  if (key in api) return api[key];
  const hit = Object.keys(api).filter((k) => k.endsWith('*') && key.startsWith(k.slice(0, -1))).sort((a, b) => b.length - a.length)[0];
  return hit ? api[hit] : undefined;
}

const letter = (name) => (name[0] || '?').replace(/[^A-Z0-9]/gi, '?').toUpperCase();
const logo = (name) => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="32" fill="#3a3b40"/><text x="32" y="42" font-family="sans-serif" font-size="28" font-weight="700" text-anchor="middle" fill="#d9d9dc">${letter(name)}</text></svg>`;

/** The bundle holds the live server's address: every API call is sent here instead, and any other outside call is refused. */
const REDIRECT = `<script>(()=>{const send=window.fetch;window.fetch=(input,init)=>{const url=new URL(typeof input==='string'?input:input.url||String(input),location.href);if(url.origin!==location.origin){if(!url.pathname.startsWith('/api/'))return Promise.reject(new TypeError('Blocked in the preview'));return send(location.origin+url.pathname+url.search,init)}return send(input,init)}})()</script>`;

const FRAME = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>TENCOINX preview</title>
<style>body{margin:0;min-height:100vh;background:#1b1c1f;color:#e8e8ea;font:15px/1.5 system-ui;display:flex;gap:40px;justify-content:center;align-items:center;flex-wrap:wrap}
iframe{width:393px;height:min(852px,94vh);border:10px solid #000;border-radius:44px;background:#000}main{max-width:300px}h1{font-size:20px;margin:0 0 8px}p{margin:0 0 16px;color:#b4b5ba}
button{display:block;width:100%;margin:0 0 10px;padding:12px 16px;border:1px solid #55565c;border-radius:12px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}button:hover,button:focus-visible{border-color:#f7a823}</style>
<iframe title="The app"></iframe><main><h1>TENCOINX preview</h1><p>Made-up customer and figures. No real server, no real money. Any PIN, code or password works.</p>
<button data-go="in">Open as a verified customer</button><button data-go="new">Open as a new customer</button><button data-go="theme">Switch light and dark</button></main>
<script>const frame=document.querySelector('iframe'),user=${JSON.stringify(user)};
const signIn=()=>Object.entries({tcx_token:'mock-token',tcx_user:JSON.stringify(user),tcx_last_email:user.email,tcx_user_id:user.id,tcx_last_activity_at:String(Date.now())}).forEach(([k,v])=>localStorage.setItem(k,v));
const open=(go)=>{const theme=localStorage.getItem('tcx_theme')||'dark';if(go==='theme'){localStorage.setItem('tcx_theme',theme==='dark'?'light':'dark');if(localStorage.getItem('tcx_token'))localStorage.setItem('tcx_last_activity_at',String(Date.now()));frame.contentWindow.location.reload();return}localStorage.clear();localStorage.setItem('tcx_theme',theme);if(go==='in')signIn();frame.src='/?'+Date.now()};
document.querySelectorAll('button').forEach(b=>b.onclick=()=>open(b.dataset.go));open('in')</script></html>`;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' };
const counts = {};

async function answerApi(req, res, url) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  let body = null;
  try { body = JSON.parse(Buffer.concat(chunks).toString() || 'null'); } catch { /* not JSON: no mock reads it */ }
  const key = `${req.method} ${url.pathname}`;
  counts[key] = (counts[key] || 0) + 1;
  let answer = await run(findAnswer(req.method, url.pathname), { url, method: req.method, body, count: counts[key] });
  if (answer === undefined || typeof answer === 'string') {
    console.log(`no preview data for ${key}`);
    answer = req.method === 'GET' ? { data: [] } : { message: 'Done' };
  }
  const { status, data } = answer?.$status ? { status: answer.$status, data: answer.body } : { status: 200, data: answer };
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(data).replaceAll(/https:\/\/(?:mock\.logos\.test|cdn\.openxswitch\.com)/g, '/__logo'));
}

http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname.startsWith('/api/')) {
    answerApi(req, res, url).catch((error) => { console.error(error); res.writeHead(500).end(); });
    return;
  }
  if (url.pathname === '/__preview') return void res.writeHead(200, { 'content-type': TYPES['.html'] }).end(FRAME);
  if (url.pathname.startsWith('/__logo')) return void res.writeHead(200, { 'content-type': TYPES['.svg'] }).end(logo(path.basename(url.pathname)));
  const file = path.join(DIST, path.normalize(decodeURIComponent(url.pathname)));
  if (file.startsWith(DIST + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile() && !file.endsWith('index.html')) {
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    return void fs.createReadStream(file).pipe(res);
  }
  res.writeHead(200, { 'content-type': TYPES['.html'] });
  res.end(fs.readFileSync(path.join(DIST, 'index.html'), 'utf8').replace('<head>', `<head>${REDIRECT}`));
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}/__preview`));
