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
// "woodpile" cold (off) or burning (on); "windmill" still (off) or turning (on); "solarwing" folded (off) or open (on). It moves only when the state changes.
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
                    if (k === "windmill") return on ? "M9.6 11.6H12.4L15 21.4H7ZM11.06 7.18L15.37 1.66L17.58 3.39L14.26 7.64L12.17 8.04ZM12.22 8.46L17.74 12.77L16.01 14.98L11.76 11.66L11.36 9.57ZM10.94 9.62L6.63 15.14L4.42 13.41L7.74 9.16L9.83 8.76ZM9.78 8.34L4.26 4.03L5.99 1.82L10.24 5.14L10.64 7.23Z" : "M9.6 11.6H12.4L15 21.4H7ZM10.3 7.4L10.3 0.4L13.1 0.4L13.1 5.8L11.7 7.4ZM12 7.7L19 7.7L19 10.5L13.6 10.5L12 9.1ZM11.7 9.4L11.7 16.4L8.9 16.4L8.9 11L10.3 9.4ZM10 9.1L3 9.1L3 6.3L8.4 6.3L10 7.7Z";
                    if (k === "solarwing") return on ? "M3.9 3.98L8.24 3.98L7.81 8.62L2.79 8.62ZM2.61 9.38L7.74 9.38L7.3 14.02L1.49 14.02ZM8.83 3.98L13.17 3.98L13.51 8.62L8.49 8.62ZM8.43 9.38L13.57 9.38L13.91 14.02L8.09 14.02ZM13.76 3.98L18.1 3.98L19.21 8.62L14.19 8.62ZM14.26 9.38L19.39 9.38L20.51 14.02L14.7 14.02Z" : "M6.2 3.4L8.6 3.4L8.6 14.4L6.2 14.4ZM9.8 3.4L12.2 3.4L12.2 14.4L9.8 14.4ZM13.4 3.4L15.8 3.4L15.8 14.4L13.4 14.4ZM5.2 5.2L16.8 5.2L16.8 6.7L5.2 6.7ZM5.2 11L16.8 11L16.8 12.5L5.2 12.5Z";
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
                    if (k === "windmill") return on ? "M2.2 5.2A9.4 9.4 0 0 1 5.4 1.2M19.8 11.6A9.4 9.4 0 0 1 16.6 15.6" : "";
                    if (k === "solarwing") return "M11 14.6V20.8M6.4 20.8H15.6";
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
