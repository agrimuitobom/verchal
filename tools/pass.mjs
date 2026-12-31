// 先生パスの発行ツール（Node.js 20以上）
//   node tools/pass.mjs init                          鍵を作る（最初の1回だけ）
//   node tools/pass.mjs issue "○○高等学校" 2028-03-31   パスを発行する
import { webcrypto as wc } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// 秘密鍵は、公開リポジトリに入らないようホームフォルダに置く
const FILE = process.env.HOJO_KEY || join(homedir(), 'hojo-pass-private.json');
const ALG = { name: 'ECDSA', namedCurve: 'P-256' };
const b64 = b => Buffer.from(b).toString('base64url');
const [cmd, name, end] = process.argv.slice(2);
const die = m => { console.error(m); process.exit(1); };

if (cmd === 'init') {
  if (existsSync(FILE)) die(`すでに鍵があります: ${FILE}\n作り直すと、発行済みのパスがすべて使えなくなります。`);
  const k = await wc.subtle.generateKey(ALG, true, ['sign', 'verify']);
  writeFileSync(FILE, JSON.stringify(await wc.subtle.exportKey('jwk', k.privateKey)), { mode: 0o600 });
  const { kty, crv, x, y } = await wc.subtle.exportKey('jwk', k.publicKey);
  console.log(`秘密鍵を保存しました: ${FILE}\nこのファイルは人に渡さず、必ず控えを取ってください。\n\nconfig.js の key に貼る公開鍵:\n${JSON.stringify({ kty, crv, x, y })}`);
} else if (cmd === 'issue') {
  const d = new Date(`${end}T00:00:00Z`);
  if (!name || !/^\d{4}-\d\d-\d\d$/.test(end || '') || isNaN(d) || d.toISOString().slice(0, 10) !== end) die('使い方: node tools/pass.mjs issue "学校名" 2028-03-31');
  if (!existsSync(FILE)) die('鍵がありません。先に node tools/pass.mjs init を実行してください。');
  const key = await wc.subtle.importKey('jwk', JSON.parse(readFileSync(FILE, 'utf8')), ALG, false, ['sign']);
  const p = b64(JSON.stringify({ n: name, x: end }));
  console.log(`HP1.${p}.${b64(await wc.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, Buffer.from(p)))}`);
} else die('使い方: node tools/pass.mjs init | issue "学校名" 期限');
