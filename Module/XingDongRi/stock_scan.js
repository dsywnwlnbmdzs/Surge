/* XingDongRi live stock scan. Read-only: GET product lists only; never claims. */
(function () {
  const cookie = $persistentStore.read("xdr.session.cookie") || "";
  const notify = !String($argument || "").includes("notify=0");
  const phases = [1, 2, 3, 4];
  const known = {
    "3453":"QQ音乐豪华绿钻月卡","3432":"哔哩哔哩月度大会员",
    "3460":"喜马拉雅会员月卡","3458":"WPS超级会员月卡",
    "3455":"网易云音乐黑胶VIP月卡","3462":"知乎盐选会员月卡",
    "3907":"移动安全管家升级版月卡","3913":"咪咕悦读白金会员月卡",
    "3914":"咪咕悦读黄金会员月卡","3910":"咪咕音乐天籁VIP月包",
    "3911":"咪咕音乐天籁会员月包","4002":"咪咕视频钻石会员月卡",
    "3941":"移动云盘AI图文权益包月卡","3943":"手机碎屏不限额保障",
    "3908":"综合意外保障家庭版"
  };
  if (!cookie) {
    const msg = "未捕获登录会话。请先打开星动日页面。";
    if (notify) $notification.post("星动日 · 库存扫描失败", "", msg);
    $done({title:"星动日库存扫描",content:msg,icon:"exclamationmark.triangle"});
    return;
  }
  let pending = phases.length, failed = [], found = {};
  function finish() {
    if (--pending) return;
    const rows = Object.keys(known).map(id => {
      const p = found[id];
      if (!p) return known[id] + "（" + id + "）：未在返回列表中";
      return p.qyName + "（" + id + "）：stock=" + p.stock + (Number(p.stock) >= 100 ? "，已领满" : "，可继续核验");
    });
    const summary = rows.join("\n") + (failed.length ? "\n查询异常：" + failed.join("；") : "");
    console.log("[XDR] 库存扫描完成；" + summary.replace(/\n/g," | "));
    if (notify) $notification.post("星动日 · 库存扫描完成", "只查询未领取", summary.slice(0,1800));
    $done({title:"星动日库存扫描",content:summary,icon:failed.length ? "exclamationmark.triangle" : "checkmark.circle"});
  }
  phases.forEach(phase => {
    const url = "https://qqt.cmicrwx.cn/2016tyjf/xhmqqthy/normal/normalNewProdList?phase=" + phase;
    $httpClient.get({url:url,headers:{Cookie:cookie,Accept:"application/json"}},(err,res,body)=>{
      if (err || !res || res.status < 200 || res.status >= 300) {
        failed.push("phase " + phase + ": " + String(err || (res && res.status) || "无响应"));
        finish(); return;
      }
      let json;
      try { json=JSON.parse(body || "{}"); } catch(e) {
        failed.push("phase " + phase + ": 非 JSON 响应"); finish(); return;
      }
      const list = json && json.data && json.data.prodList;
      if (!Array.isArray(list)) {
        failed.push("phase " + phase + ": 缺少 data.prodList"); finish(); return;
      }
      list.forEach(item=>{
        const id=String(item.id || "");
        if (known[id]) found[id]={qyName:item.qyName || known[id],stock:item.stock,isRandom:!!item.isRandom,phase:phase,status:item.status};
      });
      finish();
    });
  });
})();
