# 六站选购体验整改清单

| 工作 | 验收依据 |
|---|---|
| 盘点既有购买目标 | inventory.csv、seeds.csv 和版本目录中的 previous-asins.json |
| 补齐最初 38 条厂商直连核对 | rechecked-38.json 包含逐条结果 |
| 替换错款、重复、失效、缺货和不匹配的套装 | replacements.csv 记录新旧选择，evidence.csv 列出最终 200 个编号 |
| 写清实际使用限制和可复用的旧设备 | solutions.csv 和五份场景源文件，共 100 个问题 |
| 支持从首页和场景直接购物 | check-browser.cjs 检查手机和桌面的搜索、筛选、分享、直达链接及键盘操作 |
| 防止少发、错发及错误归因 | stage.mjs 限制部分发布，check-products.py 和 verify-release.py 按站检查 |
| 保护旧页面、原有工具和购物事件 | 版本目录中的 seo-parity.json、local-acceptance.json、local-rooms.json 和 local-api-acceptance.json |
| 生产发布与搜索通知 | 单次发布，以 production-receipt.json 和 search/summary.json 的实际状态为准 |

后续复核先看用户从哪一个场景出站，再核对商家购买区、包装与变体。若主商品缺货，不能把推荐区中其他商品的库存计入。
