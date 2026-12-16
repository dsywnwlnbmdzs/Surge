// Read the selected item's official list response, without making extra requests.
(function () {
  try {
    const id = ($argument.match(/(?:^|&)product_id=(\d+)(?:&|$)/)||[])[1];
    const json = JSON.parse($response.body);
    const list = json && json.data && json.data.prodList;
    const item = Array.isArray(list) && list.find(x=>x && String(x.id)===id);
    const key = 'xdr.checked.'+id;
    if (item && String(json.status)==='1' && !/(?:^|&)notify=0(?:&|$)/.test($argument)
        && Date.now()-Number($persistentStore.read(key)||0)>60000) {
      $persistentStore.write(String(Date.now()),key);
      const ratio = /^\d+(\.\d+)?$/.test(String(item.stock)) ? '已领 '+item.stock+'%' : '领取比例未知';
      $notification.post('星动日 · 列表已更新','权益 '+id,ratio+' · 未提交领取');
    }
  } catch (_) { /* The original page still receives the unmodified response. */ }
  $done({});
})();
