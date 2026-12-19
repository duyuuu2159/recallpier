#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname,"..");
const read = file => fs.readFileSync(path.join(root,file),"utf8");
function inline() {
  const scripts = [];
  const html = read("index.html")
    .replace('<link rel="stylesheet" href="src/style.css">',() => "<style>\n" + read("src/style.css") + "</style>")
    .replace(/<script defer src="(src\/[a-z]+\.js)"><\/script>/g,(_,file) => {
      const js = read(file).replace(/<\/script/gi,"<\\/script");
      scripts.push("<script>\n" + js + "\n</script>");
      return "";
    })
    .replace("</body>",() => scripts.join("\n") + "\n<!--\n" + read("LICENSE") + "-->\n</body>");
  if (scripts.length !== 6 || html.includes('="src/')) throw new Error("Unexpected script or stylesheet reference");
  return html;
}
if (require.main === module) {
  const file = process.argv[2] || "recallpier.html";
  if (path.extname(file).toLowerCase() !== ".html") throw Error("Specify a new .html file.");
  const data = inline();
  fs.writeFileSync(file,data,{flag:"wx"});
  console.log("Wrote",path.resolve(file),Buffer.byteLength(data),"bytes");
}
module.exports = inline;
