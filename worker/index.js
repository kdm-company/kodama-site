// 本番の入口（2026-12-07 SEO）。www と http で来たら https://kodama-yuuki.jp の同じページへ 301 でそろえる
// （同じページが4つの住所で開くと、検索での評価が分かれるため）。ほかはそのまま静的ファイルを返す。
// 確認用（kodama-site-preview）は _preview/wrangler.jsonc で別に出すので、これは使わない
const HOST = 'kodama-yuuki.jp';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.' + HOST || (url.hostname === HOST && url.protocol === 'http:')) {
      url.hostname = HOST;
      url.protocol = 'https:';
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
