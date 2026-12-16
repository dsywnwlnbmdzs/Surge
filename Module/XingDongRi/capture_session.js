/* Capture session plus the same request context used by the official page. */
(function () {
  const h = $request.headers || {};
  function header(name) {
    const key = Object.keys(h).find(k => k.toLowerCase() === name.toLowerCase());
    return key ? String(h[key] || "") : "";
  }
  const cookie = header("Cookie");
  if (cookie) {
    $persistentStore.write(cookie, "xdr.session.cookie");
    const referer = header("Referer");
    const ua = header("User-Agent");
    if (referer) {
      $persistentStore.write(referer, "xdr.session.referer");
      const m = referer.match(/[?&]sspId=([^&#]+)/i);
      if (m) $persistentStore.write(decodeURIComponent(m[1]).slice(0,5), "xdr.session.sspid");
    }
    if (ua) $persistentStore.write(ua, "xdr.session.ua");
    console.log("[XDR] Session context captured; credential values redacted");
  }
  $done({});
})();
