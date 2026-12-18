// XingDongRi 3.7. Panel refresh timers only render local state.
(function () {
  const catalog = {"3453": ["QQ音乐豪华绿钻月卡", 1],
    "3432": ["哔哩哔哩月度大会员", 2],
    "3460": ["喜马拉雅会员月卡", 1],
    "3458": ["WPS超级会员月卡", 2],
    "3455": ["网易云音乐黑胶VIP月卡", 1],
    "3462": ["知乎盐选会员月卡", 2],
    "3907": ["移动安全管家升级版月卡", 3],
    "3913": ["咪咕悦读白金会员月卡", 4],
    "3914": ["咪咕悦读黄金会员月卡", 4],
    "3910": ["咪咕音乐天籁VIP月包", 1],
    "3911": ["咪咕音乐天籁会员月包", 1],
    "4002": ["咪咕视频钻石会员月卡", 2],
    "3941": ["移动云盘AI图文权益包月卡", 3],
    "3943": ["手机碎屏不限额保障", 4],
    "3908": ["综合意外保障家庭版", 4],
    "3990": ["星巴克15元会员礼包", 3],
    "3437": ["库迪咖啡23元抵扣券", 3],
    "3830": ["美团单车30天30次卡", 4],
    "3440": ["Keep会员月卡", 4]};
  const args = {};
  String(typeof $argument==='string'?$argument:'').split('&').forEach(pair=>{
    const [k,v]=pair.split('=');
    args[k]=v;
  });
  const {product_id:id,mode,action}=args;
  const trigger=typeof $trigger==='string'?$trigger:'';
  const tap=trigger==='button';
  const manual=action==='manual', stock=action==='stock' || (manual && mode==='preview'), panel=manual||stock;
  const observe=['observe','logout','quota'].includes(action), prepare=action==='prepare', preflight=action==='preflight';
  const auto=mode==='auto', preview=mode==='preview';
  const item=/^\d{4}$/.test(id) && catalog[id];
  const label=item?item[0]+' ('+id+')':'请检查 product_id';
  const root='https://qqt.cmicrwx.cn/2016tyjf/xhmqqthy/';
  const read=k=>$persistentStore.read('xdr.'+k)||'';
  function write(k,v) {
    $persistentStore.write(String(v),'xdr.'+k);
    return read(k)===String(v);
  }
  const now=()=>new Date(Date.now()+28800000).toISOString();
  const day=now().slice(0,10), stamp=()=>now().slice(5,16).replace('T',' ');
  const monthly='claim.'+day.slice(0,7)+'.'+id;
  const pending='pending.'+id, last='result3.'+id, inventory='stock3.'+id;
  const cookie=read('session.cookie');
  const generation=read('generation34');
  const current=()=>generation===read('generation34') && cookie===read('session.cookie');
  const fresh=()=>!read('invalid3') && Number(read('auth34'))>0 &&
    Date.now()>=Number(read('auth34')) && Date.now()-Number(read('auth34'))<65000;
  const channel=read('session.sspid')||'75628';
  const page=root+'res/wap/xdrNormal.html?sspId='+(/^\d{5}$/.test(channel)?channel:'75628');
  const modes={preview:'只读',manual:'手动',auto:'自动＋手动',reset:'核实解锁'};
  const guide='打开星动日登录，刷新权益列表';
  const schedule=read('stop.'+id)===day?'今日自动已停止':'09:59:50–10:00:30 最多 18 轮';
  function timing() {
    if (!auto) return '';
    if (read('stop.'+id)===day) return '今日自动已停止';
    const next=slots.find(t=>t>offset());
    if (next===undefined) return '明日 09:59:50';
    return '下次 '+new Date(opening+next*1000+28800000).toISOString().slice(11,19);
  }
  const scan='scan3.'+id;
  const icon={info:['info.circle','#3478F6'],ok:['checkmark.circle','#16A36B'],warn:['exclamationmark.triangle','#E88C18'],error:['xmark.circle','#DD4848']};
  function finish(title,detail,state='info',notice=false,link=false) {
    if (notice && args.notify!=='0') {
      const dedup='notice3.'+id+'.'+(scheduled && finalRound && !link?'final':observe?'observe':link && !read(pending) && !title.includes('失败')?'login':action);
      const old=read(dedup).split('|');
      if (tap || old[1]!==title || Date.now()-Number(old[0])>60000) {
        write(dedup,Date.now()+'|'+title);
        $notification.post('星动日 · '+title,label,detail,link?{action:'open-url',url:page}:{});
      }
    }
    if (!panel) return $done({});
    const [symbol,color]=icon[state];
    const lines=[label+' · '+(modes[mode]||'模式错误')];
    const enabled=manual && item && (auto||mode==='manual') && !read(monthly) && !read(pending) && cookie;
    const healthy=cookie && fresh() && item && !read(pending) && !read(monthly);
    const saved=read(inventory);
    if (healthy && enabled && saved && !detail.includes(saved) && !link)
      lines.push('会话有效 · '+saved.replace(/^.{11} · /,''));
    lines.push(detail);
    if (enabled && !read('invalid3') && !link && title!=='会话待核验')
      lines.push([timing(),'刷新即提交'].filter(Boolean).join(' · '));
    $done({title:'星动日 · '+title,content:lines.join('\n'),
      icon:symbol,'icon-color':color});
  }
  function report(title,detail,state='warn',link=false) {
    if (!stock && !observe && !preview) write(last,JSON.stringify([title,stamp()+' '+detail,state]));
    console.log('[XDR] '+id+' '+action+' '+title+' '+detail);
    return finish(title,detail,state,true,link);
  }
  // A late wake-up only runs the current slot. Never replay missed slots.
  const slots=[-10,-6,-3,-2,-1,0,1,2,3,4,5,6,7,8,9,10,20,30];
  const opening=Date.parse(day+'T10:00:00+08:00');
  const offset=()=>(Date.now()-opening)/1000;
  const start=offset();
  const round=slots.filter(t=>t<=start).length;
  const scheduled=!panel && !observe && !prepare;
  const finalRound=round===slots.length;
  const fullKey='full33.'+id;
  const confirming=scheduled && action==='open' && read(fullKey)===day;
  function soldOut(detail) {
    if (action==='early') return waiting('开抢前满额，继续观察');
    if (!confirming && !finalRound && offset()<30 && write(fullKey,day))
      return waiting(detail+'，仅再试一次');
    write('stop.'+id,day);
    return report('已领满',detail+'，今日自动领取停止');
  }
  const roundKey='round32.'+id;
  const token=day+'-'+round;
  function clockOK(){
    const t=offset();
    if (prepare) return t>=-30 && t<slots[0];
    return round>0 && t<(finalRound?35:slots[round]) &&
      (action==='early'?t<0:action==='open' && t>=0);
  }
  function waiting(detail) {
    const text='第 '+round+'/'+slots.length+' 轮 · '+detail;
    write(last,JSON.stringify(['等待下一轮',now().slice(11,19)+' '+text,'info']));
    console.log('[XDR] '+id+' '+text);
    return finish('等待下一轮',text,'info',round===1);
  }
  if (!panel && !observe && (!auto || trigger || typeof $cronexp==='undefined' || (!preflight && !clockOK()))) return $done({});
  if (!item || !Object.prototype.hasOwnProperty.call(modes,mode))
    return finish('参数错误','请检查权益编号和 mode','error',tap);
  const yes=x=>[true,1,'1','true'].includes(x);
  const no=x=>[false,0,'0','false'].includes(x);
  function reason(row){
    if (!row) return '第 '+item[1]+' 期未找到该编号';
    if (yes(row.isReceived)) return '列表显示该权益已领取';
    if (yes(row.monthUsed)) return '列表显示本月名额已用';
    if (yes(row.isHide)) return '官方列表标记为隐藏';
    if (yes(row.isRandom)) return '随机权益不支持指定自领';
    if (!no(row.isRandom)) return '缺少明确的普通权益标记';
    if (!/^\d+(\.\d+)?$/.test(String(row.stock)) || Number(row.stock)>100) return '领取比例异常';
    return '';
  }
  function summary(row){
    const problem=reason(row);
    if (problem) return problem;
    if (read('quota34')==='0') return '个人剩余次数为 0，请核对活动页';
    if (Number(row.stock)===100) return no(row.isOwn)&&now().slice(11,19)<'10:00:00'?
      '进度 100% · 10 点再查':'已领满 100%';
    return '已领 '+Number(row.stock)+'% · 未领满';
  }
  function decode(err,res,body) {
    if (err || !res) return {error:'网络异常或超时'};
    const http=Number(res.status||res.statusCode);
    if (http===401) return {error:'请重新登录',login:true};
    if ([301,302,303,307,308].includes(http)) {
      const headers=res.headers||{};
      const location=headers.Location||headers.location;
      return {error:'页面跳转，无法确认登录',login:!location || /login|passport|sign[-_]?in/i.test(location)};
    }
    if (http!==200) return {error:'服务异常 HTTP '+(http||'未知')};
    let json;
    try { json=JSON.parse(body); } catch (_) {return {error:'返回格式异常，请刷新官方页面',login:/登录|login/i.test(String(body))};}
    const data=json && json.data;
    const raw=String(json && (json.msg||json.message||json.errorMsg)||'');
    const login=[json,data].some(x=>x && (no(x.isLogin)||no(x.loggedIn)||no(x.loginStatus)||no(x.isLoggedIn)||String(x.userLevel)==='-2')) ||
      /未登[录陆]|登[录陆]状态异常|请.{0,5}登[录陆]|重新登[录陆]|登[录陆].{0,8}(失效|过期|超时)|会话.{0,6}(失效|过期|超时)|not.?logged|need.?login|unauthorized|(?:session|token).{0,10}(expired|invalid|失效|过期)/i.test(raw);
    if (login) return {login:true,error:'登录已失效，请重新登录'};
    if (!json || !/^-?\d{1,6}$/.test(String(json.status))) return {error:'响应缺少有效状态码'};
    const code=String(json.status);
    const msg=raw.replace(/<[^>]*>/g,'').replace(/[^\u4e00-\u9fff，。！、？]/g,'').slice(0,48);
    return {code,msg,data,login:false};
  }
  function invalidate(expired) {
    write('auth34','');
    write('invalid3',expired?'1':'unknown');
    write('generation34',String(Date.now())+'-'+Math.random());
    write(inventory,'');
    write(scan,'');
    write(last,'');
  }
  function authNotice(expired,notify=true) {
    const tip=expired?guide:'暂时无法核验登录，请稍后重试';
    return finish(expired?'需重新登录':'会话待核验',tip+(panel && cookie?'\n刷新仅核验，不提交':''),'warn',notify,true);
  }
  // The public catalog is accessible to guests. Only the personal quota endpoint
  // can confirm a session. Zero available claims is a valid signed-in response.
  function checkQuota(result,next) {
    if (!current()) return $done({});
    const data=result.data;
    if (result.code!=='1' || !data || !/^\d+$/.test(String(data.enjoycollectabletimes))) {
      // Never carry a previous authentication error into an unrelated network failure.
      invalidate(!!result.login);
      if (!panel && !observe && /429|频繁|限流|验证码/.test(result.error||result.msg||'')) write('stop.'+id,day);
      return authNotice(!!result.login);
    }
    if (!fresh() && read('invalid3')) {
      write(inventory,'');
      write(scan,'');
      write(last,'');
    }
    write('quota34',Number(data.enjoycollectabletimes));
    write('auth34',Date.now());
    write('invalid3','');
    next();
  }
  function verify(next) {
    if (scheduled && !preflight && fresh()) return next();
    $httpClient.get({...options,url:root+'member/func/queryIndexReceive.do',
      headers:{...options.headers,'Cache-Control':'no-cache'}},(e,r,b)=>{
      if (!current()) return fresh()?finish('会话已更新','旧请求已取消，未提交','info'):authNotice(read('invalid3')==='1',false);
      return checkQuota(decode(e,r,b),next);
    });
  }
  function recovered() {
    if (read(pending)) return finish('结果待核实','登录已恢复，请先核对上次领取记录','warn',true,true);
    if (read(monthly)) return finish('本月已处理',read(monthly),'ok',true);
    return finish('登录已验证','本次只核验，未提交'+(observe && (auto||mode==='manual')?'，面板刷新将提交':''),'ok',true);
  }
  function parseList(result) {
    if (result.login) {
      if (current()) invalidate(true);
      return {error:guide,login:true};
    }
    const rows=result.data && result.data.prodList;
    if (result.code!=='1' || !Array.isArray(rows))
      return {error:result.error||result.msg||'列表响应异常',login:result.login};
    return {rows:rows.filter(x=>x && /^\d+$/.test(String(x.id)))};
  }
  function remember(row) {
    write(inventory,stamp()+' · '+summary(row));
  }
  const options={timeout:4,'auto-redirect':false,headers:{
    Cookie:cookie,Referer:page,'User-Agent':read('session.ua')||'Mozilla/5.0',
    'X-Requested-With':'XMLHttpRequest',Accept:'application/json, text/javascript, */*; q=0.01'
  }};
  if (observe) {
    if (typeof $response==='undefined') return $done({});
    const result=decode(null,$response,$response.body);
    if (typeof $request!=='undefined' && $request.headers) {
      const key=Object.keys($request.headers).find(k=>k.toLowerCase()==='cookie');
      if (key && $request.headers[key]!==cookie) return $done({});
    }
    if (action==='quota') {
      if (!cookie || typeof $request==='undefined' || !$request.headers) return $done({});
      const key=Object.keys($request.headers).find(k=>k.toLowerCase()==='cookie');
      if (!key || $request.headers[key]!==cookie) return $done({});
      const announce=!fresh();
      return checkQuota(result,()=>{
        // Discard older in-flight probes when the official page confirms login.
        write('generation34',String(Date.now())+'-'+Math.random());
        return announce?recovered():$done({});
      });
    }
    if (action==='logout') {
      if (result.code==='1' || result.login) {
        invalidate(true);
        write('session.cookie','');
        return authNotice(true);
      }
      return $done({});
    }
    const info=parseList(result);
    if (info.login) return authNotice(true);
    if (info.error) return finish('列表检查失败',info.error,'warn',true,true);
    if (!cookie) return finish(read('invalid3')==='1'?'需重新登录':'未获取会话',guide,'warn',true,true);
    const row=info.rows.find(x=>String(x.id)===id);
    if (!row && String(result.data.phase)!==String(item[1])) {
      if (read('invalid3')) return $done({});
      if (!read(inventory)) return finish('会话待核验','请打开第 '+item[1]+' 期查看目标权益','info',true);
      return $done({});
    }
    const verifyList=fresh()?next=>next():verify;
    return verifyList(()=>{
      remember(row);
      if (read(monthly)) return finish('本月已处理',read(monthly),'ok',true);
      if (read(pending)) return finish('结果待核实','请先核对官方领取记录','warn',true,true);
      return finish('登录已验证',summary(row)+' · 未提交\n'+(auto?schedule:preview?'预览模式仅查询':'回 Surge 刷新即提交'),'info',true);
    });
  }
  if (preflight) {
    // Authentication-only check: never query inventory or submit a claim.
    if (!cookie) return finish('09:57 登录预检','未获取会话，请打开官方页面登录','warn',true,true);
    return verify(()=>finish('09:57 登录预检','登录状态正常，等待 10:00 自动领取','ok',true));
  }
  const done=read(monthly);
  if (scheduled && read(roundKey)===token) return $done({});
  if (!panel && !preflight && (done || read('stop.'+id)===day)) return $done({});
  if (manual && mode==='reset') {
    if (!tap) return finish('核实后解锁','仅确认官方未受理后刷新，随后改回原模式','warn');
    if (Date.now()-Number(read('attempt.'+id))<20000) return finish('请稍候','提交后 20 秒内不能解锁','warn',true);
    if (!write(pending,'')) return finish('解锁失败','请检查本机存储','error',true);
    write(last,'');
    return finish('解锁完成','未提交，请改回所需模式','info',true);
  }
  if ((!stock || !tap) && done) return finish('本月已处理',done,'ok',tap);
  if (scheduled && read(pending) && Date.now()-Number(read('attempt.'+id))<8000) return $done({});
  if (manual && !stock && tap && cookie && read('invalid3')) return verify(recovered);
  if (read('invalid3')==='1' && !stock && read(pending)) return finish('需重新登录','请登录后核对上次领取结果','warn',tap||prepare,true);
  if ((!stock || !tap) && read(pending)) return finish('结果待核实','请查官方记录。确认未受理后用 reset 解锁','warn',tap||prepare,true);
  if (!cookie) return finish(read('invalid3')==='1'?'需重新登录':'未获取会话',guide,'warn',tap||!panel,true);
  if (read('invalid3') && !stock && !prepare)
    return authNotice(read('invalid3')==='1',tap||prepare||scheduled);
  if (panel && !tap && !fresh()) {
    if (read('invalid3')) return authNotice(read('invalid3')==='1',false);
    return finish('会话待核验',stock?'刷新只查四期库存': [timing(),'刷新将核验登录，通过后提交'].filter(Boolean).join(' · '),'warn');
  }
  if (!/^\d{5}$/.test(channel)) return finish('渠道异常',guide,'warn',tap||prepare,true);
  if (panel && !tap) {
    if (stock) return finish('只读预览',(read(inventory)||'会话有效')+'\n'+(read(scan)||'刷新只查四期库存'),'info');
    if (read(last)) {
      try {const [t,d,s]=JSON.parse(read(last));return finish(t,d,s);} catch (_) {}
    }
    return finish(auto?'自动领取':'手动领取',read(inventory)?'会话有效 · '+read(inventory):'会话有效 · 提交前检查库存');
  }
  function query(phase,cb){
    $httpClient.get({...options,url:root+'normal/normalNewProdList?phase='+phase},(e,r,b)=>cb(parseList(decode(e,r,b))));
  }
  function processTarget(info,extra=''){
    if (!current() && fresh()) return finish('会话已更新','旧请求已取消，未提交','info');
    if (info.login || !current() || read('invalid3')) return authNotice(info.login || read('invalid3')==='1');
    // A delayed rate limit still stops subsequent rounds, even after its slot expired.
    if (!panel && info.error && (info.login || info.error.includes('HTTP 429') || /频繁|限流|验证码/.test(info.error))) {
      write('stop.'+id,day);
      if (read(monthly) || read(pending)) return $done({});
      return report('已停止自动领取',info.error,'error',!!info.login);
    }
    if (scheduled && (read(roundKey)!==token || read(monthly) || read(pending) || (!confirming && read('stop.'+id)===day))) return $done({});
    if (scheduled && !clockOK()) {
      if (confirming) return report('复查超时','未提交，今日自动领取停止');
      return $done({});
    }
    if (info.error) {
      if (scheduled && !confirming && !finalRound && info.error==='网络异常或超时') return waiting('查询超时');
      if (stock || preview) write(inventory,stamp()+' · '+info.error);
      return report(info.login?'需重新登录':'库存检查失败',info.error+' · 未提交','error',true);
    }
    if (read('session.cookie')!==cookie) return report('会话已变更','请重新刷新，未提交');
    const row=info.rows.find(x=>String(x.id)===id);
    remember(row);
    const problem=reason(row);
    if (prepare && problem) return report('定时检查异常',problem+'，请检查活动页','warn',true);
    if (stock || preview || prepare) return report(prepare?'定时检查':problem?'请核对权益':'库存已更新',
      summary(row)+(prepare?' · 09:59:50 尝试':extra||' · 未提交'),problem?'warn':'info');
    if (problem) {
      if (scheduled && row) write('stop.'+id,day);
      return report('未提交',problem);
    }
    if (scheduled && Number(row.stock)>=100) return soldOut('库存进度 100%');
    const elapsed=Date.now()-Number(read('attempt.'+id));
    if (read(monthly)||read(pending)||(manual && elapsed<5000))
      return finish('已跳过','已提交或正在处理，请稍后核对','warn',manual);
    if (!write(pending,day)) return finish('未提交','无法写入防重复记录','error',true);
    write('attempt.'+id,Date.now());

    const body='productId='+id+'&receivePhone=&channelCode='+channel+'&isRandom=0&sourece=2';
    $httpClient.post({...options,url:root+'normal/initNormalNewQy',body,
      headers:{...options.headers,'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8'}},(e,r,b)=>{
      const {code,msg,error,login}=decode(e,r,b);
      if (login) {
        if (current()) invalidate(true);
        return finish('需重新登录','领取结果待核实，请登录后检查官方记录','warn',true,true);
      }
      if (error) return report('提交结果未知',error+'，请核实后再试','error',true);
      const ok=code==='1'||code==='15';
      const title=code==='1'?'领取已受理':code==='15'?'本月已领取':'领取失败';
      const eligible=scheduled && !ok && !login &&
        !/频繁|限流|验证码|风控|资格|已领取|次数|禁止/.test(msg);
      const full=eligible && !/未领满|未抢完/.test(msg) && /领满|抢完|领完|已兑完|已售罄|库存不足|名额已满/.test(msg);
      const retry=eligible && !confirming && !finalRound && offset()<30 &&
        !/稍后再试/.test(msg) && /尚未开始|未到领取时间|还未开始|未开放|未到活动时间|未到开抢时间|活动未开始/.test(msg);
      const detail='status='+code+' · '+(code==='1'?'24 小时内核对到账':code==='15'?'本月不再重复领取':msg||'请查看官方页面');
      if (ok && !write(monthly,title+' · '+detail)) return report(title,detail+'，本地记录异常','warn');
      if (full) {
        write(pending,'');
        return soldOut(detail);
      }
      if (!manual && !retry) write('stop.'+id,day);
      write(pending,'');
      if (retry) return waiting(detail);
      return report(title,detail,ok?'ok':'error',!!login);
    });
  }
  if (scheduled && !write(roundKey,token)) return finish('未提交','无法记录轮次','error',true);
  // Reserve the last check before I/O. Even a slow or failed lookup cannot start another round.
  if (confirming && !write('stop.'+id,day)) return finish('未提交','无法记录最后一次复查','error',true);
  return verify(()=>{
    if (scheduled && (!clockOK() || read(roundKey)!==token)) return $done({});
    if (!stock) return query(item[1],processTarget);
    const results={};
    [1,2,3,4].forEach(phase=>query(phase,info=>{
      results[phase]=info;
      if (Object.keys(results).length!==4) return;
      if (!current() && fresh()) return finish('会话已更新','旧请求已取消，未提交','info');
      if (!current() || read('invalid3')) return authNotice(read('invalid3')==='1');
      let total=0,filled=0,failed=0;
      Object.keys(results).forEach(p=>{
        const rows=results[p].rows;
        if (!rows) { failed++;return; }
        total+=rows.length;
        filled+=rows.filter(x=>Number(x.stock)>=100).length;
        console.log('[XDR] Phase '+p+' '+rows.map(x=>x.id+' '+(catalog[x.id]||['其他权益'])[0]+' '+summary(x)).join(' | '));
      });
      const stats='共 '+total+' 项 · 已满 '+filled+' 项'+(failed?' · '+failed+' 期异常':'');
      write(scan,stamp()+' '+stats);
      processTarget(results[item[1]],'\n'+stats);
    }));
  });
})();
