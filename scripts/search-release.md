# 上线后的搜索通知

适用主站 madabase.com 和 network、smarthome、homeoffice、baby、pets 五个分站。使用本地工作区运行，保留服务器只拉 Git 发布包的流程。用户已授权这些站点每次上线后提交变更和核对回执。其他域名、草稿和预览不在范围内。

## 每次发布

运行包的上传及恢复使用[发布包保留与回滚流程](runtime-release.md)。新版本回执使用上传命令返回的 `branch`、`revision`、`localSource`，另记生产原运行目录对应的 `priorRuntime`。生产回执落盘并尝试搜索通知后，验收命令独立检查发布包保留情况。保留检查失败不改变搜索结果，按保留流程单独补做，避免重复通知。

1. 每个版本使用独立的 `scripts/releases/<版本>/`。从上个版本复制脚本时不要复制生产回执或 search 目录。使用同一版 compare-pages.py 分别采集旧、新运行包的完整 HTML 快照。新版比较脚本在本地验收通过时自动产生 `search/candidates.json`。若发布采用其他验收器，用相同格式的两个快照运行 `npm run search:stage -- <版本> --before <旧快照> --after <新快照>`。仅图像或交互逻辑变动且正文未变时，可以通过重复的 `--also <完整网址>` 显式加入已核实改动的页面。核对增删数量，排除未修改的路径。此阶段不对外提交。
2. 本地打包、Git 上传、服务器拉取后验证运行目录、回滚状态、构建标识、公网页面和 sitemap。使用 rooms-20261223 同格式的 artifact.json、public-acceptance.json 和 production-receipt.json，后者须包含当前 Git 提交、激活时间和两个包的线上验收记录。只有发布成功才继续。在常用本地工作区保存验收证据，令补漏任务可见。准备好已经核实的生产回执 JSON，激活时间须含时区，版本号、构建标识和包摘要均取自本次实际验收。
3. 通过 `npm run release:accept -- <版本> --receipt <本次生产回执文件>` 完成验收。也可省略 --receipt，从标准输入提供 JSON。命令核对验收结果、两个构建标识和包摘要，在版本目录保存 production-receipt.json 后自动触发通知。现有回执不可覆盖。中断后可运行 `npm run search:publish -- <版本>` 恢复。脚本检查六站公网构建标识，按主机校验 sitemap 成员、canonical、索引指令和公开所有权文件，再按域名向 IndexNow 发送实际变更。记录存于该版本 search 目录。0 表示回执齐全，2 表示仍有待办，1 表示存在阻断或不确定结果。出错后仍可用 `npm run search:check -- <版本>` 查看缺口。索引通知失败应保留网站、报出未完成项。
4. 对 summary.json 的 pending 数组逐个完成 Google 步骤，再运行 `npm run search:check -- <版本>`。回读结果 complete 为 true 且 pending 为空后才报告通知完成。保存本地证据。不要把会话、密码、账号、Cookie 或未公开网址写入仓库。

### 公网页面读取中断

IndexNow 提交前会逐页核对线上版本、规范网址和索引指令。单个页面在常规重试后仍有临时网络错误时，脚本先检查同批其他页面，再顺序补查中断项。检查未通过的主机不会提交。批次中断过多时停止该批次，保留其他主机的处理结果。

如果需要恢复，先检查该版本的搜索回执。仅在核实当前生产版本后运行 `npm run search:publish -- <版本>`。脚本只发送没有回执文件的主机批次。已有记录的批次即使状态未知也不会重发。

## Google Search Console

使用已登录的 Chrome，打开 [madabase.com 域名资源](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Amadabase.com)。首次提交只处理明确列为 missing 的任务。执行动作前用命令领取，并检查输出的精确网址。以下命令的版本、种类和主机取自当前清单。

```sh
python3 scripts/search_release.py claim <版本> --kind <sitemap或homepage> --host <域名>
python3 scripts/search_release.py confirm <版本> --kind <种类> --host <域名> --evidence "<实际回执>"
python3 scripts/search_release.py block <版本> --kind <种类> --host <域名> --evidence "<阻断原因>"
```

- sitemap 任务提交受影响站点的完整 sitemap.xml 地址。核对提交成功对话框，刷新列表，回读同网址的 Submitted、Last read、Success 和发现页数。保存英文回执，含完整网址和实际日期，如界面为其他语言可附对应翻译。提交日期须符合本次操作。没有刷新读取日期时如实记录。
- homepage 任务仅用于变动首页。网址检查出来后核实页面当前显示的完整 URL，等待上一个结果消失。点击 Request indexing 并等到 Indexing requested 和 priority crawl queue 回执后才确认。仅 URL is on Google 不能证明刚刚提交。不要提交商家网址。
- 每个任务在 claim、confirm、block 之间只执行一次外部动作。遇到已领取、结果未知、超时、验证码、授权缺失或配额限制，先回读实际状态。已有确认可补记证据，无法证实时保留阻断项并报告。无法从现有回执判断是否送达时禁止自动重发。出现验证码或登录时交由用户在原界面处理。
- IndexNow 的 HTTP 200 计为已接收，202 等待进一步验证，超时保留 unknown。已确认、已发但未确认的批次都不会自动重发。可在 [Bing IndexNow](https://www.bing.com/webmasters/indexnow?siteUrl=https://madabase.com/) 辅助核对主机和近期计数，明细可能延迟。抓取排队与搜索收录分别报告。

### 首页请求遇到当日配额限制

当 GSC 返回 Quota Exceeded 时，记录具体网址、实际提示和是否已发送，停止同一资源当天的后续请求。仅当 Google 明确拒绝该次请求时，使用 `block` 加 `--quota-result rejected`。已领取且确定从未发送的后续请求可以加 `--quota-result not-sent`。证据必须包含完整网址与 Quota Exceeded。超时、登录、验证码、已经排队或其他结果不明确的情况一律不得加这两个标记。

隔天且距记录已满 24 小时，先核对最新生产版本和现有回执。仅对确定未送达且仍需执行的单个首页，运行 `python3 scripts/search_release.py reclaim-quota <版本> --kind homepage --host <完整域名>`。该命令核对版本、保留原始记录并重新领取，本身不会发送请求。核对输出后按原有流程发起一次、回读结果并 confirm 或 block。遇到新的配额限制就停下。常规 watch 不会自动重发已领取的 Google 任务。

## 补漏

本地 Codex 定时运行 `npm run search:watch`，依据 activatedAt 选取最新生产回执，比较公网与本地构建标识。正常发布立即走上面的流程。补漏时完成遗漏的 IndexNow 和 GSC 工作，不重复提交已确认项目。发现线上版本与本地回执不同、缺少清单、校验失败或仍有异常时报告。未通过验收的版本不得发起通知。连续发布时还会检查此前带搜索记录的版本，报告遗留缺口，只对当前线上版本发起通知。没有新发布或未完成项时静默结束。
