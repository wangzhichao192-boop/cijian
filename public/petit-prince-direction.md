# Le Petit Prince · 广播剧导演手记

**制作阶段**　文字排演。以下三场是根据第二、九、二十一章另写的试戏对白。正文朗读时使用所选法语版本的原句，与改编场次分轨标记。三场中先试「画羊」的一段，由一次短样决定后续表演方向。

## 对整部作品的表演约定

**法语总导演提示，供排演与选声。**  
Joue pour une seule personne assise tout près de toi. L’aviateur raconte un souvenir dont certains détails le surprennent encore. Il redevient l’homme du désert dès que le garçon lui parle. Le prince attend une réponse précise, même quand sa question semble étrange. Laisse chaque réponse naître de la dernière chose entendue. Garde les consonnes nettes, les groupes de sens entiers et les fins de phrase audibles. Réserve les silences aux instants où quelqu’un comprend enfin ce que l’autre voulait dire.

| 角色 | 近讲时的动作与声音 | 要听见的转折 |
|---|---|---|
| 飞行员 · Hugo | 青年成年男声。回忆时像在向一个朋友承认一件尴尬事。修飞机时句尾短，工具拿稳了才有余裕说笑。 | 发现孩子确实看见了羊，他的声音先于动作放轻。 |
| 小王子 · Kael | 音色清亮，呼吸稳定，发问像核实一个具体事实。保持自然声区；好奇时重音落在真正要问的词上。 | 问到羊睡着没有时靠近纸面，说话的对象似乎换成了羊。 |
| 玫瑰 · Hugo 临时试角 | 第一轮用现有青年男声试出措辞和停顿。吐字讲究，开口前像已经排演过。临别时一句比一句朴素。 | 想让他留下，嘴上先说玻璃罩怎么放，最后才说出请求。 |
| 狐狸 · Hugo 临时试角 | 稳定的中声区。听完才开口；以脚步、泥土、麦秆这些具体东西带出亲近感。 | 第一次说到明天，话里已经带着等待的笑意。 |

录整章时由飞行员兼任叙述，维持同一支麦克风的距离与音色。第十至十五章各个大人的区别先从行动下手：国王等人服从，点灯人赶着换班，地理学家要别人把证据带到桌上。对白很快的段落仍让角色听完对方那句话。读者跟读用 0.9×／0.8× 保音高，母带保持自然语速。

## 如何把手记交给 ElevenLabs

使用 **Text to Dialogue，Eleven v3**。整段法语导演提示用于排演、选声和核听。真正送给语音模型的内容只有下列 JSON 的 inputs；每轮按人物指定 voice_id，text 只放法语台词和必要的英文方括号语气标签。输入时保留重音符号、撇号和标点。网页里的「复制短样 JSON」只取指定的连续几轮，「下载本场 JSON」包含完整场次。此处没有设置自动生成。

一场连续对白作为一次请求。长章在一次行动结束、人物换场或叙述视角切换时切分，每段 inputs 中的台词总量控制在官方建议的 2,000 字符以内。结尾先保留自然尾音，再剪接室内底色；保持同一场的声像和音量。风、衣角、铅笔等另建音效轨，在重要台词前退下；每场最多先试一种标志声，单听人声也应当能理解。

## 第一场　铅笔停在沙上 · Le crayon dans le sable

原著第 2 章 · 飞行员 × 小王子

Le pilote a du sable dans la bouche et une clé dans la main. Il parle vite pour retourner au moteur. Au mot « dort », sa main s’arrête. Le prince observe le papier avec un sérieux absolu. Laisse le sourire venir de ce décalage.

**声音调度**　开头让铅笔短促地蹭过粗纸一次。孩子压低声音时，抽掉风声。飞行员最后一句顺着孩子的音量接过去，那一刻他才真正看见这只羊。

**短样**　选第 4–7 句连成一次试录。闭眼听，应该能辨出是谁先看到羊，又是谁最终被说服。 台词字符数含标点、空格和标签：短样 184，全场 348。实际积分以账户届时显示为准。

| 角色 / 声音 | 实际模型台词 |
|---|---|
| 飞行员 / Hugo | J’avais posé ma clé sur le sable. Le garçon, lui, regardait mon crayon. |
| 小王子 / Kael | Tu as encore un peu de papier ? |
| 飞行员 / Hugo | Un petit coin, oui. Attends… Voilà une boîte avec trois trous. |
| 小王子 / Kael | [curious] Et par quel trou est-ce que je peux le voir ? |
| 飞行员 / Hugo | Essaie celui du milieu. Alors ? |
| 小王子 / Kael | [whispers] Il dort. Tu peux poser ton crayon. |
| 飞行员 / Hugo | [softly] Ah. Dans ce cas, je vais aussi poser ma clé. |

**可直接采用的请求正文**

```json
{
  "model_id": "eleven_v3",
  "inputs": [
    {
      "voice_id": "DbbNuBL7lf62XwY7arQb",
      "text": "J’avais posé ma clé sur le sable. Le garçon, lui, regardait mon crayon."
    },
    {
      "voice_id": "yG4Uc56cLYQyZFnWaYv2",
      "text": "Tu as encore un peu de papier ?"
    },
    {
      "voice_id": "DbbNuBL7lf62XwY7arQb",
      "text": "Un petit coin, oui. Attends… Voilà une boîte avec trois trous."
    },
    {
      "voice_id": "yG4Uc56cLYQyZFnWaYv2",
      "text": "[curious] Et par quel trou est-ce que je peux le voir ?"
    },
    {
      "voice_id": "DbbNuBL7lf62XwY7arQb",
      "text": "Essaie celui du milieu. Alors ?"
    },
    {
      "voice_id": "yG4Uc56cLYQyZFnWaYv2",
      "text": "[whispers] Il dort. Tu peux poser ton crayon."
    },
    {
      "voice_id": "DbbNuBL7lf62XwY7arQb",
      "text": "[softly] Ah. Dans ce cas, je vais aussi poser ma clé."
    }
  ]
}
```

## 第二场　玻璃罩悬在半空 · Sous le verre

原著第 9 章 · 玫瑰 × 小王子

La rose a préparé une phrase d’adieu. Quand le verre touche la table, elle en choisit une autre. Sa voix est précise, presque trop polie. Le prince répond avec les mains occupées. Au dernier mot il ne trouve plus rien à faire de ses mains.

**声音调度**　玻璃底缘轻碰石面一下。玫瑰第一句带着晨起的干涩，第二次开口收掉那层礼貌。末句之后留一个完整呼吸，让手里的罩子慢慢落下。

**短样**　选第 2–5 句。先听玫瑰如何借风开口，再听她终于能把请求说清楚。 台词字符数含标点、空格和标签：短样 153，全场 277。实际积分以账户届时显示为准。

| 角色 / 声音 | 实际模型台词 |
|---|---|
| 小王子 / Kael | J’ai nettoyé le verre. Regarde, on voit le ciel à travers. |
| 玫瑰 / Hugo · 临时试角 | [hesitantly] Pose-le à côté de moi, aujourd’hui. |
| 小王子 / Kael | À côté ? Mais le vent va entrer. |
| 玫瑰 / Hugo · 临时试角 | Oui. C’est justement pour ça. |
| 小王子 / Kael | Alors… je le laisse ici, près de la pierre ? |
| 玫瑰 / Hugo · 临时试角 | [softly] Là, c’est bien. Et toi, tu peux encore rester une minute. |

**可直接采用的请求正文**

```json
{
  "model_id": "eleven_v3",
  "inputs": [
    {
      "voice_id": "yG4Uc56cLYQyZFnWaYv2",
      "text": "J’ai nettoyé le verre. Regarde, on voit le ciel à travers."
    },
    {
      "voice_id": "DbbNuBL7lf62XwY7arQb",
      "text": "[hesitantly] Pose-le à côté de moi, aujourd’hui."
    },
    {
      "voice_id": "yG4Uc56cLYQyZFnWaYv2",
      "text": "À côté ? Mais le vent va entrer."
    },
    {
      "voice_id": "DbbNuBL7lf62XwY7arQb",
      "text": "Oui. C’est justement pour ça."
    },
    {
      "voice_id": "yG4Uc56cLYQyZFnWaYv2",
      "text": "Alors… je le laisse ici, près de la pierre ?"
    },
    {
      "voice_id": "DbbNuBL7lf62XwY7arQb",
      "text": "[softly] Là, c’est bien. Et toi, tu peux encore rester une minute."
    }
  ]
}
```

## 第三场　麦田里的脚步 · Un bruit dans le blé

原著第 21 章 · 狐狸 × 小王子

Le renard écoute avant de parler. Sa première réponse est brève, presque pratique. Le prince cherche où poser le pied. Sur « demain », laisse entendre que le renard a déjà commencé à attendre. Garde une voix parlée, tout près.

**声音调度**　先让一小撮麦穗擦过衣角。两声脚步一远一近，第二声消失后狐狸才回答。末句自然下落，把道理留在「明天」这个词里。

**短样**　选第 3–6 句。狐狸最后说到 demain 时，听众应当已经期待第二天的见面。 台词字符数含标点、空格和标签：短样 168，全场 238。实际积分以账户届时显示为准。

| 角色 / 声音 | 实际模型台词 |
|---|---|
| 小王子 / Kael | Ici ? Ou un peu plus près ? |
| 狐狸 / Hugo · 临时试角 | Ici. La terre est sèche, tu peux t’asseoir. |
| 小王子 / Kael | Tu as entendu mes pas de si loin ? |
| 狐狸 / Hugo · 临时试角 | J’ai entendu des pas. Je ne savais pas encore que c’étaient les tiens. |
| 小王子 / Kael | [curious] Et demain ? |
| 狐狸 / Hugo · 临时试角 | [warmly] Demain, je tendrai déjà l’oreille. |

**可直接采用的请求正文**

```json
{
  "model_id": "eleven_v3",
  "inputs": [
    {
      "voice_id": "yG4Uc56cLYQyZFnWaYv2",
      "text": "Ici ? Ou un peu plus près ?"
    },
    {
      "voice_id": "DbbNuBL7lf62XwY7arQb",
      "text": "Ici. La terre est sèche, tu peux t’asseoir."
    },
    {
      "voice_id": "yG4Uc56cLYQyZFnWaYv2",
      "text": "Tu as entendu mes pas de si loin ?"
    },
    {
      "voice_id": "DbbNuBL7lf62XwY7arQb",
      "text": "J’ai entendu des pas. Je ne savais pas encore que c’étaient les tiens."
    },
    {
      "voice_id": "yG4Uc56cLYQyZFnWaYv2",
      "text": "[curious] Et demain ?"
    },
    {
      "voice_id": "DbbNuBL7lf62XwY7arQb",
      "text": "[warmly] Demain, je tendrai déjà l’oreille."
    }
  ]
}
```

## 试录和成片怎样听

1. 首次只取第一场标出的连续四轮，请闭眼听一次。角色第一次交换时就应能分清两个人；男孩由好奇转轻声后，仍应听清 dort 和 crayon 的词尾音节。
2. 若角色都像报幕员，先删一处标签，调整一句的标点或重音意图。只重试这一小段。角色声音发闷时，先在干声中检查清晰度，再决定是否换声。
3. 若「留白」听起来像断档，把停顿移到角色听见重要信息之后。在成品里检查呼吸、句尾与下一句的衔接。玫瑰的沉默和沙漠的风声各有位置。
4. 成片时先以正常语速在手机外放和耳机各听一次，再试 0.9× 与 0.8× 的跟读清晰度。逐段起点按最终音频实际对齐，记录对白进出点与真实时长，再接入站点播放器。
5. 后续实际生成前核对账户可用额度、模型和音色可用性，复用已通过的短样与已录场次。表演方向改变时只重录受影响的片段。

### 工具与阅读版本

- [ElevenLabs 多人对白与输入结构](https://elevenlabs.io/docs/eleven-api/guides/cookbooks/text-to-dialogue)
- [ElevenLabs 表演标签与节奏](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices)
- [法语原著 · Ebooks libres et gratuits](https://www.ebooksgratuits.com/html/st_exupery_le_petit_prince.html)
