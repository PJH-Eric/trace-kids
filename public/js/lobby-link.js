/* 與系列遊戲相同的返回大廳網址優先順序，保留指定入口與目前語系。 */
(function (root) {
  'use strict';
  const DEFAULT_URL = 'https://pjh-eric.github.io/game-lobby/';
  const KEY = 'trace-kids.lobby';

  function resolve(query, stored, referrer, current) {
    const currentUrl = new URL(current);
    const samePage = (url) => url.origin === currentUrl.origin &&
      url.pathname.replace(/\/$/, '') === currentUrl.pathname.replace(/\/$/, '');
    for (const [source, raw] of [['query', query], ['stored', stored], ['referrer', referrer], ['default', DEFAULT_URL]]) {
      if (!raw || !/^(https?:\/\/|\/|\.{1,2}\/)/i.test(raw.trim())) continue;
      try {
        const url = new URL(raw.trim(), currentUrl);
        if (!/^https?:$/.test(url.protocol) || samePage(url)) continue;
        if (source === 'referrer' && !/\/game-lobby\/?$/.test(url.pathname)) continue;
        return { url: url.href, source };
      } catch (e) { /* 無效網址改用下一個來源。 */ }
    }
    return null;
  }

  function withLang(url, lang) {
    const target = new URL(url);
    target.searchParams.set('lang', lang);
    return target.href;
  }

  let query = '', stored = '';
  try { query = new URLSearchParams(root.location.search).get('lobby') || ''; } catch (e) { /* 忽略 */ }
  try { stored = root.sessionStorage.getItem(KEY) || ''; } catch (e) { /* 忽略 */ }
  const result = resolve(query, stored, root.document.referrer, root.location.href);
  if (result?.source === 'query') {
    try { root.sessionStorage.setItem(KEY, result.url); } catch (e) { /* 忽略 */ }
  }
  root.LobbyLink = { url: result?.url || null, resolve, withLang };
})(window);
