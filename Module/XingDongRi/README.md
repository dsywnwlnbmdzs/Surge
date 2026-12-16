# 星动日 Surge 模块（安全预检版）

导入 `XingDongRi-Claim.sgmodule`。Arguments 说明：
- `product_id`：权益产品数字 ID，默认 `3453`。
- `mode`：目前只支持 `preview`，不提交领取请求。
- `notify`：`1` 开启系统通知；`0` 关闭。

打开星动日权益页面，模块自动捕获 Cookie 并立即进行本地预检；成功或失败发送 Surge 系统通知。相同会话、相同预检结果不重复通知。也可刷新面板手动重新预检。

**预检成功不代表权益领取成功。** 真实领取接口请求体、19 项权益映射及响应语义尚待核实，当前版本不会调用领取接口或设置 10:00 定时抢领。

安全：Cookie 仅保存在 Surge persistentStore；脚本不输出 Cookie、JSESSIONID 或令牌。Surge 系统通知需在设备设置中允许。