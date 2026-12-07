const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname + "/../../services/Club.js","utf8");
const C=new Function(src.replace(".pragma library","")+";return {letters,writers}")();
assert.equal(C.letters.length,100);
for(const l of C.letters){assert(C.writers[l.from],l.from);assert(l.body.length>20&&l.body.length<200,l.body);}
console.log("letters ok", C.letters.length, Math.max(...C.letters.map(l=>l.body.length)));
