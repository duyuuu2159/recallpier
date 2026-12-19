"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {spawnSync} = require("node:child_process");
const E = require("../src/engine.js");
const sample = require("../src/sample.js");
const date = "2026-12-19";
const rows = [
  {question:"  Pier ",answer:" 码头 ",group:"Sea"},
  {question:"Harbor",answer:"港口",group:"Sea"},
  {question:"Cloud",answer:"云",group:"Sky"}
];
const initial = () => E.append(E.create("Notes"),rows,date);
function fails(fn,code,line) {
  assert.throws(fn,e => e.code === code && (line === undefined || e.line === line));
}
test("BOM, CRLF, headings and multiline answers",() => {
  const data = E.parse("\uFEFF# Notes\r\n## Sea\r\nQ: Pier\r\nA: 码头\r\nJetty\r\n");
  assert.deepEqual(data,{title:"Notes",rows:[{question:"Pier",answer:"码头\nJetty",group:"Sea"}],format:"md"});
});
test("Chinese and list markers can coexist; bare ## resets group",() => {
  const {rows} = E.parse("## 天空\n- 问：雨\n- 答：rain\n##\n* Q: sun\n* A: 太阳");
  assert.deepEqual(rows,[{question:"雨",answer:"rain",group:"天空"},{question:"sun",answer:"太阳",group:""}]);
});
test("inner blank lines and question continuations are retained",() => {
  const row = E.parse("Q: One\nTwo\nA: A\n\nB\n\n").rows[0];
  assert.deepEqual([row.question,row.answer],["One\nTwo","A\n\nB"]);
});
test("malformed input reports the offending line and rejects the whole batch",() => {
  fails(() => E.parse("Q: Pier\nA: 码头\nQ: Boat\nQ: Cloud\nA: 云"),"answer",3);
  fails(() => E.parse("# T\nA: orphan"),"syntax",2);
  fails(() => E.parse("Q: a\nA: b\nA: c"),"syntax",3);
  fails(() => E.parse("not a question"),"syntax",1);
});
test("TSV handles header, blank lines and optional group",() => {
  assert.deepEqual(E.parse("question\tanswer\tgroup\n\nPier\t码头\tSea\nFoam\t泡沫").rows,
    [{question:"Pier",answer:"码头",group:"Sea"},{question:"Foam",answer:"泡沫",group:""}]);
});
test("explicit TSV accepts Chinese header and no group",() => {
  assert.deepEqual(E.parse("问题\t答案\nSun\t太阳","tsv").rows,[{question:"Sun",answer:"太阳",group:""}]);
});
test("bad TSV column counts are not silently dropped",() => {
  fails(() => E.parse("x\ty\tz\textra","tsv"),"columns",1);
  fails(() => E.parse("x\ty\nz","tsv"),"columns",2);
});
test("empty text and heading-only decks do not create imports",() => {
  fails(() => E.parse("  \n\n"),"empty");
  fails(() => E.parse("# Hello\n## Sky"),"empty");
  fails(() => E.parse("question\tanswer"),"empty");
});
test("limits and control character checks apply to edits and imports",() => {
  fails(() => E.create("a".repeat(81)),"title");
  fails(() => E.parse("Q: " + "a".repeat(1001) + "\nA: answer"),"question",1);
  fails(() => E.parse("Q: a\nA: " + "b".repeat(3001)),"answer",1);
  fails(() => E.content({...rows[0],group:"Sea\nSky"}),"group");
  fails(() => E.content({...rows[0],answer:"bad\u0001text"}),"answer");
});
test("an oversized import is rejected before appending",() => {
  fails(() => E.parse("Q: a\nA: b\n".repeat(2001)),"limit",4001);
  const d = initial();
  fails(() => E.append(d,Array.from({length:1998},(_,i) => ({question:"Q" + i,answer:"A"})),date),"limit");
  assert.equal(d.cards.length,3);
});
test("append skips exact trimmed triples, not homonyms or other groups",() => {
  const d = initial();
  const updated = E.append(d,[...rows,{...rows[0],group:"New"},{...rows[0],answer:"Platform"}],date);
  assert.equal(updated.cards.length,5);
  assert.deepEqual(updated.cards.slice(0,3),d.cards);
  fails(() => E.append(d,rows,date),"noNew");
});
test("independent decks and cards have distinct stable identifiers",() => {
  const d = initial(), other = initial();
  assert.match(d.id,/^d_[0-9a-f]{32}$/);
  assert.notEqual(other.id,d.id);
  assert.equal(new Set([...d.cards,...other.cards].map(c => c.id)).size,6);
  assert.equal(E.rename(d,"Renamed").id,d.id);
});
test("editing text retains progress, stars and ID without mutating prior state",() => {
  const d = initial(), id = d.cards[0].id;
  const next = E.rate(E.star(d,id),id,"good",date).deck;
  const edited = E.edit(next,id,{...rows[0],answer:"Wharf",group:"Nouns"},"2040-06-01");
  assert.deepEqual(E.find(next,id).step,E.find(edited,id).step);
  assert.equal(E.find(edited,id).star,true);
  assert.equal(E.find(d,id).answer,"码头");
  assert.equal(E.find(d,id).star,false);
});
test("first due day can be moved before a card is graded",() => {
  const d = initial();
  const updated = E.edit(d,d.cards[0].id,rows[0],"2027-01-01");
  assert.equal(E.summary(updated.cards,date).fresh,2);
  assert.equal(E.summary(updated.cards,"2027-01-01").fresh,3);
});
test("edits reject duplicates and deletion only removes the selected card",() => {
  const d = initial(), id = d.cards[0].id;
  fails(() => E.edit(d,id,rows[1]),"noNew");
  const removed = E.remove(d,id);
  assert.deepEqual(removed.cards,d.cards.slice(1));
  fails(() => E.star(removed,id),"missing");
});
test("search intersects exact group, star and case-insensitive term",() => {
  const d = initial(), id = d.cards[1].id, starred = E.star(d,id);
  assert.equal(E.select(starred.cards,{group:"Sea",starred:true,query:" HARB "})[0].id,id);
  assert.equal(E.select(starred.cards,{starred:true,query:"云"}).length,0);
  assert.equal(E.select(starred.cards,{query:"sea"}).length,2);
});
test("calendar arithmetic handles leap days, month ends and year ends",() => {
  assert.equal(E.plus("2024-02-28",1),"2024-02-29");
  assert.equal(E.plus("2024-02-29",1),"2024-03-01");
  assert.equal(E.plus("2026-12-31",1),"2027-01-01");
  assert.equal(E.plus("2027-03-01",-1),"2027-02-28");
});
test("invalid or noncanonical dates are rejected",() => {
  for (const day of ["2025-02-29","2026-4-01","2027-03-32","2026-00-30","",null]) fails(() => E.day(day),"date");
  fails(() => E.plus(date,1.5),"date");
});
test("local day differs from UTC when appropriate; adding days ignores DST length",() => {
  const script = "const E = require(" + JSON.stringify(require.resolve("../src/engine.js")) +
    "); console.log(E.today(new Date('2026-03-08T02:30:00Z')), E.plus('2026-03-08',1))";
  const proc = spawnSync(process.execPath,["-e",script],{encoding:"utf8",env:{...process.env,TZ:"America/New_York"}});
  assert.equal(proc.status,0,proc.stderr);
  assert.equal(proc.stdout.trim(),"2026-03-07 2026-03-09");
});
test("initial intervals and integer rounding are predictable",() => {
  assert.deepEqual(E.intervals(0),[1,2,3,6]);
  assert.deepEqual(E.intervals(3),[1,4,7,10]);
  assert.deepEqual(E.intervals(10),[1,12,21,32]);
  assert.deepEqual(E.intervals(365),[1,365,365,365]);
});
test("all supported intervals stay monotonic across ratings and within one year",() => {
  for (let i=0;i<=365;i++) {
    const list = E.intervals(i);
    assert.ok(list.every((v,n) => Number.isInteger(v) && v >= 1 && v <= 365 && (!n || v >= list[n-1])));
  }
});
test("early, repeated same-day and unknown grades fail",() => {
  const d = initial(), id = d.cards[0].id;
  fails(() => E.rate(d,id,"good","2026-12-18"),"early");
  fails(() => E.rate(d,id,"unknown",date),"grade");
  const rated = E.rate(d,id,"again",date).deck;
  fails(() => E.rate(rated,id,"easy",date),"early");
});
test("overdue interval starts on the day of grading",() => {
  const d = initial(), id = d.cards[0].id;
  const next = E.rate(d,id,"good","2026-12-30").deck;
  assert.deepEqual(E.find(next,id).step,{due:"2027-01-02",last:"2026-12-30",days:3,reviews:1,misses:0});
  assert.deepEqual(E.find(E.rate(next,id,"again","2027-01-02").deck,id).step,
    {due:"2027-01-03",last:"2027-01-02",days:1,reviews:2,misses:1});
});
test("undo restores only the schedule, preserving later text edits and stars",() => {
  const d = initial(), id = d.cards[0].id;
  const rated = E.rate(d,id,"hard",date);
  const revised = E.edit(E.star(rated.deck,id),id,{...rows[0],answer:"Jetty"});
  const restored = E.undo(revised,rated.undo);
  assert.deepEqual(E.find(restored,id),{...d.cards[0],answer:"Jetty",star:true});
});
test("undo rejects another deck, stale replay or a missing card",() => {
  const d = initial(), id = d.cards[0].id;
  const op = E.rate(d,id,"hard",date);
  fails(() => E.undo(initial(),op.undo),"undo");
  fails(() => E.undo(d,op.undo),"undo");
  fails(() => E.undo(E.remove(op.deck,id),op.undo),"missing");
});
test("today's totals include overdue cards, but not future cards",() => {
  const d = initial();
  const next = E.rate(d,d.cards[0].id,"easy",date).deck;
  const today = E.summary(next.cards,date);
  assert.deepEqual([today.done,today.total,today.queue.length,today.fresh,today.review],[1,3,2,2,0]);
  const later = E.summary(next.cards,"2026-12-25");
  assert.deepEqual([later.done,later.overdue,later.review,later.fresh],[0,2,1,2]);
});
test("oldest due first, review before new when dates tie, stable within ties",() => {
  const d = initial(), id = d.cards[2].id;
  const next = E.rate(d,id,"again",date).deck;
  const moved = E.edit(next,d.cards[1].id,rows[1],"2026-12-20");
  assert.deepEqual(E.summary(moved.cards,"2026-12-21").queue.map(c => c.id),
    [d.cards[0].id,id,d.cards[1].id]);
});
test("forecast uses one next date per card; no invented repetitions",() => {
  const d = initial();
  const next = E.rate(d,d.cards[0].id,"good",date).deck;
  const bins = E.future(next.cards,date,3);
  assert.deepEqual(bins.map(b => b.total),[0,0,1]);
  assert.equal(bins[2].review,1);
  assert.equal(bins[2].day,"2026-12-22");
  fails(() => E.future(d.cards,date,367),"span");
});
test("sample editions have the same real workload, no invented reviews",() => {
  const zh = sample(E,"zh",date), en = sample(E,"en",date);
  for (const d of [zh,en]) {
    assert.deepEqual(E.validate(d),d);
    assert.equal(d.cards.length,32);
    assert.equal(new Set(d.cards.map(c => c.group)).size,4);
    assert.deepEqual(E.future(d.cards,date).map(x => x.total),[4,3,2,5,2,3,3]);
    assert.equal(E.summary(d.cards,date).fresh,10);
    assert.ok(d.cards.every(c => !c.step.reviews && !c.star));
  }
  assert.notEqual(zh.cards[0].question,en.cards[0].question);
});
