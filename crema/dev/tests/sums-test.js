// The launcher's sums and conversions: what is asked of qalc, and (where qalc is installed) what comes back.
const fs=require("fs"), path=require("path"), a=require("assert"), {spawnSync}=require("child_process");
const src=fs.readFileSync(path.join(__dirname,"../../modules/launcher/Sums.js"),"utf8").replace(".pragma library","");
const {ask,answer}=new Function(src+";return {ask,answer};")();
for (const [t,q] of Object.entries({
    "19.90 eur to usd":"19,90 eur to usd", "19,90 eur in usd":"19,90 eur to usd", "1.500 m to km":"1500 m to km", "1.5 l to ml":"1,5 l to ml",
    "1,234.5*2":"1234,5*2", "1.234,5*2":"1234,5*2", "12 x 7 =":"12 * 7", "15% of 80":"15%*80", "-5+3":"-5+3", "3*-2":"3*-2", "(3+4)/2":"(3+4)/2",
    "7":"", "-7":"", "3-":"", "firefox":"", "x":"", "24.12.2026":"", "030-1234567":"", "2 3+4":"", "8/2(2+2)":"", "c++":"", "7zip":"" }))
    a.strictEqual(ask(t),q,t);
a.strictEqual(answer("−2\n"),"-2");
a.strictEqual(answer("5 / 0"),"");
a.strictEqual(answer("0,000000"),"");
a.strictEqual(answer("9^(9^387420489)"),"");
const run=t=>spawnSync("qalc",["-t","-m","500","-set","precision 20","-set","max decimals 3","--",ask(t)],{encoding:"utf8",env:{...process.env,LC_NUMERIC:"de_DE.UTF-8"}});
if (run("1+1").error) console.log("sums ok (no qalc here: answers not checked)");
else {
    for (const [t,r] of Object.entries({"19.90*3":"59,7","1.5 l to ml":"1500 mL","-5+3":"-2","15% of 80":"12","200+10%":"220","10/3":"3,333","5/0":"","1.500 m to km":"1,5 km"}))
        a.strictEqual(answer(run(t).stdout),r,t);
    console.log("sums ok");
}
