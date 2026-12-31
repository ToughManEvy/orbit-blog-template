const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist");
const site = JSON.parse(fs.readFileSync(path.join(root, "site.config.json"), "utf8"));
if (!site.title || !Array.isArray(site.categories) || !site.categories.length || site.categories.some(c => typeof c !== "string" || !c.trim() || c.length > 50 || c === "全部") || new Set(site.categories).size !== site.categories.length) throw new Error("Invalid site configuration");
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
fs.rmSync(output, {recursive: true, force: true});
fs.mkdirSync(output, {recursive: true});
for (const file of ["styles.css","script.js","api.js"]) fs.copyFileSync(path.join(root,file),path.join(output,file));
let html = fs.readFileSync(path.join(root,"index.html"), "utf8");
for (const [key,value] of Object.entries({SITE_TITLE:esc(site.title),SITE_DESCRIPTION:esc(site.description),SITE_SUBTITLE:esc(site.subtitle),CATEGORY_BUTTONS:site.categories.map(c=>`<button type="button" data-category="${esc(c)}">${esc(c)}</button>`).join("\n"),CATEGORY_OPTIONS:site.categories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join("")})) html=html.replaceAll("__"+key+"__",()=>value);
fs.writeFileSync(path.join(output,"index.html"),html);
fs.cpSync(path.join(root,"public"),output,{recursive:true});
fs.mkdirSync(path.join(output,"vendor"),{recursive:true});
fs.copyFileSync(path.join(root,"node_modules/marked/lib/marked.umd.js"),path.join(output,"vendor/marked.min.js"));
fs.copyFileSync(path.join(root,"node_modules/dompurify/dist/purify.min.js"),path.join(output,"vendor/purify.min.js"));
for (const name of ["marked","dompurify"]) {
  const folder = path.join(root,"node_modules",name);
  const license = fs.readdirSync(folder).find(f => /^(license|copying)(\.|$)/i.test(f));
  if (license) fs.copyFileSync(path.join(folder,license),path.join(output,"vendor",name+"-LICENSE.txt"));
}
fs.writeFileSync(path.join(output,"config.js"), `window.BLOG_CONFIG = Object.freeze(${JSON.stringify({API_URL:"/api", SITE_TITLE:site.title,CATEGORIES:site.categories})});\n`);
console.log("Frontend built in "+output);
