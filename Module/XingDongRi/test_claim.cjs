const vm = require('node:vm'), fs = require('node:fs'), assert = require('node:assert/strict');
const code = fs.readFileSync(__dirname+'/xdr_v3.js','utf8');
const catalog = require('./entitlements.js');
const mock = () => ({'xdr.session.cookie':'dummy'});
function run({db=mock(),mode='manual',id='3453',action='manual',trigger=action==='manual'?'button':'',
  time='09:59:50',stock=100,status='1',msg='',notify=1,missing=false,row={},http=200,failPhase=0,failStatus=500,observeBody,requestCookie,overlap,delay=0,auth={status:'1',data:{enjoycollectabletimes:1}},authHttp=200,date='2026-12-16'}={}) {
  const checks=[],calls=[], notices=[],results=[],gets=[],logs=[];
  const example={id:+id,stock,isOwn:false,isRandom:false,status:0,isHide:null,...row};
  const bodyFor=phase=>JSON.stringify({status:'1',data:{phase,prodList:missing?[]:
    (action==='stock'||mode==='preview')?catalog.filter(x=>x.phase===phase).map(x=>({...example,id:+x.productId})):[example]}});
  vm.runInNewContext(code,{
    $argument:'product_id='+id+'&mode='+mode+'&action='+action+'&notify='+notify,
    console:{log:x=>logs.push(x)},
    $request:{headers:{Cookie:requestCookie||db["xdr.session.cookie"]}},
    $response:{status:http,body:observeBody||bodyFor(1)},
    $trigger:trigger,$cronexp:action==='manual'?undefined:'cron',
    Date:class extends Date {static now(){return Date.parse(date+'T'+time+'+08:00')+(gets.length?delay:0)}},
    $persistentStore:{read:k=>db[k],write:(v,k)=>{db[k]=v;}},
    $notification:{post:(...args)=>notices.push(args)},$done:x=>results.push(x),
    $httpClient:{
      get:(o,cb)=>{
        if(o.url.endsWith('/member/func/queryIndexReceive.do')) {
          checks.push('member');
          return cb(null,{status:authHttp},typeof auth==='string'?auth:JSON.stringify(auth));
        }
        const phase=Number(o.url.slice(-1));
        gets.push(phase);
        if (action!=='stock' && mode!=='preview') assert.equal(phase,catalog.find(x=>x.productId===id).phase);
        cb(null,{status:phase===failPhase?failStatus:http},bodyFor(phase));
      },
      post:(o,cb)=>{
        calls.push(o.body);
        if (overlap) overlap();
        assert.equal(o.body,'productId='+id+'&receivePhone=&channelCode=75628&isRandom=0&sourece=2');
        cb(status===null?'timeout':null,{status:200},JSON.stringify({status,msg}));
      }
    }
  });
  assert.equal(results.length,1);
  return {checks,count:calls.length,notices,gets,logs,title:results[0]?.title,content:results[0]?.content};
}
for (const x of catalog) assert.equal(run({id:x.productId}).count,1);
for(const x of [{mode:'preview'},{trigger:'auto-interval'},{trigger:''},{trigger:'editor'},{missing:true},{db:{}},{id:'9999'},{action:'early'}])
  assert.equal(run(x).count,0);
const early={mode:'auto',action:'early',stock:1},open={...early,action:'open',time:'10:00:00'};
for (const status of [1,15,null,6]) {
  const db=mock();
  assert.equal(run({...early,db,status}).count,1);
  assert.equal(run({...open,db}).count,0);
}
const db=mock();
assert.equal(run({...early,db,status:9,msg:'活动尚未开始'}).count,1);
assert.equal(run({...open,db}).count,1);
assert.equal(run({db}).count,0);
assert.equal(run({...early,stock:100}).count,0);
assert.equal(run({...early,time:'09:59:49'}).count,0);
assert.equal(run({notify:0}).notices.length,0);
assert.match(run({status:15}).title,/本月已领取/);
assert.match(run({status:null}).title,/未知/);
assert.match(run({status:0}).title,/失败/);
assert.match(run({status:1}).title,/受理/);
console.log('OK',catalog.length,'products + manual, cron, retries, locks and notifications');
const first={};
const idle=run({db:first,trigger:'auto-interval'});
assert.match(idle.title,/未获取会话/);
assert.equal(idle.notices.length,0);
assert.equal(run({db:first}).notices[0][3].action,'open-url');
first['xdr.session.cookie']='dummy';
const observe={db:first,action:'observe'};
assert.equal(run(observe).notices.length,1);
assert.equal(run(observe).notices.length,0);
assert.match(run({db:first,action:'stock',trigger:'auto-interval'}).content,/100%/);
assert.equal(run({db:first,http:401}).count,0);
assert.match(run({db:first,trigger:''}).title,/重新登录/);
run(observe);
assert.equal(first['xdr.invalid3'],'');
const scan=run({action:'stock',trigger:'button'});
assert.deepEqual(scan.gets,[1,2,3,4]);
assert.match(scan.content,/共 19 项/);
assert.equal(scan.count,0);
assert(scan.content.split('\n').length<=3);
assert.match(run({action:'stock',trigger:'button',failPhase:4}).content,/1 期异常/);
assert.equal(run({action:'stock',trigger:'auto-interval'}).gets.length,0);
assert.equal(run({...early,action:'prepare',time:'09:59:30'}).count,0);
assert.equal(run({action:'manual',row:{isOwn:false,isHide:'0',isReceived:'false',monthUsed:'0',isRandom:'false'}}).count,1);
for (const row of [{isReceived:'1'},{monthUsed:true},{isHide:true},{isRandom:true},{stock:null}])
  assert.equal(run({row}).count,0);
const race=mock();
run({...early,db:race,overlap:()=>assert.equal(run({db:race}).count,0)});
assert.equal(run({db:race,date:'2027-01-01'}).count,1);
const timeout=mock();
run({db:timeout,status:null});
assert.match(run({db:timeout,mode:'reset'}).title,/稍候/);
assert.match(run({db:timeout,mode:'reset',time:'10:01:00'}).title,/解锁完成/);
assert.equal(run({db:timeout,time:'10:01:01'}).count,1);
assert.equal(run({db:mock(),mode:'preview'}).gets.length,4);
assert.equal(run({mode:'auto',trigger:'auto-interval'}).gets.length,0);
const failure=run({status:-1,msg:'未登录 13800000000 test@example.com'});
assert(!JSON.stringify(failure).includes('13800000000'));
assert(!JSON.stringify(failure).includes('dummy'));
const mod=fs.readFileSync(__dirname+'/XingDongRi-Claim.sgmodule','utf8');
assert.equal((mod.match(/\d{4} — /g)||[]).length,6);
assert.equal((mod.match(/update-interval=30/g)||[]).length,1);
assert.equal((mod.match(/type=cron/g)||[]).length,3);
assert(!mod.includes('claim_v2.js'));
console.log('OK session lifecycle, QQ external item, passive panels, four phases, stale locks, overlapping requests, privacy and module');
const saturated=mock();
for (const t of [early,{...open,time:"10:00:30"}]) {
  const r=run({...t,db:saturated,stock:100});
  assert.equal(r.count,0);
  assert.equal(r.notices.length,1);
}
const noSession={};
for (const [i,t] of [{...early,action:'prepare',time:'09:59:30'},early,open].entries()) {
  assert.equal(run({...t,db:noSession}).notices.length,i===0?1:0);
}
for (const t of [early,open,observe,{action:'stock',trigger:'button'},{}])
  assert.equal(run({...t,db:mock(),notify:0}).notices.length,0);
console.log('OK separate final notices, missing session deduplication, silent mode');
const plan=['09:59:50','09:59:54','09:59:57','09:59:58','09:59:59',
  ...Array.from({length:11},(_,i)=>'10:00:'+String(i).padStart(2,'0')),'10:00:20','10:00:30'];
assert(mod.includes('"50,54,57,58,59 59 9 * * *"'));
assert(mod.includes('"0,1,2,3,4,5,6,7,8,9,10,20,30 0 10 * * *"'));
function sequence(options) {
  const shared=mock();
  return plan.map((time,i)=>{
    const config={...(i<5?early:open),time,db:shared,...options(i)};
    const result=run(config);
    assert.equal(run(config).count,0,'duplicate '+time);
    return result;
  });
}
const notOpen={status:9,msg:'活动尚未开始'};
const attempts=sequence(()=>notOpen);
assert.deepEqual(attempts.map(r=>r.count),Array(18).fill(1));
assert.equal(attempts.flatMap(r=>r.notices).length,2);
assert.deepEqual(sequence(i=>i<5?notOpen:{}).map(r=>r.count),plan.map((_,i)=>Number(i<=5)));
assert.deepEqual(sequence(i=>({stock:i<6?100:10})).map(r=>r.count),plan.map((_,i)=>Number(i===6)));
assert.equal(sequence(()=>({stock:100})).flatMap(r=>r.notices).length,2);
for(const reason of [{status:15},{status:null},{status:9,msg:'操作频繁，活动尚未开始'},{status:9,msg:'未获得资格'}])
  assert.equal(sequence(()=>reason).reduce((s,r)=>s+r.count,0),1);
assert.equal(sequence(()=>({http:429})).flatMap(r=>r.gets).length,1);
assert.equal(run({...open,time:'10:00:36'}).count,0);
assert.equal(run({...early,time:'10:00:00'}).count,0);
console.log('OK 18 slots, no replay, delayed availability, exact opening, terminal responses and rate limit');
const slow=mock();
assert.equal(run({...early,db:slow,time:'09:59:59',delay:1100}).count,0);
assert.equal(run({...open,db:slow}).count,1);
const limited=mock();
run({...early,db:limited,time:'09:59:59',delay:1100,http:429});
assert.equal(run({...open,db:limited,time:'10:00:01'}).gets.length,0);
const busy=mock();
run({...early,db:busy,time:'09:59:59',...notOpen,overlap:()=>assert.equal(run({...open,db:busy}).count,0)});
assert.equal(run({...open,db:busy,time:'10:00:01'}).count,1);
console.log('OK slow query, late 429 and pending submission across 10:00:00');
const fullRun=sequence(()=>({stock:100}));
assert.equal(fullRun.flatMap(r=>r.gets).length,7);
assert.match(fullRun[6].notices[0][0],/已领满/);
const sold={status:9,msg:'今日已领满'};
const responseFull=sequence(i=>i<5?notOpen:sold);
assert.equal(responseFull.reduce((n,r)=>n+r.count,0),7);
assert.equal(responseFull.flatMap(r=>r.gets).length,7);
const released=sequence(i=>i<5?notOpen:i===5?sold:{});
assert.match(released[6].notices[0][0],/受理/);
for (const after of [notOpen,{http:500},{delay:1300},{stock:100},{status:null}]) {
  const results=sequence(i=>i<5?notOpen:i===5?sold:after);
  assert.equal(results.flatMap(r=>r.gets).length,7);
}
const nextDay=mock();
run({...open,db:nextDay,stock:100});
run({...open,db:nextDay,stock:100,time:'10:00:01'});
assert.equal(run({...open,db:{...nextDay},date:'2026-12-17'}).count,1);
assert.equal(run({db:nextDay,time:'10:01:00'}).count,1);
console.log('OK full inventory, sold-out reply, restock, one final check, manual and next day');
const expired={status:'1',data:{isLogin:false,enjoycollectabletimes:0}};
for (const opt of [{auth:expired},{auth:{status:'1',data:{userLevel:'-2',enjoycollectabletimes:0}}},
  {auth:{msg:'登录已过期'}},{authHttp:302},{authHttp:401},{auth:'<html>登录</html>'}]) {
  const state=mock();
  const a=run({db:state,stock:5,...opt});
  assert.match(a.title,/重新登录/);
  assert.equal(a.gets.length+a.count,0);
  const guest=run({...observe,db:state,stock:5,...opt});
  assert(!JSON.stringify(guest).includes('未领满'));
  assert.equal(state['xdr.invalid3'],'1');
  assert.match(run({action:'stock',db:state,trigger:'auto-interval'}).title,/重新登录/);
  assert.equal(run({...open,db:state}).count,0);
  assert.match(run({db:state,action:'stock',trigger:'button',stock:5}).content,/未领满/);
}
for (const auth of [{status:'1',data:{prodList:[]}},'bad json',{status:0}]) {
  const a=run({auth,stock:5});
  assert.equal(a.count,0);
  assert.match(a.title,/待核验/);
}
const zero=run({auth:{status:1,data:{enjoycollectabletimes:0}},mode:'preview',stock:5});
assert.match(zero.content,/次数为 0/);
const logoutDB=mock();
run({...observe,db:logoutDB});
run({db:logoutDB,action:'logout',observeBody:'{"status":"1"}'});
assert.equal(logoutDB['xdr.session.cookie'],'');
assert.match(run({db:logoutDB}).title,/重新登录/);
const freshDB=mock();
assert.equal(run({...early,action:'prepare',db:freshDB,time:'09:59:30'}).checks.length,1);
assert.equal(run({...early,db:freshDB,stock:100}).checks.length,0);
assert.match(run({db:freshDB,action:'stock',trigger:'auto-interval',time:'10:01:00'}).title,/待核验/);
assert.equal(run({db:freshDB,stock:5,auth:expired}).count,0);
assert(mod.includes('XDR-Logout') && mod.includes('xdr_v3.js?v=36'));
console.log('OK guest catalog, login redirects, invalid JSON, zero quota, expiry, logout and recovery');
const mixed=run({action:'stock',trigger:'button',stock:5,failPhase:3,failStatus:401});
assert.match(mixed.title,/重新登录/);
assert(!mixed.content.includes('未领满'));
const capture=fs.readFileSync(__dirname+'/capture_session.js','utf8');
const jar=mock();
jar['xdr.auth34']='12345';
function visit(headers) {
  vm.runInNewContext(capture,{$request:{headers},$persistentStore:{read:k=>jar[k],write:(v,k)=>{jar[k]=v;}},$done:()=>{}});
}
visit({Cookie:'dummy'});
assert.equal(jar['xdr.auth34'],'12345');
visit({Cookie:'changed'});
assert.equal(jar['xdr.auth34'],'');
visit({});
assert.equal(jar['xdr.session.cookie'],'');
assert.equal(jar['xdr.invalid3'],'1');
console.log('OK partial 401 response, changed session, removed session');
assert.equal(mod.split('[Panel]')[1].trim().split('\n').length,1);
assert(!mod.includes('XDR-Stock-Scan'));
const unified=mock();
const previewPanel=run({db:unified,mode:'preview',stock:17});
assert.equal(previewPanel.count,0);
assert.deepEqual(previewPanel.gets,[1,2,3,4]);
assert.equal(previewPanel.logs.filter(x=>x.includes('Phase')).length,4);
for(const mode of ['manual','auto','preview']) {
  const state=run({db:unified,mode,trigger:'auto-interval',time:'09:59:51'});
  assert.equal(state.gets.length+state.checks.length+state.count+state.notices.length,0);
  assert.match(state.content,/17%/);
  if(mode==='auto') assert.match(state.content,/09:59:54/);
  assert.equal(state.content.includes('刷新即提交'),mode!=='preview');
}
assert.equal(run({db:unified,mode:'auto'}).count,1);
const completed=run({db:unified,mode:'auto',trigger:'auto-interval'});
assert.match(completed.title,/本月已处理/);
assert(!completed.content.includes('刷新即提交'));
console.log('OK single panel, preview logs, safe refresh, next slot and monthly completion');
const personal={action:'quota',observeBody:JSON.stringify({status:'1',data:{enjoycollectabletimes:0}})};
for(const mode of ['manual','auto']){
  const session=mock();
  run({db:session,mode,auth:expired});
  const retry=run({db:session,mode});
  assert.equal(retry.checks.length,1);
  assert.match(retry.title,/登录已验证/);
  assert.equal(retry.count+retry.gets.length,0);
  assert.equal(run({db:session,mode}).count,1);
}
const back=mock();
run({db:back,auth:expired});
assert.match(run({db:back,authHttp:503}).title,/待核验/);
assert.equal(back['xdr.invalid3'],'unknown');
assert.equal(run({db:back,...personal,requestCookie:'old'}).notices.length,0);
assert.equal(back['xdr.invalid3'],'unknown');
const ok=run({db:back,...personal});
assert.equal(ok.checks.length+ok.count+ok.gets.length,0);
assert.equal(back['xdr.invalid3'],'');
assert.equal(back['xdr.quota34'],'0');
assert.equal(run({db:back,trigger:'auto-interval'}).count,0);
run({db:back,auth:expired});
back['xdr.pending.3453']='pending';
assert.match(run({db:back}).title,/待核实/);
assert.equal(back['xdr.pending.3453'],'pending');
visit({Cookie:'new'});
assert.equal(jar['xdr.invalid3'],'unknown');
run({db:jar,...personal});
assert.equal(jar['xdr.invalid3'],'');
for(const name of ['XDR-Capture-Session','XDR-Check-Login']){
  const pattern=mod.split('\n').find(l=>l.startsWith(name+' =')).split('pattern=')[1].split(',script-path')[0];
  const matches=new RegExp(pattern);
  assert(matches.test('https://qqt.cmicrwx.cn/2016tyjf/xhmqqthy/member/func/queryIndexReceive.do'));
  assert(!matches.test('https://qqt.cmicrwx.cn/2016tyjf/xhmqqthy/member/func/other.do'));
}
console.log('OK same-session recovery, new session, stale response, zero quota, pending lock, no claim on recovery');
