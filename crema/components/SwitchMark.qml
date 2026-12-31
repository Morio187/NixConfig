import QtQuick
import QtQuick.Shapes
import qs.theme

// A shaped look's switch (Theme.world.switch): the toggle's state as a shape beside its words, so it reads without
// colour. "plate" a stone plate standing clear above its base (off) or pressed flush into the base's pit (on); "float" a barrel riding low in
// the water (off) or bobbing up out of it (on); "lid" a ridged jar lid whose mark points up (off) or a quarter turn to
// the right (on); "bell" a desk bell, its plunger up (off) or pressed down with a ding (on); "stamps" two rubber stamps,
// the right one down on the paper (off) or the left one (on); "bud" a bud shut between its two sepals (off) or opened (on); "coin" a coin on its
// ridged edge (off) or its face (on); "vault" a cog door in its frame (off) or rolled aside (on); "door" a blast door's halves
// shut (off) or drawn apart (on); "choice" a heart in the lower of two places (off) or the upper (on), a bar in the other. Group three: "ink" a tank with a
// puddle in it (off) or full and splashing over (on); "ring" one brushed ring left open (off) or closed round a sun (on);
// "path" a path to a dome, a gap in it (off) or joined (on); "gate" three pickets on two rails (off) or swung
// open (on); "valve" a wheel over a pipe, dry (off) or full (on). Group four: "hob" a burner, cold (off) or alight (on); "ball" a bare ball (off) or one full of
// what it rolled over (on); "crystal" dull (off) or bursting (on); "beacon" a lookout's lamp, shuttered (off) or sending its beam
// (on); "lantern" dark (off) or lit (on). Group five: "vent" a floor grille shut (off) or swung up over a dark shaft (on); "flare" a stick unlit (off) or
// burning (on); "saloon" two swing doors shut (off) or pushed open (on); "lurk" a box folded flat (off) or standing, eyes in its slot (on); "palm" a
// palm in thin lines (off) or solid before a neon ring (on). Group six: "critter" its arms down (off) or up (on); "rollup" a shop shutter down (off) or half up, leaves under
// it (on); "tophat" on its brim (off) or turned over, a coin above it (on); "chime" a wind chime still (off) or swinging (on); "chest" shut (off)
// or open on its coins (on). Group seven: "hood" down (off) or up (on); "potion" empty (off) or full (on); "tentflap" shut (off) or tied open, a
// lamp in it (on); "breaker" down (off) or up with a spark (on); "ajar" a small door shut (off) or ajar, light falling out (on). Group eight: "headband" untied, both ends hanging (off) or tied (on); "radio" silent (off) or its aerial up, waves (on);
// "torch" out (off) or burning (on); "necktie" hanging open (off) or tied (on); "chandelier" dark (off) or lit (on). Group nine: "furnace" its door shut (off) or open, fire in it (on); "sluice" down (off) or up, water under it (on);
// "woodpile" cold (off) or burning (on); "windmill" its arms bare (off) or with the cloth set (on); "solarwing" folded (off) or open (on).
// The older looks' first five: "compact" shut (off) or its mirror up (on); "clawsail" tied to its mast (off) or set (on); "umbrella" rolled (off) or open (on);
// "balloon" limp (off) or full (on); "fossil" under a cracked mound (off) or dug up (on). It moves only when the state changes.
Item {
    id: root

    property string kind: Theme.world.switch
    property bool on: false
    property color color: Theme.c.ink
    property color ground: Theme.c.raised // the tile under it: the water over the float's lower part

    // drawn on a 22-unit grid, shown half as large again (33 px) so the thing reads at a glance
    readonly property real k: 1.5
    implicitWidth: (kind === "choice" ? 13.34 : 22) * k // narrow: a pixel face needs the width for its words
    implicitHeight: 22 * k
    visible: kind !== ""

    // the lid turns a quarter (Less motion: at once, Anim follows Theme.pace)
    rotation: kind === "lid" && on ? 90 : 0
    Behavior on rotation { Anim { duration: Theme.anim.fast } }

    // in an Item of the drawn size: a Shape sets its own implicit size from its paths (22), and the tile laid that out
    // while 33 was drawn, down and to the right over its edge
    Shape {
        width: 22
        height: 22
        scale: root.k
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer

        ShapePath { // solid parts
            fillRule: ["windmill", "solarwing"].includes(root.kind) ? ShapePath.WindingFill : ShapePath.OddEvenFill
            fillColor: root.color
            strokeColor: "transparent"
            PathSvg {
                path: {
                    const k = root.kind, on = root.on;
                    if (k === "plate") // the base, wider than the plate, its pit open; the plate standing clear above it (off) or pressed flush into it (on)
                        return "M1 13H5V19H17V13H21V21H1Z" + (on ? "M6 13H16V18H6Z" : "M6 3H16V8H6Z");
                    if (k === "float") { // the barrel, high or low; the water covers its lower part below
                        const t = on ? 2 : 9;
                        return `M6 ${t + 2}Q6 ${t} 8 ${t}H14Q16 ${t} 16 ${t + 2}V${t + 9}Q16 ${t + 11} 14 ${t + 11}H8Q6 ${t + 11} 6 ${t + 9}Z`;
                    }
                    if (k === "lid") // the mark on the lid's face, pointing up before it turns
                        return "M10 3H12V11H10Z";
                    if (k === "bell") // the base, the dome, the plunger's knob (high, or pressed onto the dome)
                        return "M2 18H20V21H2ZM3 18Q3 9 11 9Q19 9 19 18Z" + (on ? "M9 6H13V9H9Z" : "M9 1H13V4H9ZM10 4H12V9H10Z");
                    if (k === "stamps") { // each a knob, a stem and a block; the one that is down sits on its ink mark
                        const s = (x, down) => { const y = down ? 6 : 0;
                            return `M${x + 2} ${y + 1}H${x + 7}V${y + 5}H${x + 2}ZM${x + 3.5} ${y + 5}H${x + 5.5}V${y + 9}H${x + 3.5}ZM${x} ${y + 9}H${x + 9}V${y + 14}H${x}Z`; };
                        return s(1, on) + s(12, !on) + (on ? "M0 21H11V22H0Z" : "M11 21H22V22H11Z");
                    }
                    if (k === "bud") return on ? "M11 11Q8 5 11 1Q14 5 11 11ZM11 12Q3 11 1 4Q9 5 11 12ZM11 12Q19 11 21 4Q13 5 11 12Z" : "M11 1.5Q5.5 7 8 12L11 15.5L14 12Q16.5 7 11 1.5ZM11 17.5Q5 17.5 4 11.5Q8 12.5 11 17.5ZM11 17.5Q17 17.5 18 11.5Q14 12.5 11 17.5Z";
                    if (k === "coin") return on ? "M10.5 17Q4 14 7 6Q10 10 10.5 17ZM11.5 17Q18 14 15 6Q12 10 11.5 17Z" : "";
                    if (k === "vault") return on ? "M15.33 6.22l0.16 -1.36l1.62 0l0.16 1.36l1.02 0.42l1.07 -0.85l1.15 1.15l-0.85 1.07l0.42 1.02l1.36 0.15l-0 1.63l-1.36 0.16l-0.42 1.01l0.85 1.07l-1.15 1.15l-1.07 -0.85l-1.02 0.42l-0.16 1.36l-1.62 0l-0.16 -1.36l-1.02 -0.42l-1.07 0.85l-1.15 -1.15l0.85 -1.07l-0.42 -1.01l-1.36 -0.16l0 -1.63l1.36 -0.15l0.42 -1.02l-0.85 -1.07l1.15 -1.15l1.07 0.85z" : "M5.53 6.22l0.16 -1.36l1.62 0l0.16 1.36l1.02 0.42l1.07 -0.85l1.15 1.15l-0.85 1.07l0.42 1.02l1.36 0.15l-0 1.63l-1.36 0.16l-0.42 1.01l0.85 1.07l-1.15 1.15l-1.07 -0.85l-1.02 0.42l-0.16 1.36l-1.62 0l-0.16 -1.36l-1.02 -0.42l-1.07 0.85l-1.15 -1.15l0.85 -1.07l-0.42 -1.01l-1.36 -0.16l0 -1.63l1.36 -0.15l0.42 -1.02l-0.85 -1.07l1.15 -1.15l1.07 0.85z";
                    if (k === "ink") return on ? "M5 7Q8 5.5 11 7T17 7V19Q17 20 16 20H6Q5 20 5 19ZM4 4.5a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0ZM10 2.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM17 4.5a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0Z" : "M5 17Q8 16 11 17T17 17V19Q17 20 16 20H6Q5 20 5 19Z";
                    if (k === "ring") return on ? "M11 1.5A9.5 9.5 0 1 1 10.9 1.5ZM11 5.2A6 6 0 1 0 11.1 5.2ZM11 7.4A3.6 3.6 0 1 1 10.9 7.4Z" : "M15 2.5A9.5 9.5 0 1 0 20.5 11L18.6 9.5L17.6 12.4A6.6 6.6 0 1 1 13 4.6L16 5.6Z";
                    if (k === "path") return "M14 14.5V10.5Q14 6.5 17.4 5.6V3H18.6V5.6Q22 6.5 22 10.5V14.5ZM16.6 14.5H19.4V12Q18 9.8 16.6 12Z" + (on ? "M0 14.5H22V19.5H0Z" : "M0 14.5H6V19.5H0ZM14 14.5H22V19.5H14Z");
                    if (k === "gate") return on ? "M1 3H4V21H1ZM18 3H21V21H18ZM5 7L10 10.5V21.5L5 19Z" : "M2.5 7L4.75 3.5L7 7V21H2.5ZM8.75 7L11 3.5L13.25 7V21H8.75ZM15 7L17.25 3.5L19.5 7V21H15ZM0.5 9.5H2.5V12.0H0.5ZM7 9.5H8.75V12.0H7ZM13.25 9.5H15V12.0H13.25ZM19.5 9.5H21.5V12.0H19.5ZM0.5 15.5H2.5V18.0H0.5ZM7 15.5H8.75V18.0H7ZM13.25 15.5H15V18.0H13.25ZM19.5 15.5H21.5V18.0H19.5Z";
                    if (k === "valve") return "M10 12H12V16H10Z" + (on ? "M0 15.5H22V21H0Z" : "");
                    if (k === "hob") return "M1 18.5H21V21H1ZM8 16H14V18.5H8ZM5 14H17V16H5Z" + (on ? "M11 1Q12 4 14.5 6.5Q17 9.5 14.5 12.5H7.5Q5 9.5 7 6.5Q8 8 9 8Q9.5 4 11 1ZM3 5Q5 7.5 4.6 10.5H2.4Q1 8 3 5ZM19 5Q21 8 19.6 10.5H17.4Q17 7.5 19 5Z" : "");
                    if (k === "ball") return on ? "M3.8 12A7.2 7.2 0 1 1 18.2 12A7.2 7.2 0 1 1 3.8 12ZM6.1 14.6L7.4 16.8L8.9 14.9L9.3 7.9L6.7 7.7ZM11.6 8.1L11.2 11.3L14.4 11.7L14.8 8.5ZM11.2 15.4A1.8 1.8 0 1 0 14.8 15.4A1.8 1.8 0 1 0 11.2 15.4ZM9.6 4.9L9.6 3.4L12 1.6L14.4 3.4L14.2 5.4L12 4.7ZM17.7 9.1L19.6 8.5L20 10.6L18.1 11Z" : "";
                    if (k === "crystal") return on ? "M11 4L15 9V14L11 19L7 14V9Z" : "";
                    if (k === "beacon") return "M3 6L11 1L19 6ZM4 17H18V20H4Z" + (on ? "M6 6H8V17H6ZM14 6H16V17H14ZM9.5 9H12.5V14H9.5Z" : "M6 6H16V8H6ZM6 9H16V11H6ZM6 12H16V14H6ZM6 15H16V17H6Z");
                    if (k === "lantern") return "M11 2L17 7H5ZM7 18.5H15V21H7Z" + (on ? "M11.2 8.5Q14.5 12.5 13 15.5Q12.4 17 11 17Q8.6 17 8.8 14.2Q10.8 12.5 11.2 8.5Z" : "");
                    if (k === "vent") return on ? "M3 10H19V20H3Z" : "M4 7.5H18V9.5H4ZM4 11H18V13H4ZM4 14.5H18V16.5H4Z";
                    if (k === "flare") return "M9 10H13V21H9Z" + (on ? "M11 0L12.4 3.2L15.6 1.8L14.4 5L17.6 6.2L14 7.6H8L4.4 6.2L7.6 5L6.4 1.8L9.6 3.2Z" : "M8.5 7H13.5V9H8.5Z");
                    if (k === "saloon") return on ? "M2.2 6.5L6 9.2V20.5L2.2 18ZM19.8 6.5L16 9.2V20.5L19.8 18Z" : "M2.2 7Q3 4.6 5.6 5.4Q8.6 6.4 10.3 9V18.5H2.2ZM19.8 7Q19 4.6 16.4 5.4Q13.4 6.4 11.7 9V18.5H19.8Z";
                    if (k === "lurk") return on ? "M2 5H20V20.5H2ZM4.5 9.5V14H17.5V9.5ZM7 10.5H9.5V13H7ZM12.5 10.5H15V13H12.5Z" : "M1 16H21V19.5H1Z";
                    if (k === "palm") return on ? "M9.6 21.5Q10.4 14.5 11.2 9.5L12.9 9.8Q12.3 15 12.6 21.5ZM12 9.8Q7.5 6 2.6 11.6Q3.4 5.6 8.6 6.2Q6 3.6 4 4.2Q7.6 0.8 12 7Q15.6 0.8 19.4 3.6Q17 3.8 15.2 6.2Q20.4 5.6 20.4 11.6Q16.4 6.4 12 9.8Z" : "";
                    if (k === "critter") return on ? "M8 2h6v2h4v2h2v-2h2v4h-2v6h-2v4h-2v-2h-4v4h-2v-4h-4v2h-2v-4h-2v-6h-2v-4h2v2h2v-2h4zM8 10v4h6v-6h-6zM10 10h2v2h-2zM18 18h2v2h-2zM4 18v2h-2v-2z" : "M8 2h6v2h4v2h2v4h2v6h-2v-4h-2v8h-2v-4h-4v4h-2v-4h-4v4h-2v-8h-2v4h-2v-6h2v-4h2v-2h4zM8 10v4h6v-6h-6zM10 10h2v2h-2z";
                    if (k === "rollup") return on ? "M2.5 2H19.5V5H2.5ZM4 6.5H18V8.5H4ZM10.6 21Q10.5 14.5 14.5 11.2Q16 16.5 11.6 21ZM9.8 21Q4.5 19.5 5 13.5Q9.5 15 9.8 21ZM12.8 21Q14.5 17.6 17.8 17.8Q17 20.6 12.8 21Z" : "M2.5 2H19.5V5H2.5ZM4 7H18V9.5H4ZM4 11H18V13.5H4ZM4 15H18V17.5H4ZM8.5 19H13.5V20.5H8.5Z";
                    if (k === "tophat") return on ? "M1 9.5Q11 12.5 21 9.5Q20 13 11 13Q2 13 1 9.5ZM6.4 13.8Q11 14.8 15.6 13.8L16 20.5Q11 22 6 20.5Z" : "M6 4Q11 2.6 16 4L15.5 11.5H6.5ZM6.4 13H15.6L15.4 15.5Q11 17 6.6 15.5ZM1 15.2L5.4 15.8Q11 18.4 16.6 15.8L21 15.2Q19.5 19.5 11 19.5Q2.5 19.5 1 15.2Z";
                    if (k === "chime") return on ? "M10.4 8.2L13.8 7.2L14.5 9.2L11.1 10.2ZM14 12.4Q16.6 10.6 18.8 12.8Q20.6 14.4 22 13.6V19.4Q19.4 20.6 17 18.4Q15 16.8 12.8 17.8Z" : "M9.2 8H12.8V10.2H9.2ZM7.8 14H14.2V22L11 20.2L7.8 22Z";
                    if (k === "chest") return on ? "M2 13H20V21H2ZM3.4 6.5L4.4 2.6Q4.8 1 6.6 1H15.4Q17.2 1 17.6 2.6L18.6 6.5ZM4.4 12A2.2 2.2 0 0 1 8.8 12ZM13.2 12A2.2 2.2 0 0 1 17.6 12ZM8.6 9.6A2.4 2.4 0 0 1 13.4 9.6L13.2 10.4Q12.4 11 12.2 12H9.8Q9.6 11 8.8 10.4Z" : "M2 10.5Q2 5.5 6.5 5.5H15.5Q20 5.5 20 10.5ZM2 12H9V15H13V12H20V20H2Z";
                    if (k === "hood") return on ? "M11 .4Q12.6 1.8 14.6 3.8Q18 7 17.8 12Q18 15.6 21 21H1Q4 15.6 4.2 12Q4 7 7.4 3.8Q9.4 1.8 11 .4ZM6.8 8.6L11 10.8L15.2 8.6Q16 14.6 11 16.8Q6 14.6 6.8 8.6ZM10.5 18H11.5V21H10.5Z" : "M11 1.4A4.5 4.5 0 1 1 10.99 1.4ZM3.8 12.4Q4.6 9.4 6.4 9.8Q8.2 12.2 11 12.2Q13.8 12.2 15.6 9.8Q17.4 9.4 18.2 12.4Q15.8 15.8 11 15.8Q6.2 15.8 3.8 12.4ZM2.8 14.2Q6.2 17.4 11 17.4Q15.8 17.4 19.2 14.2Q21 17 21 21H1Q1 17 2.8 14.2Z";
                    if (k === "potion") return on ? "M7.4 .8H14.6V3.4H7.4ZM6.3 13.4Q8.6 12 11 13.4Q13.4 14.8 15.7 13.4A5 5 0 1 1 6.3 13.4ZM10.4 16.6A1.1 1.1 0 1 0 8.2 16.6A1.1 1.1 0 1 0 10.4 16.6Z" : "M7.4 .8H14.6V3.4H7.4Z";
                    if (k === "tentflap") return on ? "M11 3.2L21 20.5H16.8Q13 15 11 7.4Q9 15 5.2 20.5H1ZM9.2 14.4H12.8V18.8H9.2ZM8.6 19.4H13.4V20.6H8.6Z" : "M11 3.2L21 20.5H1ZM10.6 7V20.5H11.4V7ZM8.8 12H9.8V13H8.8ZM8.8 16H9.8V17H8.8Z";
                    if (k === "breaker") return on ? "M6.9 14H9.1V8.4H12.4V4.4H3.6V8.4H6.9ZM19.6 2.6L15.8 10.4H18.2L16.8 17L21.6 8.6H19L20.8 2.6Z" : "M6.9 8H9.1V13.6H12.4V17.6H3.6V13.6H6.9Z";
                    if (k === "ajar") return on ? "M11.4 2.6Q16 3 16 6.8V18.6L21.4 21.8H11.4ZM8 11.4H9.4V13.2H8Z" : "M6 19.5V6.6Q6 2 11 2Q16 2 16 6.6V19.5ZM13.6 9.6H12V11.2H13.6ZM8.4 5V19.5H9V5ZM10.8 3.4V19.5H11.4V3.4Z";
                    if (k === "headband") return on ? "M.8 7.6Q3.4 11 8.6 11Q13.4 11 15.4 8.6V13Q13 15.4 8.6 15.4Q3 15.4 .8 12ZM15.8 7.4L19 6.8L19.6 10.8L16.2 12ZM19.4 11.4L21.8 19L19.4 18.2L17.8 20.4L16.8 12.6ZM16 12.9L16.4 21.4L14.2 19.8L11.8 21.2L14.6 14Z" : "M.8 7.6Q3 10.6 6.4 11Q9.4 11.2 9.6 14L10 21.4L7.8 19.6L5.4 21.2L5.6 17.2Q5.6 15.6 4 14.8Q1.4 13.8 .8 12ZM17.6 7.2Q18.8 9 18.6 11.6L19 19.6L16.8 18L14.4 19.8L14.2 12.2Q14 10 13.6 9Z";
                    if (k === "radio") return "M10.6 14A3 3 0 1 1 4.6 14A3 3 0 1 1 10.6 14ZM11.6 16.6L17.2 16.6L17.2 18L11.6 18Z";
                    if (k === "torch") return on ? "M7.6 7.8L14.4 7.8L13.3 12.6L8.7 12.6ZM9.6 13.6L12.4 13.6L11.8 21.4L10.2 21.4ZM11 -0.42Q13.97 3.09 13.29 5.25Q12.35 6.87 11 6.87Q9.65 6.87 8.71 5.25Q8.03 3.09 11 -0.42Z" : "M7.6 6.8L14.4 6.8L13.3 11.6L8.7 11.6ZM9.6 12.6L12.4 12.6L11.8 20.4L10.2 20.4Z";
                    if (k === "necktie") return on ? "M8.6 6.4H13.4L12.4 9.6L14.8 17.4L11 21.2L7.2 17.4L9.6 9.6Z" : "M4.4 6.6L7.6 5.4L9.4 14.6L6.8 17.8L4 15.6ZM14.4 5.4L17.6 6.6L18.6 18.4L15.8 21.2L13.4 18.2Z";
                    if (k === "chandelier") return on ? "M0.8 14.4L21.2 14.4L20 17.2L2 17.2ZM1.8 9.4L4.2 9.4L4.2 14.4L1.8 14.4ZM17.8 9.4L20.2 9.4L20.2 14.4L17.8 14.4ZM9.8 11.4L12.2 11.4L12.2 14.4L9.8 14.4ZM3.9 17.2L6.1 17.2L5 20.2ZM9.9 17.2L12.1 17.2L11 20.2ZM15.9 17.2L18.1 17.2L17 20.2ZM3 3.36Q5.09 5.83 4.62 7.35Q3.95 8.49 3 8.49Q2.05 8.49 1.39 7.35Q0.91 5.83 3 3.36ZM19 3.36Q21.09 5.83 20.61 7.35Q19.95 8.49 19 8.49Q18.05 8.49 17.39 7.35Q16.91 5.83 19 3.36ZM11 7.7Q12.1 9 11.85 9.8Q11.5 10.4 11 10.4Q10.5 10.4 10.15 9.8Q9.9 9 11 7.7Z" : "M0.8 14.4L21.2 14.4L20 17.2L2 17.2ZM1.8 9.4L4.2 9.4L4.2 14.4L1.8 14.4ZM17.8 9.4L20.2 9.4L20.2 14.4L17.8 14.4ZM9.8 11.4L12.2 11.4L12.2 14.4L9.8 14.4ZM3.9 17.2L6.1 17.2L5 20.2ZM9.9 17.2L12.1 17.2L11 20.2ZM15.9 17.2L18.1 17.2L17 20.2Z";
                    if (k === "furnace") return on ? "M7.4 3.4L1.6 1.2L1.6 21.6L7.4 19.4ZM14.13 4.84Q18.75 9.25 18.12 13.87Q17.49 17.44 13.5 17.44Q9.3 17.44 9.09 13.45Q8.88 10.3 10.56 7.78Q11.19 10.51 12.87 10.72Q14.76 8.2 14.13 4.84ZM9.4 17.6L17.6 17.6L17.6 18.8L9.4 18.8Z" : "M4.6 5H17.4V17.8H4.6ZM6.8 7.6H15.2V9.2H6.8ZM6.8 10.8H15.2V12.4H6.8ZM9.6 14.6H12.4V16.2H9.6Z";
                    if (k === "sluice") return on ? "M4.8 4.8L17.2 4.8L17.2 7.4L4.8 7.4ZM4.8 8.4L17.2 8.4L17.2 11L4.8 11ZM7 0.4L15 0.4L15 2.2L7 2.2ZM4.8 15.6Q6.4 13.6 7.9 15.6Q9.4 17.4 11 15.6Q12.6 13.6 14.1 15.6Q15.6 17.4 17.2 15.6V21H4.8Z" : "M4.8 9.4L17.2 9.4L17.2 12L4.8 12ZM4.8 13L17.2 13L17.2 15.6L4.8 15.6ZM4.8 16.6L17.2 16.6L17.2 20L4.8 20ZM7 1.4L15 1.4L15 3.2L7 3.2Z";
                    if (k === "woodpile") return on ? "M6 18A1 1 0 1 1 4 18A1 1 0 1 1 6 18ZM12 18A1 1 0 1 1 10 18A1 1 0 1 1 12 18ZM18 18A1 1 0 1 1 16 18A1 1 0 1 1 18 18ZM9 13A1 1 0 1 1 7 13A1 1 0 1 1 9 13ZM15 13A1 1 0 1 1 13 13A1 1 0 1 1 15 13ZM11.49 -0.23Q15.05 3.17 14.56 6.73Q14.08 9.49 11 9.49Q7.76 9.49 7.6 6.41Q7.44 3.98 8.73 2.04Q9.22 4.14 10.51 4.3Q11.97 2.36 11.49 -0.23ZM5.69 5.58Q7.78 7.58 7.49 9.66Q7.21 11.28 5.4 11.28Q3.5 11.28 3.41 9.47Q3.31 8.05 4.07 6.91Q4.36 8.14 5.12 8.24Q5.97 7.1 5.69 5.58ZM16.89 5.58Q18.98 7.58 18.69 9.66Q18.41 11.28 16.6 11.28Q14.7 11.28 14.61 9.47Q14.51 8.05 15.27 6.91Q15.56 8.14 16.32 8.24Q17.17 7.1 16.89 5.58Z" : "M6 18A1 1 0 1 1 4 18A1 1 0 1 1 6 18ZM12 18A1 1 0 1 1 10 18A1 1 0 1 1 12 18ZM18 18A1 1 0 1 1 16 18A1 1 0 1 1 18 18ZM9 13A1 1 0 1 1 7 13A1 1 0 1 1 9 13ZM15 13A1 1 0 1 1 13 13A1 1 0 1 1 15 13Z";
                    if (k === "windmill") return on ? "M9.9 12.4H12.1L14.6 21.4H7.4ZM11.07 7.74L15.95 2.44L17.86 3.92L15.6 8.59L12.63 8.16ZM12.06 8.87L17.36 13.75L15.88 15.66L11.21 13.4L11.64 10.43ZM10.93 9.86L6.05 15.16L4.14 13.68L6.4 9.01L9.37 9.44ZM9.94 8.73L4.64 3.85L6.12 1.94L10.79 4.2L10.36 7.17Z" : "M9.9 12.4H12.1L14.6 21.4H7.4ZM10.82 8.06L16.2 2.68L17.12 3.6L11.74 8.98ZM11.74 8.62L17.12 14L16.2 14.92L10.82 9.54ZM11.18 9.54L5.8 14.92L4.88 14L10.26 8.62ZM10.26 8.98L4.88 3.6L5.8 2.68L11.18 8.06Z";
                    if (k === "solarwing") return on ? "M3.9 3.98L8.24 3.98L7.81 8.62L2.79 8.62ZM2.61 9.38L7.74 9.38L7.3 14.02L1.49 14.02ZM8.83 3.98L13.17 3.98L13.51 8.62L8.49 8.62ZM8.43 9.38L13.57 9.38L13.91 14.02L8.09 14.02ZM13.76 3.98L18.1 3.98L19.21 8.62L14.19 8.62ZM14.26 9.38L19.39 9.38L20.51 14.02L14.7 14.02Z" : "M8 3.2L14 3.2L14 8.3L8 8.3ZM8 9.1L14 9.1L14 14.2L8 14.2ZM5.9 3.9L7.1 3.9L7.1 13.5L5.9 13.5ZM14.9 3.9L16.1 3.9L16.1 13.5L14.9 13.5Z";
                    if (k === "compact") return on ? "M2 16.6H20Q20 20.8 16.4 20.8H5.6Q2 20.8 2 16.6ZM8.6 14.4H13.4V16H8.6Z" : "M17.7 10.6A6.7 6.7 0 1 1 4.3 10.6A6.7 6.7 0 1 1 17.7 10.6ZM11 14.6L7.7 11Q6.6 9.2 8 8.1Q9.8 7.1 11 9Q12.2 7.1 14 8.1Q15.4 9.2 14.3 11ZM9 20L13 20L13 21.6L9 21.6Z";
                    if (k === "clawsail") return on ? "M1.4 17.2H20.6Q18.8 21 15 21H7Q3.2 21 1.4 17.2ZM8.4 15.8Q2 9 4.2 1.2Q10 7.4 19.4 4.2Q16.4 12.4 8.4 15.8Z" : "M1.4 17.2H20.6Q18.8 21 15 21H7Q3.2 21 1.4 17.2ZM10.11 1.95L10.12 6.02L13.38 5.58L12.29 1.65ZM10.1 6.6L10.1 11.6L13.6 11.6L13.6 6.6ZM10.11 12.19L10.11 16.46L12.29 16.74L13.39 12.61Z";
                    if (k === "umbrella") return on ? "M1.2 11.8Q2 2.8 11 2.8Q20 2.8 20.8 11.8Q18.4 9.2 16 11.8Q13.4 9.2 11 11.8Q8.6 9.2 6 11.8Q3.6 9.2 1.2 11.8Z" : "M9.8 3.6H12.2L13.8 13.8L11 16.4L8.2 13.8Z";
                    if (k === "balloon") return on ? "M11 .8Q18 .8 18 7.8Q17.6 12.8 12 15.2L13.4 17.4H8.6L10 15.2Q4.4 12.8 4 7.8Q4 .8 11 .8ZM12.6 3.2Q15.6 4 15.8 7.4Q14.4 5 12.6 3.2Z" : "M11.4 5.2L10 2.8H15L13.4 5.2Q18.8 8.4 19 14.2Q18.6 21 12.4 21Q6.4 21 6 14.2Q6.2 8.4 11.4 5.2ZM10.6 8.8Q8.2 11.8 8.8 16.4Q10 14.8 10.6 8.8ZM14 8.4Q15.8 12.6 13.8 18Q17.6 13.4 14 8.4Z";
                    if (k === "fossil") return on ? "M.4 21.4Q2.6 16.4 6.4 16.2H15.6Q19.4 16.4 21.6 21.4ZM19.04 13.59L19.18 13.17L20.05 13L20.16 12.54L20.25 12.07L20.31 11.6L20.35 11.13L20.36 10.66L20.35 10.19L19.52 9.74L19.46 9.32L20.18 8.8L20.08 8.35L19.96 7.9L19.81 7.47L19.64 7.04L19.46 6.62L18.52 6.55L18.31 6.19L18.78 5.44L18.51 5.08L18.23 4.73L17.93 4.39L17.62 4.07L17.3 3.77L16.96 3.49L16.09 3.84L16.24 2.97L15.86 2.75L15.48 2.54L15.09 2.35L14.69 2.19L14.28 2.04L13.87 1.92L13.22 2.58L12.84 2.51L12.61 1.67L12.19 1.63L11.76 1.61L11.34 1.61L10.92 1.64L10.51 1.68L10.18 2.55L9.82 2.63L9.29 1.94L8.9 2.07L8.51 2.21L8.14 2.38L7.77 2.56L7.42 2.75L7.07 2.97L7.17 3.88L6.89 4.1L6.13 3.71L5.84 3.98L5.56 4.27L5.31 4.57L5.07 4.88L4.84 5.21L5.29 6L5.12 6.3L4.28 6.22L4.12 6.58L3.99 6.94L3.87 7.31L3.78 7.67L3.7 8.05L3.64 8.42L4.39 8.92L3.58 9.17L3.58 9.54L3.6 9.91L3.64 10.28L3.69 10.65L3.76 11.01L3.85 11.36L4.74 11.52L4.85 11.82L4.22 12.39L4.38 12.71L4.55 13.02L4.74 13.33L4.94 13.62L5.15 13.9L6.02 13.69L6.24 13.92L5.87 14.67L6.13 14.9L6.4 15.11L6.68 15.31L8.33 13.29L8.15 13.16L7.98 13.03L7.82 12.89L7.67 12.74L7.52 12.59L7.37 12.42L7.24 12.25L7.11 12.07L7 11.88L6.89 11.68L6.79 11.48L6.7 11.28L6.62 11.06L6.55 10.85L6.5 10.63L6.45 10.4L6.42 10.18L6.39 9.95L6.38 9.72L6.38 9.48L6.39 9.25L6.41 9.01L6.45 8.78L6.49 8.55L6.55 8.32L6.62 8.09L6.71 7.86L6.8 7.64L6.91 7.42L7.02 7.21L7.15 7L7.29 6.8L7.44 6.6L7.6 6.42L7.77 6.23L7.95 6.06L8.14 5.9L8.33 5.74L8.54 5.6L8.75 5.46L8.98 5.33L9.2 5.22L9.44 5.12L9.68 5.02L9.93 4.94L10.18 4.88L10.43 4.82L10.69 4.78L10.95 4.75L11.22 4.73L11.48 4.73L11.75 4.74L12.01 4.76L12.28 4.8L12.54 4.85L12.8 4.91L13.06 4.99L13.32 5.08L13.57 5.18L13.82 5.3L14.06 5.43L14.3 5.57L14.53 5.73L14.75 5.89L14.97 6.07L15.18 6.26L15.37 6.46L15.56 6.67L15.74 6.89L15.91 7.12L16.06 7.36L16.21 7.61L16.34 7.87L16.46 8.13L16.57 8.4L16.66 8.67L16.74 8.96L16.8 9.24L16.86 9.53L16.89 9.82L16.91 10.12L16.92 10.42L16.91 10.71L16.89 11.01L16.85 11.31L16.8 11.61L16.73 11.9L16.65 12.19L16.55 12.48ZM14.02 15.3L14.26 15.12L14.5 14.92L14.72 14.72L14.93 14.5L15.13 14.28L15.31 14.05L15.49 13.8L15.65 13.56L15.79 13.3L15.93 13.04L16.05 12.78L16.15 12.51L16.24 12.24L16.32 11.96L16.38 11.68L16.43 11.4L16.46 11.12L16.48 10.85L16.48 10.57L16.47 10.29L16.45 10.02L16.41 9.75L16.36 9.48L16.3 9.22L16.22 8.96L16.14 8.71L16.03 8.46L15.92 8.22L15.8 7.99L15.66 7.77L15.52 7.55L15.36 7.34L15.2 7.15L15.03 6.96L14.85 6.78L14.66 6.61L14.46 6.46L14.26 6.31L14.05 6.18L13.84 6.05L13.62 5.94L13.4 5.84L13.18 5.76L12.95 5.68L12.72 5.62L12.49 5.57L12.26 5.53L12.02 5.5L11.79 5.49L11.56 5.48L11.33 5.49L11.11 5.51L10.88 5.54L10.66 5.58L10.45 5.64L10.24 5.7L10.03 5.77L9.83 5.86L9.63 5.95L9.44 6.05L9.26 6.16L9.08 6.28L8.92 6.41L8.76 6.55L8.6 6.69L8.46 6.84L8.33 6.99L8.2 7.15L8.09 7.31L7.98 7.48L7.88 7.65L7.79 7.83L7.72 8.01L7.65 8.19L7.59 8.37L7.54 8.56L7.5 8.74L7.47 8.93L7.45 9.11L7.45 9.3L7.45 9.48L7.45 9.66L7.47 9.84L7.5 10.02L7.54 10.19L7.58 10.36L7.63 10.53L7.7 10.69L7.76 10.84L7.84 11L7.92 11.14L8.01 11.28L8.11 11.42L8.21 11.54L8.32 11.67L8.43 11.78L8.54 11.89L8.67 11.99L8.79 12.08L8.92 12.17L9.05 12.24L9.18 12.31L9.32 12.38L9.46 12.43L9.6 12.48L9.73 12.52L9.87 12.55L10.01 12.57L10.15 12.59L10.29 12.6L10.43 12.6L10.57 12.6L10.7 12.58L10.83 12.56L10.96 12.54L11.09 12.51L11.21 12.47L11.33 12.42L11.44 12.37L11.55 12.32L11.66 12.26L11.76 12.19L11.86 12.12L11.95 12.05L12.04 11.97L12.12 11.89L12.2 11.81L12.27 11.72L12.33 11.63L12.39 11.54L12.44 11.45L12.49 11.35L12.53 11.26L12.57 11.16L12.6 11.06L12.62 10.97L12.64 10.87L12.66 10.77L12.66 10.68L12.67 10.58L12.66 10.49L11.78 10.23L11.79 10.27L11.79 10.32L11.79 10.37L11.79 10.42L11.79 10.47L11.78 10.52L11.77 10.57L11.76 10.62L11.74 10.67L11.72 10.72L11.7 10.77L11.67 10.82L11.64 10.87L11.61 10.92L11.57 10.97L11.53 11.01L11.49 11.06L11.44 11.1L11.4 11.14L11.34 11.18L11.29 11.21L11.23 11.25L11.17 11.28L11.11 11.31L11.05 11.33L10.98 11.35L10.91 11.37L10.84 11.38L10.77 11.39L10.69 11.4L10.62 11.4L10.54 11.4L10.46 11.4L10.39 11.39L10.31 11.37L10.23 11.36L10.15 11.33L10.08 11.31L10 11.28L9.92 11.24L9.85 11.2L9.77 11.15L9.7 11.1L9.63 11.05L9.56 10.99L9.5 10.93L9.44 10.86L9.38 10.79L9.32 10.72L9.27 10.64L9.22 10.56L9.17 10.48L9.13 10.39L9.09 10.3L9.06 10.21L9.03 10.11L9.01 10.01L8.99 9.91L8.97 9.81L8.96 9.7L8.96 9.6L8.96 9.49L8.97 9.38L8.99 9.28L9.01 9.17L9.03 9.06L9.06 8.95L9.1 8.85L9.14 8.74L9.19 8.64L9.24 8.54L9.3 8.44L9.37 8.34L9.44 8.24L9.52 8.15L9.6 8.06L9.69 7.98L9.78 7.9L9.88 7.82L9.98 7.75L10.08 7.68L10.2 7.62L10.31 7.56L10.43 7.51L10.55 7.46L10.67 7.42L10.8 7.39L10.93 7.36L11.06 7.34L11.2 7.33L11.33 7.32L11.47 7.32L11.61 7.33L11.75 7.34L11.89 7.36L12.02 7.39L12.16 7.43L12.3 7.47L12.43 7.52L12.57 7.58L12.7 7.64L12.83 7.71L12.95 7.79L13.08 7.88L13.19 7.97L13.31 8.07L13.42 8.17L13.53 8.28L13.63 8.4L13.72 8.53L13.81 8.65L13.89 8.79L13.97 8.93L14.04 9.07L14.1 9.22L14.16 9.37L14.2 9.53L14.24 9.68L14.28 9.85L14.3 10.01L14.32 10.18L14.33 10.34L14.32 10.51L14.32 10.68L14.3 10.85L14.27 11.02L14.23 11.19L14.19 11.36L14.14 11.53L14.07 11.69L14 11.85L13.92 12.01L13.84 12.17L13.74 12.32L13.64 12.47L13.52 12.61L13.4 12.75L13.28 12.89L13.14 13.01L13 13.13L12.85 13.25Z" : "M.8 20.6Q4 11.4 11 11.4Q18 11.4 21.2 20.6ZM6.8 14.6L9.4 15.6L10.8 13.6L11.8 15.8L14.8 14.8L13 16.9L14.6 19L11.8 18L10 19.4L9.6 17.6L7 17.8L8.8 16.6Z";
                    if (k === "door") return on ? "M1 4H6L4 18H1ZM18 4H21V18H16Z" : "M1 4H13L9 18H1ZM14.5 4H21V18H10.5Z";
                    if (k === "choice") return on ? "M3.33 1.33H6V2.67H7.33V1.33H10V2.67H11.33V5.33H10V6.67H8.67V8H7.33V9.33H6V8H4.67V6.67H3.33V5.33H2V2.67H3.33ZM2 15.33H11.33V18H2Z" : "M3.33 12.67H6V14H7.33V12.67H10V14H11.33V16.67H10V18H8.67V19.33H7.33V20.67H6V19.33H4.67V18H3.33V16.67H2V14H3.33ZM2 4H11.33V6.67H2Z";
                    return "";
                }
            }
        }
        ShapePath { // lines: the pit's rim, the water and its wave, the lid's rim and ridges, the bell's ding
            fillColor: root.kind === "float" ? Qt.rgba(root.ground.r, root.ground.g, root.ground.b, 0.75) : "transparent"
            strokeColor: root.color
            strokeWidth: 1.5
            capStyle: ShapePath.RoundCap
            PathSvg {
                path: {
                    const k = root.kind, on = root.on;
                    if (k === "float") return "M0 14Q3 12 5.5 14T11 14T16.5 14T22 14V22H0Z";
                    if (k === "lid") {
                        let d = "M11 2A9 9 0 1 1 10.99 2Z";
                        for (let a = 0; a < 360; a += 30) {
                            const r = a * Math.PI / 180;
                            d += `M${11 + 9 * Math.sin(r)} ${11 - 9 * Math.cos(r)}L${11 + 11 * Math.sin(r)} ${11 - 11 * Math.cos(r)}`;
                        }
                        return d;
                    }
                    if (k === "bell") return on ? "M2 5L5 7M20 5L17 7" : "";
                    if (k === "bud") return on ? "M11 21.5V12" : "M11 21.5V17.5";
                    if (k === "coin") return on ? "M11 2A9 9 0 1 1 10.99 2Z" : "M6.5 11A3 9 0 1 0 12.5 11A3 9 0 1 0 6.5 11ZM9.5 2H12.5A3 9 0 0 1 12.5 20H9.5M12.1 6.5H15M12.5 11H15.5M12.1 15.5H15";
                    if (k === "vault") return "M0.8 10A5.7 5.7 0 1 0 12.2 10A5.7 5.7 0 1 0 0.8 10ZM1 19H21";
                    if (k === "ink") return "M4 4V19.5Q4 21 5.5 21H16.5Q18 21 18 19.5V4";
                    if (k === "valve") return "M5 6.8A6 6 0 1 0 17 6.8A6 6 0 1 0 5 6.8ZM11 0.8V12.8M5 6.8H17M0 15.5H22M0 21H22";
                    if (k === "door") return "M1 2H21M1 20H21";
                    if (k === "vent") return on ? "M1.5 8.5H20.5V21H1.5ZM2 8L5 1.5H20L20.5 8M8.5 7L10 2.5M14 7L14.8 2.5" : "M1.5 4.5H20.5V19.5H1.5Z";
                    if (k === "flare") return on ? "M3 10.5L1 12M19 10.5L21 12M3 2L1.4 1M19 2L20.6 1" : "";
                    if (k === "saloon") return "M1 2V21M21 2V21";
                    if (k === "lurk") return on ? "M2 5L0.8 1.5M20 5L21.2 1.5M11 5V7.5" : "M4 13.5H18M7 16V13.5M15 16V13.5";
                    if (k === "palm") return on ? "M5.4 18.2A9.6 9.6 0 0 1 2.2 14M16.6 18.2A9.6 9.6 0 0 0 19.8 14M7 21.5H16" : "M10.6 21Q11.4 14 12 9M12 9Q8 5.5 3 11M12 9Q9 3.5 5 4M12 9Q15 3 19 4M12 9Q17 5.5 20 11";
                    if (k === "rollup") return "M2.5 5V21M19.5 5V21";
                    if (k === "tophat") return on ? "M11 0.8A2.9 2.9 0 1 1 10.99 0.8ZM5.5 2L6.8 3.2M16.5 2L15.2 3.2M4.5 6.2H6M17.5 6.2H16" : "";
                    if (k === "chime") return on ? "M11 0V1.6M12.9 9.6L14 13M6.8 11.2Q4 9.2 4.4 6.2Q5.2 1.8 11 1.8Q16.8 1.8 17.6 6.2Q18 9.2 15.2 11.2M7.2 6.8Q7.6 5 9.2 4.6M1.4 14.6H8.6M3.6 17.8H10M1.4 21H8" : "M11 0V1.6M11 10V14M6.8 11.2Q4 9.2 4.4 6.2Q5.2 1.8 11 1.8Q16.8 1.8 17.6 6.2Q18 9.2 15.2 11.2M7.2 6.8Q7.6 5 9.2 4.6";
                    if (k === "potion") return "M8.6 4.4V8.4A6.8 6.8 0 1 0 13.4 8.4V4.4";
                    if (k === "tentflap") return on ? "M11 3.4L9.2 .8M11 3.4L12.8 .8M11 11.6V14.4" : "M11 3.4L9.2 .8M11 3.4L12.8 .8";
                    if (k === "breaker") return on ? "M1.6 2H14.4V20H1.6ZM8 14V17.4" : "M1.6 2H14.4V20H1.6ZM8 4.6V8";
                    if (k === "ajar") return on ? "M10.4 21.2V5.2L6 2.6Q4.8 4 4.8 6.6V18.6ZM6 2.6Q8 1.4 11 1.4Q17.2 1.4 17.2 6.8V18.6" : "M1.5 20.5H20.5";
                    if (k === "headband") return on ? "M.8 7.6Q2.6 4 8.6 4Q14 4 15.6 7.4" : "M.8 7.6Q2.6 4 8.8 4Q15.6 4 17.6 7.2";
                    if (k === "radio") return on ? "M2.6 7.6H19.4V20H2.6ZM12.6 11.2H16.8M12.6 14H16.8M5.4 7.6L9 .8M12.2 5.2Q13.8 3.4 12.2 1.4M15.4 5.8Q18 3.2 15.4 .4" : "M2.6 7.6H19.4V20H2.6ZM12.6 11.2H16.8M12.6 14H16.8M4 7.6V5.2H14";
                    if (k === "torch") return on ? "" : "M11 5Q9.4 3.6 11 2.4Q12.4 1.4 11.4 .4";
                    if (k === "necktie") return "M11 5.2L6.8 1.4L4 4.2L6.4 9.6L11 5.2L15.6 9.6L18 4.2L15.2 1.4Z";
                    if (k === "chandelier") return "M11 4.4L6.4 14.4M11 4.4L15.6 14.4M9.6 2.6A1.4 1.4 0 1 1 12.4 2.6A1.4 1.4 0 1 1 9.6 2.6Z";
                    if (k === "furnace") return on ? "M7.4 2.8H19.6V20H7.4Z" : "M2.4 2.8H19.6V20H2.4Z";
                    if (k === "sluice") return on ? "M3 5V21M19 5V21M11 2V4.8" : "M3 5V21M19 5V21M11 3V9.4";
                    if (k === "woodpile") return "M7.7 18A2.7 2.7 0 1 1 2.3 18A2.7 2.7 0 1 1 7.7 18ZM13.7 18A2.7 2.7 0 1 1 8.3 18A2.7 2.7 0 1 1 13.7 18ZM19.7 18A2.7 2.7 0 1 1 14.3 18A2.7 2.7 0 1 1 19.7 18ZM10.7 13A2.7 2.7 0 1 1 5.3 13A2.7 2.7 0 1 1 10.7 13ZM16.7 13A2.7 2.7 0 1 1 11.3 13A2.7 2.7 0 1 1 16.7 13Z";
                    if (k === "windmill") return "";
                    if (k === "solarwing") return on ? "M11 14.6V20.8M6.4 20.8H15.6" : "M11 14.2V20.8M6.4 20.8H15.6";
                    if (k === "compact") return on ? "M17.9 7.4A6.9 6.9 0 1 1 4.1 7.4A6.9 6.9 0 1 1 17.9 7.4ZM7.8 8.6L12 4.4M11.4 9.6L14.4 6.6" : "M20.1 10.6A9.1 9.1 0 1 1 1.9 10.6A9.1 9.1 0 1 1 20.1 10.6Z";
                    if (k === "clawsail") return on ? "" : "M9.6 17.4V.8";
                    if (k === "umbrella") return on ? "M11 .8V3M11 10.6V18.8Q11 21.2 13.1 21.2Q15.2 21.2 15.2 19" : "M11 .8V3.8M11 16V18.8Q11 21.2 13.1 21.2Q15.2 21.2 15.2 19";
                    if (k === "balloon") return on ? "M11 17.4Q8.8 19.2 11 21.4" : "M12.5 3.2Q11.6 .9 8 1Q3.4 1.6 3.4 6Q3.8 9.4 2.4 12.4Q1.2 16 3.6 20.8";
                    if (k === "fossil") return "";
                    if (k === "ball") return on ? "" : "M11 3.5A7.5 7.5 0 1 1 10.9 3.5Z";
                    if (k === "hob") return "M2 18V12.5H5M20 18V12.5H17";
                    if (k === "crystal") return on ? "M11 0.8V1.8M11 21.2V20.8M2 5L4.5 7M20 5L17.5 7M1 11.5H4M21 11.5H18M2 18L4.5 16M20 18L17.5 16" : "M11 2L16 8V14.5L11 20.5L6 14.5V8ZM6 8L11 10.5L16 8M11 10.5V20.5";
                    if (k === "beacon") return on ? "M18.5 9L21.5 7.5M18.5 11.5H21.5M18.5 14L21.5 15.5M3.5 9L0.5 7.5M3.5 11.5H0.5M3.5 14L0.5 15.5" : "";
                    if (k === "lantern") return "M6 7.5L7.5 18M16 7.5L14.5 18" + (on ? "M3.5 11H1M3.8 15L1.5 16.5M18.5 11H21M18.2 15L20.5 16.5" : "");
                    return "";
                }
            }
        }
    }
}
