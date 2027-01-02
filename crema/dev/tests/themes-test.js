// café themes: 136 (one the renown milestone gives), every palette readable (WCAG contrast) by day and by night, extras that exist
const fs=require("fs"),a=require("assert");
const T=new Function(fs.readFileSync(__dirname + "/../../theme/Themes.js","utf8").replace(".pragma library","")+";return {list,byId,cafeLooks,worldOf}")();
const M=new Function(fs.readFileSync(__dirname + "/../../modules/bar/CatMoves.js","utf8").replace(".pragma library","")+";return {extra}")();
const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(-6).slice(i-1,i+1),16)/255).map(c=>c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4));return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2];};
const cr=(x,y)=>{const [p,q]=[lum(x),lum(y)].sort((m,n)=>n-m);return (p+0.05)/(q+0.05);};
a.strictEqual(T.list.length,136);
a.strictEqual(new Set(T.list.map(t=>t.id)).size,136);
a.strictEqual(new Set(T.list.map(t=>t.name)).size,136);
a.ok(new Set(T.list.map(t=>t.price)).size>=15);
a.ok(T.list.filter(t=>t.icons).length>=20 && T.list.filter(t=>t.motion).length>=15 && T.list.filter(t=>t.idle).length>=30);
for (const t of T.list) {
    for (const m of ["latte","espresso"]) {
        const p=t[m];
        a.ok(cr(p.ink,p.surface)>=7, `${t.id} ${m} ink ${cr(p.ink,p.surface).toFixed(1)}`);
        a.ok(cr(p.inkSoft,p.surface)>=4.5, `${t.id} ${m} inkSoft`);
        a.ok(cr(p.ink,p.raised)>=4.5, `${t.id} ${m} ink on raised`);
        a.ok(cr(p.accentInk,p.accent)>=4.5, `${t.id} ${m} accent ${cr(p.accentInk,p.accent).toFixed(1)}`);
        a.ok(p.glass && p.glassStrong, t.id);
    }
    a.ok(!t.idle || M.extra[t.idle], t.id+" idle "+t.idle);
    a.ok(!t.motion || ["snappy","floaty","bouncy"].includes(t.motion), t.id);
}
// the café looks' surfaces (cafeLooks): a texture of their own, only white on a latte panel and only black on an espresso
// one, so it moves away from the ink and never costs text contrast; and no two of them share an outline, surface and face
{
    const ids=Object.keys(T.cafeLooks);
    a.deepStrictEqual(ids.sort(),["diner","earlgrey","gold","lavender","matcha","renowned","strawberry"]);
    for (const id of ids) {
        const w=T.worldOf(id);
        a.ok(w.texture && !w.props && !w.words && !w.solid, `${id}: a glass café look with a texture, no world`);
        for (const [m,c] of [["latte","#ffffff"],["espresso","#000000"]]) {
            const svg=fs.readFileSync(`${__dirname}/../../theme/textures/${w.texture}-${m}.svg`,"utf8");
            const paints=[...svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/g)].map(x=>x[1]);
            a.ok(paints.length && paints.every(x=>x===c), `${id} ${m}: ${w.texture} paints ${paints} (only ${c})`);
        }
    }
    const key=id=>{const w=T.worldOf(id);return [w.round,w.border,w.bevel,w.trim,w.edge,w.texture,w.display].join("/");};
    a.strictEqual(new Set(["",...ids].map(key)).size,ids.length+1,"two café looks (or one and the house) share outline, surface and face");
    // round 2: four looks read apart at real size by their outline, buttons and sliders (Outline.qml, Nodes.qml,
    // QuickToggle, CremaFill); the house and the other three keep the plain box
    const shape=id=>{const w=T.worldOf(id);return [w.outline,w.button,w.slider].join("/");};
    a.deepStrictEqual(Object.fromEntries(["","matcha","earlgrey","lavender","renowned","strawberry","diner","gold"].map(id=>[id,shape(id)])),
        {"":"//",matcha:"papergrid/papergrid/powder",earlgrey:"saucer/saucer/teatag",strawberry:"gingham/gingham/milkcarton",lavender:"sprigs/sprigs/budstem",renowned:"rosette/rosette/pressure",diner:"chromeband/chromeband/jukebox",gold:"artdeco/artdeco/chain"});
}
// the next four worlds read apart at real size by their outline, their buttons drawn the same (Outline.qml, QuickToggle,
// CremaFill; Surface.kt lookShape, lookButton, lookTrack); every other world keeps the plain box (the fields default to "")
const four={cupsaucer:"inked/inked/straw",dalgona:"pricked/pricked/",refill:"gable/gable/",phantom:"skew/skew/",
    shipscat:"hull/hull/",macrodata:"crt/crt/",twentytwo:"taped/taped/",hollowroast:"notched/notched/",
    // the shaped looks (structures): outline, button, slider of their own, judged in greyscale first
    templecrumb:"stepped/stepped/bridge",biggerboat:"waterline/waterline/barrel",marmalade:"suitcase/suitcase/strap",
    pastrybox:"box/box/funicular",checkpoint:"dossier/dossier/shutter",
    erdgold:"ogee/ogee/bough",underworld:"pillars/pillars/river",vaultbrew:"cog/cog/dial",powersuit:"pauldron/pauldron/tanks",determination:"pixel/pixel/strike",
    inkturf:"splat/splat/roller",sumie:"brushed/brushed/stroke",impossible:"block/block/stairs",gardenhonk:"picket/picket/hose",rapture:"fan/fan/gauge",
    lineon:"ticket/ticket/belt",rollroast:"knobs/knobs/clump",summit:"shards/shards/climb",lookout:"cabin/cabin/trail",gaslamp:"ironwork/ironwork/wick",
    crewshift:"airlock/airlock/wires",deepbase:"dome/dome/depth",frontiertown:"falsefront/falsefront/lasso",box:"carton/carton/radar",sunsetcity:"ledges/ledges/boulevard",
    invaders:"bunker/bunker/march",overgrown:"ruin/ruin/ivy",puzzlehat:"jigsaw/jigsaw/pieces",pampas:"noren/noren/reeds",tavernsea:"sailcloth/sailcloth/pennants",
    leapoffaith:"rooftile/rooftile/leap",crystalmenu:"command/command/facetbar",huntcamp:"hide/hide/spit",crowbar:"hatchway/hatchway/conduit",hungryship:"crooked/crooked/footprints",
    dojo:"mat/mat/combo",ashfog:"peeling/peeling/static",mineshaft:"timbered/timbered/pitline",noirsepia:"impasto/impasto/smear",whiphall:"tracery/tracery/coils",
    generator:"grate/grate/coalbed",slugrain:"girder/girder/downpour",bonfire:"quoins/quoins/embers",skygarden:"turf/turf/updraft",potatofarm:"habitat/habitat/furrow",
    // the older looks, five at a time (plans/looks-too-close.md)
    dreamhouse:"vanity/vanity/lipstick",wayfinder:"outrigger/outrigger/starpath",woe:"collar/collar/plait",balloonhouse:"clapboard/clapboard/bunch",islandlife:"awning/awning/bobber",
    greathall:"banner/banner/candles",littlechef:"copperpot/copperpot/chop",cursedrum:"raft/raft/anchorchain",breakfast:"rounddoor/rounddoor/smokerings",darkside:"blastdoor/blastdoor/corridor",forestspirit:"leafroof/leafroof/busroute",frontier:"elbow/elbow/segments",slimer:"ooze/ooze/stream",
    upsidedown:"tendrils/tendrils/fairylights",pocket:"handheld/handheld/healthbar",wilds:"tablet/tablet/bowdraw",teashop:"lattice/lattice/abacus",valleyfarm:"greenhouse/greenhouse/eggtray",trashplanet:"scrapcube/scrapcube/compactor",papercompany:"clipboard/clipboard/printout",pride:"prowrock/prowrock/savanna",
    frostaxe:"longhouse/longhouse/thaw",whiterussian:"lane/lane/rolling",hedgemaze:"hedge/hedge/maze",seabakery:"shutters/shutters/delivery",noodledojo:"steamer/steamer/noodle",
    nordcrest:"pelt/pelt/meadhorn",dustbowl:"shelf/shelf/dusttrail",truthin:"cabinet/cabinet/threadpins",futurecity:"tube/tube/hovertraffic",waxon:"bumper/bumper/waxswirl",
    kombat:"ropedart/ropedart/boards",heist:"chips/chips/deal",desertblue:"camper/camper/blueglass",precinct:"lightbar/lightbar/tape",flightdeck:"carrier/carrier/launch",
    nat20:"foldmap/foldmap/squares",towereve:"airduct/airduct/litfloor",weallfloat:"kerb/kerb/gutter",arena:"drums/drums/wheatrow",biscuits:"cornerflag/cornerflag/chalkline",letitsnow:"frostcurl/frostcurl/sledrun",donutyellow:"coolingtowers/coolingtowers/monorail",fluxtime:"clockgable/clockgable/firetracks",islandpark:"cablefence/cablefence/helix",powerpellet:"warptunnel/warptunnel/pelletrow",blueblur:"quarterpipe/quarterpipe/boostpads",checkmate:"clothboard/clothboard/inlay",settlers:"hexcoast/hexcoast/roadsticks",furyroast:"spikeplate/spikeplate/treadtrack",byorder:"sawtooth/sawtooth/racerail",yellowsuit:"cleancut/cleancut/steppingstones",fullhouse:"tuckedcards/tuckedcards/chiptray",tossacoin:"noticeboard/noticeboard/lutestrings",podbay:"paddedribs/paddedribs/spineship",standoff:"adobe/adobe/gunbelt",labspark:"coilmast/coilmast/arcrod",hyperspace:"cockpit/cockpit/starlines",mushroomkingdom:"pipe/pipe/hopcoins",testchamber:"wallarm/wallarm/lightbridge",lightcycle:"lightwall/lightwall/ribbonwall",neonrain:"fireladder/fireladder/wetsign",ghosttour:"banister/banister/portraits",
    reef:"coral/coral/current",yeschef:"steelpass/steelpass/chives",orangecouch:"sofa/sofa/cuprow",spice:"dune/dune/wormsand",potions:"flaskneck/flaskneck/condenser",bathhouse:"curvedeaves/curvedeaves/bathtag",cherrypie:"redcurtain/redcurtain/percolator",towelday:"towelrail/towelrail/improbability",spaceranger:"wings/wings/jet",diner:"chromeband/chromeband/jukebox",gold:"artdeco/artdeco/chain"};
for (const t of T.list) if (!T.cafeLooks[t.id]) a.strictEqual([T.worldOf(t.id).outline,T.worldOf(t.id).button,T.worldOf(t.id).slider].join("/"),four[t.id]??"//",t.id);
// the shaped looks' switch and pip are theirs alone (SwitchMark.qml, ShapePip.qml; Centre.kt, Pages.kt), with props,
// words and a sound family of their own; every text and its ground reads at 4.5:1 at least by day and by night: the
// three inks on the surface, the raised and the sunken, the accent as text on the surface and the raised, and the
// accent's own ink on it (-v prints each look's lowest pair)
const shaped={templecrumb:"plate/route",biggerboat:"float/fin",marmalade:"lid/label",pastrybox:"bell/keys",checkpoint:"stamps/window",
    erdgold:"bud/leaf",underworld:"coin/seeds",vaultbrew:"vault/cap",powersuit:"door/rooms",determination:"choice/heart",
    inkturf:"ink/splash",sumie:"ring/blossom",impossible:"path/cube",gardenhonk:"gate/print",rapture:"valve/porthole",
    lineon:"hob/dish",rollroast:"ball/lump",summit:"crystal/berry",lookout:"beacon/tower",gaslamp:"lantern/cobble",
    crewshift:"vent/button",deepbase:"flare/pod",frontiertown:"saloon/wagon",box:"lurk/crate",sunsetcity:"palm/sundown",
    invaders:"critter/cannon",overgrown:"rollup/moth",puzzlehat:"tophat/riddle",pampas:"chime/maple",tavernsea:"chest/galleon",
    leapoffaith:"hood/pinion",crystalmenu:"potion/facetgem",huntcamp:"tentflap/haunch",crowbar:"breaker/prybar",hungryship:"ajar/raincoat",
    dojo:"headband/knot",ashfog:"radio/handset",mineshaft:"torch/pickaxe",noirsepia:"necktie/cravat",whiphall:"chandelier/lash",
    generator:"furnace/heattower",slugrain:"sluice/glowfruit",bonfire:"woodpile/ashsword",skygarden:"windmill/skystone",potatofarm:"solarwing/planttray",
    dreamhouse:"compact/bow",wayfinder:"clawsail/wave",woe:"umbrella/candle",balloonhouse:"balloon/balloon",islandlife:"fossil/bell",
    greathall:"spellbook/banner",littlechef:"shaker/toque",cursedrum:"chart/medallion",breakfast:"kettle/door",darkside:"hilt/blade",forestspirit:"spintop/acorn",frontier:"replicator/pill",slimer:"trap/drop",
    upsidedown:"mirrorhouse/bulb",pocket:"cartslot/hp",wilds:"claypot/heart",teashop:"flowertile/",valleyfarm:"mailbox/crop",trashplanet:"bootsprout/sprout",papercompany:"shredder/paper",pride:"lionhead/paw",
    frostaxe:"throwaxe/longhall",whiterussian:"ninepin/lanebowl",hedgemaze:"hotelkey/hallbike",seabakery:"breadoven/longloaf",noodledojo:"lidbowl/dumpling",
    nordcrest:"stein/ironbars",dustbowl:"wristwatch/spacebook",truthin:"desklamp/casefile",futurecity:"cryotube/tubestop",waxon:"bonsai/fencebrush",
    kombat:"gong/brimhat",heist:"slotlever/vaultwheel",desertblue:"scales/campervan",precinct:"handcuffs/badge",flightdeck:"aviators/windsock",
    nat20:"spellscroll/polydice",towereve:"sprinkler/hightower",weallfloat:"manhole/stormlantern",arena:"drawgate/grilledhelm",biscuits:"biscuitbox/leatherball",letitsnow:"snowman/flake",donutyellow:"saxophone/donut",fluxtime:"amp/lamp",islandpark:"goggles/egg",powerpellet:"balltop/pellet",blueblur:"springpad/ring",checkmate:"kingpiece/knightpiece",settlers:"housetown/hextree",furyroast:"spraycan/ventblock",byorder:"tumbler/flatcap",yellowsuit:"bamboospout/standsword",fullhouse:"holecard/cardsuits",tossacoin:"coinpurse/twinswords",podbay:"redlens/loungechair",standoff:"fieldgun/bandedponcho",labspark:"knifeswitch/stormrod",hyperspace:"hyperlever/star",mushroomkingdom:"pblock/coin",testchamber:"pedestal/portal",lightcycle:"discport/trail",neonrain:"sodabox/tube",ghosttour:"bellpull/ghost",
    yeschef:"orderticket/",orangecouch:"aptdoor/mug",spice:"waterflask/sun",reef:"clam/fish",potions:"cauldron/flask",bathhouse:"bucket/lantern",cherrypie:"pie/cherry",towelday:"button/towel",spaceranger:"helmet/planet"};
// the café looks but the house have a switch and a page mark of their own, no world
const cafe={matcha:"caddy/teabrush",earlgrey:"sugarbowl/bergamot",strawberry:"icelolly/berryflower",lavender:"lavshutter/sprig",renowned:"portafilter/coffeetwig",diner:"milkshake/fries",gold:"foldfan/onyx"};
for (const t of T.list) {
    const w=T.worldOf(t.id);
    a.strictEqual([w.switch,shaped[t.id]||cafe[t.id]?w.pip:""].join("/"),shaped[t.id]??cafe[t.id]??"/",t.id);
    if (!shaped[t.id]) continue;
    a.ok(w.props && w.words && w.sound && w.glyphs, `${t.id}: props, words, sound and glyphs of its own`);
    for (const m of ["latte","espresso"]) {
        const p=t[m], pairs=[];
        for (const f of ["ink","inkSoft","inkFaint"]) for (const g of ["surface","raised","sunken"]) pairs.push([`${f} on ${g}`,cr(p[f],p[g])]);
        for (const g of ["surface","raised"]) pairs.push([`accent on ${g}`,cr(p.accent,p[g])]);
        pairs.push(["accentInk on accent",cr(p.accentInk,p.accent)]);
        const low=pairs.reduce((x,y)=>y[1]<x[1]?y:x);
        a.ok(low[1]>=4.5, `${t.id} ${m}: ${low[0]} ${low[1].toFixed(2)}`);
        if (process.argv.includes("-v")) console.log(`${t.id} ${m}: lowest ${low[0]} ${low[1].toFixed(2)}`);
    }
}
console.log("themes ok");
