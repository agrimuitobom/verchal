// 販売の設定。on を true にすると、先生向けの機能（課題リンクの作成・地域の気候・CSV保存）に先生パスが必要になります。
// 生徒が使う機能は、いつでも無料のままです。くわしい手順は README.md を見てください。
window.HOJO_SALE = {
  on: false,
  price: '', // 例: '年額 ○○円（税込）'
  url: '',   // 販売ページの https:// で始まるURL
  key: null, // node tools/pass.mjs init が表示する公開鍵 { kty: ... } を貼る
};
