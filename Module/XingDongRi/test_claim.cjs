const vm = require('node:vm'), fs = require('node:fs'), assert = require('node:assert/strict');
const code = fs.readFileSync(__dirname+'/claim_v2.js','utf8');
const catalog = require('./entitlements.js');
const mock = () => ({'xdr.session.cookie':'dummy'});
function run({db=mock(),mode='manual',id='3453',action='manual',trigger=action==='manual'?'button':'',
  time='09:59:50',stock=100,status='1',msg='',notify=1,missing=false}={}) {
  const calls=[], notices=[],results=[];
  vm.runInNewContext(code,{
    $argument:'product_id='+id+'&mode='+mode+'&action='+action+'&notify='+notify,
    $trigger:trigger,$cronexp:action==='manual'?undefined:'cron',
    Date:class extends Date {static now(){return Date.parse('2026-12-16T'+time+'+08:00')}},
    $persistentStore:{read:k=>db[k],write:(v,k)=>{db[k]=v;}},
    $notification:{post:(...args)=>notices.push(args)},$done:x=>results.push(x),
    $httpClient:{
      get:(o,cb)=>{
        assert(o.url.endsWith('phase='+catalog.find(x=>x.productId===id).phase));
        cb(null,{status:200},JSON.stringify({status:1,data:{prodList:missing?[]:[{id:+id,stock,isRandom:false}]}}));
      },
      post:(o,cb)=>{
        calls.push(o.body);
        assert.equal(o.body,'productId='+id+'&receivePhone=&channelCode=75628&isRandom=0&sourece=2');
        cb(status===null?'timeout':null,{status:200},JSON.stringify({status,msg}));
      }
    }
  });
  assert.equal(results.length,1);
  return {count:calls.length,notices,title:results[0]?.title};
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
