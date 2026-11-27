# 词间 · 法语复习

## 2026-10-28 全词库用法

个人词库的1307个稳定V编号均有对应的常见结构、搭配、形式提醒及固定中法例句。原有精讲继续保存在 `scripts/lexicon-source.mjs`；补充知识分批保存在 `scripts/lexicon-usage-a.json`、`lexicon-usage-b.json`、`lexicon-usage-c.json`，由 `usage-source.mjs` 校验并合并到 `reader-data.json` 的 `wordLexicon`。同形词按ID分别显示，不以同一拼写合并个人义项。

知识补充不生成学习或作答事件，不改变已学义项、日期、成绩与复习间隔。`sync-usage-to-vocabulary.py` 将用法说明镜像到本地词库的独立标记区；重新生成网站数据保留这些独立知识源。新词例句音频按用户2026-10-25偏好暂缓，匹配录音存在时才显示播放按钮。

## 每日100项共享队列（2026-10-24最新规则）

阅读与选择题每天共用最多100个不同已学义项；超过的候选保留排队，后续日期逐步入队。用户已取消此前选择题60道单独上限。100是用户的负担偏好，不是科学最优值，也不要求每天做满。

先确定今日队列，再只从其中按实际语境含义匹配阅读目标，其余留选择题。阅读分配占同一名额；今日不同义项的真实作答／阅读完成也占当日名额，错误或需帮助不冒充成功、仍算已做负担，同义项重练不重复占额。已有今日活动计入，达到100或更多则不追加必做；完成后不自动补新义项。原到期日和真实证据保留，排队不伪称今日未做。

今日选择题练完后的随心练／任意复习，先处理当前队列尚未完成的义项（包括未完成阅读分配），再优先排队的到期项，最后沿用从未练过、较久未练过的顺序。它是用户主动加练，不自动扩充今日必做。 题卡右上角每日显示“今日 N / M”，M是当天分给本轮选择题的实际题量（已答前缀保留、排除阅读分配），不是固定100或全库大小；随心练只显示“第 N 题”，不显示全库总量或每日上限。跨上海日期重新进入每日复习，同日随心练可刷新续练，历史作答保留。主题筛选、已学会排除、稳定编号、历史版本、私人访问和云端／备份兼容保持。

## 2026-10-20 复习与阅读更新

当时每日复习按 `core.js` 的透明日期规则安排，取消随心练与固定10题上限；后续恢复任意复习，当前数量与优先级以上述每日100项规则为准。同日不自动重复同一词条，已学会标记可撤销并随账号同步；标记不生成作答事件。词库日期由 `scripts/build-data.py` 导出，原学习数据与网站识别成绩保持区分。`get_review_preferences` 向后续学习助手提供只读安排偏好，`get_pending_reviews` 同时返回该快照。

首次点词显示本句，完整词条为固定独立知识；段末译文开关位置固定。字体资产在 `public/fonts/`（保留OFL许可），400/600字重覆盖当前显示语料。新增字符时运行 `python3 scripts/build-fonts.py`，先在忽略目录 `work/font-source/` 放入官方 NotoSerif.ttf、NotoSerifSC.ttf 和 NotoSansSC.ttf；Python需要 FontTools 与 Brotli。生成字体不调用配音服务。

测试包括 `npm test`、`python3 tests/importer_test.py`，以及本地D1迁移后的已学会设置／取消／旧设备重传／用户隔离检查。浏览器测试请用本地 `?qa`，不上传模拟作答。不得因测试修改线上进度。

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

## 词条来源回看（2026-10-19）
数据生成末尾运行 build-encounters.py：优先使用学习记录表格中明确的正文段落位置；其余仅匹配可唯一定位的原词／短语，不猜测未记录的变位归属。词条可查看学习活动、用法线索、真实文章段落及最近网站作答，并跳到文章对应段落或学习事件。待学习材料单独标识，来源浏览不生成学习成绩。

## 歇一会儿

新增 18 张双语小纸条、6 个小店互动对象及 12 句小猫碎碎念。朗读沿用设备法语语音，中文可展开；轻松浏览不写入作答事件或学习成绩。内容维护在 public/relax.js，样式在 public/relax.css。

## ElevenLabs 配音

public/audio-index.json 将完整原文映射到保存的 MP3；短词按音频时间段播放，其余内容使用独立音频。public/audio.js 统一播放和停止，短文播放器提供0.9 倍正常与保留音高的 0.8 倍慢速。页面浏览不会请求 ElevenLabs API。

更新内容后，运行 node scripts/prepare-audio.mjs 查看字符预算，再经授权运行 python3 scripts/generate-audio.py。生成脚本从被忽略的 .env.elevenlabs.local 读取密钥，结果缓存在 work/audio-results，已生成片段会复用；请求错误时停止，避免自动重试消耗额度。密钥不进入 public 或部署包。
# 阅读器与词条讲解（2026-10-20）

阅读页使用独立浮动播放器，底栏可直接播放／暂停，展开后调速、拖动进度及前后跳转。默认正常 0.9×、慢速 0.8×，每篇播放位置与速度存在独立本机键 `cijian.reader.positions.v1`；不写学习事件。查词暂停并在关闭后恢复原播放状态；词语／例句播放与正文互斥。

`scripts/reading-help.json` 保存经过核对的原文、逐句译文；`scripts/sentence-notes.json` 保存重点结构说明；`scripts/extra-translations.json` 保存轻松内容逐句译文。`scripts/lexicon-source.mjs` 是独立词典知识；`lexicon-example-refs.json` 固定选用的既有例句，避免规则调整时自动换例句并重复产生配音。当前82个详细讲解，不代表全库均已补齐。`scripts/lookup-supplement.json` 是辅助释义，不进入个人已学词库。

`scripts/build-reader.mjs` 核对原句后生成 `public/reader-data.json`，包括具体位置、原形／词性／短语关联、译文及详细词条。`build-data.py` 已串接此步骤；修改文章后必须人工更新对应原句及译文，否则构建拒绝静默错位。`prepare-reading-help.mjs` 仅用于初次建源，已有文件时不会覆盖。

`public/context.js` 提供词形与语境规则及固定表达匹配；生成时提前保存现有内容的结果，点击时无需付费模型。它不是通用语法解析器，新增歧义必须加入有上下文的核对和回归例；没有可靠判断时显示候选，不标成确定掌握。`public/word-help.js` 统一管理快查、完整讲解、句解与学习足迹的返回栈。

配音计划现在按现有索引计算缺失量，包含所有展示的词条例句；生成器合并旧索引，只生成缺失文本。执行前检查字符总量；`--max-new-characters` 限制本轮新增字符。已有内容不因改速／布局重复配音。单句播放只在有独立配音时出现，不用整篇字数比例伪造切分时间。


## 全词库选择题（2026-10-24）

`cards.tsv`保存原有例句题，`word-cards.json`保存逐条核对的词义题。词义题明确显示题型，播放词语自身，不把词语当例句，不进入词典例句数据。构建与测试检查全词库ID覆盖；新增学习词或义项必须同批配题并发布，补题录音按用户要求暂缓、优先复用。既有题目及其历史版本不改写。生成题目不等于用户已经复习。

`word-meaning-choice`和原有`contextual-meaning-choice`分别保留至浏览器、云端、备份和学习记录；均只计词义识别。每日队列在100项额度内以3个有日期项穿插1个无日期基线项；随心练先当前队列未完成项，再到期排队项，之后从未练过、较久没练过，同条件随机。更新题库时保留原会话已答内容及当前题，新增题目不能绕过每日额度自动扩大必做范围。

“这次没记住”位于全站共用的词条弹窗，仅个人词库词条显示。记录为`self-reported-forgot`独立事件，保留时间、词条ID及可用语境；不制造选择题错误、不计作答／阅读／主动回忆次数。它进入云端现有不可变事件存储、备份和本地导入；次日优先，错词重练可立即练。若已标学会，同次用户操作取消该偏好。

### 2026-10-24：每题有新例句

全部1285道现行题均有自然语境。1199道原无句题沿用题号，revision=2使用不同于阅读原文的新例句；旧revision=1留在card-history.json，历史word-meaning-choice成绩保留。新题按contextual-meaning-choice记录。新增句子暂不配音，不复用阅读配音或调用生成接口，无匹配录音则不显示播放按钮。quizOnly句子不替换详细词典固定例句。


## Shared due queue (2026-10-24)

Reading and choices share one schedule per learned sense (senseId defaults to the stable question ID). The base intervals are 3, 7, 14, 14, 30, 30, 60 and 60 days. Starting on 2026-11-19 in Shanghai, confirmed reading comprehension advances a stage even before the due date and starts the next interval on the actual reading date. Choices advance on a qualifying due success. A sense advances at most once per day. Forgetting and help schedule next-day practice. Reading evidence and plans are excluded from quiz accuracy.

The daily shared queue admits at most 100 distinct learned senses across reading and choices; overflow waits for later days. Today’s distinct completed quiz/reading senses consume that budget, including wrong/helped attempts without treating them as successful evidence. Existing activity counts; if already at or above 100, no further required work is added. Finished slots are not continually refilled. There is no separate 60-choice limit.

The daily view recommends existing articles whose actual contextual meaning matches only senses in that current queue. Picking one creates reversible reading-plan assignments (up to eight targets) inside the same budget; the remaining senses stay in choices. Assignment alone is not completion. Cancel returns them to choices; unfinished assignments expire at the Shanghai day boundary and become candidates under the next day’s cap. The reader's explicit completion button creates reading-review records, respects forgetting during the reading and satisfies only the matched senses. GPT maintenance still audits every existing body unit and merges into the original session without extra rounds. Voluntary free practice first covers unfinished current-queue senses, then due overflow, then future reviews ordered by their scheduled dates. Future questions answered early are recorded as advanced reviews; a correct early answer restarts the current interval on the actual answer date.

MCP: get_review_queue returns current unified due senses and preferences; record_reading_plan assigns/releases; record_reading_review saves actual completed reading evidence after local event maintenance. get_pending_reviews/acknowledge_reviews retain the event-first receipt contract. API, backup and importer validate immutable new event types without synthetic choices.

scripts/review-source.json holds verified reading evidence (not raw conversations) and optional explicit same-sense aliases. Use node scripts/record-reading-review.mjs <verified JSON> to merge actual reading evidence or a plan by original event ID, then rebuild and publish in the same learning task. build-review.mjs supplies data.reviewEvents and strict per-article reviewUnits; it does not infer completion from generated text. The old vocabulary field 下次阅读 is only an initial due baseline; new 下次复习 is accepted. Future scheduling uses actual shared evidence, never a stale static date.

Workspace instructions are in ../../法语阅读学习工作流指导.md and ../统一复习维护.md. This feature release itself imports no personal attempts, fabricates no reading and uses no new paid audio.

## 2026-11-05 防积压与低负担日提前复习（用户最新要求）

- 在原统一排期上增加负担调节，2026-11-05起生效。先按上海日期午夜前的真实证据和当前已学会排除，计算当天基础待处理池（到期项＋待建基线，含今日名额）；不把无日期旧词称为逾期。
- 池中超过200个义项，已有成功证据、基础间隔至少3天且最近未失败／求助的词，安排间隔放宽到约1.5倍；超过500项则2倍，向上取整，最多60天。200／500／50／3天及倍率是本次实现采用的可调默认，不是科学最优值。
- 延后日期＝基础到期日＋本级间隔的额外天数；从固定证据日期计算，不能每天以“今天＋间隔”无限后推。原始事件、成绩、基础间隔、升级累计与baseDue保留；这是负担调节，不是增加成功次数。负担下降可恢复基础安排。
- 错误、明确遗忘、查词／需帮助仍次日到期、优先巩固；未建立成功基线的词不凭空延长。积压非常大时，仍需要逐步建立旧词基线，不承诺一键消除全部存量。
- 当天原队列不足50项时，从未来3天内最近有成功证据的义项按到期日先后补到最多50项；不提前失败／需帮助项、不拉入没有成功证据的新项，也不把本次为减负后移的词又提前拉回。候选不足不强行凑满。
- 提前正确／读懂后：按实际完成日＋当前基础间隔安排下次，不增加到期成功累计、不升级基础间隔；提前失败仍次日。此例外覆盖旧“提前只留证据、日期完全不变”，2026-11-05以前证据沿用原解释。
- 每日100项仍是上限，50不是最低打卡要求；队列在日初证据上选定，完成占额且不自动补位。阅读、选择题、网站get_review_queue共用调节后的队列，assigned仍只表示安排；advanced标提前，loadAdjusted/baseDue说明放宽来源，adaptive给出负担与数量。
- 本轮是规则及功能维护，不自动导入作答、不修改单词库或学习历史，不生成配音。


## 2026-11-05 最新澄清：仅这一次清现有存货

- 简单词优先不是永久默认；仅对2026-11-05 14:11:56（Asia/Shanghai）这轮原有存货临时应用于每日复习，无独立模式、按钮或50项批次。清过一次的义项退出临时优先；其以后到期、新增义项和原来未到期项使用原先的困难／到期优先、3:1待建基线穿插顺序。整批处理完自动恢复原规则，不自动重启下一轮清仓。
- 固定入口存于review-cleanup.js：当时的稳定义项ID范围和开始时间。按开始前的不可变证据重建当天未处理、已经到期／待建基线的范围；当前已学会仍排除。每个义项在开始后的真实选择题或阅读完成（错误／需帮助也算处理）只清理一次；安排、生成、查词不冒充处理。午夜前证据冻结当天入队优先范围，同日完成不补位。
- 原始事件、题号、计数、基础间隔和已答前缀保留；每日共享最多100项、防积压延后及低负担日前移保持。未答每日题组按本轮临时优先重排；旧easy活动迁回每日。
- 易度仅为基础常用词、早期课程及本义项成功证据的实用估计，不代表已掌握。清仓排序本身不标会、不产生学习成绩。本次功能维护不导入或回执作答、不改词库、不生成配音。

## 2026-11-11 最新：八段间隔、最后一轮与取消提前凑数

- 成功后的基础等待序列为 **3→7→14→14→30→30→60→60天**。首次成功进入第一个3天等待；以后每次不同日期、已到基础到期日的成功前进一格。重复14／30／60分别是独立阶段，不按天数去重。
- 第二个60天等待后的成功结束本义项自动复习（首次成功＋八次到期成功，共9次合格成功）；作答前明确显示“最后一轮”，成功后显示“本用法已完成定期复习”。阅读按既有理解约定也可完成。提前成功和同日重练只留证据，不升级、不移动原日期。
- 结束的是这个义项的每日／随心练自动入选；仍可搜索、阅读自然出现、收藏或手动选词练习。其他义项不连带完成，不自动写入本人“已学会”偏好。再次答错、遗忘或需要帮助会恢复短期巩固、重走序列；同日修正不立刻升级。
- **取消低负担日从未来3天提前凑到50项。**只安排已到期或待建基线的已学义项；每天可以少做。每日共享100上限、完成占额、不补位保持。
- 积压仍按上海日期午夜证据的基础待处理池计算：200项及以下用基础间隔；201–500项成功间隔1.5倍；超过500项2倍，向上取整，**上限提高到120天**。首次成功的3天档保留11月9日特例5／8天；其余7／14／30／60对应11／21／45／90或14／28／60／120天，重复阶段分别保留。
- 选择题答错仍按池大小使用1／3／6天；本人报告遗忘、阅读需帮助／遗忘及查词后作答保持次日（即使选择也错了，需帮助仍优先）。未建立成功基线项不凭空延长。
- 放宽日期从固定实际证据派生，不用“今天＋间隔”滚动后推。排期进阶以基础到期日判断；积压调节只改变建议入队日期，不额外增加成功次数。原事件、成绩、时间、题号和历史计数保留，按新序列重放计算未来排期。
- 当前实现SCHEDULE_VERSION=8；stage=-1表示困难／无成功基线，0–7表示八个等待阶段，8表示已完成；finalRound表示正在等待最后一轮，到期题显示提示；completed区分结束排期与无日期基线。successes为当前未失败连续段的合格成功数（stage+1）。云端队列与浏览器共用core.js；兼容返回advanced=false、advancedCount/fillTarget/advanceDays=0。
- 本次为规则和网站功能更新，不导入／回执作答、不改词库或学习记录、不生成配音。研究文档中的7→14→30→60建议已被本次用户指定序列取代；本补充覆盖以前“两次到期成功才升档”、最高60天和提前凑数的规定。


## Reading topics · body atlas (2026-11-12)

The Reading → 专题 section mounts the read-only `public/topics.js` atlas. Curated content lives in `public/topics/body-parts.json` (23 parts and 44 French family words), with CNRTL/Etymonline references and separate etymology/mnemonic fields. It does not call review, preference, learning, or paid audio APIs. Viewing a word is not learning evidence. The front/face/back diagrams and word list support keyboard selection; mobile selection scrolls to the card with a return-to-map button. Extend the topic content without allocating personal vocabulary IDs or changing review dates.

Run `node --test tests/topics.test.mjs` after content or navigation changes. Include nested topic JSON when regenerating font subsets with `scripts/build-fonts.py`; font URLs carry content hashes to refresh cached glyph sets. Local study text is saved outside the repository under 阅读文本/专题.


## 2026-11-12 相邻两天均衡（排期第9版）

上海日初证据冻结每日队列，总负担含积压和待建基线，完成占额、不补位。依次匹配互斥分支：少于20从明天补至20（候选不足则尽量补）；20–29且明天不少于今天则两日均分，今天最多60项；61–100且明天少于今天则两日均分；超过100仍按原规则取100；30–60不调。均分取今天向下取整、余数留明天，最多从下一天取，提前只取已有成功证据且未失败／需帮助的已学义项。

保留基础到期日、原证据、八段阶段和原题号；均衡改变每日入选数量，不把候补全算今日未做。未入选项留候补供后续日及自愿随心练处理。提前完成使用可选`reviewAhead:true`保存到原真实事件；提前成功不升档，以实际完成日加原基础间隔安排下次，避免明天重复；提前失败／求助次日。历史无标记的提前成功仍按旧规则只留证据。浏览器、云端和阅读共用core.js。


## 2026-11-12 剩余积压固定安排（排期第10版）

本次真实队列剩余233个义项，仅这批固定为11月19–23日各39项、11月24日38项。名单和原证据锚点在public/review-fixed.js；不新增学习事件或改旧成绩，不把未到期的其他词加进本批。固定项优先于普通候选保留当日位置，不被相邻两日均衡、补20或积压倍率重新挪动；总负担仍最多100、完成不补位。未做保持原固定日期逾期，不重新均分。

各义项出现新的真实作答／阅读完成／遗忘反馈后退出本次固定安排，后续按真实结果恢复原排期；查词、听音频、reading-plan不退出，不牵连同词其他义项。已学会偏好照常排除。基础到期和阶段保留，积压倍率的基础池仍从原证据日期计算，避免仅移动积压让其他已后移项反弹到今天。浏览器与云端同用core.js，fixedBatch返回固定各日的未完成数。


## 2026-11-12 用户纠正：积压不设保护（排期第11版）

保留233项本次初始分配：11月19–23日各39、24日38。取消助手额外添加的均衡保护、固定项优先预留名额和随心练排除；本批照常参与少于20补足、20–29均分今日最多60、61–100按条件均分，以及原随心练顺序。日期列表是初始安排，不保证今后每日数量永远不变。

public/review-fixed.js及fixedDate/fixedBatch是兼容沿用的字段名称，只标本批初始重排来源；fixedBatch.protected=false明确表示无均衡保护。手动分配日期仍保留，原学习证据和基础阶段不改；有真实新反馈后按实际表现排下一轮。此补充覆盖上一段关于固定项不参与均衡、优先预留和随心练排除的说明。
