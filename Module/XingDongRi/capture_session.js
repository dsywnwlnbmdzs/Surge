/* Surge: capture session and immediately run safe local preflight. */
(function () {
  function args(input) {
    const result = {};
    String(input || "").split("&").forEach(function (part) {
      const i = part.indexOf("=");
      if (i >= 0) {
        try { result[decodeURIComponent(part.slice(0, i))] = decodeURIComponent(part.slice(i + 1)); } catch (_) {}
      }
    });
    return result;
  }
  const cfg = args(typeof $argument === "string" ? $argument : "");
  const headers = $request.headers || {};
  const cookie = headers.Cookie || headers.cookie || "";
  const product = String(cfg.product_id || "").trim();
  const notify = cfg.notify !== "0";
  if (!cookie) { $done({}); return; }
  const previous = $persistentStore.read("xdr.session.cookie") || "";
  $persistentStore.write(cookie, "xdr.session.cookie");
  const valid = /^[0-9]{1,12}$/.test(product);
  const ok = valid && cfg.mode === "preview";
  const status = ok ? "预检通过：已获取会话，权益 ID 格式有效" :
    !valid ? "预检失败：权益 ID 必须是数字" : "预检失败：当前版本仅支持 preview";
  console.log("[XDR] " + status + "（未发起领取请求；凭据已脱敏）");
  const key = "xdr.last.capture.result";
  const state = (ok ? "ok:" : "error:") + product + ":" + String(cfg.mode || "");
  if (notify && (cookie !== previous || $persistentStore.read(key) !== state)) {
    $notification.post(ok ? "星动日 · 预检成功" : "星动日 · 预检失败", "会话已捕获", status + "；尚未执行权益领取");
  }
  $persistentStore.write(state, key);
  $done({});
})();
