// node tests/app.test.js [組の名前]  … 名前を省くと全部を並行して実行する
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), os = require('os');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const over = {}; // テスト用に差しかえるファイル
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), m = u.match(/^\/(app|sale)\/(.*)$/);
  if (!m) return s.writeHead(404).end();
  const f = m[2] || 'index.html', b = m[1] === 'sale' && over[f] || (fs.existsSync(path.join(root, f)) && fs.readFileSync(path.join(root, f)));
  if (!b) return s.writeHead(404).end();
  s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'text/plain' }).end(b);
});
let br, base;
const open = async (o = {}) => {
  const c = await br.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true, ...o.ctx }), p = await c.newPage();
  p.setDefaultTimeout(6000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('dialog', d => d.accept());
  await c.route(/fonts\.g/, r => r.abort());
  await p.goto(base + (o.dir || '/app/') + (o.hash || ''));
  if (!o.keep) await p.click('#d-x');
  return p;
};
const done = async p => { assert.deepEqual(p.errs, []); await p.context().close(); };
const T = {
  async モデルの基準値() {
    const p = await open();
    assert.equal(await p.evaluate(() => Math.round(R.profit)), 25626); // 改良前と同じ結果
    await done(p);
  },
  async 五つのステップ() {
    const p = await open();
    assert.match(await p.textContent('#next'), /1\/5/);
    await p.click('#b-c-daikon'); assert.match(await p.textContent('#next'), /2\/5/);
    await p.reload(); assert.equal(await p.evaluate(() => $('dlg').open), false);
    await p.click('#help'); assert.equal(await p.locator('.steps .done').count(), 1);
    await p.click('#d-x'); await p.evaluate(() => { S.auto = 'off'; S.day = 360; setPlay(true) });
    await p.waitForFunction(() => S.tab == 'res'); assert.equal(await p.evaluate(() => S.done & 2), 2);
    await done(p);
  },
  async 課題の配布と提出() {
    const t = await open();
    await t.click('#t-care'); await t.click('#w-hot'); await t.click('#t-set');
    await t.fill('#tf-t', '<img src=x onerror=alert(1)>'); await t.fill('#tf-ct', '9000'); await t.selectOption('#tf-st', 'empty'); await t.selectOption('#tf-rk', 'avg');
    await t.evaluate(() => { par.tomato.price = 500; upd() });
    await t.click('#tmk'); const url = await t.inputValue('#tl'); assert.match(url, /^http.*#k=[\w-]+$/);
    const s = await open({ hash: url.split('/app/')[1], keep: 1 });
    assert.equal(await s.locator('#dlg img').count(), 0);
    await s.click('#d-start');
    assert.deepEqual(await s.evaluate(() => [S.plan.wx.type, par.tomato.price, S.rank, S.plan.plots.every(x => !x.a), location.hash]), ['hot', 500, 'avg', true, '']);
    await s.click('#smp'); assert.equal(await s.evaluate(() => S.plan.wx.type), 'hot'); // 見本に戻しても課題の天気
    assert.match(await s.textContent('#tk'), /経費が上限をこえています/);
    await s.click('#t-care'); assert(await s.isDisabled('#w-norm')); await s.click('#t-set'); assert(await s.isDisabled('#n-tomato-price'));
    await s.click('#t-cmp'); await s.fill('#pn', '1班'); await s.click('#mk'); const code = await s.inputValue('#mc');
    await s.reload(); assert.equal(await s.evaluate(() => S.task.ct), 9000); // 再読み込みしても続く
    await s.goto(url); assert.equal(await s.evaluate(() => $('dlg').open), false); // 同じリンクでは消えない
    await s.click('#tk summary'); await s.click('#tkend'); assert.equal(await s.evaluate(() => par.tomato.price), 350); await done(s);
    await t.click('#ttry'); await t.click('#d-start'); await t.click('#t-cmp');
    await t.fill('#code', code + '\n' + code); await t.click('#rd'); assert.match(await t.textContent('#cr'), /1件を加えました。1件は同じ/);
    assert.match(await t.textContent('#rk'), /1班/); assert.match(await t.textContent('#rk li:last-child'), /上限をこえ/);
    const [d] = await Promise.all([t.waitForEvent('download'), t.click('#csv')]), csv = fs.readFileSync(await d.path(), 'utf8');
    assert(csv.startsWith('\ufeff"順位"') && csv.includes('"1班"') && csv.includes('"経費"'));
    await done(t);
  },
  async 壊れたリンク() {
    for (const h of ['#k=abc', '#k=' + Buffer.from('{"wx":{"type":"__proto__","seed":1}}').toString('base64url')]) { const p = await open({ hash: h, keep: 1 }); assert.match(await p.textContent('#dlg'), /読み取れません/); await p.click('#d-x'); assert.equal(await p.evaluate(() => S.task), null); await done(p); }
  },
  async 地域の気候() {
    const p = await open(); await p.click('#t-set'); await p.click('#set summary');
    // 架空の寒い土地：西条より8℃低い
    const tsv = await p.evaluate(() => Array.from({ length: 12 }, (_, i) => [BASE.rn[i], (BASE.ta[i] - 8).toFixed(1), (BASE.tx[i] - 8).toFixed(1), (BASE.tn[i] - 8).toFixed(1), BASE.sn[i]].join('\t')).join('\n').replaceAll('-', '−'));
    await p.click('#cluse'); assert.match(await p.textContent('#cls'), /読み取れない/);
    await p.fill('#cl-n', '寒い町');
    await p.evaluate(t => { const d = new DataTransfer(); d.setData('text', t); $('cl-0-0').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })) }, tsv);
    await p.click('#cluse'); assert.match(await p.textContent('#sub'), /寒い町/);
    const [t, b, base] = await p.evaluate(() => [wins('tomato')[0][0], wins('broccoli')[0][0], [C.tomato.best[0], C.broccoli.best[0]]]);
    assert(t > base[0] + 20, '春の植え付けは遅くなる'); assert(b < base[1] - 14, '秋作は早くなる');
    await p.click('#t-plan'); await p.click('#smp'); assert(await p.evaluate(() => R.profit < 25626 && Number.isFinite(R.profit)));
    await p.reload(); assert.equal(await p.evaluate(() => CL.n), '寒い町');
    await p.click('#t-set'); await p.click('#clrst'); await p.click('#t-plan'); await p.click('#smp'); assert.equal(await p.evaluate(() => Math.round(R.profit)), 25626);
    await done(p);
  },
  async 都市の選択() {
    const p = await open(); await p.click('#t-set');
    const r = await p.evaluate(() => { const o = Object.keys(CITY).map(n => { const c = fixCl({ n, ...CITY[n] }); setCl(c); return [n, !!c && K.every(k => wins(k).every(b => b[0] <= b[1])), run({ ...sample(), wx: { type: 'norm', seed: 7 } }).profit] }); setCl(null); return o });
    assert(r.length >= 40); for (const [n, ok, v] of r) assert(ok && Number.isFinite(v), n);
    await p.selectOption('#cty', '札幌'); assert.match(await p.textContent('#sub'), /札幌/); assert.match(await p.textContent('#cls'), /札幌/);
    await p.reload(); assert.equal(await p.inputValue('#cty'), '札幌');
    await p.click('#tmk'); const s = await open({ hash: (await p.inputValue('#tl')).split('/app/')[1], keep: 1 }); await s.click('#d-start'); assert.equal(await s.evaluate(() => CL.n), '札幌'); await done(s);
    await p.selectOption('#cty', ''); assert.equal(await p.evaluate(() => CL === BASE), true); await done(p);
  },
  async レポート() {
    const p = await open(); await p.evaluate(() => window.print = () => window.printed = 1);
    await p.click('#t-res'); await p.click('#prt'); await p.waitForFunction(() => window.printed);
    assert.match(await p.textContent('#report'), /ふりかえり/);
    const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true }); assert(pdf.length > 20000);
    const n = (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length; assert(n <= 3, 'ページ数 ' + n);
    if (process.env.OUT) fs.writeFileSync(process.env.OUT + '/report.pdf', pdf);
    await done(p);
  },
  async 先生パス() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hojo-')), env = { ...process.env, HOJO_KEY: path.join(dir, 'k.json') }, run = (...a) => execFileSync('node', [path.join(root, 'tools/pass.mjs'), ...a], { env, encoding: 'utf8' });
    const key = run('init').match(/\{.*\}/)[0], ok = run('issue', '試験高校', '2099-03-31').trim(), old = run('issue', '試験高校', '2020-03-31').trim(); fs.rmSync(dir, { recursive: true });
    over['config.js'] = `window.HOJO_SALE={on:true,price:'年額',url:'https://example.com/',key:${key}}`;
    const p = await open({ dir: '/sale/' }); await p.click('#t-set'); assert.equal(await p.locator('#tmk').count(), 0);
    for (const [c, m] of [[old, /期限/], [ok.slice(0, -4) + 'AAAA', /確かめられません/], ['x', /確かめられません/]]) { await p.fill('#pin', c); await p.click('#padd'); await p.waitForFunction(() => $('pm').textContent); assert.match(await p.textContent('#pm'), m); await p.evaluate(() => $('pm').textContent = ''); }
    await p.fill('#pin', ok); await p.click('#padd'); await p.waitForSelector('#tmk'); await p.reload(); await p.waitForSelector('#tmk'); await done(p);
    const f = await open(); await f.click('#t-set'); assert.equal(await f.locator('#tmk').count(), 1); assert.equal(await f.locator('#pin').count(), 0); await done(f);
  },
  async オフライン() {
    const c = await br.newContext(), p = await c.newPage(); p.setDefaultTimeout(6000); await p.goto(base + '/app/');
    await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(r => navigator.serviceWorker.oncontrollerchange = r) });
    await c.setOffline(true); await p.reload(); assert.equal(await p.evaluate(() => Math.round(R.profit)), 25626); await c.close();
  },
  async スマホ表示() {
    const p = await open({ ctx: { viewport: { width: 375, height: 740 } } });
    for (const t of ['plan', 'care', 'look', 'res', 'cmp', 'set']) { await p.click('#t-' + t); assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), t + 'が横にはみ出す'); }
    await done(p);
  },
};
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + srv.address().port; br = await chromium.launch();
  const q = Object.entries(T).filter(([n]) => !process.argv[2] || n.includes(process.argv[2])); let bad = 0;
  const work = async () => { for (let x; (x = q.shift());) { const t = Date.now(); try { await x[1](); console.log(`ok   ${x[0]} ${Date.now() - t}ms`) } catch (e) { bad++; console.log(`FAIL ${x[0]}\n${e.stack.slice(0, 700)}`) } } };
  await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, work));
  await br.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
