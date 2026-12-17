# Madabase 发布记录 · 2026 年 12 月 17 日

北京时间 11:35:33，主站和五个分站切换至 [482a3813](https://github.com/bingmada/madabase/commit/482a3813f752ccca165b2bb96b4834caab6903cd)。GitHub 分支 `codex/decision-tools-deploy-20261217`、服务器检出和运行记录的提交号一致。上一运行版本为 `24b6e4b4`。

## 访客可以使用的功能

- [Deco 接线工具](https://network.madabase.com/guides/deco-be63-ethernet-backhaul-setup)提供路由和 AP 两种接线图。支持 BE25、BE63、BE67、BE85 的美国版端口配置。按同一接线点计算，提示双重路由、回路、接错位置和端口不足。支持下载清单和分享链接。多层交换机或混合组网需逐段核对，实际协商速率以设备为准。
- [Tapo 选购页](https://smarthome.madabase.com/guides/tapo-p125m-vs-p110m)并列 P110M 与 P125M，按能耗需求、第三方平台、插座条件和数量给出选择。用户可保留现有插座。型号页分别指向 B0DKG52WQ4 和 B0BXMNJDW3。仅核对站内登记及链接去向，本次没有访问带联盟标记的商家页面或核验实时库存和卖家。
- [Xfinity 设置判断](https://network.madabase.com/guides/xfinity-gateway-bridge-mode-vs-own-router-guide)按结果提供下一步操作。主站、分站首页、搜索、以太网工具和型号详情补充了相关入口。

## 发布过程与核验

两套独立运行包在本地用 Node 20 构建，写入 Git 后再次核对 SHA-256。服务器从 GitHub 拉取固定提交，使用独立目录，原工作区保留。服务器没有安装依赖或构建。主站使用 systemd 的运行目录，分站同步切换已有的 current 软链接。旧版静态资源和恢复路径保留。

| 验收 | 结果 |
|---|---|
| 本地 | [1,146 项页面检查和 109 个静态资源](local-acceptance.json)，[16 个 API 用例](local-api-acceptance.json) |
| 运行包 | [两个构建标识、大小和哈希](artifact.json)均匹配 |
| 源站 | [33 个关键页面、109 个静态资源、16 个 API 用例](production-receipt.json)通过，两个服务正常，切换后检查时自动重启数均为零 |
| 公网 | [33 页、6 个重定向、6 份站点地图](public-acceptance.json)与[16 个 API 用例](public-api-acceptance.json)通过。109 个资源均在两种独立下载方式下匹配本地包，原客户端的传输异常见下文 |
| 浏览器 | [桌面和移动视口](browser-acceptance.json)核对选择结果、分享恢复和型号去向。[首页及指南链接](public-links.json)已核验，搜索结果页按原有设置不进入站点地图 |

接线测试覆盖 5,184 组输入的序列化和恢复，另外核验关键分支与型号。40 项发布控制器模拟测试通过。旧版网络改版测试仍按 167 个入口断言，12 月 15 日增加的两个 eero 型号及一篇比较使当前目录达到 170 个入口。此次保留原快照，另对现有 170 个入口及其跳转执行检查。

## 公网静态资源交叉核对

首轮 Python urllib 请求中有 36 个静态资源读取中断。用相同参数[重试这 36 个](public-retry-integrity.json)后仍有 28 个中断，改为[接受 gzip](public-gzip-retest.json)后仍有 10 个中断。保留这些记录，暂时无法判断原因。

独立验证使用首轮页面实际引用的同一组 109 个资源地址。[HTTP/1.1 长连接](public-asset-integrity.json)和[支持 HTTP/2、自动解压的 curl 请求](public-compressed-integrity.json)取得的 109 份响应内容均逐字节匹配本地运行包，后者均一次成功。Chrome 公网桌面和移动布局实测均能操作。未观察到文件缺失、版本错配或交互失败。单一网络的观察无法排除其他地区或客户端存在传输问题。

## 后续复盘

生产统计表的事件类型从 10 类扩为 13 类。所有类型在事务中试写并回滚，未提交测试事件。QA 接口请求没有写入业务统计。12 月 16 日 UTC 完整日按已存事件分别有 29 个内容浏览会话、6 个商家入口展示会话、16 个选购区展示会话。各组可能重叠。

新事件版本为 `decision-20261217`。可通过[聚合报表](../../../apps/affiliate/scripts/report-shopping-production.mjs)按来源、设备和页面比较完成、保留设备、保存动作、进入型号和同一型号商家点击。建议以 12 月 18 日至次年 1 月 14 日的 28 个 UTC 完整日为首个观察窗口。未知来源和站内访问分开看。页面版本、保存意向和商家点击不能证明访客国家、成功下载或订单成交。
