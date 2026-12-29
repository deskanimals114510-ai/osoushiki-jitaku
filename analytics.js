// GA4計測。測定IDは公開のOKが出てから入れる(空の間は何も送らない)。
// ローカル開発サーバーからのアクセスは除外し、本番GA4へのダミーpageview記録を防ぐ。
(function () {
  const GA_MEASUREMENT_ID = '';
  const host = location.hostname;
  const isLocalDev = ['localhost', '127.0.0.1', '[::1]', ''].includes(host) || host.endsWith('.local') ||
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host); // スマホ実機確認のLAN内アドレスも除外
  if (!GA_MEASUREMENT_ID || isLocalDev) return;
  const gaScript = document.createElement('script');
  gaScript.async = true;
  gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(gaScript);
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID, {
    page_location: location.origin + location.pathname + location.search,
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });

  // Amazonへのクリックは商品名とページで数える(tagが他サイトと共通で、Amazon側では分けられないため)。
  // 葬儀会社・店のリンクは、行き先を送らない。商品の公式ページだけ行き先のサイト名を送る。中ボタンも同じ
  function onLinkClick(e) {
    const a = e.target.closest('a[href]');
    if (!a) return;
    let url;
    try { url = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
    if (url.hostname === location.hostname) return;
    if (/(^|\.)amazon\.co\.jp$/.test(url.hostname)) {
      window.gtag('event', 'amazon_click', { link_url: url.href, page_path: location.pathname, item_id: a.dataset.item || '' });
    } else {
      window.gtag('event', 'outbound_click', a.closest('.goods') ? { link_domain: url.hostname, page_path: location.pathname } : { page_path: location.pathname });
    }
  }
  document.addEventListener('click', onLinkClick, true);
  document.addEventListener('auxclick', function (e) { if (e.button === 1) onLinkClick(e); }, true);
})();
