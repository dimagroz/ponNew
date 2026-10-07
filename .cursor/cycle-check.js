//Used to detect cycle checks if asked for or needed

const fs = require("fs");
const path = require("path");

function walk(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(p));
    else if (ent.name.endsWith(".js") && ent.name !== "load.js" && ent.name !== "listen.js" && ent.name !== "_cycle-check.js") {
      out.push(p);
    }
  }
  return out;
}

const files = walk(__dirname);
const defined = new Map();
const defsByFile = new Map();

for (const file of files) {
  const src = fs.readFileSync(file, "utf8");
  const names = [];
  const re = /(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  let m;
  while ((m = re.exec(src))) {
    names.push(m[1]);
    if (defined.has(m[1])) console.error("DUPLICATE", m[1], defined.get(m[1]), file);
    defined.set(m[1], file);
  }
  defsByFile.set(file, names);
}

const uses = new Map();
for (const file of files) uses.set(file, new Map());

function strip(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "")
    .replace(/(['"`])(?:\\.|[^\\])*?\1/g, '""');
}

for (const file of files) {
  const src = strip(fs.readFileSync(file, "utf8"));
  for (const [name, defFile] of defined) {
    if (defFile === file) continue;
    const re = new RegExp("\\b" + name + "\\b");
    if (re.test(src)) {
      const m = uses.get(file);
      if (!m.has(defFile)) m.set(defFile, new Set());
      m.get(defFile).add(name);
    }
  }
}

function rel(f) {
  return path.relative(__dirname, f).replace(/\\/g, "/");
}

console.log("=== TWO-FILE CYCLES ===");
const pairs = [];
for (let i = 0; i < files.length; i++) {
  for (let j = i + 1; j < files.length; j++) {
    const a = files[i],
      b = files[j];
    const ab = uses.get(a).get(b);
    const ba = uses.get(b).get(a);
    if (ab && ba) {
      pairs.push([a, b, ab, ba]);
      console.log("\n" + rel(a) + " <-> " + rel(b));
      console.log("  " + rel(a) + " -> " + [...ab].sort().join(", "));
      console.log("  " + rel(b) + " -> " + [...ba].sort().join(", "));
    }
  }
}
if (!pairs.length) console.log("(none)");

const graph = new Map();
for (const file of files) graph.set(file, [...uses.get(file).keys()]);

const seenCyc = new Set();
const longer = [];
function dfs(start, node, trail) {
  for (const next of graph.get(node) || []) {
    if (next === start && trail.length >= 2) {
      const names = trail.map(rel);
      const rotated = [];
      for (let i = 0; i < names.length; i++) {
        rotated.push(names.slice(i).concat(names.slice(0, i)).join(" -> "));
      }
      const key = rotated.sort()[0];
      if (!seenCyc.has(key) && names.length > 2) {
        seenCyc.add(key);
        longer.push(key);
      }
      continue;
    }
    if (trail.includes(next)) continue;
    dfs(start, next, [...trail, next]);
  }
}
for (const file of files) dfs(file, file, [file]);

console.log("\n=== LONGER FILE CYCLES ===");
if (!longer.length) console.log("(none longer than 2)");
else longer.forEach((c) => console.log(c));

console.log("\n=== CROSS-FILE USES ===");
for (const file of files) {
  const m = uses.get(file);
  if (!m.size) continue;
  console.log("\n" + rel(file) + " uses:");
  for (const [other, names] of [...m.entries()].sort()) {
    console.log("  " + rel(other) + ": " + [...names].sort().join(", "));
  }
}
