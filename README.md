# 词间 · 法语复习

私人网站：https://mon-carnet-francais.wzccccccccc.chatgpt.site

2026-10-17升级为Sites Vinext + D1，保留原站点、原词条编号及`cijian.progress.v1`。1012个词条可查询，86道例句题；未配题的词仍可查。无需AI API密钥。

## 数据流

- `单词库.md` → `scripts/build-data.py` → `public/data.json` → 检查及发布。
- 浏览器作答和收藏先存本地，经登录身份自动上传D1；同账号其他设备打开、回到页面或点击同步状态时合并。每60秒在可见页面补同步。断网后保留队列；首次升级时原浏览器须打开新版，才能把旧本地记录上传。
- 当前题组、位置和“先想再选”偏好保留在设备上。尚不提供离线首次打开网站。
- 网站MCP `get_pending_reviews`分页读取未导入的真实作答。助手在下一次学习维护时运行`python3 scripts/import-reviews.py <JSON文件>`，随后`acknowledge_reviews`确认已保存的ID，再生成网站快照并发布。
- 导入器只写网站词义识别证据，不改写原阅读、自由回忆或主动使用成绩；以实际作答时刻、题目和版本保存。它不自行发布。原始索引位于站点仓库外的`网站/网站作答导入索引.json`，不能上传。

## 题目与兼容

`cards.tsv`原9列仍可用，首列可以是词条ID（默认-01）或明确题号如V0117-02；可选第10列为正整数题目版本，默认1。不同义项独立题号；更正既有题意须提高版本。生成器拒绝同版本内容变化。

`public/card-history.json`为不可变题目定义档案，保留旧版本；旧作答按旧题核对，不重新评分。所有作答按事件ID去重且不可覆盖。收藏包含取消操作，以时间和操作编号确定最后状态，避免离线设备复活旧收藏。日期由北京时间生成，不代表学习日期。

## 检查与本地运行

按Sites技能安装依赖、构建和发布；D1迁移通过Drizzle产生，在发布时应用。

```sh
python3 scripts/build-data.py
node --test tests/*.test.mjs
python3 tests/importer_test.py
npm run db:generate  # 只有修改schema时
npm run dev -- --port 8766 --hostname 127.0.0.1
```

本地预览登录使用Sites提供的`/signin-with-chatgpt?return_to=/`测试身份。测试数据库仅本机，绝不把虚拟作答导入真实学习文件。生产接口要求Sites注入的用户身份；客户端不能指定读取其他用户。

服务器：`app/api/progress/route.ts`、`app/mcp/route.ts`；共享记录逻辑：`lib/progress.ts`；页面与合并逻辑：`public/`。

## 阅读与详情（2026-10-17）
统一运行 `python3 scripts/build-data.py`，它依次生成词库、阅读与学习记录摘要、辅助查词词典。阅读来源是根目录“阅读文本”的 Markdown。网站展示的学习记录只含活动摘要与稳定词条编号，不公开原始对话或电脑路径。

辅助查词词典独立于正式词库；查询不新增学习事件。选择题作答前查词会保存 lookupUsed 标记，回流时保留。阅读轻标记只表示某个用法有待巩固依据，不是全词能力评分。记忆建议不是历史词源。未配例句的词条明确显示待补充。
