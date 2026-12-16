/* Read-only live inventory scan. No claim requests are sent. */
(function () {
  const cookie = $persistentStore.read("xdr.session.cookie") || "";
  const referer = $persistentStore.read("xdr.session.referer") || "https://qqt.cmicrwx.cn/2016tyjf/xhmqqthy/res/wap/xdrNormal.html";
  const ua = $persistentStore.read("xdr.session.ua") || "Mozilla/5.0";
  const args = String(typeof $argument === "string" ? $argument : "");
  const notify = !/(?:^|&)notify=0(?:&|$)/.test(args);
  const selected = (args.match(/(?:^|&)product_id=(\d+)(?:&|$)/) || [])[1] || "3453";
  const phases = [1,2,3,4];
  const known = {
    "3453":"QQ音乐豪华绿钻月卡","3432":"哔哩哔哩月度大会员","3460":"喜马拉雅会员月卡",
    "3458":"WPS超级会员月卡","3455":"网易云音乐黑胶VIP月卡","3462":"知乎盐选会员月卡",
    "3907":"移动安全管家升级版月卡","3913":"咪咕悦读白金会员月卡","3914":"咪咕悦读黄金会员月卡",
    "3910":"咪咕音乐天籁VIP月包","3911":"咪咕音乐天籁会员月包","4002":"咪咕视频钻石会员月卡",
    "3941":"移动云盘AI图文权益包月卡","3943":"手机碎屏不限额保障","3908":"综合意外保障家庭版"
  };
  if (!cookie) {
    const msg="没有捕获到 Cookie。请打开星动日页面并刷新一次，再运行库存扫描。";
    if(notify)$notification.post("星动日 · 扫描失败","",msg);
    $done({title:"星动日库存扫描",content:msg,icon:"exclamationmark.triangle"}); return;
  }
  let pending=4; const found={}, phaseRows={}, errors=[];
  function finish(){
    if(--pending!==0)return;
    const out=[];
    phases.forEach(p=>{
      const ids=phaseRows[p]||[];
      out.push("Phase "+p+" 返回 "+ids.length+" 项："+(ids.length?ids.map(x=>x.id+" "+x.name+" stock="+x.stock).join("；"):"无"));
    });
    out.push("已匹配目标权益：");
    Object.keys(known).forEach(id=>{
      const x=found[id];
      out.push(known[id]+"（"+id+"）："+(x?"Phase "+x.phase+" / stock="+x.stock+" / isRandom="+x.isRandom+" / status="+x.status:"未匹配"));
    });
    if(errors.length)out.push("异常："+errors.join("；"));
    const summary=out.join("\n");
    console.log("[XDR] "+summary.replace(/\n/g," | "));
    const target=found[selected];
    const ratio=target && target.stock !== null && target.stock !== undefined && String(target.stock).trim() !== "" ? Number(target.stock) : NaN;
    const label=known[selected] || ("权益 "+selected);
    const short=target ? (Number.isFinite(ratio) ? "已领取 "+ratio+"% · "+(ratio>=100?"已领满":"未领满") : "领取比例未知") : (errors.length?"查询不完整，请查看日志":"未在返回列表中");
    if(notify)$notification.post("星动日 · 库存查询",label,short+(errors.length?"；部分阶段异常":"")+"；未提交领取");
    $done({title:"星动日库存扫描",content:summary,icon:errors.length?"exclamationmark.triangle":"checkmark.circle"});
  }
  phases.forEach(phase=>{
    const url="https://qqt.cmicrwx.cn/2016tyjf/xhmqqthy/normal/normalNewProdList?phase="+phase;
    const headers={Cookie:cookie,Accept:"*/*","X-Requested-With":"XMLHttpRequest",Referer:referer,"User-Agent":ua};
    $httpClient.get({url:url,headers:headers},(err,res,body)=>{
      if(err||!res||res.status<200||res.status>=300){
        errors.push("Phase "+phase+" HTTP="+(res&&res.status||"无")+" error="+String(err||"无"));finish();return;
      }
      let json;try{json=JSON.parse(body||"{}");}catch(e){errors.push("Phase "+phase+" 返回非 JSON");finish();return;}
      const list=json&&json.data&&json.data.prodList;
      if(!Array.isArray(list)){errors.push("Phase "+phase+" 缺少 data.prodList；顶层字段="+Object.keys(json||{}).join(","));finish();return;}
      phaseRows[phase]=list.map(x=>({id:String(x.id),name:String(x.qyName||""),stock:x.stock}));
      list.forEach(x=>{
        const id=String(x.id);
        if(known[id])found[id]={phase:phase,stock:x.stock,isRandom:x.isRandom,status:x.status,name:x.qyName||known[id]};
      });
      finish();
    });
  });
})();
