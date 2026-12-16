/* Surge generic script: safe, local-only preflight until claim payload is verified. */
(function () {
  const args = Object.fromEntries(($argument || "").split("&").filter(Boolean).map(x => {
    const p = x.indexOf("=");
    return [decodeURIComponent(p < 0 ? x : x.slice(0,p)), decodeURIComponent(p < 0 ? "" : x.slice(p+1))];
  }));
  const product = String(args.product_id || "").trim();
  const mode = String(args.mode || "preview").trim();
  const hasSession = !!$persistentStore.read("xdr.session.cookie");
  const valid = /^[0-9]{1,12}$/.test(product);
  const msg = !valid ? "无效权益 ID" : !hasSession ? "未捕获登录会话，请先打开权益页面" : "预检通过：会话已捕获，权益 ID 格式有效";
  console.log("[XDR] " + msg + "; mode=" + mode + "; no claim request sent");
  $done({title:"星动日预检",content:msg + "\n当前版本不发送领取请求；待核对实际 POST 请求体与权益映射。",icon:valid && hasSession ? "checkmark.circle" : "exclamationmark.triangle"});
})();
