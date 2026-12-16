/* Surge request script: never log or upload credentials. */
(function () {
  const headers = $request.headers || {};
  const cookie = headers.Cookie || headers.cookie || "";
  if (cookie) {
    $persistentStore.write(cookie, "xdr.session.cookie");
    console.log("[XDR] Session captured (cookie value redacted)");
  }
  $done({});
})();
