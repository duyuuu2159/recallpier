(() => {
  "use strict";
  const E = recallCore(), Art = pierArt(), I = pierIcon, P = pierPackages();
  const $ = id => document.getElementById(id);
  const h = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
  const KEY = "recallpier:studio:1";
  const grades = E.grades;
  const art = [0,1,2,3].map(i => Art.panorama(i));
  const linkedLocale = new URLSearchParams(location.search).get("lang")?.toLowerCase();
  const linkedLanguage = ["zh", "zh-cn", "zh-hans"].includes(linkedLocale) ? "zh"
    : linkedLocale === "en" ? "en" : null;
  let preference = navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en";
  let lang = linkedLanguage ?? preference;
  let date = E.today(), decks, active, previous = null, storage = "ok";
  let tab = "study", grouping = null, favorites = false, query = "";
  let undo = [], back = false, peek = -1, chosen = date, page = 0;
  let current = null, modalState = null, timer;
  let listPage = 0, indexedCards, groupLabels;
  const listSize = 50, calendarPages = 14;
  const t = (en,zh) => lang === "zh" ? zh : en;
  const titleFor = key => ({
    study:t("Study","复习"), library:t("Library","卡片库"), forecast:t("Forecast","计划"),
    import:t("Import","导入"), export:t("Export","导出"), add:t("Add card","添加卡片"),
    edit:t("Edit card","编辑卡片"), undo:t("Undo rating","撤销评分"), shortcuts:t("Shortcuts","快捷键"),
    question:t("Question","问题"), answer:t("Answer","答案"), group:t("Group","分组"),
    remove:t("Delete","删除"), starred:t("Starred only","只看收藏"), all:t("All groups","全部分组"),
    again:t("Again","忘记了"), hard:t("Hard","有点难"), good:t("Good","记得"), easy:t("Easy","很轻松"),
    overview:t("Today’s queue","今日队列"), due:t("Due today","今日待学"), next:t("Next 7 days","未来 7 天"),
    fresh:t("New","新卡片"), review:t("Review","待复习"), done:t("Completed","已完成"),
    backup:t("Save backup","备份牌组"), share:t("Share a study pack","分享学习包"), print:t("Print & cut","双面剪裁页"),
    rename:t("Rename deck","重命名牌组"), create:t("New deck","新建牌组"), decks:t("Your decks","我的牌组"),
    model:t("How scheduling works","排程规则"), filter:t("Filter cards","筛选卡片"),
    restore:t("Restore deck","恢复牌组"), ungrouped:t("Ungrouped","未分组")
  })[key];
  const L = titleFor;
  const count = n => t(n + (n === 1 ? " card" : " cards"), n + " 张卡片");
  const days = n => t(n + (n === 1 ? " day" : " days"), n + " 天");
  const fmt = (d, options) => new Intl.DateTimeFormat(t("en-US","zh-CN"),
    {timeZone:"UTC", ...options}).format(new Date(d + "T12:00:00Z"));
  const shortDay = d => fmt(d,{month:"short",day:"numeric"});
  const longDay = d => fmt(d,{weekday:"long",month:"long",day:"numeric",year:"numeric"}).replace("日星期","日 星期");
  const weekday = d => fmt(d,{weekday:"short"});
  const groupName = g => g || L("ungrouped");
  const deck = () => decks.find(d => d.id === active);
  const groups = () => {
    const cards = deck().cards;
    if (cards !== indexedCards) {
      indexedCards = cards;
      groupLabels = [...new Set(cards.map(c => c.group))];
    }
    return groupLabels;
  };
  const visible = () => E.select(deck().cards,{group:grouping, starred:favorites});
  const filtering = () => grouping !== null || favorites;
  const accessible = s => `aria-label="${h(s)}" title="${h(s)}"`;
  const button = (id,label,cls = "btn",attrs = "") =>
    `<button type="button" class="${cls}" id="${id}" ${attrs}>${label}</button>`;
  const keyButton = (id,icon,label,extra = "",attrs = "") =>
    button(id,I(icon),"icon-button " + extra,accessible(label) + " " + attrs);
  const chip = g => `<span class="chip tone${groups().indexOf(g) % 5}">${I("tag",15)}<span>${h(groupName(g))}</span></span>`;
  function message(e) {
    const max = E.limits[e.code];
    const msg = ({
      title:t("Enter a deck name (1–80 characters).","牌组名称应为 1–80 个字符。"),
      question:t("Enter a question (1–1000 characters).","问题应为 1–1000 个字符。"),
      answer:t("Enter an answer (1–3000 characters).","答案应为 1–3000 个字符。"),
      group:t("Use a single line of up to " + max + " characters.","分组不超过 48 个字符，不能换行。"),
      date:t("Enter a valid date.","请输入有效日期。"),
      syntax:t("Expected # title, ## group or Q: / A: lines.","请使用 # 标题、## 分组或 问：/ 答：行。"),
      columns:t("Use 2 or 3 tab-separated columns.","需要用制表符分隔的 2 或 3 列。"),
      limit:t("A deck holds at most 2,000 cards.","每个牌组最多 2,000 张卡片。"),
      empty:t("No cards found.","还没有卡片。"),
      noNew:t("These cards already exist in this group.","此分组中已有相同的卡片。"),
      file:t("Choose a UTF-8 file, up to 32 MiB.","请选择 32 MiB 以内的 UTF-8 文件。"),
      early:t("This card is not due yet.","此卡尚未到期。"),
      undo:t("Nothing left to undo.","没有可撤销的评分。"),
      tooLong:t("A card is too long to print. Shorten it or share the study pack.","卡片内容过长，无法排版。请缩短内容或分享学习包。")
    })[e.code] || t("Not a valid RecallPier backup. Nothing was replaced.","不是有效的 RecallPier 备份，原数据没有被替换。");
    return (e.line ? t("Line " + e.line + ": ","第 " + e.line + " 行：") : "") + msg;
  }
  function notify(text) {
    clearTimeout(timer);
    $("notice").textContent = text;
    $("notice").classList.add("shown");
    timer = setTimeout(() => $("notice").classList.remove("shown"),3200);
  }
  function load() {
    try {
      previous = localStorage.getItem(KEY);
      if (previous !== null) {
        const state = JSON.parse(previous);
        const all = state.decks.map(E.validate);
        if (state.version !== 1 || !["zh","en"].includes(state.lang) ||
            new Set(all.map(d => d.id)).size !== all.length || !all.some(d => d.id === state.active)) throw Error();
        decks = all;
        active = state.active;
        preference = state.lang;
        lang = linkedLanguage ?? preference;
        return;
      }
    } catch {
      storage = previous === null ? "blocked" : "invalid";
    }
    decks = [coastalNotes(E,lang,date)];
    active = decks[0].id;
    persist();
  }
  function persist() {
    if (["conflict","invalid","blocked"].includes(storage)) return;
    try {
      if (localStorage.getItem(KEY) !== previous) { storage = "conflict"; return; }
      const json = JSON.stringify({version:1, lang:preference, active, decks});
      localStorage.setItem(KEY,json);
      previous = json;
      storage = "ok";
    } catch { storage = "full"; }
  }
  function status() {
    if (storage === "ok") return "";
    const explanation = storage === "conflict" ?
      t("Another tab changed the library.","其他标签页改动了卡片库。") : storage === "invalid" ?
      t("Existing browser data could not be read; it will not be overwritten.","现有本机数据无法读取，已保留原数据。") :
      t("Browser storage is unavailable or full.","浏览器存储不可用或已满。");
    return `<div role="alert" class="warning">${explanation} ${t("Changes are in memory only. Export backups before reloading.","本次改动仅在内存里，刷新前请导出备份。")}</div>`;
  }
  function update(changed) {
    decks = decks.map(d => d.id === changed.id ? changed : d);
    persist();
  }
  function reset() {
    grouping = null; favorites = false; peek = -1; query = ""; back = false; chosen = date; page = 0; listPage = 0;
  }
  function switchDeck(id) {
    active = id; tab = "study"; undo = []; reset(); persist(); render();
  }
  function navigate(key) {
    tab = key; peek = -1; query = ""; back = false; chosen = date; page = 0; listPage = 0;
    render();
    window.scrollTo(0,0);
  }
  function header() {
    document.documentElement.lang = t("en","zh-CN");
    document.title = "RecallPier · " + L(tab);
    $("header").innerHTML = `<div class="wrap top">
      <div class="brand">${Art.mark()}RecallPier</div>
      <nav aria-label="${t("Workspace","工作区")}">
        ${["study","library","forecast"].map(k => button(k,I(k) + L(k),"nav-button",
          k === tab ? 'aria-current="page"' : "")).join("")}
      </nav>
      <div class="head-tools">
        ${button("lang",I("globe",18) + t("中文","EN"),"btn quiet",accessible(t("Switch to Chinese","切换到英文")))}
        ${button("import",I("import",17) + L("import"),"btn paper")}
        ${button("export",I("export",17) + L("export"),"btn solid")}
      </div>
    </div>`;
  }
  function mast() {
    let label = favorites && grouping === null ? L("starred") : grouping === null ? L("all") :
      groupName(grouping) + (favorites ? " ★" : "");
    return `<div class="mast">
      <div class="deck">
        <div class="dayline">${I("sun",20)}${longDay(date)}<i></i>${count(deck().cards.length)}</div>
        <h1>${button("decks",`<span>${h(deck().title)}</span>${I("down",24)}`,"deck-button",
          accessible(t("Switch or manage decks","切换或管理牌组") + " · " + deck().title))}</h1>
      </div>
      <div class="deck-tools">
        ${button("filter",I("filter",17) + `<span>${h(label)}</span>` + I("down",15),
          "btn paper filter" + (filtering() ? " selected" : ""),accessible(L("filter") + " · " + label))}
        ${button("add",I("plus",19) + L("add"),"btn paper")}
      </div>
    </div>`;
  }
  function chart(bins, idPrefix) {
    const max = Math.max(1,...bins.map(b => b.total));
    return `<div class="chart">${bins.map((b,i) => {
      const label = shortDay(b.day) + " · " + count(b.total);
      return button(idPrefix + i,`<span class="column">
        <span class="bar-value">${b.total}</span>
        <span class="bar" style="height:${72 * b.total / max}px"><span style="height:${b.total ? b.review / b.total * 100 : 0}%"></span></span>
        </span><span class="bar-label">${weekday(b.day)}</span>`,
        "bar-btn",accessible(label) + ` data-date="${b.day}"`);
    }).join("")}</div>`;
  }
  function overview(cards,stats) {
    let stop = 0;
    const measures = [[stats.fresh,"fresh"],[stats.review,"review"],[stats.done,"done"]];
    const sectors = measures.map(([n,k]) => {
      const start = stop;
      stop += 100 * n / (stats.total || 1);
      return `var(--${k}) ${start}% ${stop}%`;
    });
    const gradient = stats.total ? `conic-gradient(${sectors.join(",")})` : "var(--edge)";
    return `<aside>
      <div class="panel summary">
        <div class="section-title"><h2>${L("overview")}</h2>${keyButton("model","info",L("model"))}</div>
        <div class="stats">
          <div class="ring" style="background:${gradient}"><div>
            <strong>${stats.queue.length}</strong><span>${t("remaining","待学")}</span>
          </div></div>
          <dl>${measures.map(([n,k]) =>
            `<div><dt><i class="dot ${k}"></i>${L(k)}</dt><dd>${n}</dd></div>`).join("")}</dl>
        </div>
        ${stats.overdue ? `<p class="minor">${t("Includes " + stats.overdue + " overdue.","含 " + stats.overdue + " 张逾期卡片。")}</p>` : ""}
        <hr>
        <div class="section-title"><h2>${L("next")}</h2>${keyButton("to-forecast","arrow",L("forecast"))}</div>
        ${chart(E.future(cards,date),"bar-")}
      </div>
      <div class="save-note">${storage === "ok" ? I("disk",16) + t("Saved in this browser","已保存在此浏览器") : I("info",16) + t("In memory only","仅存在内存中")}
        ${button("quick-backup",t("Back up","备份"),"link")}</div>
    </aside>`;
  }
  function starButton(card) {
    return keyButton("star","star",card.star ? t("Remove star","取消收藏") : t("Star card","收藏卡片"),
      card.star ? "on" : "",`data-star="${card.id}" aria-pressed="${card.star}"`);
  }
  function studyCard(card,position,total) {
    const browsing = peek !== -1;
    const prefix = (x,n) => String(x).padStart(Math.max(2,String(n).length),"0");
    const index = prefix(position,total) + " / " + prefix(total,total);
    const intervals = E.intervals(card.step.days);
    return `<div class="stack">
      <article class="flash ${back ? "turned" : ""}">
        <div class="illustration">${art[groups().indexOf(card.group) % 4]}
          <div class="counter">${I(browsing ? "book" : "study",16)}${index}</div>
        </div>
        <div class="flash-inner">
          <div class="flash-meta">
            ${chip(card.group)}
            <div class="row">${starButton(card)}${keyButton("edit","edit",L("edit"),"",`data-edit="${card.id}"`)}</div>
          </div>
          <div class="copy">
            ${back ? `<p class="reprise">${h(card.question)}</p>
              <p class="solution${card.answer.length > 150 ? " long" : ""}">${h(card.answer)}</p>` :
              `<h2 class="question${card.question.length > 95 ? " long" : ""}">${h(card.question)}</h2>`}
          </div>
        </div>
        <button type="button" id="flip" class="hit" ${accessible(back ? t("Show question","查看问题") : t("Show answer","显示答案"))}></button>
      </article>
    </div>
    <div class="action-row">
      ${browsing ? `<div class="reader-tools">
        ${button("prev",I("left"),"btn paper",accessible(t("Previous","上一张")) + (peek === 0 ? " disabled" : ""))}
        ${button("reveal",I("flip",21) + (back ? t("Question","查看问题") : t("Show answer","显示答案")),"btn reveal solid")}
        ${button("next",I("right"),"btn paper",accessible(t("Next","下一张")) + (peek + 1 === total ? " disabled" : ""))}
      </div>` : back ? `<div class="rating">${grades.map((key,i) => button("rate-" + key,
        `<span><kbd>${i+1}</kbd>${L(key)}</span><small>${days(intervals[i])}</small>`,
        "btn grade " + key,`data-grade="${key}"`)).join("")}</div>` :
        button("reveal",I("flip",22) + t("Show answer","显示答案") + `<kbd>${t("Space","空格")}</kbd>`,"btn reveal solid")}
    </div>`;
  }
  function empty(cards) {
    const blank = !deck().cards.length, filtered = !blank && !cards.length;
    const due = cards.map(c => c.step.due).sort()[0];
    const title = blank ? t("Build your first card","从第一张卡片开始") : filtered ?
      t("No matching cards","没有匹配的卡片") : t("All caught up","今日队列已清空");
    return `<div class="stack"><div class="flash empty">
      <div class="illustration">${art[2]}</div>
      <div class="finished"><h2>${title}</h2><p>${blank ?
        t("Write a question or bring in a Markdown or TSV file.","写下一个问题，或导入 Markdown、TSV 文件。") :
        filtered ? t("Try clearing your filters.","试试清除筛选条件。") :
        t("Next due: ","下次到期：") + longDay(due)}</p>
        ${blank ? button("empty-import",L("import"),"btn solid") :
          filtered ? button("clear-filter",L("all"),"btn solid") :
          button("browse",I("book",18) + t("Browse without grading","自由浏览，不计评分"),"btn paper")}
      </div></div></div>`;
  }
  function study(cards) {
    const stats = E.summary(cards,date);
    if (peek >= cards.length) peek = cards.length - 1;
    const browsing = peek >= 0;
    current = browsing ? cards[peek] : stats.queue[0];
    const total = browsing ? cards.length : stats.total;
    const position = (browsing ? peek : stats.done) + 1;
    return `<div class="study-grid"><section class="reviewing">
      ${browsing ? `<div class="reader-note">${t("Browsing · no grades","自由浏览 · 不计评分")} ${button("exit-browse",t("Exit","退出"),"link")}</div>` : ""}
      ${current ? studyCard(current,position,total) : empty(cards)}
      <div class="study-foot">
       ${button("undo",I("undo",18) + L("undo") + "<kbd>Z</kbd>","text-btn",undo.length && !browsing ? "" : "disabled")}
       ${button("shortcuts",I("keyboard",20) + L("shortcuts"),"text-btn")}
      </div>
    </section>${overview(cards,stats)}</div>`;
  }
  function listRows(cards) {
    listPage = Math.max(0,Math.min(listPage,Math.ceil(cards.length / listSize) - 1));
    const first = listPage * listSize, end = Math.min(first + listSize,cards.length);
    const pager = side => cards.length <= listSize ? "" :
      `<div class="pager">
        ${keyButton("prev-" + side,"left",t("Previous page","上一页"),"",'data-page="-1"' + (first ? "" : " disabled"))}
        <span>${first + 1}–${end} / ${cards.length}</span>
        ${keyButton("next-" + side,"right",t("Next page","下一页"),"",'data-page="1"' + (end < cards.length ? "" : " disabled"))}
      </div>`;
    return `<div class="list-rows">${pager("top")}${rowMarkup(cards.slice(first,end))}${pager("bottom")}</div>`;
  }
  function rowMarkup(cards) {
    if (!cards.length) return `<p class="none">${t("No cards here.","此处没有卡片。")}</p>`;
    return cards.map(c => `<div class="card-line">
      <button type="button" data-edit="${c.id}" class="line-main">
        <span class="line-copy"><strong>${h(c.question)}</strong><span>${h(c.answer)}</span></span>
        ${chip(c.group)}
        <span class="date-tag${c.step.due <= date ? " ready" : ""}">${c.step.due <= date ? L("due") : c.step.due.slice(0,4) === date.slice(0,4) ? shortDay(c.step.due) : c.step.due}</span>
      </button>
      <button type="button" class="icon-button ${c.star ? "on" : ""}" data-star="${c.id}" aria-pressed="${c.star}"
        ${accessible(c.star ? t("Remove star","取消收藏") : t("Star card","收藏卡片"))}>${I("star")}</button>
    </div>`).join("");
  }
  function library(cards) {
    return `<section class="panel library">
      <div class="tools"><label class="search">${I("search",19)}
        <input id="search" type="search" placeholder="${t("Search questions, answers or groups","搜索问题、答案或分组")}" ${accessible(t("Search cards","搜索卡片"))} value="${h(query)}">
      </label>
      ${button("browse",I("book",17) + t("Browse","自由浏览"),"btn paper",cards.length ? "" : "disabled")}
      </div>
      <div id="results"></div>
    </section>`;
  }
  function results() {
    const list = E.select(visible(),{query});
    $("results").innerHTML = `<div class="result-total">${count(list.length)} · ${t("Select a row to edit","选择卡片进行编辑")}</div>${listRows(list)}`;
    $("browse").disabled = !list.length;
  }
  function forecast(cards) {
    const stats = E.summary(cards,date);
    const start = E.plus(date,page * 28);
    const bins = E.future(cards,start,28);
    const chosenCards = chosen === date ? stats.queue : cards.filter(c => c.step.due === chosen);
    return `<section class="panel planner">
      <div class="section-title"><h2>${shortDay(bins[0].day)} – ${shortDay(bins[27].day)}</h2>
        <div class="row">${keyButton("prev-month","left",t("Previous 28 days","前 28 天"),"",page ? "" : "disabled")}
          ${keyButton("next-month","right",t("Next 28 days","后 28 天"),"",page + 1 < calendarPages ? "" : "disabled")}</div>
      </div>
      <div class="legend">
        ${button("today",t("Today","今天") + " · " + stats.queue.length,"btn paper " + (chosen === date ? "selected" : ""))}
        <span><i class="dot fresh"></i>${L("fresh")}</span><span><i class="dot review"></i>${L("review")}</span>
      </div>
      <div class="calendar">
        ${bins.slice(0,7).map(b => `<span>${weekday(b.day)}</span>`).join("")}
        ${bins.map((b,i) => button("cell-" + i,
          `<span>${b.day.endsWith("-01") ? shortDay(b.day) : Number(b.day.slice(-2))}</span>
            <span class="daily">${b.fresh ? `<b class="n">${b.fresh}</b>` : ""}${b.review ? `<b class="r">${b.review}</b>` : ""}</span>`,
          "cell" + (chosen === b.day ? " active" : ""),accessible(longDay(b.day) + " · " + count(b.total)) +
          ` data-date="${b.day}" aria-pressed="${b.day === chosen}"`)).join("")}
      </div>
      <p class="minor">${t("Only the next due date per card is counted. Today includes overdue cards. Later reviews depend on your grades.",
        "每张卡只计下一次到期日。今天包含逾期卡，之后的复习量取决于评分。")}</p>
      <div class="section-title"><h2>${longDay(chosen)} · ${count(chosenCards.length)}</h2>${keyButton("model","info",L("model"))}</div>
      ${listRows(chosenCards)}
    </section>`;
  }
  function render(restore = false) {
    const focus = restore && document.activeElement?.id;
    if (grouping !== null && !groups().includes(grouping)) grouping = null;
    header();
    current = null;
    const cards = visible();
    $("root").innerHTML = status() + `<div class="wrap">${mast()}${tab === "study" ? study(peek < 0 ? cards : E.select(cards,{query})) :
      tab === "library" ? library(cards) : forecast(cards)}</div>`;
    if (tab === "library") results();
    if (tab === "study") $("live").textContent = current ?
      (back ? current.answer : current.question) : t("Queue empty","队列已清空");
    if (focus) $(focus)?.focus({preventScroll:true});
  }
  const field = (name,label,value,max,more = "") => `<label class="field">${label}
    <input id="${name}" type="text" maxlength="${max}" value="${h(value)}" ${more}></label>`;
  const submit = (name,cls = "solid") => `<button type="submit" id="submit" class="btn ${cls}">${name}</button>`;
  const footer = (name,extra = "",cls) => `<div class="modal-footer">${extra}
    ${button("cancel",t("Cancel","取消"),"btn quiet")}${submit(name,cls)}</div>`;
  const choice = (key,icon,text,description,attrs = "") => button(key,
    `<span class="choice-icon">${I(icon,22)}</span><span><b>${h(text)}</b><small>${h(description)}</small></span>${I("right",18)}`,
    "choice",attrs);
  function modal(kind,content,data = {},title = L(kind)) {
    modalState = {kind,...data};
    $("modal").innerHTML = `<div class="modal-title"><h2 id="dialog-title">${h(title)}</h2>
      ${keyButton("close","close",t("Close","关闭"))}</div>
      ${content}<p role="alert" class="error" id="error"></p>`;
    if (!$("dialog").open) $("dialog").showModal();
    $("dialog").scrollTop = 0;
    ($("modal").querySelector("[autofocus]") || $("close")).focus();
  }
  function dismiss() {
    $("dialog").close();
    modalState = null;
    $("modal").replaceChildren();
  }
  function manage() {
    modal("decks",`<div class="deck-list">${decks.map(d =>
      `<div class="deck-row">
        <button type="button" class="deck-select" data-select="${d.id}">
          <span>${h(d.title)}<small>${count(d.cards.length)} · ${L("due")} ${E.summary(d.cards,date).queue.length}</small></span>
          ${d.id === active ? I("check") : ""}
        </button>
        ${keyButton("rename-" + d.id,"edit",L("rename"),"",`data-rename="${d.id}"`)}
        ${keyButton("remove-" + d.id,"trash",L("remove"),"",`data-delete="${d.id}"`)}
      </div>`).join("")}</div>
      <div class="mini-tools">${button("create",I("plus",17) + L("create"),"btn solid")}
        ${button("sample",I("wave",17) + t("New sample","新建示例"),"btn paper")}
      </div>
      <p class="minor">${t("The sample starts with 10 cards. The other 22 arrive over seven days. Choose a language first to get that edition.",
        "示例牌组今天开放 10 张，另 22 张分七天开放。示例语言随新建时的界面语言。")}</p>`);
  }
  function deckForm(id) {
    const d = decks.find(x => x.id === id);
    modal(d ? "rename" : "create",field("title",t("Deck name","牌组名称"),d?.title || "",80,"autofocus") +
      footer(d ? t("Save","保存") : L("create")),{id});
  }
  function edit(id) {
    const c = id ? E.find(deck(),id) : {question:"",answer:"",group:grouping || "", step:{due:date,reviews:0}};
    modal(id ? "edit" : "add",`<label class="field">${L("question")}
      <textarea id="question" rows="2" maxlength="1000" autofocus>${h(c.question)}</textarea></label>
      <label class="field">${L("answer")}<textarea id="answer" rows="4" maxlength="3000">${h(c.answer)}</textarea></label>
      <div class="twins">${field("group",L("group"),c.group,48,'list="group-list"')}
        <datalist id="group-list">${groups().filter(Boolean).map(g => `<option value="${h(g)}"></option>`).join("")}</datalist>
        <label class="field">${c.step.reviews ? t("Next due","下次复习") : t("First due","首次学习")}
          <input type="date" id="due" value="${c.step.due}" ${c.step.reviews ? "disabled" : ""}></label>
      </div>${c.step.reviews ? `<p class="minor">${t("Edits preserve your schedule. Reviews: ","编辑保留原复习进度。已评分次数：") + c.step.reviews}</p>` : ""}
      ${footer(id ? t("Save","保存") : L("add"),id ? keyButton("delete","trash",L("remove"),"danger") : "")}`,{id});
  }
  function confirmDelete(id, isDeck) {
    const item = isDeck ? decks.find(d => d.id === id) : E.find(deck(),id);
    modal("delete",`<p class="break">${h(isDeck ? item.title + " · " + count(item.cards.length) : item.question)}</p>
      <p>${t("Its progress will also be deleted. This cannot be undone.","对应的复习进度也将删除。此操作不可撤销。")}</p>
      ${footer(L("remove"),"","danger-fill")}`,{id,isDeck},isDeck ? t("Delete this deck?","删除此牌组？") : t("Delete this card?","删除此卡片？"));
  }
  function filter() {
    modal("filter",`<label class="field">${L("group")}
      <select id="group-filter"><option value="-1">${L("all")}</option>${groups().map((g,i) =>
        `<option value="${i}" ${grouping === g ? "selected" : ""}>${h(groupName(g))}</option>`).join("")}</select></label>
        <label class="check"><input type="checkbox" id="fav-filter" ${favorites ? "checked" : ""}>${L("starred")}</label>
      ${footer(t("Apply","应用"),button("clear-filter",t("Reset","重置"),"btn quiet"))}`);
  }
  function model() {
    modal("model",`<div class="prose">
      <p>${t("Each card has one next due day. New and overdue cards join today’s queue. Grades start the next interval from today, not from an old deadline.",
        "每张卡只有一个下次到期日。到期的新卡和逾期卡进入今日队列。间隔从本次评分当天计算，不从旧到期日计算。")}</p>
      <table><thead><tr><th>${t("Grade","评分")}</th><th>${t("New","新卡")}</th><th>${t("Later · d = prior days","复习 · d 为上次间隔")}</th></tr></thead>
      <tbody>${grades.map((k,i) => `<tr><td>${L(k)}</td><td>${days(E.intervals(0)[i])}</td>
        <td>${["1","max(2, 1.2 × d)","max(3, 2.1 × d)","max(6, 3.2 × d)"][i]}</td></tr>`).join("")}</tbody></table>
      <p>${t("Round up to whole days, capped at 365. “Again” means tomorrow. This is a simple rule, not a memory prediction. Local midnight starts the next day.",
        "向上取整，不超过 365 天。“忘记了”表示明天再学。这是简明规则，并非记忆效果预测。以本机午夜为换日时间。")}</p>
      <p>${t("The sample releases 10 cards today and 22 across the next week. Browse all cards from the Library without changing dates.",
        "示例牌组今天开放 10 张，另 22 张分七天开放。在卡片库中可自由浏览，不影响日期。")}</p>
    </div>`);
  }
  function shortcuts() {
    const keys = [["Space",t("Flip card","翻面")],["1 – 4",t("Grade after revealing","翻面后评分")],
      ["Z",L("undo")],["← →",t("Browse previous / next","浏览上一张 / 下一张")],["?",L("shortcuts")],["Esc",t("Close or leave browsing","关闭或退出浏览")]];
    modal("shortcuts",`<div class="keys">${keys.map(([k,v]) => `<p><kbd>${k}</kbd>${v}</p>`).join("")}</div>
      <p class="minor">${t("Undo keeps the last 50 ratings until you switch decks, delete cards, restore a backup or reload.",
        "可撤销最近 50 次评分，切换牌组、删除卡片、恢复备份或刷新后清空撤销记录。")}</p>`);
  }
  function importer() {
    const placeholder = t("# Field notes\n## Light\nQ: What makes a shadow?\nA: Something blocking the light.",
      "# 观察笔记\n## 光\n问：影子是怎么来的？\n答：光线被物体挡住了。");
    modal("import",`<label class="field">${t("Open Markdown, TSV or a JSON backup","打开 Markdown、TSV 或 JSON 备份")}
      <input id="file" type="file" accept=".txt,.tsv,.md,.markdown,.json"></label>
      <label class="field">${t("Or paste cards","或粘贴卡片")}
        <textarea id="paste" rows="5" spellcheck="false" placeholder="${h(placeholder)}"></textarea></label>
      <p class="minor">${t("Markdown: # title, ## group, then Q: and A: on separate lines. TSV: question, answer and optional group, separated by tabs.",
        "Markdown：# 标题、## 分组，然后分行写 问：和 答：。TSV：问题、答案、可选的分组，用制表符分隔。")}</p>
      <div class="twins">
        <label class="field">${t("Format","格式")}<select id="format">
          <option value="auto">${t("Auto-detect","自动识别")}</option><option value="md">Markdown</option>
          <option value="tsv">TSV</option><option value="json">JSON</option>
        </select></label>
        <label class="field">${t("Destination","导入方式")}<select id="dest">
          <option value="new">${L("create")}</option><option value="append">${t("Append to current","追加到当前牌组")}</option>
        </select></label>
      </div>
      <div id="import-name">${field("title",t("Deck name","牌组名称"),"",80)}</div>
      <div id="preview" class="preview" aria-live="polite"></div>
      ${footer(L("import"))}`,{fileTitle:""});
    preview();
  }
  function importData() {
    const raw = $("paste").value;
    const format = $("format").value;
    if (format === "json" || (format === "auto" && raw.trimStart().startsWith("{"))) {
      const d = E.validate(JSON.parse(raw));
      return {backup:d, overwrite:decks.some(x => x.id === d.id)};
    }
    const parsed = E.parse(raw,format);
    const isNew = $("dest").value === "new";
    const rows = E.uniqueRows(isNew ? [] : deck().cards,parsed.rows);
    const total = rows.length + (isNew ? 0 : deck().cards.length);
    if (total > E.limits.cards) throw {code:"limit"};
    if (!rows.length) throw {code:"noNew"};
    return {rows, isNew, title:parsed.title || modalState.fileTitle || t("Imported deck","导入的牌组"),
      skipped: parsed.rows.length - rows.length};
  }
  function preview() {
    const box = $("preview");
    $("error").textContent = "";
    $("dest").disabled = false;
    $("import-name").hidden = $("dest").value !== "new";
    $("submit").textContent = L("import");
    $("submit").disabled = true;
    box.innerHTML = "";
    if (!$("paste").value.trim()) return;
    try {
      const parsed = importData();
      if (parsed.backup) {
        const d = parsed.backup;
        $("dest").disabled = true;
        $("import-name").hidden = true;
        $("submit").textContent = L("restore");
        box.innerHTML = `<strong>${h(d.title)} · ${count(d.cards.length)}</strong>
          <span>${t("Includes progress and stars.","包含进度与收藏。")}</span>
          ${parsed.overwrite ? `<span class="risk">${t("This deck ID already exists. Restoring will replace its cards and progress.",
            "已有相同标识的牌组，恢复将替换该牌组的卡片和进度。")}</span>
            <label class="check"><input type="checkbox" id="agree" required>${t("Replace existing deck","确认替换现有牌组")}</label>` : ""}`;
      } else {
        if (!modalState.typed) $("title").value = parsed.title;
        box.innerHTML = `<strong>${count(parsed.rows.length)} · ${parsed.isNew ? L("create") : h(deck().title)}</strong>
          <span>${h(parsed.rows[0].question)}</span>
          ${parsed.skipped ? `<span>${t("Duplicates skipped: ","已跳过重复卡片：") + parsed.skipped}</span>` : ""}`;
      }
      $("submit").disabled = false;
    } catch (e) { $("error").textContent = message(e); }
  }
  async function readFile(file) {
    if (!file) return;
    const state = modalState;
    const request = state.read = (state.read || 0) + 1;
    $("submit").disabled = true;
    try {
      if (file.size > 32 * 1024 * 1024) throw Error();
      const text = new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
      if (state !== modalState || state.read !== request) return;
      state.fileTitle = file.name.replace(/\.[^.]+$/,"").slice(0,80);
      state.typed = false;
      $("paste").value = text;
      $("format").value = "auto";
      preview();
    } catch {
      if (state !== modalState || state.read !== request) return;
      $("paste").value = "";
      preview();
      $("error").textContent = message({code:"file"});
    }
  }
  function exporter() {
    modal("export",`<p class="break">${h(deck().title)} · ${count(deck().cards.length)}</p>
      ${choice("backup","disk",L("backup"),t("JSON · This deck, IDs, stars and review progress. Keep this private.",
        "JSON · 本牌组的标识、卡片、收藏及复习进度，请妥善保管。"))}
      ${choice("share","pack",L("share"),t("Offline HTML · All cards, fresh identifiers, no stars or review history.",
        "离线 HTML · 全部卡片，全新标识，不含收藏及个人复习记录。"),deck().cards.length ? "" : "disabled")}
      ${choice("print","print",L("print"),t("A4 HTML · Mirrored backs, long-edge duplex, actual size.",
        "A4 网页 · 正反配对，双面长边翻转，实际大小打印。"),deck().cards.length ? "" : "disabled")}
      <p class="minor">${t("Exports include all groups, even when a filter is active. Check card text for private details before sharing.",
        "导出包含全部分组，不受筛选影响。分享前请检查卡片内容是否包含隐私。")}</p>`);
  }
  function download(kind) {
    const d = deck();
    const contents = kind === "backup" ? JSON.stringify(d,null,2) :
      kind === "share" ? P.share(d,lang) : P.print(d,lang);
    const json = kind === "backup";
    const a = document.createElement("a");
    const safe = d.title.replace(/[\\/:*?"<>|]/g,"-").slice(0,55);
    a.download = "RecallPier-" + safe + "-" + kind + (json ? ".json" : ".html");
    a.href = URL.createObjectURL(new Blob([contents],{type:json ? "application/json" : "text/html;charset=utf-8"}));
    document.body.append(a);
    a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href),30000);
    dismiss();
    notify(t("Download requested · ","已请求下载 · ") + a.download);
  }
  function submitModal() {
    const {kind,id,isDeck} = modalState;
    if (kind === "filter") {
      grouping = groups()[Number($("group-filter").value)] ?? null;
      favorites = $("fav-filter").checked;
      back = false; peek = -1; query = ""; listPage = 0;
    } else if (kind === "create") {
      const d = E.create($("title").value);
      decks.push(d); dismiss(); switchDeck(d.id); return;
    } else if (kind === "rename") {
      update(E.rename(decks.find(d => d.id === id),$("title").value));
    } else if (kind === "add" || kind === "edit") {
      const row = {question:$("question").value, answer:$("answer").value, group:$("group").value};
      const due = E.day($("due").value);
      const changed = id ? E.edit(deck(),id,row,due) : E.append(deck(),[row],due);
      update(changed);
      if (!id) favorites = false;
      if (grouping !== null && row.group.trim() !== grouping) grouping = null;
      back = false;
      if (!id) { query = ""; peek = -1; }
      notify(id ? t("Card updated","已更新卡片") : t("Card added","已添加卡片"));
    } else if (kind === "delete") {
      if (isDeck) {
        decks = decks.filter(d => d.id !== id);
        if (!decks.length) decks = [E.create(t("My deck","我的牌组"))];
        dismiss(); switchDeck(id === active ? decks[0].id : active); return;
      }
      update(E.remove(deck(),id)); undo = []; back = false;
    } else if (kind === "import") {
      const parsed = importData();
      if (parsed.overwrite && !$("agree").checked) return;
      const changed = parsed.backup || E.append(parsed.isNew ? E.create($("title").value) : deck(),parsed.rows,date);
      decks = [...decks.filter(d => d.id !== changed.id),changed];
      dismiss(); switchDeck(changed.id);
      notify(parsed.backup ? t("Deck restored","已恢复牌组") : t("Imported ","已导入 ") + count(parsed.rows.length));
      return;
    } else return;
    dismiss(); render();
  }
  function flip() {
    if (!current) return;
    back = !back; render();
    const prompt = document.querySelector(".copy");
    if (prompt.getBoundingClientRect().top < 0) prompt.scrollIntoView({block:"start"});
  }
  function rate(key) {
    if (!current || !back || peek >= 0 || !grades.includes(key)) return;
    const operation = E.rate(deck(),current.id,key,date);
    undo.push(operation.undo);
    if (undo.length > 50) undo.shift();
    update(operation.deck);
    back = false; render();
    if (document.querySelector(".stack").getBoundingClientRect().top < -40)
      document.querySelector(".stack").scrollIntoView({block:"start"});
  }
  function rollBack() {
    if (!undo.length || peek >= 0) return;
    const last = undo.at(-1);
    const changed = E.undo(deck(),last);
    update(changed);
    undo.pop();
    if (!visible().some(c => c.id === last.id)) { grouping = null; favorites = false; }
    back = false; render(); notify(t("Rating undone","已撤销评分"));
  }
  function move(n) {
    if (peek < 0) return;
    const limit = E.select(visible(),{query}).length;
    if (peek + n >= 0 && peek + n < limit) {
      peek += n; back = false; render();
      const stack = document.querySelector(".stack");
      if (stack.getBoundingClientRect().top < -40) stack.scrollIntoView({block:"start"});
    }
  }
  function refreshDate() {
    if (E.today() === date || $("dialog").open) return false;
    date = E.today(); chosen = date; page = 0; listPage = 0;
    back = false; render(); return true;
  }
  function click(btn) {
    const id = btn.id, data = btn.dataset;
    if (id === "close" || id === "cancel") { dismiss(); return; }
    if (id === "lang") {
      lang = t("zh","en"); preference = lang; persist(); render(true); return;
    }
    if (["study","library","forecast"].includes(id)) { navigate(id); return; }
    if (id === "decks") { manage(); return; }
    if (data.select) { dismiss(); switchDeck(data.select); return; }
    if (data.rename) { deckForm(data.rename); return; }
    if (data.delete) { confirmDelete(data.delete,true); return; }
    if (id === "create") { deckForm(); return; }
    if (id === "sample") {
      const sample = coastalNotes(E,lang,date);
      decks.push(sample); dismiss(); switchDeck(sample.id); return;
    }
    if (id === "filter") { filter(); return; }
    if (id === "clear-filter") { dismiss(); reset(); render(); return; }
    if (id === "add" || data.edit) { edit(data.edit); return; }
    if (id === "delete") { confirmDelete(modalState.id,false); return; }
    if (id === "import" || id === "empty-import") { importer(); return; }
    if (id === "export") { exporter(); return; }
    if (["backup","quick-backup","share","print"].includes(id)) {
      download(id === "quick-backup" ? "backup" : id); return;
    }
    if (id === "model") { model(); return; }
    if (id === "shortcuts") { shortcuts(); return; }
    if (id === "reveal" || id === "flip") { flip(); return; }
    if (data.grade) { rate(data.grade); return; }
    if (data.star) {
      const was = current?.id;
      update(E.star(deck(),data.star));
      if (favorites && was === data.star) back = false;
      render(true); return;
    }
    if (id === "undo") { rollBack(); return; }
    if (id === "browse") {
      tab = "study"; peek = 0; back = false; render(); window.scrollTo(0,0); return;
    }
    if (id === "prev" || id === "next") { move(id === "prev" ? -1 : 1); return; }
    if (id === "exit-browse") { navigate("study"); return; }
    if (id === "to-forecast") { navigate("forecast"); return; }
    if (id === "today") { chosen = date; page = 0; listPage = 0; render(); return; }
    if (data.page) {
      listPage += Number(data.page);
      if (tab === "library") results(); else render();
      document.querySelector(".list-rows").scrollIntoView({block:"start"});
      $("next-top")?.focus({preventScroll:true});
      return;
    }
    if (data.date) {
      listPage = 0;
      if (tab !== "forecast") { page = 0; window.scrollTo(0,0); }
      chosen = data.date; tab = "forecast"; peek = -1; back = false;
      render(true); return;
    }
    if (id === "next-month" || id === "prev-month") {
      listPage = 0;
      page += id === "next-month" ? 1 : -1;
      chosen = E.plus(date,page * 28 + 1);
      render(true);
    }
  }
  function safe(fn) {
    try { fn(); }
    catch (e) {
      if ($("dialog").open) $("error").textContent = message(e);
      else notify(message(e));
    }
  }
  document.addEventListener("click",event => {
    const btn = event.target.closest("button");
    if (!btn || btn.disabled || btn.type === "submit") return;
    safe(() => { if (!refreshDate()) click(btn); });
  });
  $("modal").addEventListener("submit",event => {
    event.preventDefault();
    safe(submitModal);
  });
  $("dialog").addEventListener("cancel",event => { event.preventDefault(); dismiss(); });
  $("dialog").addEventListener("close",refreshDate);
  document.addEventListener("input",event => {
    const el = event.target;
    if (el.id === "search") { query = el.value; listPage = 0; results(); return; }
    if (modalState?.kind !== "import") return;
    if (el.id === "title") { modalState.typed = true; return; }
    if (el.id === "paste") { modalState.read = (modalState.read || 0) + 1; $("file").value = ""; }
    if (["paste","format","dest"].includes(el.id)) preview();
  });
  document.addEventListener("change",event => {
    if (event.target.id === "file") readFile(event.target.files[0]);
  });
  document.addEventListener("keydown",event => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.isComposing ||
        $("dialog").open || event.target.matches("input,textarea,select")) return;
    const key = event.key;
    if (key === "?") { shortcuts(); return; }
    if (tab !== "study" || refreshDate()) return;
    safe(() => {
      if (key === " " && !event.target.matches("button:not(#flip):not(#reveal)")) {
        event.preventDefault(); flip();
      } else if (/^[1-4]$/.test(key)) rate(grades[Number(key) - 1]);
      else if (key.toLowerCase() === "z") rollBack();
      else if (key === "Escape" && peek >= 0) navigate("study");
      else if (key === "ArrowLeft" || key === "ArrowRight") move(key === "ArrowLeft" ? -1 : 1);
    });
  });
  window.addEventListener("storage",event => {
    if ((event.key === KEY || event.key === null) && event.newValue !== previous) {
      storage = "conflict"; render();
    }
  });
  document.addEventListener("visibilitychange",() => { if (!document.hidden) refreshDate(); });
  setInterval(refreshDate,30000);
  load(); render();
})();
