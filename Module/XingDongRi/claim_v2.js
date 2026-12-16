// Only an explicit panel tap or one of the two scheduled runs can submit.
(function () {
  const catalog = {"3432":["哔哩哔哩月度大会员",2],
    "3453":["QQ音乐豪华绿钻月卡",1],
    "3455":["网易云音乐黑胶VIP月卡",1],
    "3458":["WPS超级会员月卡",2],
    "3460":["喜马拉雅会员月卡",1],
    "3462":["知乎盐选会员月卡",2],
    "3907":["移动安全管家升级版月卡",3],
    "3908":["综合意外保障家庭版",4],
    "3910":["咪咕音乐天籁VIP月包",1],
    "3911":["咪咕音乐天籁会员月包",1],
    "3913":["咪咕悦读白金会员月卡",4],
    "3914":["咪咕悦读黄金会员月卡",4],
    "3941":["移动云盘AI图文权益包月卡",3],
    "3943":["手机碎屏不限额保障",4],
    "4002":["咪咕视频钻石会员月卡",2]};
  const args = {};
  String(typeof $argument === 'string' ? $argument : '').split('&').forEach(part => {
    const [key, value] = part.split('=');
    args[key] = value;
  });
  const {product_id:id, mode, action} = args;
  const item = Object.prototype.hasOwnProperty.call(catalog,id) && catalog[id];
  const label = item ? item[0] + ' (' + id + ')' : '请检查 product_id';
  const trigger = typeof $trigger === 'string' ? $trigger : '';
  const manual = action === 'manual';
  const store = $persistentStore;
  const read = key => store.read('xdr.' + key);
  const write = (key,val) => { store.write(String(val),'xdr.' + key); return read(key) === String(val); };
  const beijing = () => new Date(Date.now()+28800000).toISOString();
  const day = beijing().slice(0,10);
  const key = 'claim.' + day.slice(0,7) + '.' + id;
  const cached = read(key);
  function finish(title,detail,silent) {
    const content = label + '\n' + detail;
    if (!silent && args.notify !== '0') $notification.post('星动日 · '+title,label,detail);
    if (!silent) console.log('[XDR] '+title+' '+content);
    $done(manual ? {title:'星动日 · '+title,content} : {});
  }
  if (manual && trigger !== 'button') {
    return finish(mode==='preview'?'只读预检':mode==='reset'?'刷新解除待核实锁':'刷新即提交',mode+' · '+(cached || read('last.'+id) || '尚未提交'),true);
  }
  function onTime() {
    const now = beijing();
    const time = now.slice(11,19);
    return now.startsWith(day) && (action === 'early' ? time >= '09:59:50' && time < '10:00:00'
      : action === 'open' && time >= '10:00:00' && time < '10:00:30');
  }
  if (!manual && (mode !== 'auto' || trigger || typeof $cronexp === 'undefined' || !onTime()))
    return $done();
  if (!item) return finish('参数错误','仅支持清单中的 15 个 ID');
  if (cached) return finish('本月已处理',cached,!manual);
  if (manual && mode==='reset') {
    write('pending.'+id,'');
    return finish('已解除待核实锁','未提交。请改回所需模式');
  }
  if (manual && !['manual','auto'].includes(mode))
    return finish('未提交','请将 mode 设为 manual 或 auto，保存后点击领取面板');
  if (!manual && read('stop.'+id) === day) return $done();
  const cookie = read('session.cookie');
  if (!cookie) return finish('未提交','请登录星动日并刷新权益列表');
  const root = 'https://qqt.cmicrwx.cn/2016tyjf/xhmqqthy/';
  const channel = read('session.sspid') || '75628';
  if (!/^\d{5}$/.test(channel)) return finish('未提交','渠道无效，请刷新官方页面');
  const headers = {
    Cookie:cookie, Referer:root+'res/wap/xdrNormal.html?sspId='+channel,
    'User-Agent':read('session.ua') || 'Mozilla/5.0',
    'X-Requested-With':'XMLHttpRequest', Accept:'application/json, text/javascript, */*; q=0.01'
  };
  const options = {headers,timeout:4,'auto-redirect':false};
  function parse(err,res,body) {
    if (err || !res || Number(res.status)!==200) return null;
    try { return JSON.parse(body); } catch (_) { return null; }
  }
  function report(title,detail) {
    write('last.'+id,day+' '+title+' · '+detail);
    finish(title,detail);
  }
  if (read('pending.'+id)) return finish('上次结果待核实','请先在官方页面核对领取记录，已暂停重复提交');
  $httpClient.get({...options,url:root+'normal/normalNewProdList?phase='+item[1]},(err,res,body)=>{
    const data = parse(err,res,body);
    const list = data && String(data.status)==='1' && data.data && data.data.prodList;
    if (!Array.isArray(list)) return report('未提交','库存查询异常，请检查登录状态');
    const row = list.find(x=>x && String(x.id)===id);
    if (!row || ![null,undefined,false,0,'0'].includes(row.isHide) || row.isOwn===false ||
        ![false,0,'0'].includes(row.isRandom) || row.isReceived || row.monthUsed)
      return report('未提交','所选权益不可用或已领取，请查看官方页面');
    if (!/^\d+(\.\d+)?$/.test(String(row.stock))) return report('未提交','领取比例未知');
    if (!manual && Number(row.stock)>=100) return report('已领满',action==='early'?'整点再查一次':'本次未提交');
    if (!manual && (!onTime() || read('stop.'+id)===day)) return $done();
    if (read(key) || read('pending.'+id) || Date.now()-Number(read('attempt.'+id)||0)<5000)
      return finish('已跳过','已有领取记录或请求正在处理',!manual);
    if (!write('pending.'+id,day)) return finish('未提交','无法写入防重复记录');
    write('attempt.'+id,Date.now());
    const form = 'productId='+id+'&receivePhone=&channelCode='+channel+'&isRandom=0&sourece=2';
    $httpClient.post({...options,url:root+'normal/initNormalNewQy',body:form,
      headers:{...headers,'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8'}},(e,r,b)=>{
      const result = parse(e,r,b);
      if (!result || !/^-?\d{1,6}$/.test(String(result.status)))
        return report('提交结果未知','请在官方页面核实，已暂停重试');
      const code = String(result.status);
      const msg = String(result.msg||'').replace(/<[^>]*>/g,'').replace(/[^\u4e00-\u9fff，。！、？]/g,'').slice(0,56);
      const ok = code==='1' || code==='15';
      const title = code==='1'?'领取已受理':code==='15'?'本月已领取':'领取失败';
      const detail = 'status='+code+' · '+(code==='1'?'请在 24 小时内核对到账':code==='15'?'本月不再重复领取':msg || '请查看官方页面');
      if (ok && !write(key,title+' · '+detail)) return report(title,detail);
      if (!manual && !(action==='early' && /尚未开始|未到领取时间|还未开始|未开放|已抢完|已领完/.test(msg))) write('stop.'+id,day);
      write('pending.'+id,'');
      report(title,detail);
    });
  });
})();
