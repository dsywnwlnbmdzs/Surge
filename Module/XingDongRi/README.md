# 星动日 Surge 模块

## 当前已恢复的权益顺序
1. QQ音乐豪华绿钻月卡：productId=3453，phase=1
2. 哔哩哔哩月度大会员：productId=3432，phase=2
3. 喜马拉雅会员月卡：productId=3460，phase=1
4. WPS超级会员月卡：productId=3458，phase=2

公共参数记录：channelCode=75628，isRandom=0；receivePhone 在自领场景留空。
映射源文件：`entitlements.js`。

## 接口与状态
领取接口：`POST /2016tyjf/xhmqqthy/normal/initNormalNewQy`。
请求字段记录：`productId`、`receivePhone`、`channelCode`、`isRandom`、`sourece`（服务端原字段拼写）。
响应：`status=1` 表示领取成功；`status=15` 表示本月已领取。成功提示为权益将在 24 小时内下发。

## 当前实现状态
Surge 模块目前仍是会话捕获和本地预检版本，未发送领取 POST。尚未恢复 `sourece` 的实际值、领取请求的准确编码/请求体格式，以及用于查询库存/领取比例的接口及参数。因此不能把这些值猜出来后直接上线自动领取。

成功通知、当月已领取通知、库存不足通知和接口错误通知应按真实响应分类；北京时间 10:00 定时任务应在请求格式和响应分类验证后启用。
