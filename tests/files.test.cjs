"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {spawnSync} = require("node:child_process");
const path = require("node:path"), fs = require("node:fs"), os = require("node:os");
const E = require("../src/engine.js");
const P = require("../src/packages.js");
const inline = require("../tools/inline.cjs");
const read = name => fs.readFileSync(path.join(__dirname,"..",name),"utf8");
const fixture = () => JSON.parse(read("examples/field-sketch.json"));
test("the two Markdown examples and TSV import without edits",() => {
  assert.equal(E.parse(read("examples/field-sketch.md")).rows.length,7);
  assert.equal(E.parse(read("examples/观察练习.md")).rows.length,7);
  assert.equal(E.parse(read("examples/studio-words.tsv")).rows.length,9);
});
test("fixture keeps stable project and card IDs, exact progress and stars",() => {
  const d = fixture();
  assert.deepEqual(E.validate(d),d);
  assert.deepEqual(E.validate(JSON.parse(JSON.stringify(E.validate(d)))),d);
  assert.equal(d.cards[0].step.due,"2026-12-22");
  assert.equal(d.cards[1].star,true);
  assert.equal(E.summary(d.cards,"2026-12-19").done,1);
});
test("backup reader only retains known fields",() => {
  const d = fixture();
  d.debug = "private"; d.cards[0].extra = "private"; d.cards[0].step.notes = "private";
  assert.deepEqual(E.validate(d),fixture());
});
test("wrong project type, future schema and invalid IDs are rejected",() => {
  for (const patch of [{format:"other"},{version:2},{id:"not-an-id"},{cards:null}])
    assert.throws(() => E.validate({...fixture(),...patch}));
});
test("duplicate card IDs and non-boolean stars are rejected",() => {
  const d = fixture();
  d.cards[0].id = d.cards[1].id;
  assert.throws(() => E.validate(d),{code:"duplicate"});
  const x = fixture(); x.cards[0].star = 1;
  assert.throws(() => E.validate(x),{code:"star"});
});
test("incoherent review state is not silently reset",() => {
  for (const patch of [{days:0},{reviews:-1},{misses:2},{last:"2026-12-14"},{due:"2026-12-99"},{days:366}]) {
    const d = fixture(); Object.assign(d.cards[0].step,patch);
    assert.throws(() => E.validate(d));
  }
  const fresh = fixture(); fresh.cards[1].step.last = "2026-12-19";
  assert.throws(() => E.validate(fresh));
});
test("share uses a positive list of content fields, fresh IDs and no history",() => {
  const src = fixture();
  const seed = P.clean(src);
  assert.deepEqual(Object.keys(seed).sort(),["cards","id","title"]);
  assert.notEqual(src.id,seed.id);
  assert.notEqual(seed.id,P.clean(src).id);
  for (const [i,c] of seed.cards.entries()) {
    assert.deepEqual(Object.keys(c).sort(),["answer","group","id","question"]);
    assert.notEqual(c.id,src.cards[i].id);
    assert.deepEqual(E.content(c),E.content(src.cards[i]));
  }
  assert.deepEqual(src,fixture());
});
test("standalone pack and print pages contain neither source IDs nor dates",() => {
  const d = fixture();
  for (const html of [P.share(d,"en"),P.print(d,"zh")]) {
    for (const privateText of [d.id,...d.cards.map(c => c.id),"2026-12-19","2026-12-22"]) assert.ok(!html.includes(privateText));
    assert.ok(html.includes(read("LICENSE")));
    assert.doesNotMatch(html,/<script[^>]* src=|<link rel="stylesheet"|https?:\/\//i);
  }
});
test("card text remains text in both HTML export formats",() => {
  const payload = '</script><script>document.title="bad"</script>&';
  const d = E.append(E.create(payload),[{question:payload,answer:payload,group:payload}],"2026-12-19");
  for (const html of [P.share(d,"zh"),P.print(d,"en")]) {
    assert.ok(!html.includes(payload));
    assert.equal((html.match(/<\/script>/gi) || []).length,1);
    assert.ok(html.includes("&lt;/script&gt;"));
    new Function(html.split("<script>")[1].split("</script>")[0]);
  }
});
test("duplex backs mirror each row, including blank cells on incomplete sheets",() => {
  const seven = P.sheets(fixture().cards);
  assert.deepEqual(seven,[[0,1,2,3,4,5],[1,0,3,2,5,4],[6,null,null,null,null,null],[null,6,null,null,null,null]]);
  for (let n = 1;n <= 30;n++) {
    const pages = P.sheets(Array(n));
    assert.equal(pages.length,2*Math.ceil(n / 6));
    for (let i = 0;i < pages.length;i += 2)
      for (let j = 0;j < 6;j++) assert.equal(pages[i][j],pages[i+1][j ^ 1]);
  }
});
test("long print fields give a specific error; the share option still works",() => {
  const d = fixture(); d.cards[0].answer = "a".repeat(501);
  assert.throws(() => P.print(d,"en"),{code:"tooLong"});
  assert.ok(P.share(d,"en").includes("a".repeat(501)));
});
test("builder emits six complete scripts and the MIT notice, no runtime dependency",() => {
  const html = inline();
  assert.equal(html,inline());
  assert.ok(html.includes(read("LICENSE")));
  assert.doesNotMatch(html,/="src\/|<script[^>]* src=|<link rel="stylesheet"|https?:\/\//i);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,6);
  for (const [,script] of scripts) new Function(script);
});
test("CLI creates a new file, rejects wrong extensions and never overwrites",() => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),"recallpier-"));
  const dest = path.join(dir,"study.html");
  const write = file => spawnSync(process.execPath,[path.join(__dirname,"../tools/inline.cjs"),file],{encoding:"utf8"});
  try {
    const result = write(dest);
    assert.equal(result.status,0,result.stderr);
    assert.equal(fs.readFileSync(dest,"utf8"),inline());
    fs.writeFileSync(dest,"keep");
    assert.notEqual(write(dest).status,0);
    assert.equal(fs.readFileSync(dest,"utf8"),"keep");
    assert.notEqual(write(path.join(dir,"bad.txt")).status,0);
  } finally {
    fs.rmSync(dir,{recursive:true,force:true});
  }
});
