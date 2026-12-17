/* Capture session plus the same request context used by the official page. */
(function () {
  const h = $request.headers || {};
  function header(name) {
    const key = Object.keys(h).find(k => k.toLowerCase() === name.toLowerCase());
    return key ? String(h[key] || "") : "";
  }
  const cookie = header("Cookie");
  if (cookie !== ($persistentStore.read("xdr.session.cookie") || "")) {
    $persistentStore.write("", "xdr.auth34");
    $persistentStore.write(String(Date.now()), "xdr.generation34");
    $persistentStore.write("", "xdr.quota34");
    if (cookie) {
      // A new session must pass the personal quota check before being trusted.
      $persistentStore.write("unknown", "xdr.invalid3");
    } else {
      $persistentStore.write("", "xdr.session.cookie");
      $persistentStore.write("1", "xdr.invalid3");
    }
  }
  if (cookie) {
    $persistentStore.write(cookie, "xdr.session.cookie");
    const referer = header("Referer");
    const ua = header("User-Agent");
    if (referer) {
      const m = referer.match(/[?&]sspId=([^&#]+)/i);
      if (m && /^\d{5}/.test(m[1])) $persistentStore.write(m[1].slice(0,5), "xdr.session.sspid");
    }
    if (ua) $persistentStore.write(ua, "xdr.session.ua");
    console.log("[XDR] Session context captured; credential values redacted");
  }
  $done({});
})();
