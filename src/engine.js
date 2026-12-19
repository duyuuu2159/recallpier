/* A pure factory so the portable learning pack can reuse the exact same model. */
function recallCore() {
  "use strict";
  const limits = Object.freeze({title: 80, question: 1000, answer: 3000, group: 48, cards: 2000});
  const grades = Object.freeze(["again", "hard", "good", "easy"]);
  const fail = (code, line = 0) => {
    throw Object.assign(new Error(line ? code + " @ " + line : code), {code, line});
  };
  function uid(prefix) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return prefix + "_" + Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
  }
  function checkId(id, prefix) {
    if (typeof id !== "string" || !new RegExp("^" + prefix + "_[a-f0-9]{32}$").test(id)) fail("id");
    return id;
  }
  const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
  function text(value, field, line) {
    if (typeof value !== "string") fail(field, line);
    const clean = value.trim().replace(/\r\n?/g, "\n");
    if ((!clean && field !== "group") || clean.length > limits[field] ||
        /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(clean) ||
        (["title", "group"].includes(field) && /[\n\t]/.test(clean))) fail(field, line);
    return clean;
  }
  function day(value) {
    if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) fail("date");
    const date = new Date(value + "T00:00:00Z");
    if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== value) fail("date");
    return value;
  }
  function today(d = new Date()) {
    return day([d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0")].join("-"));
  }
  function plus(date, days) {
    if (!Number.isInteger(days) || Math.abs(days) > 36500) fail("date");
    const d = new Date(day(date) + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + days);
    return day(d.toISOString().slice(0, 10));
  }
  function content(row, line) {
    if (!object(row)) fail("row", line);
    return {question: text(row.question, "question", line),
      answer: text(row.answer, "answer", line), group: text(row.group === undefined ? "" : row.group, "group", line)};
  }
  function fresh(date) {
    return {due: day(date), last: null, days: 0, reviews: 0, misses: 0};
  }
  function checkStep(step) {
    if (!object(step)) fail("step");
    const {due, last, days, reviews, misses} = step;
    day(due);
    if (![days, reviews, misses].every(Number.isSafeInteger) || reviews < 0 ||
        misses < 0 || misses > reviews || days < 0 || days > 365) fail("step");
    if (reviews === 0 ? (last !== null || days !== 0) :
        (days === 0 || plus(last, days) !== due)) fail("step");
    return {due, last, days, reviews, misses};
  }
  function create(title) {
    return {format: "recallpier", version: 1, id: uid("d"), title: text(title, "title"), cards: []};
  }
  function validate(input) {
    if (!object(input) || input.format !== "recallpier" || input.version !== 1 ||
        !Array.isArray(input.cards)) fail("backup");
    if (input.cards.length > limits.cards) fail("limit");
    const ids = new Set();
    const cards = input.cards.map(row => {
      const fields = content(row);
      const id = checkId(row.id, "c");
      if (ids.has(id)) fail("duplicate");
      ids.add(id);
      if (typeof row.star !== "boolean") fail("star");
      return {id, ...fields, star: row.star, step: checkStep(row.step)};
    });
    return {format: "recallpier", version: 1, id: checkId(input.id, "d"),
      title: text(input.title, "title"), cards};
  }
  function rename(deck, title) {
    return {...deck, title: text(title, "title")};
  }
  const key = row => JSON.stringify([row.question, row.answer, row.group]);
  function uniqueRows(cards, rows) {
    if (!Array.isArray(rows)) fail("row");
    const found = new Set(cards.map(key));
    return rows.map(row => content(row)).filter(row => {
      const id = key(row);
      if (found.has(id)) return false;
      found.add(id);
      return true;
    });
  }
  function append(deck, rows, date) {
    const batch = uniqueRows(deck.cards, rows);
    if (batch.length + deck.cards.length > limits.cards) fail("limit");
    if (batch.length === 0) fail("noNew");
    const cards = batch.map(row => ({id: uid("c"), ...row, star: false, step: fresh(date)}));
    return {...deck, cards: [...deck.cards, ...cards]};
  }
  function find(deck, id) {
    return deck.cards.find(card => card.id === id) || fail("missing");
  }
  function change(deck, card) {
    return {...deck, cards: deck.cards.map(c => c.id === card.id ? card : c)};
  }
  function edit(deck, id, fields, date) {
    const card = find(deck, id);
    const row = content(fields);
    if (deck.cards.some(c => c.id !== id && key(c) === key(row))) fail("noNew");
    const step = date && !card.step.reviews ? fresh(date) : card.step;
    return change(deck, {...card, ...row, step});
  }
  function star(deck, id) {
    const card = find(deck, id);
    return change(deck, {...card, star: !card.star});
  }
  function remove(deck, id) {
    find(deck, id);
    return {...deck, cards: deck.cards.filter(c => c.id !== id)};
  }

  // Day-based, transparent heuristic. No inferred retention score or intraday repeats.
  function intervals(days) {
    if (!Number.isInteger(days) || days < 0 || days > 365) fail("step");
    return [1, Math.max(2, Math.ceil(days * 12 / 10)), Math.max(3, Math.ceil(days * 21 / 10)),
      Math.max(6, Math.ceil(days * 32 / 10))].map(d => Math.min(d, 365));
  }
  function rate(deck, id, grade, date) {
    const card = find(deck, id);
    const before = card.step;
    if (day(date) < before.due) fail("early");
    const i = grades.indexOf(grade);
    if (i === -1) fail("grade");
    const days = intervals(before.days)[i];
    const after = checkStep({last: date, due: plus(date, days), days, reviews: before.reviews + 1,
      misses: before.misses + Number(i === 0)});
    return {deck: change(deck, {...card, step: after}),
      undo: {deckId: deck.id, id, before: {...before}, after: {...after}}};
  }
  function undo(deck, action) {
    if (!action || action.deckId !== deck.id) fail("undo");
    const card = find(deck, action.id);
    if (JSON.stringify(checkStep(action.after)) !== JSON.stringify(checkStep(card.step))) fail("undo");
    return change(deck, {...card, step: checkStep(action.before)});
  }

  function select(cards, {group = null, starred = false, query = ""} = {}) {
    const term = query.trim().toLowerCase();
    return cards.filter(c => (group === null || c.group === group) && (!starred || c.star) &&
      (!term || [c.question, c.answer, c.group].some(s => s.toLowerCase().includes(term))));
  }
  function summary(cards, date) {
    day(date);
    const queue = cards.filter(c => c.step.due <= date).sort((a,b) =>
      a.step.due.localeCompare(b.step.due) || Number(!a.step.reviews) - Number(!b.step.reviews));
    const fresh = queue.filter(c => !c.step.reviews).length;
    const done = cards.filter(c => c.step.last === date).length;
    return {queue, fresh, review: queue.length - fresh, done,
      overdue: queue.filter(c => c.step.due < date).length, total: done + queue.length};
  }
  // Counts known next dates, not projected grades.
  function future(cards, date, span = 7) {
    day(date);
    if (!Number.isInteger(span) || span < 1 || span > 366) fail("span");
    const bins = Array.from({length:span}, (_, i) => ({day:plus(date, i + 1), fresh:0, review:0, total:0}));
    const map = new Map(bins.map(b => [b.day,b]));
    for (const card of cards) {
      const bucket = map.get(card.step.due);
      if (!bucket) continue;
      bucket.total++;
      bucket[card.step.reviews ? "review" : "fresh"]++;
    }
    return bins;
  }
  function parse(source, mode = "auto") {
    if (typeof source !== "string") fail("empty");
    const lines = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
    const first = lines.find(l => l.trim());
    if (!first) fail("empty");
    const format = mode === "auto" ? (first.includes("\t") && !/^#{1,2}\s/.test(first.trim()) ? "tsv" : "md") : mode;
    const rows = [];
    let title = "";
    function push(row, line) {
      if (rows.length >= limits.cards) fail("limit", line);
      rows.push(content(row, line));
    }
    if (format === "tsv") {
      for (const [i,line] of lines.entries()) {
        if (!line.trim()) continue;
        const cols = line.split("\t").map(v => v.trim());
        if (line === first && !rows.length && /^(question\tanswer(\tgroup)?|问题\t答案(\t分组)?)$/i.test(cols.join("\t"))) continue;
        if (cols.length < 2 || cols.length > 3) fail("columns", i + 1);
        push({question:cols[0], answer:cols[1], group:cols[2]}, i + 1);
      }
    } else if (format === "md") {
      let group = "", row = null, field, start;
      function finish() {
        if (row) push(row, start);
        row = null;
      }
      for (const [i,line] of lines.entries()) {
        const value = line.trim();
        const marker = value.match(/^(?:[-*] +)?([QA问答])\s*[:：]\s*(.*)$/i);
        if (/^##(?:\s|$)/.test(value)) {
          finish();
          group = text(value.slice(2), "group", i + 1);
        } else if (/^#\s/.test(value)) {
          if (title || rows.length || row) fail("syntax", i + 1);
          title = text(value.slice(1), "title", i + 1);
        } else if (marker && /[q问]/i.test(marker[1])) {
          finish();
          start = i + 1;
          row = {question:marker[2], group};
          field = "question";
        } else if (marker) {
          if (!row || field !== "question") fail("syntax", i + 1);
          row.answer = marker[2];
          field = "answer";
        } else if (row) {
          row[field] += "\n" + line;
        } else if (value) fail("syntax", i + 1);
      }
      finish();
    } else fail("syntax");
    if (!rows.length) fail("empty");
    return {title, rows, format};
  }
  return Object.freeze({limits, grades, cardId:() => uid("c"), today, day, plus, create, content, validate, rename, uniqueRows,
    append, find, edit, star, remove, intervals, rate, undo, select, summary, future, parse});
}
if (typeof module !== "undefined" && module.exports) module.exports = Object.freeze({...recallCore(),factory:recallCore});
