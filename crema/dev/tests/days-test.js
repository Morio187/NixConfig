const fs=require("fs"),assert=require("assert");
const D=new Function(fs.readFileSync(__dirname + "/../../modules/bar/Days.js","utf8").replace(".pragma library","")+";return {weekOf,dayOfYear,timeLeft}")();
const w=(y,m,d)=>D.weekOf(new Date(y,m-1,d));
// ISO weeks, checked against a calendar: year edges both ways, a 53-week year, a Sunday
assert.strictEqual(w(2026,12,7),50); assert.strictEqual(w(2026,1,1),1); assert.strictEqual(w(2027,1,1),53);
assert.strictEqual(w(2021,1,3),53); assert.strictEqual(w(2021,1,4),1); assert.strictEqual(w(2024,12,30),1);
assert.strictEqual(w(2020,12,31),53); assert.strictEqual(w(2026,12,6),49); assert.strictEqual(w(2026,12,28),53);
// every day of ten years against a brute ISO count
for (let t=new Date(2020,0,1); t<new Date(2030,0,1); t=new Date(t.getFullYear(),t.getMonth(),t.getDate()+1)) {
    const th=new Date(t.getFullYear(),t.getMonth(),t.getDate()+3-(t.getDay()+6)%7), y=th.getFullYear();
    let n=0; for (let d=new Date(y,0,1); d<=th; d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)) if (d.getDay()===4) n++;
    assert.strictEqual(D.weekOf(t),n,t.toDateString());
}
assert.strictEqual(D.dayOfYear(new Date(2026,0,1)),1); assert.strictEqual(D.dayOfYear(new Date(2026,11,7)),341);
assert.strictEqual(D.dayOfYear(new Date(2024,11,31)),366); assert.strictEqual(D.dayOfYear(new Date(2026,2,29,23,30)),88);
assert.strictEqual(D.timeLeft(0),""); assert.strictEqual(D.timeLeft(NaN),""); assert.strictEqual(D.timeLeft(2700),"45 min");
assert.strictEqual(D.timeLeft(7800),"2 h 10"); assert.strictEqual(D.timeLeft(3600),"1 h 00"); assert.strictEqual(D.timeLeft(812160),"");
console.log("days ok");
