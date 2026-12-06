pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import qs.services as Svc // bare State would be QtQuick's State type
import "../modules/bar/Skins.js" as S

// The cat's wardrobe: the skins won so far, the one it wears and the tins not yet opened, kept in
// wardrobe.json in the shell's state folder. Every 45 minutes at the desk (unlocked) a tin comes in on a
// ticket; a skin drawn twice turns into beans, and 25 beans buy a tin. The draw itself is Skins.js.
Singleton {
    id: root

    readonly property var owned: a.owned // { id: how many drawn }
    readonly property string equipped: S.byId[a.equipped] ? a.equipped : "house"
    readonly property int tins: a.tins
    readonly property int beans: a.beans
    readonly property int opened: a.opened
    readonly property int sinceEpic: a.sinceEpic // tins since the last Epic or better, for the pity
    readonly property int count: Object.keys(a.owned).filter(id => S.byId[id]).length
    readonly property int nextIn: 45 - a.activeMin // minutes at the desk until the next tin

    function has(id: string): bool {
        return (a.owned[id] ?? 0) > 0;
    }
    function equip(id: string): void {
        if (has(id)) {
            a.equipped = id;
            Qt.callLater(save);
        }
    }
    // Open one tin: { id, tier, isNew, beans }, or null with none left.
    function open(): var {
        if (a.tins < 1)
            return null;
        const id = S.roll(Math.random, a.sinceEpic);
        const t = S.tierOf[S.byId[id].tier];
        const isNew = !has(id);
        const got = isNew ? 0 : t.beans;
        a.owned = Object.assign({}, a.owned, { [id]: (a.owned[id] ?? 0) + 1 });
        a.tins -= 1;
        a.beans += got;
        a.opened += 1;
        a.sinceEpic = t.rank >= 3 ? 0 : a.sinceEpic + 1;
        Qt.callLater(save);
        return { id, tier: t.id, isNew, beans: got };
    }
    function buy(): void {
        if (a.beans < S.TIN)
            return;
        a.beans -= S.TIN;
        a.tins += 1;
        Qt.callLater(save);
    }
    function save(): void {
        file.writeAdapter();
    }

    // a minute at the desk; the 45th brings a tin
    Timer {
        running: !Svc.State.locked
        interval: 60000
        repeat: true
        onTriggered: {
            if (++a.activeMin < 45) {
                Qt.callLater(root.save);
                return;
            }
            a.activeMin = 0;
            a.tins += 1;
            Qt.callLater(root.save);
            Svc.Notifs.fake("A tin came in", "45 minutes at the counter. Something for the cat is inside.", "Wardrobe", {
                actions: [{ identifier: "open", text: "Open the wardrobe", invoke: () => Svc.State.show("control", "wardrobe") }]
            });
        }
    }

    FileView {
        id: file
        path: Quickshell.statePath("wardrobe.json")
        printErrors: false
        blockLoading: true // the cat is drawn in its skin from the first frame
        adapter: JsonAdapter {
            id: a
            property var owned: ({ house: 1 })
            property string equipped: "house"
            property int tins: 3 // three to start with
            property int beans: 0
            property int opened: 0
            property int sinceEpic: 0
            property int activeMin: 0
        }
    }
}
