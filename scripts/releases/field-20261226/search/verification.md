# 2026 年 12 月 26 日发布与搜索验收

正式版本 `f3f838dc4e4efd03349c96dfcb278da17eb5ecb2` 于北京时间 10:24:02 切换完成。两个 Linux 运行包均在本地构建，通过 Git 交付。第一次预估资源不足时原服务继续运行，重新检查通过后才激活。两个服务均正常运行，重启计数为零，自动恢复定时器已退出。

- 本地对照 1,146 个请求，去重得到 734 个变更网址，与提交清单逐一相同。原有 SEO 字段、站内链接及商家目标核对通过。
- 公网检查 33 个关键页面、6 份站点地图、6 条重定向、100 个内容页面、5 个主站热点、16 个房间热点、47 个房间及卡片购买入口、56 项 QA 接口检查。没有访问商家或下单。
- 独立核对 122 个脚本和样式及 27 个场景资源，内容与本地一致。页面和资源验收中遇到的连接错误及对应复核结果列在 [public-rechecks.json](../public-rechecks.json)。页面报告与静态资源报告分别保存。
- GitHub 已接收分站运行包并提示压缩包约 62.25 MiB，超过其建议的 50 MiB。可按后续发布实际增长情况单独评估体积。

## Google Search Console

使用 [madabase.com 域名资源](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Amadabase.com)提交并刷新。所有地图均弹出 `Sitemap submitted successfully`。六个首页逐一检查完整 URL 后各请求一次，均见到 `Indexing requested` 和 `URL was added to a priority crawl queue.`

| 站点 | Submitted | Last read | Status | 发现页数 | 首页 |
|---|---|---|---|---:|---|
| madabase.com | Dec 26, 2026 | Dec 26, 2026 | Success | 13 | 已加入优先抓取队列 |
| network.madabase.com | Dec 26, 2026 | Dec 26, 2026 | Success | 187 | 已加入优先抓取队列 |
| smarthome.madabase.com | Dec 26, 2026 | Dec 26, 2026 | Success | 257 | 已加入优先抓取队列 |
| homeoffice.madabase.com | Dec 26, 2026 | Dec 26, 2026 | Success | 250 | 已加入优先抓取队列 |
| baby.madabase.com | Dec 26, 2026 | Dec 26, 2026 | Success | 245 | 已加入优先抓取队列 |
| pets.madabase.com | Dec 26, 2026 | Dec 26, 2026 | Success | 193 | 已加入优先抓取队列 |

发现页数合计 1,145。抓取排队、通知接收和实际收录分别统计。

## IndexNow

只提交正文或链接发生变化的规范网址。智能家居、家庭办公和宠物站第一轮读取超时，尚未提交。复核时保留了已接收的三批，在完整检查其余各站页面后才补交。

| 站点 | URL 数 | HTTP | UTC 回执时间 |
|---|---:|---:|---|
| madabase.com | 5 | 200 | 2026-12-26T02:37:39+00:00 |
| network.madabase.com | 11 | 200 | 2026-12-26T02:37:51+00:00 |
| smarthome.madabase.com | 194 | 200 | 2026-12-26T02:54:23+00:00 |
| homeoffice.madabase.com | 185 | 200 | 2026-12-26T02:56:47+00:00 |
| baby.madabase.com | 187 | 200 | 2026-12-26T02:45:31+00:00 |
| pets.madabase.com | 152 | 200 | 2026-12-26T02:58:26+00:00 |

六批共 734 个不同网址，均收到 HTTP 200。已核对 [回执汇总](summary.json) 和实际网址清单。

本地运行 `npm run search:check -- field-20261226` 和 `npm run search:watch` 均返回 `complete=true`、`pending=[]`，无历史缺项。运维脚本版本 `a08ce5a7bedad58991d2d9b9a16fe010c37688d1` 通过 21 项离线测试。针对网络异常，只读请求使用独立响应重试，不对结果不明的 IndexNow 提交执行重发。复跑 1,146 项页面请求及房间验收，前后结果一致。
