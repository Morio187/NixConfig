// node crema/dev/tests/send-test.js — text to and from the phone (services/Send.js)
const a = require("assert"), fs = require("fs"), path = require("path");
const S = new Function(fs.readFileSync(path.join(__dirname, "../../services/Send.js"), "utf8").replace(/^\.pragma.*$/m, "") + "; return { add, waiting, link, plain, LONGEST, MOST };")();

let l = S.add([], 0, "one", 100);
a.deepEqual(l, [{ t: 100, text: "one" }]);
l = S.add(l, 0, "two", 100); // the same millisecond, or a clock set back: t still rises
a.deepEqual(l.map(x => x.t), [100, 101]);
a.equal(S.add([], 500, "three", 100)[0].t, 501); // never at or below what the other side has taken
a.deepEqual(S.add(l, 100, "three", 200).map(x => x.text), ["two", "three"]); // what was taken goes
a.equal(S.add([], 0, " \n", 1), "empty");
a.equal(S.add([], 0, "x".repeat(S.LONGEST + 1), 1), "long");
a.equal(S.add(Array.from({ length: S.MOST }, (_, i) => ({ t: i + 1, text: "x" })), 0, "y", 99), "full");
a.deepEqual(S.waiting([{ t: 3, text: "c" }, null, { t: "4", text: "no" }, { t: 2 }, { t: 1, text: "a" }], 0).map(x => x.text), ["a", "c"]);
a.deepEqual(S.waiting(undefined, undefined), []);

a.equal(S.link("see https://example.org/a?b=1&c=2."), "https://example.org/a?b=1&c=2");
a.equal(S.link("(http://example.org)"), "http://example.org");
for (const t of ["javascript:alert(1)", "file:///etc/passwd", "intent://x#Intent;end", "example.org", "xhttps://a.b", ""]) a.equal(S.link(t), "", t);
a.equal(S.plain("<b>a</b> & b\nc"), "&lt;b&gt;a&lt;/b&gt; &amp; b<br>c");
console.log("send: all checks pass");
