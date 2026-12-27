# 六站场景版发布验收

北京时间 2026 年 12 月 27 日 10 时 38 分，主站与五个分站在同一次事务中切换。[生产回执](../production-receipt.json)记录 Git 提交、运行包摘要、服务状态和切换时间。源站验证了 39 个重点页面与六份站点地图。两个服务自动重启次数均为零，切换结束后回滚计时器已停止。

## 购物和内容

五个分站各加入 20 个选购场景和 40 个美国站商品。与旧站 453 个编号核对后净增 200 个。主站汇集所有新选项，使用商品所属分站的追踪 ID。详情见[选购核对页](../../../../docs/scenario-program/catalog.html)、[最终链接](../../../../docs/scenario-program/evidence.csv)和[替换明细](../../../../docs/scenario-program/replacements.csv)。

[本地验收](../local-acceptance.json)通过 1,069 个地址，含 6 个新页面。[旧页面对照](../seo-parity.json)未发现预期外的元数据变化或既有购买去向丢失。除身份和标签核验外，[浏览器回归](../local-clicks.json)还逐一点击主站桌面 200 个和分站移动端 200 个按钮。外部请求全在本机拦截，比较新窗口地址，避免制造联盟点击。

[公网验收](../public-acceptance.json)检查 39 个页面、89 条跳转及 6 份站点地图。[脚本与样式](../public-asset-integrity.json)共 128 项与本地文件逐字节一致。首次网络连接有中断，重试后全部通过。[互动房间和商品事件](../public-rooms.json)与[购物接口](../public-api-acceptance.json)共 76 个 QA 用例。另见[场景工具](../public-field.json)、[指南](../public-topics.json)和[视觉资源](../public-studio.json)。

## 搜索回执

| 新页面 | 站点地图网址数 | 通知网址数 | IndexNow | Google 站点地图 | Google 首页 |
|---|---:|---:|---|---|---|
| [baby.madabase.com](https://baby.madabase.com/setups) | 227 | 24 | [HTTP 200](indexnow-baby.madabase.com.json) | [confirmed](gsc-sitemap-baby.madabase.com.json) | [blocked](gsc-homepage-baby.madabase.com.json) |
| [homeoffice.madabase.com](https://homeoffice.madabase.com/setups) | 234 | 25 | [HTTP 200](indexnow-homeoffice.madabase.com.json) | [confirmed](gsc-sitemap-homeoffice.madabase.com.json) | [blocked](gsc-homepage-homeoffice.madabase.com.json) |
| [madabase.com](https://madabase.com/setups) | 14 | 2 | [HTTP 200](indexnow-madabase.com.json) | [confirmed](gsc-sitemap-madabase.com.json) | [confirmed](gsc-homepage-madabase.com.json) |
| [network.madabase.com](https://network.madabase.com/setups) | 188 | 24 | [HTTP 200](indexnow-network.madabase.com.json) | [confirmed](gsc-sitemap-network.madabase.com.json) | [blocked](gsc-homepage-network.madabase.com.json) |
| [pets.madabase.com](https://pets.madabase.com/setups) | 176 | 25 | [HTTP 200](indexnow-pets.madabase.com.json) | [confirmed](gsc-sitemap-pets.madabase.com.json) | [blocked](gsc-homepage-pets.madabase.com.json) |
| [smarthome.madabase.com](https://smarthome.madabase.com/setups) | 229 | 25 | [HTTP 200](indexnow-smarthome.madabase.com.json) | [confirmed](gsc-sitemap-smarthome.madabase.com.json) | [blocked](gsc-homepage-smarthome.madabase.com.json) |

[回执汇总](summary.json)使用各服务实际确认的状态。接收通知和进入抓取队列之后，搜索引擎仍会独立决定抓取与收录。

## 12 月 27 日的 Google 结果

六次站点地图提交均显示成功。刷新列表后，每份地图的提交日期和读取日期均为 12 月 27 日，状态均为 Success，发现网址总数由 1,062 增至 1,068。

主站首页收到优先抓取队列回执。家庭网络、智能家居和居家办公的首页抓取请求收到 Quota Exceeded。母婴和宠物首页仅做了网址检查，未发送抓取请求。12 月 28 日北京时间 11 时 30 分已安排一次本地补交检查，届时仅在版本仍匹配且未送达记录明确时处理。是否补交成功以各自的后续回执为准。
