/* Optional browser acceptance suite. No server or internet connection is required. */
"use strict";
const {chromium} = require("playwright-core");
const {pathToFileURL} = require("node:url");
const path = require("node:path"), fs = require("node:fs"), os = require("node:os");
const assert = require("node:assert/strict");
const E = require("../src/engine.js");
const source = pathToFileURL(path.resolve(process.env.STUDIO_PATH || "index.html")).href;
const out = process.env.QA_OUT ? path.resolve(process.env.QA_OUT) :
  fs.mkdtempSync(path.join(os.tmpdir(),"recallpier-qa-"));
fs.mkdirSync(out,{recursive:true});
const example = file => path.join(__dirname,"../examples",file);
const key = "recallpier:studio:1";
const widths = [320,360,375,390,430,540,670,671,768,900,901,960,1024,1180,1280,1440];
const events = [], network = [], errors = [];
const pass = name => {events.push(name); console.log("OK",name);};
const state = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)),key);
const txt = (p,id) => p.locator(id).innerText();
const current = async p => {const s = await state(p); return E.validate(s.decks.find(d => d.id === s.active));};
async function capture(p,name,fullPage = false) {
  if (!process.env.QA_OUT) return;
  await p.mouse.move(1,1);
  await p.evaluate(() => {document.activeElement?.blur();window.scrollTo(0,0);});
  await p.screenshot({path:path.join(out,name + ".png"),fullPage,animations:"disabled"});
}
async function download(p,selector,file) {
  const [item] = await Promise.all([p.waitForEvent("download"),p.click(selector)]);
  const dest = path.join(out,file);
  assert.equal(path.extname(item.suggestedFilename()),path.extname(file));
  await item.saveAs(dest);
  return fs.readFileSync(dest,"utf8");
}
async function viewport(p,width,height = width < 700 ? 844 : 900,check = true) {
  await p.setViewportSize({width,height});
  await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  if (!check) return;
  const issues = await p.evaluate(() => {
    const bad = [];
    if (document.documentElement.scrollWidth > innerWidth) bad.push("document overflow");
    for (const node of document.querySelectorAll("button,.ring,.chart,.rating,nav,.head-tools,.deck-tools,.question,.solution,.copy,.dayline,.line-main,.cell,.field,input,select,textarea")) {
      const b = node.getBoundingClientRect();
      if (!b.width || !b.height) continue;
      const name = node.id || String(node.className);
      if (b.left < -1 || b.right > innerWidth + 1) bad.push("outside " + name);
      if (node.matches("button,.question,.solution,.dayline,.chart") && node.scrollWidth > node.clientWidth + 3)
        bad.push("clipped " + name + " " + node.scrollWidth + "/" + node.clientWidth);
    }
    for (const row of document.querySelectorAll(".head-tools,.deck-tools,.rating,nav,.flash-meta,.top,.stats,.study-grid,.mast,.modal-footer")) {
      const children = [...row.children].map(n => n.getBoundingClientRect()).filter(b => b.width && b.height);
      for (const [i,a] of children.entries()) for (const b of children.slice(i+1)) {
        if (a.right > b.left + 1 && b.right > a.left + 1 && a.bottom > b.top + 1 && b.bottom > a.top + 1)
          bad.push("overlap " + row.className);
      }
    }
    return bad;
  });
  assert.deepEqual(issues,[],width + "px: " + JSON.stringify(issues));
}
async function load(p,file) {
  await p.click("#import");
  await p.setInputFiles("#file",file);
  await p.waitForFunction(() => document.querySelector("#preview").textContent || document.querySelector("#error").textContent);
}
async function ready(p) {
  await p.goto(source);
  await p.waitForSelector("#decks");
}

(async () => {
  const browser = await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXE});
  try {
    async function page(extra = {}) {
      const p = await browser.newPage({viewport:{width:1440,height:900},locale:"zh-CN",
        timezoneId:"Asia/Shanghai",acceptDownloads:true,...extra});
      p.setDefaultTimeout(8000);
      p.on("pageerror",e => errors.push(e.message));
      p.on("console",m => {if (m.type() === "error") errors.push(m.text());});
      p.on("request",r => {if (/^https?:/i.test(r.url())) network.push(r.url());});
      await p.context().setOffline(true);
      await p.clock.setFixedTime(new Date("2026-12-19T03:00:00Z"));
      return p;
    }
    const p = await page();
    const click = id => p.click("#" + id);
    const press = k => p.keyboard.press(k);
    await ready(p);
    const first = await current(p), date = first.cards[0].step.due;
    assert.equal(date,"2026-12-19");
    assert.equal(first.cards.length,32);
    assert.match(await txt(p,".question"),/海水/);
    assert.equal(await txt(p,".ring strong"),"10");
    for (const width of widths) await viewport(p,width);
    await capture(p,"desktop-zh");
    pass("offline Chinese startup, 16 viewport widths");
    await press("3");
    assert.deepEqual(await current(p),first);
    await press("Space");
    assert.match(await txt(p,".solution"),/红光/);
    await press("3");
    assert.equal(await txt(p,".ring strong"),"9");
    assert.equal((await current(p)).cards[0].step.days,3);
    await press("z");
    assert.deepEqual(await current(p),first);
    await click("star");
    await click("edit");
    await p.fill("#question","新的问题");
    await click("cancel");
    assert.equal((await current(p)).cards[0].question,first.cards[0].question);
    await click("reveal");
    await click("rate-good");
    const graded = await current(p);
    assert.ok(graded.cards[0].star);
    assert.equal(graded.cards[0].step.due,E.plus(date,3));
    await p.reload();
    assert.deepEqual(await current(p),graded);
    assert.equal(await txt(p,".ring strong"),"9");
    pass("keyboard gate, flip, rating, undo, star, cancellation and persisted progress");
    await click("bar-2");
    assert.equal(await p.locator(".card-line").count(),3);
    assert.equal(await p.locator(".cell.active").getAttribute("data-date"),E.plus(date,3));
    for (const w of [320,390,720,1024,1440]) await viewport(p,w);
    await capture(p,"forecast-zh",true);
    await click("next-month"); await click("prev-month"); await click("today");
    assert.equal(await p.locator(".card-line").count(),9);
    await click("study");
    await click("model"); assert.match(await txt(p,"#dialog"),/365/); await press("Escape");
    await click("shortcuts"); await click("close");
    pass("seven-day forecast, 28-day paging, day drilldown and rule explanation");
    await click("export");
    const backup = E.validate(JSON.parse(await download(p,"#backup","coastal-progress.json")));
    assert.deepEqual(backup,graded);
    await click("export");
    const share = await download(p,"#share","coastal-study.html");
    await click("export");
    const print = await download(p,"#print","coastal-print.html");
    for (const text of [share,print]) {
      assert.ok(text.includes("MIT License"));
      for (const token of [graded.id,...graded.cards.map(c => c.id),date,graded.cards[0].step.due])
        assert.ok(!text.includes(token),"personal state crossed the export boundary");
    }
    pass("full private backup and clean exports without original IDs or due dates");

    const friend = await page({hasTouch:true,viewport:{width:390,height:844}});
    await friend.goto(pathToFileURL(path.join(out,"coastal-study.html")).href);
    assert.match(await txt(friend,"#progress"),/32/);
    await viewport(friend,320);
    await friend.tap("#card"); await friend.tap("#g3");
    await friend.reload();
    assert.match(await txt(friend,"#progress"),/31/);
    await friend.tap("#card"); await friend.tap("#g1"); await friend.tap("#undo");
    await friend.tap("#browse"); await friend.tap("#next"); await friend.tap("#browse");
    const friendBackup = E.validate(JSON.parse(await download(friend,"#backup","learner-progress.json")));
    assert.notEqual(friendBackup.id,graded.id);
    assert.equal(friendBackup.cards[0].step.reviews,1);
    assert.equal(friendBackup.cards[0].step.days,6);
    assert.ok(friendBackup.cards.every((c,i) => !c.star && c.id !== graded.cards[i].id));
    await viewport(friend,760,900); await capture(friend,"pack-zh");
    await friend.close();
    pass("independent touch study pack, persistence, ungraded browse, undo and personal backup");
    const printer = await page();
    await printer.goto(pathToFileURL(path.join(out,"coastal-print.html")).href);
    assert.equal(await printer.locator("article").count(),12);
    assert.equal(await printer.locator(".overflow").count(),0);
    assert.deepEqual(await printer.locator("article").nth(1).locator("section").evaluateAll(a => a.map(n => +n.dataset.index)),
      [1,0,3,2,5,4]);
    const pdf = await printer.pdf({path:path.join(out,"coastal-print.pdf"),preferCSSPageSize:true,printBackground:true});
    const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length;
    assert.equal(pages,12);
    await printer.close();
    pass("A4 duplex long-edge mirroring: 32 cards, six sheets, twelve PDF pages");

    await click("library");
    await p.fill("#search","海水");
    assert.ok(await p.locator(".card-line").count() > 0);
    await p.locator("[data-edit]").first().click();
    await p.fill("#question","修改过的问题");
    await click("submit");
    const changed = await current(p);
    assert.equal(changed.cards[0].id,graded.cards[0].id);
    assert.deepEqual(changed.cards[0].step,graded.cards[0].step);
    assert.equal(changed.cards[0].question,"修改过的问题");
    await click("filter");
    await p.check("#fav-filter"); await click("submit");
    assert.equal(await p.locator(".card-line").count(),1);
    await click("browse");
    await click("flip");
    assert.equal(await p.locator(".rating").count(),0);
    await click("exit-browse");
    assert.deepEqual(await current(p),changed);
    await click("filter"); await click("clear-filter");
    await load(p,path.join(out,"coastal-progress.json"));
    assert.ok(await p.locator("#agree").isVisible());
    await click("submit");
    assert.deepEqual(await current(p),changed);
    await p.check("#agree"); await click("submit");
    assert.deepEqual(await current(p),graded);
    await load(p,path.join(out,"learner-progress.json"));
    assert.equal(await p.locator("#agree").count(),0);
    await click("submit");
    assert.deepEqual(await current(p),friendBackup);
    await click("decks"); await p.click('[data-select="' + graded.id + '"]');
    assert.deepEqual(await current(p),graded);
    const broken = structuredClone(graded);
    broken.cards[0].step.days = 88;
    await load(p,{name:"broken.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(broken))});
    assert.ok(await p.isDisabled("#submit")); await press("Escape");
    assert.deepEqual(await current(p),graded);
    pass("editing and filters preserve IDs and history; restore confirms replacement and rejects damaged JSON");

    await click("decks"); await click("create"); await p.fill("#title","Blank"); await click("submit");
    assert.equal((await current(p)).cards.length,0);
    await click("add"); await p.fill("#question","A"); await p.fill("#answer","B"); await p.fill("#group","C");
    await click("submit");
    const added = await current(p);
    assert.equal(added.cards[0].group,"C");
    await click("edit"); await click("delete"); await click("submit");
    assert.equal((await current(p)).cards.length,0);
    await click("decks"); await p.click('[data-rename="' + added.id + '"]');
    await p.fill("#title","Changed"); await click("submit"); assert.equal((await current(p)).title,"Changed");
    await click("decks"); await p.click('[data-delete="' + added.id + '"]'); await click("submit");
    assert.ok(!(await state(p)).decks.some(d => d.id === added.id));
    pass("create, rename and delete decks; add, edit and remove cards");

    await load(p,example("studio-words.tsv"));
    await click("submit"); const tsv = await current(p);
    assert.equal(tsv.cards.length,9);
    await click("library");
    await p.fill("#search","LINE");
    assert.equal(await p.locator(".card-line").count(),3);
    await click("browse");
    const start = await txt(p,".question");
    await press("ArrowRight"); assert.notEqual(await txt(p,".question"),start);
    await press("ArrowLeft"); assert.equal(await txt(p,".question"),start);
    await press("Escape"); assert.deepEqual(await current(p),tsv);
    await click("filter"); await p.selectOption("#group-filter","1"); await click("submit");
    assert.equal(await txt(p,".ring strong"),"3");
    await click("filter"); await click("clear-filter");
    await click("import");
    await p.fill("#paste","## Line\nQ: contour\nA: 轮廓\nQ: point\nA: 点");
    await p.selectOption("#dest","append");
    assert.match(await txt(p,"#preview"),/跳过重复/);
    await click("submit");
    assert.equal((await current(p)).cards.length,10);
    assert.equal((await current(p)).id,tsv.id);
    await load(p,example("观察练习.md")); await click("submit");
    assert.equal((await current(p)).cards.length,7);
    await click("import"); await p.fill("#paste","Q: missing answer");
    assert.ok(await p.isDisabled("#submit"));
    assert.match(await txt(p,"#error"),/1/);
    await click("cancel");
    pass("Markdown and TSV files, search, grouping, browse arrows, deduplicated append and line errors");

    const literal = '</script><script>document.body.replaceChildren()</script>';
    await click("import");
    await p.fill("#paste","# Literal\n## Plain text\nQ: " + literal + "\nA: <b>literal</b>");
    await click("submit");
    assert.equal(await txt(p,".question"),literal);
    await click("export"); await download(p,"#share","literal-study.html");
    const plain = await page();
    await plain.goto(pathToFileURL(path.join(out,"literal-study.html")).href);
    assert.equal(await txt(plain,"#question"),literal);
    await plain.click("#card"); assert.equal(await txt(plain,"#answer"),"<b>literal</b>");
    await plain.close();
    await click("flip"); await click("rate-again");
    assert.equal(await p.locator(".finished").count(),1);
    await click("undo"); assert.equal(await txt(p,".question"),literal);
    await click("flip"); await click("rate-again");
    await p.clock.setFixedTime(new Date("2026-12-19T16:05:00Z"));
    await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    assert.equal(await txt(p,".ring strong"),"1");
    assert.equal(await txt(p,".question"),literal);
    pass("literal HTML text stays inert, queue completion, undo and local midnight rollover");
    await p.close();

    const phone = await page({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
    await ready(phone);
    await capture(phone,"phone-zh");
    await phone.tap("#flip");
    await capture(phone,"phone-answer-zh");
    await phone.tap("#rate-easy"); assert.equal(await txt(phone,".ring strong"),"9");
    await phone.tap("#undo"); assert.equal(await txt(phone,".ring strong"),"10");
    await phone.tap("#library");
    for (const w of [320,390,670,671,900,901,1280]) await viewport(phone,w);
    await viewport(phone,390);
    await phone.tap("#add"); await viewport(phone,320); await phone.tap("#cancel");
    await phone.tap("#import"); await viewport(phone,320); await phone.tap("#cancel");
    await phone.tap("#export"); await viewport(phone,320); await phone.tap("#close");
    await phone.close();
    pass("touch flip, grade, undo, responsive library and narrow modal layouts");

    const en = await page({locale:"en-US"});
    await ready(en);
    for (const w of widths) await viewport(en,w);
    await capture(en,"desktop-en");
    await en.keyboard.press("Space"); await capture(en,"answer-en");
    for (const w of [320,390,671,900,901,1280]) await viewport(en,w);
    await en.click("#lang");
    assert.equal(await txt(en,"#study"),"复习");
    assert.match(await txt(en,".solution"),/Water/);
    await en.click("#decks"); await en.click("#sample");
    assert.match(await txt(en,".question"),/海水/);
    await en.close();
    pass("English responsive layouts, language switching without rewriting personal content");

    const many = await page({locale:"en-US",viewport:{width:320,height:844}});
    const longRow = {question:"Q".repeat(1000),answer:"A".repeat(3000),group:"G".repeat(48)};
    const large = E.append(E.create("Long".repeat(20)),Array.from({length:2000},(_,i) =>
      i ? {question:"Question " + i,answer:"Answer " + i,group:"Group " + i} : longRow),date);
    await many.addInitScript(({key,large}) => {
      localStorage.setItem(key,JSON.stringify({version:1,decks:[large],active:large.id,lang:"en"}));
    },{key,large});
    await ready(many); await viewport(many,320);
    await many.keyboard.press("Space"); await viewport(many,320);
    assert.equal((await txt(many,".solution")).length,3000);
    await many.click("#library");
    assert.equal(await many.locator(".card-line").count(),50);
    await many.click("#next-top");
    assert.equal(await txt(many,".line-copy strong >> nth=0"),"Question 50");
    await many.fill("#search","Question 1999");
    assert.equal(await many.locator(".card-line").count(),1);
    await many.click("#forecast");
    assert.equal(await many.locator(".card-line").count(),50);
    await many.click("#next-bottom");
    assert.equal(await txt(many,".line-copy strong >> nth=0"),"Question 50");
    await many.click("#export"); await many.click("#print");
    assert.match(await txt(many,"#error"),/too long/);
    await many.close();
    pass("2,000-card capacity, long text, bounded pages, complete search and print guard");

    const blocked = await page();
    await blocked.addInitScript(() => Object.defineProperty(window,"localStorage",{get() {throw Error("blocked");}}));
    await ready(blocked);
    assert.match(await txt(blocked,".warning"),/内存/);
    await blocked.keyboard.press("Space"); await blocked.keyboard.press("2");
    const memory = E.validate(JSON.parse(await download(blocked,"#quick-backup","memory-backup.json")));
    assert.equal(memory.cards[0].step.days,2);
    await blocked.close();
    const invalid = await page();
    await invalid.addInitScript(k => localStorage.setItem(k,"unreadable"),key);
    await ready(invalid);
    assert.match(await txt(invalid,".warning"),/无法读取/);
    await invalid.click("#star");
    assert.equal(await invalid.evaluate(k => localStorage.getItem(k),key),"unreadable");
    await invalid.close();
    const conflict = await page();
    await ready(conflict);
    await conflict.evaluate(k => localStorage.setItem(k,"changed elsewhere"),key);
    await conflict.click("#star");
    assert.match(await txt(conflict,".warning"),/其他标签页/);
    assert.equal(await conflict.evaluate(k => localStorage.getItem(k),key),"changed elsewhere");
    await conflict.close();
    pass("blocked storage, damaged local data and stale writes stay recoverable");
    assert.deepEqual(network,[]);
    assert.deepEqual(errors,[]);
    pass("zero external requests, page exceptions or console errors");
    if (process.env.QA_OUT) {
      fs.writeFileSync(path.join(out,"browser-report.json"),JSON.stringify({
        source,browser:browser.version(),widths,events,network,errors,pages
      },null,2) + "\n");
    }
    console.log("PASS",events.length,"acceptance groups");
  } finally {
    await browser.close();
    if (!process.env.QA_OUT) fs.rmSync(out,{recursive:true,force:true});
  }
})().catch(e => {console.error(e); process.exitCode = 1;});
