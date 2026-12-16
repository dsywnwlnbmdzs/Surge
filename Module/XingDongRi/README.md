# 星动日 Surge 模块

当前状态：**仅本地预检，未启用领取或定时抢领**。

导入 `XingDongRi-Claim.sgmodule`，设置 `product_id`，保持 `mode=preview`。打开权益页面以捕获当前会话，再刷新 Surge 面板。脚本不输出 Cookie 内容，也不发送领取请求。

后续待确认：19 项权益的准确 ID / phase / channelCode / isRandom 映射；实际 `initNormalNewQy` POST 请求体、必要签名与成功状态；10:00 Asia/Shanghai 定时执行和幂等策略。仅凭 `addOperationsClickLog1.do` 的 200 空响应不能认定权益领取成功。

安全：会话仅保存在 Surge 本地 persistentStore。共享配置、日志和仓库不得包含真实 Cookie、JSESSIONID 或令牌。