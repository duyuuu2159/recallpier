# How the queue works · 排程与文件结构

[English guide](../README.md) · [中文说明](../README.zh-CN.md) · [Engine](../src/engine.js) · [Example JSON](../examples/field-sketch.json)

## One card, one next day · 每张卡只对应一个到期日

Let **d** be the last assigned interval in whole days. A new card starts at **d = 0**. Grade only a card with `due ≤ today`. Its next deadline is **the local date of grading + the new interval**, even when the old deadline was weeks ago. An early peek in Browse does not change any fields.

上次评分给出的间隔记为 **d**，新卡为 0。只有到期的卡片可以评分。新到期日从实际评分的本地日期计算，不沿用已经错过的期限。「自由浏览」不会提前消耗评分机会。

| Key | Grade · 评级 | Interval in calendar days · 日历天数 | d = 0 | d = 3 | d = 200 |
| --- | --- | --- | ---: | ---: | ---: |
| 1 | Again · 忘记了 | 1 | 1 | 1 | 1 |
| 2 | Hard · 有点难 | min(365, max(2, ceil(12d/10))) | 2 | 4 | 240 |
| 3 | Good · 记得 | min(365, max(3, ceil(21d/10))) | 3 | 7 | 365 |
| 4 | Easy · 很轻松 | min(365, max(6, ceil(32d/10))) | 6 | 10 | 365 |

Example: a new card graded Good on December 19, 2026 is next due December 22. If you come back December 24 and select Hard, **ceil(3 × 1.2) = 4**, so the next deadline is December 28. Undo immediately restores the December 22 deadline and previous counts. The card is overdue again.

示例：2026 年 12 月 19 日首次选「记得」，12 月 22 日到期。直到 12 月 24 日才回来，选「有点难」，新间隔为 **向上取整(3 × 1.2) = 4**，因此 12 月 28 日到期。立即撤销后，恢复 12 月 22 日的到期日及原计数，这张卡会重新逾期。

This is a small deterministic heuristic. There is no fitted model, claimed probability of recall, hidden streak or same-day retry loop. Two grades may coincide at the 365-day cap. Clock or time-zone changes can move the local day in either direction.

这是确定性的简单规则，不拟合个人记忆率，不承诺效果，不在同一天循环复习。间隔到达 365 天上限时不同评级可能得到相同天数。修改设备时钟或时区会改变当天的判断。

## Ordering and counts · 队列顺序与工作量

- Local year, month and day establish the civil date. A UTC date object is used only as a calendar arithmetic tool. Adding a day does not mean waiting 86,400 elapsed seconds.
- The queue is sorted by oldest due day first. On equal dates, reviews precede new cards. Further ties keep deck order.
- For the current filter, the ring combines **new due + reviews due + completed today**. A completed card has `last === today`. Overdue is a subset of due, not an extra bucket.
- The chart starts tomorrow. The calendar spans 14 pages of 28 dates. Future totals stop at the next known deadline of each card; they do not assume future grades. New cards can be manually scheduled outside this range.

按本机年月日确定今天，借助 UTC 日历进行日期加减，不把一天当成固定的 86,400 秒。先按到期日从早到晚排；同日已学卡优先，其余按牌组原顺序。圆环统计当前筛选中的新卡、到期复习卡和今天已评分的卡，逾期卡不会重复计数。柱形图从明天开始，日历可翻 14 组、每组 28 天。每张卡只贡献一次已知到期日，不预测后续评分。手动指定的新卡日期可能超出该范围。

## Backup v1 · 备份格式

```json
{
  "format": "recallpier",
  "version": 1,
  "id": "d_11111111111111111111111111111111",
  "title": "Field notes",
  "cards": [
    {
      "id": "c_00000000000000000000000000000001",
      "question": "What is hatching?",
      "answer": "A group of roughly parallel strokes.",
      "group": "Sketching",
      "star": false,
      "step": {
        "due": "2026-12-22",
        "last": "2026-12-19",
        "days": 3,
        "reviews": 1,
        "misses": 0
      }
    }
  ]
}
```

- IDs use a type prefix and 16 random bytes as 32 lowercase hex characters. Text edits, regrouping, rating and restoration retain IDs. Separate imports of text create separate identities. Appending skips identical trimmed (question, answer, group) triples.
- An ungraded card has `last: null` and zero days, reviews and misses. Graded cards satisfy `due = last + days`. Misses count Again selections. Backup validation rejects invalid dates, incompatible versions, duplicate card IDs and impossible counters, and projects only known fields.
- Undo verifies the target deck, card and after-state before restoring only the prior schedule. Text edits and star changes are not rolled back.
- The personal JSON is **not** a share file. A share file copies only title and (question, answer, group), creates fresh IDs and initializes due dates on the learner’s first open. Sharing the identical HTML twice within a browser profile may reuse that pack’s local progress. Re-export for a separate pack identity.

标识由类型前缀和 32 位小写十六进制字符组成。改题、分组、评分和恢复都保留原标识。单独导入文本会创建新标识；追加时按修整后的问题、答案、分组三项完全相同去重。未评分卡的 `last` 为空值，其余计数与间隔为零。已评分卡必须满足「下次到期日 = 上次评分日 + 间隔」；`misses` 只统计「忘记了」。校验器拒绝不兼容版本、无效日期、重复卡片标识或矛盾的计数，仅保留已知字段。

撤销会核对牌组、卡片及评分后的状态，只恢复原排程，不撤销文字与收藏变动。**个人 JSON 不应直接分享。** 分享包仅复制标题、问答和分组，生成新标识，在学习者首次打开时确定日期。同一浏览器中重复使用相同 HTML，可能会继续使用该学习包的本地进度。希望得到独立标识时，请重新导出。

## Duplex geometry · 双面排版

Each sheet is 2 columns × 3 rows, nominally 95 × 90 mm per card. On the back of a portrait sheet flipped on the **long edge**, position `i` holds the answer for front position `i XOR 1`. The same rule applies to unused positions. Seven cards, numbered from one:

```text
Front 1    Back 1     Front 2    Back 2
 1   2      2   1      7   ·      ·   7
 3   4      4   3      ·   ·      ·   ·
 5   6      6   5      ·   ·      ·   ·
```

每张纸两列三行，单卡约 95 × 90 毫米。纵向长边翻转时，答案与正面在同一行，左右互换，空位也照此排列。导出的网页会尝试把正文缩小至可排入的字号；若到 8 磅仍放不下，就标记溢出并禁用页面上的打印按钮。请先缩短相应卡片，或改用学习包。
