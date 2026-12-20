import QtQuick
import qs.theme
import qs.components

// How a ticket leaves in each theme world (Theme.world.signature): the order tickets' remove transition.
// Each moves the Ticket's own exit properties (clearing, squash, stretch, ox, fall, slide, spin). Every
// one ends inside the 280 ms ceiling; Less motion (Theme.pace 0) makes the pauses and moves instant.
QtObject {
    id: root

    function pick(sig: string): Transition {
        return ({ lineclear: lineClear, rain: rainOut, bump: bump, mine: mine, capture: capture, chomp: chomp, dash: dash,
            derez: derez, flicker: flicker, portal: portal, jump: jump, compact: compact,
            lightspeed: lightspeed, choke: choke, beam: beam, floatoff: floatOff, wheeze: wheeze,
            flip: flipUnder, snap: snap, passthrough: passThrough, trap: trap, curtain: curtain,
            spell: spell, popbubble: popBubble, smokering: smokeRing, sink: sink, slash: slash,
            steam: steam, leaffall: leafFall, bury: bury, harvest: harvest, tremor: tremor,
            plank: walkPlank, current: current, wave: wave, freeze: freeze,
            boing: boing, flop: flop, file: fileAway, kiss: kiss,
            sunset: sunset, launch: launch, liftoff: liftOff, toss: toss })[sig] ?? slideOut;
    }

    // the house: slides right and fades
    readonly property Transition slideOut: Transition {
        ParallelAnimation {
            Anim { property: "opacity"; to: 0; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
            Anim { property: "x"; to: 24; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
        }
    }
    // Green rain: the ticket drops a line like falling code and flickers out, a screen losing signal
    readonly property Transition rainOut: Transition {
        ParallelAnimation {
            Anim { property: "fall"; to: 18; duration: Theme.anim.fast * 2; easing.bezierCurve: Theme.anim.exit }
            SequentialAnimation {
                PropertyAction { property: "opacity"; value: 0.35 }
                PauseAnimation { duration: Theme.pace * 50 }
                PropertyAction { property: "opacity"; value: 0.85 }
                PauseAnimation { duration: Theme.pace * 50 }
                PropertyAction { property: "opacity"; value: 0.2 }
                PauseAnimation { duration: Theme.pace * 70 }
                PropertyAction { property: "opacity"; value: 0 }
            }
        }
    }
    // Falling blocks: the ticket blinks lit twice like a completed row, squashes flat in steps, gone (LineClear)
    readonly property Transition lineClear: Transition {
        SequentialAnimation {
            PropertyAction { property: "clearing"; value: 1 }
            PauseAnimation { duration: Theme.pace * 50 }
            PropertyAction { property: "clearing"; value: 0.25 }
            PauseAnimation { duration: Theme.pace * 40 }
            PropertyAction { property: "clearing"; value: 1 }
            PauseAnimation { duration: Theme.pace * 50 }
            Anim { property: "squash"; to: 0; duration: Theme.anim.fast } // 140 ms of blinks + fast: at most 280 ms
        }
    }
    // Overworld: bumped from below, the ticket hops up and then drops out of the level
    readonly property Transition bump: Transition {
        SequentialAnimation {
            NumberAnimation { property: "fall"; to: -12; duration: Theme.pace * 90; easing.type: Easing.OutQuad }
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: 70; duration: Theme.pace * 170; easing.type: Easing.InQuad }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 170; easing.type: Easing.InQuad }
            }
        }
    }
    // Block by block: struck three times (a shake each), then it breaks into nothing in hard steps
    readonly property Transition mine: Transition {
        SequentialAnimation {
            PropertyAction { property: "spin"; value: -2 }
            PauseAnimation { duration: Theme.pace * 45 }
            PropertyAction { property: "spin"; value: 2 }
            PauseAnimation { duration: Theme.pace * 45 }
            PropertyAction { property: "spin"; value: -1 }
            PauseAnimation { duration: Theme.pace * 45 }
            PropertyAction { property: "spin"; value: 0 }
            PropertyAction { properties: "squash,stretch"; value: 0.66 }
            PauseAnimation { duration: Theme.pace * 45 }
            PropertyAction { properties: "squash,stretch"; value: 0.33 }
            PauseAnimation { duration: Theme.pace * 45 }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Pocket monsters: the ticket shrinks to a point at its right end, wobbling as it goes, and is caught
    readonly property Transition capture: Transition {
        SequentialAnimation {
            PropertyAction { property: "ox"; value: 1 }
            ParallelAnimation {
                NumberAnimation { properties: "squash,stretch"; to: 0.05; duration: Theme.pace * 200; easing.type: Easing.InBack }
                SequentialAnimation {
                    NumberAnimation { property: "spin"; to: -6; duration: Theme.pace * 60 }
                    NumberAnimation { property: "spin"; to: 6; duration: Theme.pace * 80 }
                    NumberAnimation { property: "spin"; to: 0; duration: Theme.pace * 60 }
                }
            }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Power pellet: eaten from the left a bite at a time, the right end last
    readonly property Transition chomp: Transition {
        SequentialAnimation {
            PropertyAction { property: "ox"; value: 1 }
            PropertyAction { property: "stretch"; value: 0.75 }
            PauseAnimation { duration: Theme.pace * 55 }
            PropertyAction { property: "stretch"; value: 0.5 }
            PauseAnimation { duration: Theme.pace * 55 }
            PropertyAction { property: "stretch"; value: 0.25 }
            PauseAnimation { duration: Theme.pace * 55 }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Gotta go roast: a wind-up back, then gone to the right in a streak
    readonly property Transition dash: Transition {
        SequentialAnimation {
            NumberAnimation { property: "slide"; to: -14; duration: Theme.pace * 80; easing.type: Easing.OutQuad }
            ParallelAnimation {
                NumberAnimation { property: "slide"; to: 440; duration: Theme.pace * 150; easing.type: Easing.InQuad }
                NumberAnimation { property: "stretch"; to: 1.3; duration: Theme.pace * 150; easing.type: Easing.InQuad }
                NumberAnimation { property: "squash"; to: 0.7; duration: Theme.pace * 150; easing.type: Easing.InQuad }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 150; easing.type: Easing.InQuad }
            }
        }
    }
    // Light cycle: lit up, it collapses to an upright line of light and the line goes out
    readonly property Transition derez: Transition {
        SequentialAnimation {
            PropertyAction { property: "clearing"; value: 1 }
            PauseAnimation { duration: Theme.pace * 40 }
            NumberAnimation { property: "stretch"; to: 0.02; duration: Theme.pace * 120; easing.type: Easing.InQuad }
            NumberAnimation { property: "squash"; to: 0; duration: Theme.pace * 70; easing.type: Easing.InQuad }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Neon rain: it flickers out like a tube giving up, never quite steady, then dark
    readonly property Transition flicker: Transition {
        SequentialAnimation {
            PropertyAction { property: "opacity"; value: 0.15 }
            PauseAnimation { duration: Theme.pace * 50 }
            PropertyAction { property: "opacity"; value: 0.9 }
            PauseAnimation { duration: Theme.pace * 40 }
            PropertyAction { property: "opacity"; value: 0.05 }
            PauseAnimation { duration: Theme.pace * 60 }
            PropertyAction { property: "opacity"; value: 0.55 }
            PauseAnimation { duration: Theme.pace * 40 }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Test chamber: it steps left through a portal, swallowed from its left edge
    readonly property Transition portal: Transition {
        SequentialAnimation {
            PropertyAction { property: "ox"; value: 0 }
            ParallelAnimation {
                NumberAnimation { property: "stretch"; to: 0; duration: Theme.pace * 200; easing.type: Easing.InQuad }
                NumberAnimation { property: "slide"; to: -12; duration: Theme.pace * 200; easing.type: Easing.InQuad }
                NumberAnimation { property: "squash"; to: 0.85; duration: Theme.pace * 200; easing.type: Easing.InQuad }
            }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Eighty-eight: it picks up speed to the right and, at the top of it, goes in a white flash
    readonly property Transition jump: Transition {
        SequentialAnimation {
            NumberAnimation { property: "slide"; to: 90; duration: Theme.pace * 170; easing.type: Easing.InCubic }
            PropertyAction { property: "clearing"; value: 1 }
            PauseAnimation { duration: Theme.pace * 50 }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Trash planet: crushed flat, then from the sides into a cube, which drops out of sight
    readonly property Transition compact: Transition {
        SequentialAnimation {
            PropertyAction { property: "squash"; value: 0.6 }
            PauseAnimation { duration: Theme.pace * 50 }
            PropertyAction { property: "squash"; value: 0.35 }
            PauseAnimation { duration: Theme.pace * 50 }
            PropertyAction { property: "stretch"; value: 0.3 }
            PauseAnimation { duration: Theme.pace * 50 }
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: 40; duration: Theme.pace * 110; easing.type: Easing.InQuad }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 110; easing.type: Easing.InQuad }
            }
        }
    }
    // Hyperspace: pressed into a thin streak, then stretched long and gone to the right at once
    readonly property Transition lightspeed: Transition {
        SequentialAnimation {
            PropertyAction { property: "ox"; value: 0 }
            NumberAnimation { property: "squash"; to: 0.18; duration: Theme.pace * 90; easing.type: Easing.OutQuad }
            ParallelAnimation {
                NumberAnimation { property: "stretch"; to: 4; duration: Theme.pace * 110; easing.type: Easing.InQuad }
                NumberAnimation { property: "slide"; to: 360; duration: Theme.pace * 110; easing.type: Easing.InQuad }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 110; easing.type: Easing.InQuad }
            }
        }
    }
    // Dark side: squeezed in two jerks, held, then crumpled to nothing
    readonly property Transition choke: Transition {
        SequentialAnimation {
            PropertyAction { properties: "squash"; value: 0.82 }
            PropertyAction { property: "spin"; value: -1.5 }
            PauseAnimation { duration: Theme.pace * 60 }
            PropertyAction { properties: "squash"; value: 0.62 }
            PropertyAction { property: "spin"; value: 1.5 }
            PauseAnimation { duration: Theme.pace * 70 }
            ParallelAnimation {
                NumberAnimation { property: "squash"; to: 0; duration: Theme.pace * 120; easing.type: Easing.InQuad }
                NumberAnimation { property: "stretch"; to: 0.6; duration: Theme.pace * 120; easing.type: Easing.InQuad }
            }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Final frontier: it shimmers, and goes to light as it fades, beamed out
    readonly property Transition beam: Transition {
        SequentialAnimation {
            PropertyAction { property: "clearing"; value: 0.5 }
            PauseAnimation { duration: Theme.pace * 40 }
            PropertyAction { property: "clearing"; value: 0.15 }
            PauseAnimation { duration: Theme.pace * 40 }
            PropertyAction { property: "clearing"; value: 0.7 }
            PauseAnimation { duration: Theme.pace * 40 }
            ParallelAnimation {
                NumberAnimation { property: "clearing"; to: 1; duration: Theme.pace * 140 }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 140; easing.type: Easing.InQuad }
            }
        }
    }
    // Towel day: it floats off, up and a little askew, fading as it goes
    readonly property Transition floatOff: Transition {
        ParallelAnimation {
            NumberAnimation { property: "fall"; to: -36; duration: Theme.pace * 260; easing.type: Easing.OutQuad }
            NumberAnimation { property: "spin"; to: 8; duration: Theme.pace * 260; easing.type: Easing.OutQuad }
            NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 260; easing.type: Easing.InQuad }
        }
    }
    // Police box: it wheezes out of being, fading and coming back, each time less, until it is gone
    readonly property Transition wheeze: Transition {
        SequentialAnimation {
            NumberAnimation { property: "opacity"; to: 0.3; duration: Theme.pace * 60; easing.type: Easing.InOutSine }
            NumberAnimation { property: "opacity"; to: 0.8; duration: Theme.pace * 60; easing.type: Easing.InOutSine }
            NumberAnimation { property: "opacity"; to: 0.15; duration: Theme.pace * 60; easing.type: Easing.InOutSine }
            NumberAnimation { property: "opacity"; to: 0.45; duration: Theme.pace * 50; easing.type: Easing.InOutSine }
            NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 50; easing.type: Easing.InOutSine }
        }
    }
    // The other side: it flips upside down, as if pulled through the floor, and goes under
    readonly property Transition flipUnder: Transition {
        ParallelAnimation {
            NumberAnimation { property: "squash"; to: -1; duration: Theme.pace * 220; easing.type: Easing.InOutQuad }
            NumberAnimation { property: "fall"; to: 24; duration: Theme.pace * 220; easing.type: Easing.InQuad }
            NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 220; easing.type: Easing.InQuart }
        }
    }
    // Woe: a pause, unimpressed; then a single curt snap to the side
    readonly property Transition snap: Transition {
        SequentialAnimation {
            PauseAnimation { duration: Theme.pace * 140 }
            ParallelAnimation {
                NumberAnimation { property: "slide"; to: 40; duration: Theme.pace * 90; easing.type: Easing.InCubic }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 90; easing.type: Easing.InCubic }
            }
        }
    }
    // Ghost tour: it goes thin and drifts on sideways through the wall
    readonly property Transition passThrough: Transition {
        SequentialAnimation {
            NumberAnimation { property: "opacity"; to: 0.4; duration: Theme.pace * 90; easing.type: Easing.OutSine }
            ParallelAnimation {
                NumberAnimation { property: "slide"; to: 60; duration: Theme.pace * 180; easing.type: Easing.InOutSine }
                NumberAnimation { property: "fall"; to: -6; duration: Theme.pace * 180; easing.type: Easing.InOutSine }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 180; easing.type: Easing.InSine }
            }
        }
    }
    // Slime green: caught in a flash, then pulled down into a trap, narrowing as it goes in
    readonly property Transition trap: Transition {
        SequentialAnimation {
            PropertyAction { property: "clearing"; value: 0.8 }
            PauseAnimation { duration: Theme.pace * 50 }
            PropertyAction { property: "clearing"; value: 0.3 }
            ParallelAnimation {
                NumberAnimation { property: "stretch"; to: 0.1; duration: Theme.pace * 180; easing.type: Easing.InQuad }
                NumberAnimation { property: "squash"; to: 0.3; duration: Theme.pace * 180; easing.type: Easing.InQuad }
                NumberAnimation { property: "fall"; to: 50; duration: Theme.pace * 180; easing.type: Easing.InQuad }
            }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Damn fine coffee: the curtains close on it, from both sides to the middle
    readonly property Transition curtain: Transition {
        SequentialAnimation {
            NumberAnimation { property: "stretch"; to: 0; duration: Theme.pace * 240; easing.type: Easing.InOutQuad }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Great hall: a gold flash, and it twists away to a point as the spell takes it
    readonly property Transition spell: Transition {
        SequentialAnimation {
            PropertyAction { property: "clearing"; value: 0.7 }
            ParallelAnimation {
                NumberAnimation { properties: "squash,stretch"; to: 0.05; duration: Theme.pace * 220; easing.type: Easing.InBack }
                NumberAnimation { property: "spin"; to: 25; duration: Theme.pace * 220; easing.type: Easing.InQuad }
                NumberAnimation { property: "clearing"; to: 0; duration: Theme.pace * 220 }
            }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Dungeon potions: it rises like a bubble, wobbling, swells and pops
    readonly property Transition popBubble: Transition {
        SequentialAnimation {
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: -18; duration: Theme.pace * 180; easing.type: Easing.OutSine }
                SequentialAnimation {
                    NumberAnimation { property: "stretch"; to: 1.04; duration: Theme.pace * 60 }
                    NumberAnimation { property: "stretch"; to: 0.97; duration: Theme.pace * 60 }
                    NumberAnimation { property: "stretch"; to: 1.08; duration: Theme.pace * 60 }
                }
            }
            PropertyAction { property: "squash"; value: 1.12 }
            PauseAnimation { duration: Theme.pace * 40 }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Second breakfast: it rises and widens like a smoke ring, thinning to nothing
    readonly property Transition smokeRing: Transition {
        ParallelAnimation {
            NumberAnimation { property: "fall"; to: -22; duration: Theme.pace * 270; easing.type: Easing.OutSine }
            NumberAnimation { property: "stretch"; to: 1.18; duration: Theme.pace * 270; easing.type: Easing.OutSine }
            NumberAnimation { property: "squash"; to: 0.7; duration: Theme.pace * 270; easing.type: Easing.OutSine }
            NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 270; easing.type: Easing.InSine }
        }
    }
    // Spice harvest: it settles, rocks a little, and sinks into the sand
    readonly property Transition sink: Transition {
        SequentialAnimation {
            NumberAnimation { property: "spin"; to: -2; duration: Theme.pace * 50 }
            NumberAnimation { property: "spin"; to: 2; duration: Theme.pace * 60 }
            ParallelAnimation {
                NumberAnimation { property: "spin"; to: 0; duration: Theme.pace * 160 }
                NumberAnimation { property: "fall"; to: 40; duration: Theme.pace * 160; easing.type: Easing.InQuad }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 160; easing.type: Easing.InCubic }
            }
        }
    }
    // Hero of the wilds: a flash of the blade, and it falls away, tipping
    readonly property Transition slash: Transition {
        SequentialAnimation {
            PropertyAction { property: "clearing"; value: 1 }
            PauseAnimation { duration: Theme.pace * 40 }
            PropertyAction { property: "clearing"; value: 0 }
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: 46; duration: Theme.pace * 200; easing.type: Easing.InQuad }
                NumberAnimation { property: "spin"; to: 9; duration: Theme.pace * 200; easing.type: Easing.InQuad }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 200; easing.type: Easing.InQuad }
            }
        }
    }
    // Spirit bathhouse: it rises off like steam from a bath, wavering, thinning away
    readonly property Transition steam: Transition {
        ParallelAnimation {
            NumberAnimation { property: "fall"; to: -26; duration: Theme.pace * 270; easing.type: Easing.OutSine }
            SequentialAnimation {
                NumberAnimation { property: "slide"; to: 5; duration: Theme.pace * 90; easing.type: Easing.InOutSine }
                NumberAnimation { property: "slide"; to: -4; duration: Theme.pace * 90; easing.type: Easing.InOutSine }
                NumberAnimation { property: "slide"; to: 3; duration: Theme.pace * 90; easing.type: Easing.InOutSine }
            }
            NumberAnimation { property: "squash"; to: 1.15; duration: Theme.pace * 270; easing.type: Easing.OutSine }
            NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 270; easing.type: Easing.InSine }
        }
    }
    // Forest spirit: it drops like a leaf, swaying side to side, tipping each way as it goes
    readonly property Transition leafFall: Transition {
        ParallelAnimation {
            NumberAnimation { property: "fall"; to: 48; duration: Theme.pace * 270; easing.type: Easing.InSine }
            SequentialAnimation {
                ParallelAnimation {
                    NumberAnimation { property: "slide"; to: 14; duration: Theme.pace * 135; easing.type: Easing.InOutSine }
                    NumberAnimation { property: "spin"; to: 6; duration: Theme.pace * 135; easing.type: Easing.InOutSine }
                }
                ParallelAnimation {
                    NumberAnimation { property: "slide"; to: -8; duration: Theme.pace * 135; easing.type: Easing.InOutSine }
                    NumberAnimation { property: "spin"; to: -5; duration: Theme.pace * 135; easing.type: Easing.InOutSine }
                }
            }
            NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 270; easing.type: Easing.InQuad }
        }
    }
    // Island life: it sinks into the sand from the bottom up, gone into a hole
    readonly property Transition bury: Transition {
        SequentialAnimation {
            NumberAnimation { property: "fall"; to: -6; duration: Theme.pace * 70; easing.type: Easing.OutQuad }
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: 20; duration: Theme.pace * 170; easing.type: Easing.InQuad }
                NumberAnimation { property: "squash"; to: 0.05; duration: Theme.pace * 170; easing.type: Easing.InQuad }
            }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Valley farm: pulled up out of the soil with a squish, then tossed over into the basket
    readonly property Transition harvest: Transition {
        SequentialAnimation {
            PropertyAction { property: "squash"; value: 0.88 }
            PauseAnimation { duration: Theme.pace * 50 }
            ParallelAnimation {
                NumberAnimation { property: "squash"; to: 1.06; duration: Theme.pace * 80; easing.type: Easing.OutQuad }
                NumberAnimation { property: "fall"; to: -16; duration: Theme.pace * 80; easing.type: Easing.OutQuad }
            }
            ParallelAnimation {
                NumberAnimation { property: "squash"; to: 1; duration: Theme.pace * 140 }
                NumberAnimation { property: "fall"; to: 50; duration: Theme.pace * 140; easing.type: Easing.InQuad }
                NumberAnimation { property: "spin"; to: 14; duration: Theme.pace * 140; easing.type: Easing.InQuad }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 140; easing.type: Easing.InQuad }
            }
        }
    }
    // Island park: three heavy footsteps shake it, each fainter, and it is gone
    readonly property Transition tremor: Transition {
        SequentialAnimation {
            PropertyAction { property: "fall"; value: 3 }
            PauseAnimation { duration: Theme.pace * 40 }
            PropertyAction { property: "fall"; value: 0 }
            PropertyAction { property: "opacity"; value: 0.75 }
            PauseAnimation { duration: Theme.pace * 50 }
            PropertyAction { property: "fall"; value: 4 }
            PauseAnimation { duration: Theme.pace * 40 }
            PropertyAction { property: "fall"; value: 0 }
            PropertyAction { property: "opacity"; value: 0.45 }
            PauseAnimation { duration: Theme.pace * 50 }
            PropertyAction { property: "fall"; value: 5 }
            PauseAnimation { duration: Theme.pace * 40 }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Cursed rum: it walks the plank: edges out to the right, tips over the end and drops
    readonly property Transition walkPlank: Transition {
        SequentialAnimation {
            NumberAnimation { property: "slide"; to: 30; duration: Theme.pace * 110; easing.type: Easing.Linear }
            ParallelAnimation {
                NumberAnimation { property: "spin"; to: 12; duration: Theme.pace * 160; easing.type: Easing.InQuad }
                NumberAnimation { property: "fall"; to: 60; duration: Theme.pace * 160; easing.type: Easing.InQuad }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 160; easing.type: Easing.InQuart }
            }
        }
    }
    // Reef swim: caught by the current and carried off, bobbing as it goes
    readonly property Transition current: Transition {
        ParallelAnimation {
            NumberAnimation { property: "slide"; to: 120; duration: Theme.pace * 260; easing.type: Easing.InOutSine }
            SequentialAnimation {
                NumberAnimation { property: "fall"; to: -6; duration: Theme.pace * 90; easing.type: Easing.InOutSine }
                NumberAnimation { property: "fall"; to: 5; duration: Theme.pace * 90; easing.type: Easing.InOutSine }
                NumberAnimation { property: "fall"; to: -2; duration: Theme.pace * 80; easing.type: Easing.InOutSine }
            }
            NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 260; easing.type: Easing.InQuad }
        }
    }
    // Wayfinder: lifted on a wave, tipped forward over its crest, and under
    readonly property Transition wave: Transition {
        SequentialAnimation {
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: -12; duration: Theme.pace * 110; easing.type: Easing.OutSine }
                NumberAnimation { property: "spin"; to: -3; duration: Theme.pace * 110; easing.type: Easing.OutSine }
            }
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: 40; duration: Theme.pace * 160; easing.type: Easing.InSine }
                NumberAnimation { property: "spin"; to: 8; duration: Theme.pace * 160; easing.type: Easing.InSine }
                NumberAnimation { property: "slide"; to: 24; duration: Theme.pace * 160; easing.type: Easing.InSine }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 160; easing.type: Easing.InQuad }
            }
        }
    }
    // Let it snow: it frosts over white, holds a beat, then drops like an icicle letting go
    readonly property Transition freeze: Transition {
        SequentialAnimation {
            NumberAnimation { property: "clearing"; to: 0.75; duration: Theme.pace * 110 }
            PauseAnimation { duration: Theme.pace * 40 }
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: 50; duration: Theme.pace * 120; easing.type: Easing.InQuad }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 120; easing.type: Easing.InQuad }
            }
        }
    }
    // Donut town: squashed down, stretched tall, and sprung off the top like a cartoon
    readonly property Transition boing: Transition {
        SequentialAnimation {
            NumberAnimation { property: "squash"; to: 0.6; duration: Theme.pace * 70; easing.type: Easing.OutQuad }
            ParallelAnimation {
                NumberAnimation { property: "squash"; to: 1.3; duration: Theme.pace * 70; easing.type: Easing.OutQuad }
                NumberAnimation { property: "stretch"; to: 0.85; duration: Theme.pace * 70; easing.type: Easing.OutQuad }
            }
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: -90; duration: Theme.pace * 130; easing.type: Easing.InQuad }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 130; easing.type: Easing.InQuad }
            }
        }
    }
    // Orange couch: it flops down into the cushions, sagging and tipping, and sinks out of sight
    readonly property Transition flop: Transition {
        SequentialAnimation {
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: 18; duration: Theme.pace * 140; easing.type: Easing.OutBounce }
                NumberAnimation { property: "spin"; to: -5; duration: Theme.pace * 140; easing.type: Easing.OutQuad }
                NumberAnimation { property: "squash"; to: 0.8; duration: Theme.pace * 140; easing.type: Easing.OutQuad }
            }
            NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 120; easing.type: Easing.InQuad }
        }
    }
    // Paper company: slid down into a drawer, its top edge last, and the drawer shuts
    readonly property Transition fileAway: Transition {
        SequentialAnimation {
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: 28; duration: Theme.pace * 160; easing.type: Easing.InCubic }
                NumberAnimation { property: "squash"; to: 0.2; duration: Theme.pace * 160; easing.type: Easing.InCubic }
            }
            PropertyAction { property: "opacity"; value: 0 }
        }
    }
    // Dream house: it shrinks to nothing as it floats up and away, blown like a kiss
    readonly property Transition kiss: Transition {
        ParallelAnimation {
            NumberAnimation { properties: "squash,stretch"; to: 0.1; duration: Theme.pace * 260; easing.type: Easing.InQuad }
            NumberAnimation { property: "fall"; to: -40; duration: Theme.pace * 260; easing.type: Easing.OutSine }
            NumberAnimation { property: "slide"; to: 60; duration: Theme.pace * 260; easing.type: Easing.InSine }
            NumberAnimation { property: "spin"; to: 15; duration: Theme.pace * 260 }
            NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 260; easing.type: Easing.InQuart }
        }
    }
    // Pride rock: it warms to the light and sinks below the horizon like the sun
    readonly property Transition sunset: Transition {
        ParallelAnimation {
            NumberAnimation { property: "clearing"; to: 0.5; duration: Theme.pace * 270 }
            NumberAnimation { property: "fall"; to: 36; duration: Theme.pace * 270; easing.type: Easing.InSine }
            NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 270; easing.type: Easing.InCubic }
        }
    }
    // Space ranger: it rattles on the pad, then blasts off straight up
    readonly property Transition launch: Transition {
        SequentialAnimation {
            PropertyAction { property: "slide"; value: -2 }
            PauseAnimation { duration: Theme.pace * 35 }
            PropertyAction { property: "slide"; value: 2 }
            PauseAnimation { duration: Theme.pace * 35 }
            PropertyAction { property: "slide"; value: -1 }
            PauseAnimation { duration: Theme.pace * 35 }
            PropertyAction { property: "slide"; value: 0 }
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: -120; duration: Theme.pace * 150; easing.type: Easing.InCubic }
                NumberAnimation { property: "squash"; to: 1.2; duration: Theme.pace * 150; easing.type: Easing.InCubic }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 150; easing.type: Easing.InQuart }
            }
        }
    }
    // Balloon house: lifted away, slow at first, swaying as it rises
    readonly property Transition liftOff: Transition {
        ParallelAnimation {
            NumberAnimation { property: "fall"; to: -60; duration: Theme.pace * 280; easing.type: Easing.InSine }
            SequentialAnimation {
                NumberAnimation { property: "spin"; to: 3; duration: Theme.pace * 140; easing.type: Easing.InOutSine }
                NumberAnimation { property: "spin"; to: -3; duration: Theme.pace * 140; easing.type: Easing.InOutSine }
            }
            NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 280; easing.type: Easing.InQuad }
        }
    }
    // Little chef: tossed up out of the pan, turning over, and away
    readonly property Transition toss: Transition {
        SequentialAnimation {
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: -30; duration: Theme.pace * 120; easing.type: Easing.OutQuad }
                NumberAnimation { property: "squash"; to: -0.2; duration: Theme.pace * 120; easing.type: Easing.InOutQuad }
            }
            ParallelAnimation {
                NumberAnimation { property: "fall"; to: 30; duration: Theme.pace * 140; easing.type: Easing.InQuad }
                NumberAnimation { property: "squash"; to: -1; duration: Theme.pace * 140; easing.type: Easing.InOutQuad }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.pace * 140; easing.type: Easing.InQuad }
            }
        }
    }
}
