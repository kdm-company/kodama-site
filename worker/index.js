// 本番の入口（2026-12-07 SEO）。www と http で来たら https://kodama-yuuki.jp の同じページへ 301 でそろえる
// （同じページが4つの住所で開くと、検索での評価が分かれるため）。ほかはそのまま静的ファイルを返す。
// 確認用（kodama-site-preview）は _preview/wrangler.jsonc で別に出すので、これは使わない
const HOST = 'kodama-yuuki.jp';

// 一時停止（12/07 由井さんの助言「公開は推薦決定後の13日に」への備え）。
// PAUSE を true にして出すと、ページは「準備中」の 503（一時的に使えない）を返す。検索エンジンは「あとでまた来る」と受け取り、
// ページを消さずに Retry-After の日時のあとに来直す（noindex・404・パスワードより、公開に戻したあとの回復が早い）。
// robots.txt・sitemap.xml・Search Console の確認用ファイル・IndexNow の鍵・画像などはそのまま返す。
// 公開に戻すときは PAUSE を false にして出し直し、IndexNow とサイトマップを送り直す。
const PAUSE = false; // 12/13 本人「公開していいって！推薦決まった。」で公開に戻した
const RETRY_AFTER = 'Sat, 12 Dec 2026 15:00:00 GMT'; // 2026年12月13日 0時（日本時間）
const PASS = ['/robots.txt', '/sitemap.xml', '/llms.txt', '/google62452ecbb5083985.html', '/google62452ecbb5083985', '/b81b75fd6a8e6dead04d5b3be5209f9c.txt'];
const PAUSE_HTML = `<!DOCTYPE html>
<html lang="ja"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>こだまゆうき｜準備中</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FBF5E4;color:#1B2B4B;font-family:system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;text-align:center}
main{padding:32px}h1{margin:0;font-size:28px;letter-spacing:.06em}p{margin:14px 0 0;font-size:16px;line-height:1.9;color:#4E5869}</style></head>
<body><main><h1>こだまゆうき</h1><p>このサイトは、ただいま準備中です。</p></main></body></html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.' + HOST || (url.hostname === HOST && url.protocol === 'http:')) {
      url.hostname = HOST;
      url.protocol = 'https:';
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }
    if (PAUSE && !PASS.includes(url.pathname) && !url.pathname.startsWith('/assets/')) {
      return new Response(PAUSE_HTML, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'retry-after': RETRY_AFTER, 'cache-control': 'no-store' } });
    }
    return env.ASSETS.fetch(request);
  },
};
