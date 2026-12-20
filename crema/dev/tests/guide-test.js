// Every services/ and modules/ file is in dev/guide-inventory.txt, pointing at a real guide item or section
// (or "internal"), and every inventory line still names a file that exists.
const fs=require("fs"), path=require("path"), a=require("assert");
const root=path.join(__dirname,"../..");
const src=fs.readFileSync(root+"/modules/guide/Guide.js","utf8").replace(".pragma library","");
const secs=new Function(src+";return sections;")();
const titles=new Set(["internal",...secs.map(s=>s.title),...secs.flatMap(s=>s.items.map(i=>i.t))]);
const inv=new Map(fs.readFileSync(root+"/dev/guide-inventory.txt","utf8").split("\n")
    .filter(l=>l && !l.startsWith("#")).map(l=>{const i=l.indexOf(": ");return [l.slice(0,i),l.slice(i+2)];}));
const files=["services","modules"].flatMap(d=>fs.readdirSync(root+"/"+d,{recursive:true}).map(f=>d+"/"+f))
    .filter(f=>/\.(qml|js|py)$/.test(f));
const missing=files.filter(f=>!inv.has(f));
a.deepStrictEqual(missing,[],"not in dev/guide-inventory.txt (add it with its guide entry):\n"+missing.join("\n"));
for (const [f,t] of inv) {
    a.ok(fs.existsSync(root+"/"+f), f+" is gone: drop its inventory line");
    a.ok(titles.has(t), f+": no guide item or section called \""+t+"\"");
}
console.log("guide ok:",inv.size,"files,",[...inv.values()].filter(t=>t==="internal").length,"internal");
