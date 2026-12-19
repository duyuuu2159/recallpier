/* Only a positive list of fields crosses the sharing boundary. */
function pierPackages(core, artwork) {
  "use strict";
  core ||= recallCore;
  artwork ||= pierArt;
  const license = `MIT License

Copyright (c) 2026 RecallPier contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;
  const escape = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
  function clean(deck) {
    const E = core();
    const {title,cards} = E.validate(deck);
    if (!cards.length) throw new Error("empty");
    return {id:E.create(title).id,title,cards:cards.map(({question,answer,group}) => ({
      id:E.cardId(), question, answer, group
    }))};
  }
  function head(title,locale) {
    return `<!doctype html>
<html lang="${locale === "zh" ? "zh-CN" : "en"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';img-src data:;form-action 'none';base-uri 'none'">
<title>${escape(title)} · RecallPier</title>
<!--
${license}-->
`;
  }
  function packBoot(seed, E, language) {
    "use strict";
    let lang = language;
    const $ = id => document.getElementById(id);
    const t = (en,zh) => lang === "zh" ? zh : en;
    const key = "recallpier:pack:1:" + seed.id;
    let today = E.today();
    let deck = {format:"recallpier",version:1,id:seed.id,title:seed.title,cards:seed.cards.map(c => ({
      ...c, star:false, step:{due:today,last:null,days:0,reviews:0,misses:0}
    }))};
    let memory = false, saved = null;
    try {
      saved = localStorage.getItem(key);
      if (saved) {
        const restored = E.validate(JSON.parse(saved));
        if (restored.id !== seed.id) throw Error();
        deck = restored;
      }
    } catch { memory = true; }
    function save() {
      if (memory) return;
      try {
        if (localStorage.getItem(key) !== saved) throw Error();
        const raw = JSON.stringify(deck);
        localStorage.setItem(key,raw);
        saved = raw;
      } catch { memory = true; }
    }
    let back = false, current = null, cursor = -1;
    const history = [];
    function show() {
      document.documentElement.lang = t("en","zh-CN");
      const stats = E.summary(deck.cards,today);
      const browsing = cursor >= 0;
      current = browsing ? deck.cards[cursor] : stats.queue[0];
      const end = deck.cards.map(c => c.step.due).sort()[0];
      $("progress").textContent = browsing ? (cursor + 1) + " / " + deck.cards.length :
        t(stats.queue.length + " due · " + stats.done + " done", "待学 " + stats.queue.length + " · 已完成 " + stats.done);
      $("group").textContent = current?.group || "";
      $("question").textContent = current ? current.question : t("All caught up!","今日队列已清空！");
      $("question").classList.toggle("small",back && !!current);
      $("answer").textContent = current ? (back ? current.answer : "") : t("Next: ","下次到期：") + end;
      $("card").disabled = !current;
      $("reveal").hidden = !current || (back && !browsing);
      $("reveal").textContent = back ? t("Question","查看问题") : t("Show answer","显示答案");
      $("ratings").hidden = !back || browsing || !current;
      if (current) E.intervals(current.step.days).forEach((n,i) => {
        const labels = t(["Again","Hard","Good","Easy"],["忘记了","有点难","记得","很轻松"]);
        $("g" + i).textContent = labels[i] + "\n" + n + t(n === 1 ? " day" : " days"," 天");
      });
      $("prev").hidden = $("next").hidden = !browsing;
      $("prev").disabled = cursor < 1;
      $("next").disabled = cursor >= deck.cards.length - 1;
      $("undo").textContent = t("Undo","撤销");
      $("undo").disabled = !history.length || browsing;
      $("browse").textContent = browsing ? t("Back to study","回到复习") : t("Browse all","自由浏览");
      $("lang").textContent = t("中文","EN");
      $("backup").textContent = t("My backup","我的备份");
      $("notice").textContent = memory ? t("Memory only. Save a backup before closing.","仅保存在内存中，关闭前请备份。") :
        t("Progress stays in this browser. Restore your JSON in RecallPier Studio.","进度保存在此浏览器，JSON 备份可在 RecallPier 工作室中恢复。");
      $("hint").textContent = browsing ? t("No grading · ← → to browse","不计评分 · ← → 浏览") :
        t("Space to flip · 1–4 to rate · Z to undo","空格翻面 · 1–4 评分 · Z 撤销");
    }
    function refresh() {
      if (today === E.today()) return false;
      today = E.today(); back = false; show(); return true;
    }
    function action(id) {
      if (refresh()) return;
      if (id === "lang") lang = t("zh","en");
      else if (id === "card" || id === "reveal") { if (current) back = !back; }
      else if (/^g[0-3]$/.test(id) && back && current && cursor < 0) {
        const rated = E.rate(deck,current.id,E.grades[Number(id[1])],today);
        history.push(rated.undo);
        if (history.length > 50) history.shift();
        deck = rated.deck; back = false; save();
      } else if (id === "undo" && history.length && cursor < 0) {
        deck = E.undo(deck,history.pop()); back = false; save();
      } else if (id === "browse") {
        cursor = cursor < 0 ? 0 : -1; back = false;
      } else if (cursor >= 0 && (id === "prev" || id === "next")) {
        cursor = Math.min(deck.cards.length - 1,Math.max(0,cursor + (id === "prev" ? -1 : 1)));
        back = false;
      } else if (id === "backup") {
        const a = document.createElement("a");
        a.download = "RecallPier-my-progress.json";
        a.href = URL.createObjectURL(new Blob([JSON.stringify(deck,null,2)],{type:"application/json"}));
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href),30000);
      }
      show();
    }
    document.addEventListener("click",e => {
      const b = e.target.closest("button");
      if (b && !b.disabled) action(b.id);
    });
    document.addEventListener("keydown",e => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === " " && !e.target.matches("button:not(#card):not(#reveal)")) { e.preventDefault(); action("card"); }
      else if (/^[1-4]$/.test(e.key)) action("g" + (Number(e.key) - 1));
      else if (e.key.toLowerCase() === "z") action("undo");
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight") action(e.key === "ArrowLeft" ? "prev" : "next");
    });
    setInterval(refresh,30000);
    save(); show();
  }
  function share(deck,lang) {
    const data = clean(deck);
    const safe = JSON.stringify(data).replace(/[<>&\u2028\u2029]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4,"0"));
    return head(data.title,lang) + `<style>
*{box-sizing:border-box}body{margin:0 auto;padding:20px 16px 44px;max-width:736px;background:#f7f7f1;color:#172f35;font:16px/1.5 "Segoe UI","Microsoft YaHei",sans-serif}
button{font:inherit;font-weight:600;color:#145b54;background:none;border:0;cursor:pointer;border-radius:12px;padding:9px;touch-action:manipulation}
button:disabled:not(#card){opacity:.45;cursor:default}button:hover:not(:disabled){background-color:#e2efeb}button:focus-visible{outline:3px solid #ee884c;outline-offset:2px}
header,footer,nav,.brand,#controls{display:flex;align-items:center;gap:8px;justify-content:space-between}
header{margin-bottom:22px}.brand{font-size:22px;font-weight:700;letter-spacing:-.8px}.brand svg{width:36px}
h1{overflow-wrap:anywhere;font-size:28px;line-height:1.3;margin-bottom:6px}
#progress,#notice,#hint,.small{font-size:14px;color:#607376;margin:8px 0 15px;font-weight:500}
#card{display:block;color:inherit;background:#fffefa;overflow:hidden;width:100%;padding:0;border:1px solid #dce4dc;border-radius:19px;box-shadow:0 8px 0 -3px #fff,0 8px 0 -2px #d8dfd9}
.vista{display:block;aspect-ratio:3.6;width:100%}#copy{display:grid;padding:24px;gap:16px;min-height:220px;align-content:center}
#copy span{white-space:pre-wrap;overflow-wrap:anywhere}#group{font-size:14px;color:#247a6d}#question:not(.small){font-size:26px;text-wrap:balance}#question.small{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}#answer{font-size:20px}
#controls,#ratings{margin-top:28px}#reveal{background:#125d56;color:white;flex:1;padding:15px}
#ratings{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#ratings button{background:#e2efe9;white-space:pre-wrap;padding:9px 2px}
#g0{color:#a63826!important;background:#fce4dd!important}#g1{color:#855514!important;background:#fbeacb!important}#g3{color:#346080!important;background:#dfecf9!important}
footer{margin-top:10px}#notice,#hint{text-align:center}#notice{font-size:13px}#hint{margin:0}[hidden]{display:none!important}
@media(max-width:540px){header button,footer button{padding:6px;font-size:14px}.brand{font-size:18px;gap:5px}.brand svg{width:28px}h1{font-size:23px}#copy{padding:17px}#question:not(.small){font-size:22px}#answer{font-size:17px}.vista{aspect-ratio:2.7}#ratings{gap:6px}#ratings button{font-size:14px}#hint{display:none}nav{gap:3px}}
</style></head><body>
<header><div class="brand">${artwork().mark()}RecallPier</div><nav><button id="lang"></button><button id="backup"></button></nav></header>
<h1>${escape(data.title)}</h1><p id="progress"></p>
<button id="card">${artwork().panorama()}<span id="copy" aria-live="polite"><span id="group"></span><span id="question"></span><span id="answer"></span></span></button>
<div id="controls"><button id="prev">←</button><button id="reveal"></button><button id="next">→</button></div>
<div id="ratings"><button id="g0"></button><button id="g1"></button><button id="g2"></button><button id="g3"></button></div>
<footer><button id="undo"></button><p id="hint"></p><button id="browse"></button></footer>
<p id="notice" role="status"></p><script>(${packBoot.toString()})(${safe},(${core.toString()})(),"${lang === "zh" ? "zh" : "en"}");</script>
</body></html>`;
  }
  function sheets(cards) {
    const pages = [];
    for (let i = 0; i < cards.length; i += 6) {
      const front = Array.from({length:6},(_,n) => i + n < cards.length ? i + n : null);
      pages.push(front,front.map((_,n) => front[n ^ 1]));
    }
    return pages;
  }
  function print(deck,lang) {
    const {title,cards} = clean(deck);
    const t = (en,zh) => lang === "zh" ? zh : en;
    for (const c of cards) {
      for (const value of [c.question,c.answer]) {
        if (value.length > 500 || value.split("\n").length > 15)
          throw Object.assign(new Error("tooLong"),{code:"tooLong"});
      }
    }
    function cell(i,back) {
      if (i === null) return '<div class="tile blank"></div>';
      const c = cards[i];
      return `<section class="tile ${back ? "back" : ""}" data-index="${i}">
        <header><span>${escape(c.group || title)}</span><b>${back ? "A" : "Q"} · ${String(i+1).padStart(2,"0")}</b></header>
        <div class="body"><div class="text">${escape(back ? c.answer : c.question)}</div></div>
        <footer><span>${escape(title)}</span><b>${artwork().mark()}RecallPier</b></footer>
      </section>`;
    }
    const pages = sheets(cards);
    return head(title,lang) + `<style>
@page{size:A4 portrait;margin:0}
*{box-sizing:border-box}body{margin:0;font:14px/1.45 "Segoe UI","Microsoft YaHei",sans-serif;color:#173339;background:#edf2ee}
nav{position:sticky;top:0;background:#174d49;color:#fff;padding:14px;display:flex;gap:16px;align-items:center;justify-content:center}
button{cursor:pointer;border:none;border-radius:8px;background:#fff;color:#173339;font:inherit;font-weight:700;padding:9px 15px;white-space:nowrap}
article{width:210mm;height:296mm;display:grid;grid-template-columns:repeat(2,95mm);grid-template-rows:repeat(3,90mm);padding:13mm 10mm;margin:8mm auto;background:white;box-shadow:0 3px 17px #0b37371a;break-inside:avoid;break-after:page}
article:last-of-type{break-after:auto}
.tile{border-top:.2mm dashed #aab6b2;border-left:.2mm dashed #aab6b2;padding:6mm;display:grid;grid-template-rows:6mm 1fr 5mm;gap:2mm;min-width:0;min-height:0}
.tile:nth-child(2n){border-right:.2mm dashed #aab6b2}.tile:nth-child(n+5){border-bottom:.2mm dashed #aab6b2}
header,footer{display:flex;align-items:center;justify-content:space-between;gap:3mm;min-width:0;font-size:10pt;color:#22665b;font-weight:600}
header b{border:1px solid currentColor;padding:1px 7px;border-radius:6px;font-size:9pt;white-space:nowrap}
.back header{color:#985028}footer{font-size:8pt;color:#687e7b;border-top:.18mm solid #d5dfdc;padding-top:1mm}
footer b{display:flex;align-items:center;gap:1.3mm}footer svg{width:3.7mm;height:3.7mm}header span,footer span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.body{display:flex;align-items:center;justify-content:center;min-height:0;min-width:0;overflow:hidden}
.text{font-size:20pt;font-weight:600;line-height:1.4;text-align:center;overflow-wrap:anywhere;white-space:pre-wrap;text-wrap:balance;max-width:100%}
.back .text{font-size:15pt;font-weight:500}
.overflow .body{background:#fdd9ce;outline:2px solid #b7391b}
@media print{body{background:white}article{margin:0;box-shadow:none}nav{display:none}}
</style></head><body>
<nav><span id="summary">${t("A4 · portrait · actual size · duplex, flip on long edge · cut on dashed lines","A4 纵向 · 实际大小 · 双面长边翻转 · 沿虚线裁剪")} · ${pages.length / 2} ${t("sheet(s)","张纸")}</span>
<button id="print">${t("Print","打印")}</button></nav>
${pages.map((page,i) => `<article>${page.map(n => cell(n,i % 2)).join("")}</article>`).join("\n")}
<script>
  let ok = true;
  for (const el of document.querySelectorAll(".text")) {
    const box = el.parentElement;
    const overflow = () => el.scrollHeight > box.clientHeight - 2 || el.scrollWidth > box.clientWidth + 1;
    for (let pt = 15; pt >= 8 && overflow(); pt -= .5) el.style.fontSize = pt + "pt";
    if (overflow()) { ok = false; el.closest(".tile").classList.add("overflow"); }
  }
  if (!ok) {
    document.getElementById("summary").textContent = "${t("Text too long. Shorten highlighted cards before printing.","内容过长，请缩短高亮卡片后重新导出。")}";
    document.getElementById("print").disabled = true;
  }
  document.getElementById("print").onclick = () => window.print();
</script></body></html>`;
  }
  return {clean,share,sheets,print};
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = pierPackages(require("./engine.js").factory,() => require("./art.js"));
}
