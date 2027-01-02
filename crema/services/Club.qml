pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland
import qs.services as Svc // bare State would be QtQuick's State type
import "Club.js" as C
import "Gifts.js" as G
import "../components/TinArt.js" as A
import "../modules/bar/Skins.js" as S
import "../modules/bar/CatMoves.js" as M
import "../modules/bar/ToyArt.js" as T
import "../theme/Themes.js" as Themes

// The café club, kept in club.json: the account's level (XP from everything) and the cat's (XP from
// attention), the cat's mood, the streak and holiday tins, the achievements, café themes, visitors, set
// rewards and the weekly receipt. Beans and tins themselves live in the wardrobe (Wardrobe.qml); the rules
// are Club.js. CREMA_DATE=2026-10-31 pretends it is another day, for trying the holiday tins.
Singleton {
    id: root

    readonly property var xpOf: C.xpOf
    readonly property real xp: a.xp
    readonly property int level: C.levelOf(a.xp, C.need)
    readonly property real levelFrac: (a.xp - C.need(level)) / (C.need(level + 1) - C.need(level))
    readonly property int toNext: C.need(level + 1) - a.xp
    readonly property string title: C.titleAt(level) + ((stats.cRenown ?? 0) >= 100 ? " · Café legend" : "") + (a.stars ? " " + "★".repeat(a.stars) : "")
    readonly property int stars: a.stars // prestige: each a reset from level 30
    readonly property string catName: a.catName
    readonly property var regulars: a.regulars // visits per visitor kind
    readonly property var furniture: a.furniture // bought bar props
    readonly property var shelf: a.shelf // the pieces out beside the cat, in the order they went out
    readonly property bool toysAway: a.toysAway // the cat's place: every toy tidied into its basket
    readonly property var props: C.shelfOf(a.shelf)
    readonly property string second: a.second // the second cat's skin
    readonly property real fishAt: a.fishAt // the last cast, ms
    readonly property int happyHour: C.happyOf(day)
    property bool happy: false // happy hour is on: double XP
    readonly property real catXp: a.catXp
    readonly property int catLevel: C.levelOf(a.catXp, C.catNeed)
    readonly property real catFrac: (a.catXp - C.catNeed(catLevel)) / (C.catNeed(catLevel + 1) - C.catNeed(catLevel))
    readonly property real mood: a.mood
    readonly property string moodName: C.moodOf(a.mood)
    readonly property var learnt: M.level.filter(l => l.lv <= catLevel).map(l => l.n) // the cat's moves from its levels
    readonly property var nextMove: M.level.find(l => l.lv > catLevel) ?? null
    readonly property string birthday: a.birthday // "MM-DD"
    readonly property var themes: a.themes // bought
    readonly property var receipt: a.receipt // last week's, or null
    readonly property var rewardsOn: a.rewardsOn // { set id: true }
    readonly property var told: a.told // achievements earned
    readonly property var letters: a.letters
    readonly property var found: a.found // secret skin id: the day it turned up
    readonly property real jar: a.jar // beans in the bean jar
    readonly property real jarFresh: a.jarFresh // of those, put in today: they grow from tomorrow on
    readonly property real jarNext: C.jarPay(a.jar - a.jarFresh) // what tomorrow adds
    readonly property int unread: a.letters.filter(l => !l.read).length
    readonly property real holidayPrice: 40 - boost.holiday // the gifts take some off
    readonly property var streakSteps: C.streak // { day, tins }
    // the cat's gifts (Gifts.js): today's, waiting on the counter until taken or midnight, and what they add up to
    readonly property string gift: a.giftDay === day ? a.gift : ""
    readonly property var giftOf: G.byId
    readonly property var giftEffects: G.effects
    readonly property var giftOrder: G.order
    readonly property var giftThings: G.thingsOf // the four things behind each boost
    readonly property int giftKinds: Object.keys(a.gifts).length
    readonly property var gifts: a.gifts // id: times taken (the Gifts tab)
    readonly property var giftList: G.list
    readonly property int giftAll: G.list.length
    readonly property var boost: G.boosts(a.gifts) // { luck, beans, xp, tin, dupe, shiny, tips, quests, holiday, weather }, capped

    readonly property date today: {
        Svc.Time.now; // a new day, a new check
        const fake = Quickshell.env("CREMA_DATE");
        return fake ? new Date(fake + "T12:00") : new Date();
    }
    readonly property string day: Qt.formatDate(today, "yyyy-MM-dd")
    readonly property var holidays: S.holidaysOn(today, a.birthday) // ids of the holidays on now

    // ---- what the achievements count ----
    readonly property var done: S.sets.filter(st => st.skins.every(id => Svc.Wardrobe.owned[id])).map(st => st.id)
    // the collection's counts, kept apart: rebuilt when a skin comes in, not with each bean the counter pays
    readonly property var owns: {
        const o = Svc.Wardrobe.owned;
        return Object.assign({ maxDup: Math.max(0, ...Object.values(o)) }, S.ownCounts(o));
    }
    readonly property var stats: { // the rules' own (Club.js statsOf, shared with the phone)
        const w = Svc.Wardrobe;
        return C.statsOf(a, { opened: w.opened, count: w.count, earned: w.earned, worn: w.worn, shinies: w.shinies, accs: w.accs },
            owns, done.length, Svc.Live.best, S.slots, S.accessories);
    }
    // nothing pays out before club.json and wardrobe.json are read: against the defaults it would pay again.
    // Nor while either would not parse: the defaults would pay again into the file that still saves.
    property bool loaded: false
    readonly property bool ready: loaded && !broken && Svc.Wardrobe.loaded && !Svc.Wardrobe.broken
    function settle(): void {
        award();
        questsPaid();
        orderUp();
        secrets();
        renownTheme();
    }
    // the café counter's renown milestone at 50: its theme, given (Themes.js renowned)
    function renownTheme(): void {
        if ((stats.cRenown ?? 0) < 50 || a.themes.includes("renowned"))
            return;
        a.themes = a.themes.concat(["renowned"]);
        Qt.callLater(save);
        Svc.Notifs.fake("Renown 50", "The Renowned café theme is yours. Wear it from the club's Themes tab.", "Café club", clubLink("themes"));
    }
    onStatsChanged: if (ready) Qt.callLater(settle)

    // ---- this week's barista quests (Club.js): how far each has come since Monday ----
    readonly property var quests: C.questsOf(a.questWeek).map(q => Object.assign({}, q, {
        at: Math.min(q.n, Math.max(0, (stats[q.key] ?? 0) - (a.questBase[q.key] ?? 0))),
        paid: a.questPaid.includes(q.id)
    }))
    readonly property int questsLeft: quests.filter(q => !q.paid).length
    // ---- today's order (Club.js orders): one desktop deed, counted from the day's first minute ----
    readonly property var order: {
        const o = C.orders.find(x => x.id === a.orderId);
        return o ? Object.assign({}, o, { at: Math.min(o.n, Math.max(0, (stats[o.key] ?? 0) - a.orderBase)), paid: a.orderPaid }) : null;
    }
    function orderUp(): void {
        if (!order || order.paid || order.at < order.n)
            return;
        a.orderPaid = true;
        count("orders", 1);
        const beans = order.beans + boost.quests;
        Svc.Wardrobe.earn(beans);
        Qt.callLater(() => gain(order.xp));
        Svc.Notifs.fake(`Order up · ${order.name}`, `${order.desc}. ${beans} beans, ${order.xp} XP. A new order comes tomorrow.`, "Café club", clubLink("quests"));
    }
    // a new day prints its order
    function daily(): void {
        if (a.orderDay === day)
            return;
        const o = C.orderOf(day, a.orderId);
        a.orderDay = day;
        a.orderId = o.id;
        a.orderBase = stats[o.key] ?? 0;
        a.orderPaid = false;
        Qt.callLater(save);
        Svc.Notifs.fake(`Today's order · ${o.name}`, `${o.desc}. ${o.beans} beans and ${o.xp} XP when it's done.`, "Café club", clubLink("quests"));
    }
    // the desktop deeds the orders ask for
    Connections {
        target: Svc.Capture
        function onShot(): void {
            root.count("shots", 1);
        }
        function onTasted(): void {
            root.count("tastes", 1);
        }
    }
    Connections {
        target: Svc.State
        function onLockedChanged(): void {
            if (Svc.State.locked)
                root.count("breaks", 1);
        }
    }
    Connections {
        target: Hyprland
        function onRawEvent(event: HyprlandEvent): void {
            if (event.name === "workspacev2")
                root.count("hops", 1);
            else if (event.name === "custom" && event.data.startsWith("crema-drain "))
                root.count("drains", 1);
        }
    }
    function questsPaid(): void {
        if (!a.questWeek)
            return;
        for (const q of quests)
            if (!q.paid && q.at >= q.n) {
                a.questPaid = a.questPaid.concat([q.id]);
                const beans = q.beans + boost.quests;
                Svc.Wardrobe.earn(beans);
                Qt.callLater(() => gain(q.xp));
                Svc.Notifs.fake(`Quest done · ${q.name}`, `${q.desc}. ${beans} beans, ${q.xp} XP.`, "Café club", clubLink("quests"));
                Svc.Sounds.play("quest");
                if (a.questPaid.length === 3) {
                    count("questWeeks", 1);
                    Svc.Wardrobe.give("main", 1);
                    Svc.Notifs.fake("All three quests done", "A café tin for the week's work. New quests come Monday.", "Café club", clubLink("tins"));
                }
            }
    }

    // ---- the things that happen ----
    property real xpCarry: 0 // the gifts' XP boost in fractions of a point, until they make one
    function gain(n: real): void {
        const was = level;
        const more = (happy ? 2 * n : n) * (1 + boost.xp / 100) + xpCarry, got = Math.floor(more);
        xpCarry = more - got;
        a.xp += got;
        count("xpGained", got); // weekly XP quests count this, not levels: late levels take weeks
        let beans = 0, tins = 0;
        for (let L = was + 1; L <= level; L++) { // paid once below: a write per level re-ran every binding on beans each time
            const p = C.perks(L);
            beans += p.beans;
            tins += p.tins;
            if (level - was <= 3)
                Svc.Notifs.fake(`Level ${L}` + (p.title ? ` · ${p.title}` : ""), `${p.beans} beans` + (p.tins ? " and a café tin" : "") + " on the house.", "Café club", clubLink("profile"));
        }
        if (beans)
            Svc.Wardrobe.earn(beans);
        if (tins)
            Svc.Wardrobe.give("main", tins);
        if (level - was > 3) // a big Open can climb hundreds at once: one note for them all
            Svc.Notifs.fake(`Levels ${was + 1} to ${level}`, `${S.fmt(beans)} beans` + (tins ? ` and ${S.fmt(tins)} café tin${tins === 1 ? "" : "s"}` : "") + " on the house.", "Café club", clubLink("profile"));
        Qt.callLater(save);
    }
    function catGain(n: real): void {
        const was = catLevel;
        const got = Math.round(n * (a.mood >= 65 ? 1.5 : 1)); // a happy cat learns faster
        a.catXp += got;
        count("catXpGained", got);
        for (let L = was + 1; L <= catLevel; L++) {
            const m = M.level.find(l => l.lv === L);
            if (L % 5 === 0)
                Svc.Wardrobe.give("main", 1);
            Svc.Notifs.fake(`The cat is level ${L}`, (m ? `It learnt a new trick: ${m.n}.` : "It looks pleased with itself.") + (L % 5 === 0 ? " A café tin came with it." : ""), "Café club", clubLink("profile"));
        }
        Qt.callLater(save);
    }
    function cheer(n: real): void {
        a.mood = Math.max(0, Math.min(100, a.mood + n));
        if (a.mood >= 88)
            count("joy", 1, true);
        if (a.mood < 20)
            count("grumpy", 1, true);
    }
    // a counter for the achievements; once, it stays at n
    function count(key: string, n: real, once: bool): void { // real: XP gained passes 2,147,483,647
        const s = Object.assign({}, a.stats);
        s[key] = once ? n : (s[key] ?? 0) + n;
        if (s[key] !== a.stats[key]) {
            a.stats = s;
            Qt.callLater(save);
        }
    }
    function pet(): void {
        count("pets", 1);
        if (new Date().getHours() === 3)
            count("pet3", 1, true);
        cheer(4);
        catGain(2);
    }
    // the wardrobe drew some: [{ id, tier, kind, isNew, shiny, beans, xp, pity }]
    function drew(t: var): void { // tins opened, as a tally (S.tally)
        if (!t.n)
            return;
        gain(t.xp);
        const h = new Date().getHours();
        if (t.pity)
            count("pity", 1, true);
        if (t.shinyBig)
            count("shinyLegend", 1, true);
        // the first ten tins ever: Wardrobe.opened already counts these, so step back to the first Epic+'s own number
        if (t.firstBig && Svc.Wardrobe.opened - t.n + t.firstBig <= 10)
            count("lucky", 1, true);
        if (h >= 2 && h < 5)
            count("night", 1, true);
        if (h >= 5 && h < 7)
            count("early", 1, true);
        if (t.hol)
            count("holidayTins", t.hol);
    }
    function traded(rs: var): void { // trade-ins (Wardrobe.trade, tradeAll): their XP, none of a tin's odd-hour counts
        gain(rs.reduce((s, r) => s + r.xp, 0));
        count("trades", rs.length);
    }
    function bought(holiday: bool, n: int): void {
        count(holiday ? "holidayBuys" : "buys", Math.max(1, n || 1));
    }
    // the cat said hello to a visitor, who leaves a tip: 1–5 beans, 10–25 from the courier or the owl
    function tip(big: bool): int {
        const n = (big ? 10 + Math.floor(Math.random() * 16) : 1 + Math.floor(Math.random() * 5)) + boost.tips;
        Svc.Wardrobe.earn(n);
        return n;
    }
    // a visitor on the bar was greeted (Visitor.qml); the rare one is the courier, with a tin
    function visit(rare: bool, kind: string): void {
        count("visitors", 1);
        if (kind) { // a regular: a heart every 10 visits, beans for each
            const n = (a.regulars[kind] ?? 0) + 1, h = C.hearts(n);
            a.regulars = Object.assign({}, a.regulars, { [kind]: n });
            if (h > C.hearts(n - 1)) {
                const paid = `${kind}:${h}:${50 * h}`;
                a.heartsPaid = Object.assign({}, a.heartsPaid, { [paid]: (a.heartsPaid[paid] ?? 0) + 1 });
                Svc.Wardrobe.earn(50 * h);
                Svc.Notifs.fake(`The ${C.visitorById[kind]?.name ?? kind} is a regular`, `${"♥".repeat(h)} · ${50 * h} beans for coming back.`, "Café club", clubLink("backroom"));
            }
        }
        cheer(8);
        catGain(10);
        gain(5);
        Svc.Wardrobe.earn(2);
        if (rare) {
            count("rare", 1);
            Svc.Wardrobe.give("main", 1);
            const next = C.letters[a.letters.length];
            if (next) {
                a.letters = a.letters.concat([{ i: a.letters.length, day, read: false }]);
                Qt.callLater(save);
            }
            Svc.Notifs.fake("The courier came by", next ? `It left a café tin and a letter from ${C.writers[next.from].name}.` : "It left a café tin on the counter.", "Café club", clubLink(next ? "letters" : "tins"));
        }
    }
    function nameCat(s: string): void {
        a.catName = s.trim().slice(0, 16);
        Qt.callLater(save);
    }
    function prestigeUp(): void {
        if (level < C.PRESTIGE)
            return;
        a.stars += 1;
        a.xp = 0;
        Svc.Wardrobe.earn(1000);
        Svc.Notifs.fake(`A star · ${"★".repeat(a.stars)}`, "Back to level 1, with 1,000 beans and a star by your title.", "Café club", clubLink("profile"));
        Qt.callLater(save);
    }
    // fishing: a cast an hour; the back room times the bite
    function cast(): bool {
        if (Date.now() - a.fishAt < 3600000)
            return false;
        a.fishAt = Date.now();
        Qt.callLater(save);
        return true;
    }
    function reel(): var {
        const tin = Math.random() < 0.05, beans = tin ? 0 : 5 + Math.floor(Math.random() * 36);
        if (tin)
            Svc.Wardrobe.give("main", 1);
        else
            Svc.Wardrobe.earn(beans);
        count("fish", 1);
        return { tin, beans };
    }
    function buyFurniture(id: string): void {
        const f = C.furniture.find(x => x.id === id);
        if (!f || a.furniture.includes(id) || !Svc.Wardrobe.spend(f.price))
            return;
        a.furniture = a.furniture.concat([id]);
        if (C.fits(a.shelf, id))
            a.shelf = a.shelf.concat([id]);
        Qt.callLater(save);
    }
    function fits(id: string): bool {
        return C.fits(a.shelf, id);
    }
    function place(id: string): void { // out, or back in when it is out
        if (a.shelf.includes(id))
            a.shelf = a.shelf.filter(x => x !== id);
        else if (C.fits(a.shelf, id))
            a.shelf = a.shelf.concat([id]);
        else
            return;
        Qt.callLater(save);
    }
    function placeAll(): int { // puts out every owned piece that fits, one write; returns how many did not fit
        const r = C.placeAll(a.shelf, a.furniture);
        if (r.ids.length > a.shelf.length) {
            a.shelf = r.ids;
            Qt.callLater(save);
        }
        return r.skipped;
    }
    function tidyToys(away: bool): void {
        if (a.toysAway === away)
            return;
        a.toysAway = away;
        Qt.callLater(save);
    }
    function putAwayAll(): void {
        if (!a.shelf.length)
            return;
        a.shelf = [];
        Qt.callLater(save);
    }
    function setSecond(id: string): void {
        a.second = a.second === id ? "" : id;
        Qt.callLater(save);
    }
    function jarPut(n: real): void {
        if (n > 0 && Svc.Wardrobe.spend(n)) {
            a.jar += n;
            a.jarFresh += n;
            Qt.callLater(save);
        }
    }
    function jarTake(): void {
        Svc.Wardrobe.refund(a.jar);
        a.jar = 0;
        a.jarFresh = 0;
        Qt.callLater(save);
    }
    function readLetter(i: int): void {
        if (a.letters[i] && !a.letters[i].read) {
            a.letters = a.letters.map((l, k) => k === i ? Object.assign({}, l, { read: true }) : l);
            Qt.callLater(save);
        }
    }
    function setBirthday(md: string): void {
        a.birthday = /^\d\d-\d\d$/.test(md) ? md : "";
        Qt.callLater(save);
    }
    function toggleReward(id: string): void {
        const on = Object.assign({}, a.rewardsOn);
        if (on[id])
            delete on[id];
        else {
            on[id] = true;
            count("toggles", 1);
        }
        a.rewardsOn = on;
        Qt.callLater(save);
    }
    // "Enable all" / "Disable all" on the Sets page: every earned reward on, or all off, written once; returns how many flipped
    function setAllRewards(enable: bool): int {
        const ids = S.sets.filter(st => done.includes(st.id) && !!a.rewardsOn[st.id] !== enable).map(st => st.id);
        if (!ids.length)
            return 0;
        const on = enable ? Object.assign({}, a.rewardsOn) : {};
        if (enable) {
            ids.forEach(id => on[id] = true);
            count("toggles", 1); // one press, one switch: bulk presses don't speed up the switch achievements
        }
        a.rewardsOn = on;
        Qt.callLater(save);
        return ids.length;
    }
    // the rewards of the completed sets that are turned on, for the cat's draw
    readonly property var rewards: S.sets.filter(st => a.rewardsOn[st.id] && done.includes(st.id)).map(st => st.reward)
    function buyTheme(id: string): void {
        const t = Themes.byId[id];
        if (!t || t.renown || a.themes.includes(id) || !Svc.Wardrobe.spend(t.price))
            return;
        a.themes = a.themes.concat([id]);
        Svc.Prefs.set("cafeTheme", id);
        Qt.callLater(save);
    }
    function wearTheme(id: string): void {
        if (!id || a.themes.includes(id))
            Svc.Prefs.set("cafeTheme", id);
    }
    // the gift on the counter, taken: one more of its kind, its effect a point up to the cap
    function takeGift(): void {
        const g = G.byId[gift];
        if (!g)
            return;
        const was = boost[g.effect], e = G.effects[g.effect], isNew = !a.gifts[g.id];
        a.gifts = Object.assign({}, a.gifts, { [g.id]: (a.gifts[g.id] ?? 0) + 1 });
        a.gift = "";
        count("gifts", 1);
        cheer(3);
        catGain(3);
        Qt.callLater(save);
        Svc.Notifs.fake(`A gift from ${a.catName || "the cat"} · ${g.name}`, (isNew ? "A new kind for the collection. " : "")
            + (was < e.cap ? `${e.name}: +${Math.min(e.per, e.cap - was)}${e.unit}, ${boost[g.effect]}${e.unit} of ${e.cap}${e.unit} now, for good. ${e.sub}.` : `Its ${e.name.toLowerCase()} is already at the ${e.cap}${e.unit} cap.`), "Café club", clubLink("profile", T.src(`gift:${g.thing}:${g.c}`, 0)));
    }
    function readReceipt(): void {
        count("receipts", 1);
    }
    function clubLink(tab: string, icon: var): var { // icon: a drawn one for the ticket (TinArt.js), or none
        return { appIcon: icon ?? "", actions: [{ identifier: "club", text: "Open the café club", invoke: () => Svc.State.showClub(tab) }] };
    }

    // a secret skin turns up the first time its stat reaches its mark (Skins.js secrets)
    function secrets(): void {
        const fresh = S.secrets.filter(x => !Svc.Wardrobe.has(x.id) && (stats[x.key] ?? 0) >= x.n);
        if (!fresh.length)
            return;
        Svc.Wardrobe.grant(fresh.map(x => x.id));
        const f = Object.assign({}, a.found);
        for (const x of fresh) {
            f[x.id] = day;
            Svc.Notifs.fake("A secret skin turned up", `${S.byId[x.id].name}: "${x.riddle}" It's in the collection, under Secret.`, "Café club", clubLink("collection"));
        }
        a.found = f;
    }
    // ---- achievements: each earned once, for its XP and beans ----
    // One achievement can earn the next (the achievement count, a level, a quest): they gather in toldSoon for
    // a moment and print one toast, so none is told twice.
    property var toldSoon: []
    function award(): void {
        const fresh = C.ach.filter(x => !a.told.includes(x.id) && C.earned(x, stats));
        if (!fresh.length)
            return;
        a.told = a.told.concat(fresh.map(x => x.id));
        Svc.Wardrobe.earn(fresh.reduce((n, x) => n + x.beans, 0));
        Qt.callLater(() => gain(fresh.reduce((n, x) => n + x.xp, 0)));
        Qt.callLater(save);
        toldSoon = toldSoon.concat(fresh);
        tellAch.restart();
    }
    Timer {
        id: tellAch
        interval: 1500
        onTriggered: {
            const f = root.toldSoon, xp = f.reduce((n, x) => n + x.xp, 0), beans = f.reduce((n, x) => n + x.beans, 0);
            const medal = A.url(A.medal(A.gradeOf(Math.max(0, ...f.map(x => x.xp))), true)); // the best one's medal
            root.toldSoon = [];
            if (f.length)
                Svc.Sounds.play("quest");
            if (f.length === 1)
                Svc.Notifs.fake(`Achievement · ${f[0].name}`, `${f[0].desc}. ${beans} beans, ${xp} XP.`, "Café club", root.clubLink("achievements", medal));
            else if (f.length)
                Svc.Notifs.fake(`${f.length} achievements`, f.slice(0, 3).map(x => x.name).join(", ") + (f.length > 3 ? " and more" : "") + `. ${beans} beans, ${xp} XP.`, "Café club", root.clubLink("achievements", medal));
        }
    }

    // ---- a minute at the desk ----
    function tick(): void {
        count("deskMin", 1);
        gain(1);
        if (boost.beans && (a.stats.deskMin ?? 0) % 60 === 0)
            Svc.Wardrobe.earn(boost.beans);
        if (a.giftDay !== day) { // midnight: an untaken gift is gone, the day's count starts over
            a.giftDay = day;
            a.gift = "";
            a.giftsToday = 0;
        }
        if (!a.gift && a.giftsToday < G.DAILY && Math.random() < 1 / 40) { // about one in 40 minutes at the desk
            a.gift = G.pick(a.gifts, Math.random);
            a.giftsToday += 1;
            Sounds.play("meow"); // the cat brought something
            Qt.callLater(save);
        }
        if ((a.stats.deskMin ?? 0) % 5 === 0)
            catGain(1);
        cheer(-0.5);
        const h = new Date().getHours() === happyHour;
        if (h && a.happyDay !== day) { // once a day, also across a reload in the hour
            a.happyDay = day;
            Svc.Notifs.fake("Happy hour", "Double XP until the hour is up.", "Café club", clubLink("tins"));
        }
        happy = h;
        if (a.rainDay !== day && Svc.Weather.ok && Svc.Weather.code >= 51) { // WMO 51 and up: drizzle, rain, snow, storms
            a.rainDay = day;
            Svc.Wardrobe.give("main", 1);
            Svc.Notifs.fake("A rainy-day tin", "Wet out there. A café tin, on the house, once a wet day.", "Café club", clubLink("tins"));
        }
        if (a.snowYear !== day.slice(0, 4) && Svc.Weather.ok && Svc.Weather.kind === "snow") { // once a calendar year
            a.snowYear = day.slice(0, 4);
            Svc.Wardrobe.give("main", 1);
            Svc.Notifs.fake("First snow", "The first snow of the year. A café tin to celebrate, on the house.", "Café club", clubLink("tins"));
        }
        streakTins();
        holidayTins();
        jarDaily();
        week();
        daily();
    }
    // the streak's milestones, each once a streak
    function streakTins(): void {
        const n = Svc.Live.streak;
        if (n < a.streakSeen)
            a.streakPaid = 0; // a new streak
        a.streakSeen = n;
        for (const m of C.streak)
            if (n >= m.day && a.streakPaid < m.day) {
                a.streakPaid = m.day;
                Svc.Wardrobe.give("streak", m.tins);
                Svc.Notifs.fake(`${m.day} days in a row`, `${m.tins === 1 ? "A streak tin" : m.tins + " streak tins"} for keeping the café open.`, "Café club", clubLink("tins", A.url(A.tin("streak"))));
            }
    }
    // a holiday's tin, one a day while its week is on
    function holidayTins(): void {
        for (const id of holidays)
            if (a.holidayDay[id] !== day) {
                a.holidayDay = Object.assign({}, a.holidayDay, { [id]: day });
                Svc.Wardrobe.give(id, 1);
                const h = S.holidays.find(x => x.id === id);
                Svc.Notifs.fake(`A ${h.name} tin came in`, `One a day while it lasts. Its 100 skins only come in these.`, "Café club", clubLink("tins", A.url(A.tin(id))));
            }
    }
    // a new day: the jar pays on what sat in it since yesterday (one day's worth, however long the shell was off),
    // counted toward the week's receipt
    function jarDaily(): void {
        if (a.jarDay === day)
            return;
        if (a.jarDay) {
            const n = jarNext;
            a.jar += n;
            a.jarWeek += n;
        }
        a.jarDay = day;
        a.jarFresh = 0;
        Qt.callLater(save);
    }
    // a new week prints last week's receipt
    function week(): void {
        const d = new Date(today), mon = Qt.formatDate(new Date(d.setDate(d.getDate() - (d.getDay() + 6) % 7)), "yyyy-MM-dd");
        if (a.questWeek !== mon) { // new quests, counted from now
            const base = {};
            C.quests.forEach(q => base[q.key] = stats[q.key] ?? 0);
            a.questBase = base;
            a.questPaid = [];
            a.questWeek = mon;
            Qt.callLater(save);
        } else if (C.quests.some(q => !(q.key in a.questBase))) { // a stat new to the quests counts from now, not from zero
            const base = Object.assign({}, a.questBase);
            C.quests.forEach(q => base[q.key] = base[q.key] ?? stats[q.key] ?? 0);
            a.questBase = base;
            Qt.callLater(save);
        }
        if (a.week === mon)
            return;
        const interest = a.jarWeek; // what the jar paid last week, on last week's receipt
        a.jarWeek = 0;
        const keys = ["opened", "count", "shinies", "pets", "visitors", "earned", "deskHours", "level", "catLevel", "ach", "sets"];
        const now = {};
        keys.forEach(k => now[k] = stats[k] ?? 0);
        if (a.week) {
            const r = { from: a.week, to: mon };
            keys.forEach(k => r[k] = now[k] - (a.weekBase[k] ?? 0));
            r.interest = interest;
            a.receipt = r;
            Svc.Notifs.fake("Your weekly receipt", `${r.opened} tins, ${r.count} new skins, ${r.pets} pets, ${r.earned} beans` + (interest ? `, and the bean jar grew by ${interest}.` : "."), "Café club", clubLink("profile"));
        }
        a.week = mon;
        a.weekBase = now;
        Qt.callLater(save);
    }
    Timer {
        running: !Svc.State.locked
        interval: 60000
        repeat: true
        onTriggered: if (root.ready) root.tick()
    }
    onReadyChanged: if (ready) Qt.callLater(() => {
        streakTins();
        holidayTins();
        jarDaily();
        week();
        daily();
        settle();
    })

    property bool broken: false // club.json would not parse: never written over, so the progress in it survives
    function save(): void {
        if (!broken)
            file.writeAdapter();
    }
    FileView {
        id: file
        path: Vault.kept("club.json")
        printErrors: false
        blockLoading: true
        watchChanges: true // crema sync (crema/sync/laptop.mjs) writes the phone's changes in here
        onFileChanged: reload()
        onLoadFailed: root.loaded = true // no file yet: the defaults are the progress
        onLoaded: {
            try {
                JSON.parse(text() || "{}");
            } catch (e) {
                root.broken = true;
                Qt.callLater(() => Svc.Notifs.fake("club.json would not read", "Club progress is not saved until the file is fixed. Nothing in it was lost.", "Café club", null));
            }
            if (!root.broken && a.v < 2) { // an older save kept one piece out: it becomes the shelf's first
                const o = C.migrate({ v: a.v, placed: a.placed, shelf: a.shelf });
                a.shelf = o.shelf;
                a.placed = o.placed;
                a.v = o.v;
                Qt.callLater(root.save);
            }
            root.loaded = true; // after broken, so ready never flickers on for a broken file
        }
        adapter: JsonAdapter {
            id: a
            property real xp: 0
            property real catXp: 0
            property real mood: 60
            property var stats: ({})
            property var told: []
            property var found: ({})
            property var themes: []
            property var rewardsOn: ({})
            property int streakSeen: 0
            property int streakPaid: 0
            property string happyDay: "" // the day happy hour was announced
            property var holidayDay: ({})
            property string birthday: ""
            property string week: ""
            property var weekBase: ({})
            property var receipt: null
            property string questWeek: "" // the Monday this week's quests were picked
            property var questBase: ({}) // the stats then
            property var questPaid: []
            property real jar: 0
            property real jarFresh: 0
            property string jarDay: ""
            property real jarWeek: 0
            property string orderDay: "" // the day today's order was printed
            property string orderId: ""
            property int orderBase: 0 // its stat then
            property bool orderPaid: false
            property string catName: ""
            property int stars: 0
            property string rainDay: ""
            property string snowYear: "" // the year the first-snow tin came
            property var regulars: ({})
            property var heartsPaid: ({}) // "kind:heart:beans" -> 1: a heart paid here, paid back once if the phone paid it too (sync/merge.js ONCE)
            property var furniture: []
            property int v: 0 // save version: 2 has the shelf
            property string placed: "" // version 1's one piece out, moved into shelf on load
            property var shelf: []
            property bool toysAway: false
            property string second: ""
            property real fishAt: 0
            property var gifts: ({}) // gift id: times taken
            property string gift: "" // the one on the counter
            property string giftDay: ""
            property int giftsToday: 0
            property var letters: [] // { i, day, read }, in the order the courier brought them (Club.js letters)
        }
    }
}
