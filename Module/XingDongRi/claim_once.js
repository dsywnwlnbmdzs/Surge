/* Surge: manual local preflight, never submit a claim request. */
(function () {
  const args = {};
  String(typeof $argument === "string" ? $argument : "").split("&").forEach(function (part) {
    const i = part.indexOf("=");
    if (i >= 0) {
      try { args[decodeURIComponent(part.slice(0, i))] = decodeURIComponent(part.slice(i + 1)); } catch (_) {}
    }
  });
  const product = String(args.product_id || "").trim();
  const mode = String(args.mode || "preview").trim();
  const hasSession = !!$persistentStore.read("xdr.session.cookie");
  const valid = /^[0-9]{1,12}$/.test(product);
  const ok = hasSession && valid && mode === "preview";
  const msg = !hasSession ? "尚未获取会话，请先打开权益页面" :
    !valid ? "权益 ID 格式错误" : mode !== "preview" ?
    "当前仅支持 preview 模式" : "会话与权益 ID 预检通过";
  console.log("[XDR] " + msg + "；未发送领取请求");
  if (args.notify !== "0") {
    $notification.post(ok ? "星动日 · 预检成功" : "星动日 · 预检失败", "手动检查", msg + "；未执行权益领取");
  }
  $done({title:"星动日预检",content:msg + "\n当前版本不会发送领取请求。",icon:ok ? "checkmark.circle" : "exclamationmark.triangle"});
})();
