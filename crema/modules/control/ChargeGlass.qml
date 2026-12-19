import QtQuick
import QtQuick.Layouts
import QtQuick.Shapes
import qs.theme
import qs.components

// The battery's charge over a span as coffee standing in a glass: the line is the charge, the coffee stands
// under it, and time on the charger is marked along the foot. Coffee level shows a day, the battery report a week.
Item {
    id: chart

    property var points: [] // [{ t, v, s }] oldest first (UPower's history), v in percent, s the UPower state (1 charging)
    property real span: 86400 // seconds back from now
    property real now: Date.now() / 1000
    property real level: 0 // the charge now, in percent
    property bool charging: false
    property var labels: [] // [{ x: 0…1 along the glass, t, a: which point of the label sits there (default x) }]
    property var lines: [] // 0…1: thin marks across the glass (the week's midnights)

    Layout.fillWidth: true
    Layout.preferredHeight: 128

    readonly property real h: height - 18 // room for the labels under it
    function xAt(t: real): real {
        return Math.max(0, Math.min(width, (t - (now - span)) / span * width));
    }
    function yAt(v: real): real {
        return h - v / 100 * (h - 6);
    }
    // the history in the window, carried on to the level now
    readonly property var pts: {
        const inside = points.filter(p => p.t >= now - span);
        const before = points.filter(p => p.t < now - span).pop();
        const out = before ? [{ t: now - span, v: before.v, s: before.s }, ...inside] : inside;
        if (out.length)
            out.push({ t: now, v: level, s: charging ? 1 : 2 });
        return out;
    }

    Rectangle {
        width: parent.width
        height: chart.h
        radius: Theme.radius
        color: Theme.c.sunken
    }
    Repeater { // half and full marks on the glass
        model: [50, 100]
        Rectangle {
            required property int modelData
            x: 6
            width: chart.width - 12
            y: chart.yAt(modelData)
            height: 1
            color: Theme.c.raised
        }
    }
    Repeater {
        model: chart.lines
        Rectangle {
            required property real modelData
            x: modelData * chart.width
            y: 4
            width: 1
            height: chart.h - 8
            color: Theme.c.raised
        }
    }
    Shape {
        width: parent.width
        height: chart.h
        visible: chart.pts.length > 1
        preferredRendererType: Shape.CurveRenderer

        ShapePath { // the coffee
            strokeColor: "transparent"
            fillColor: Qt.rgba(Theme.c.liquid.r, Theme.c.liquid.g, Theme.c.liquid.b, 0.55)
            PathSvg {
                path: {
                    const p = chart.pts;
                    if (p.length < 2)
                        return "";
                    let d = `M${chart.xAt(p[0].t)} ${chart.h}`;
                    for (const q of p)
                        d += `L${chart.xAt(q.t)} ${chart.yAt(q.v)}`;
                    return d + `L${chart.xAt(p[p.length - 1].t)} ${chart.h}Z`;
                }
            }
        }
        ShapePath { // the crema on top
            strokeColor: Theme.c.liquid
            strokeWidth: 2
            fillColor: "transparent"
            joinStyle: ShapePath.RoundJoin
            capStyle: ShapePath.RoundCap
            PathSvg {
                path: {
                    const p = chart.pts;
                    let d = "";
                    for (let i = 0; i < p.length; i++)
                        d += `${i ? "L" : "M"}${chart.xAt(p[i].t)} ${chart.yAt(p[i].v)}`;
                    return d;
                }
            }
        }
    }
    Repeater { // on the charger (charging, full or waiting to charge), along the foot of the glass
        model: chart.pts.slice(0, -1).map((p, i) => ({ a: p, b: chart.pts[i + 1] })).filter(s => [1, 4, 5].includes(s.a.s))
        Rectangle {
            required property var modelData
            x: chart.xAt(modelData.a.t)
            width: Math.max(2, chart.xAt(modelData.b.t) - x)
            y: chart.h - 4
            height: 4
            color: Theme.c.accent
        }
    }
    Txt {
        anchors.centerIn: parent
        anchors.verticalCenterOffset: -9
        visible: chart.pts.length < 2
        text: "No history yet"
        color: Theme.c.inkFaint
        font.pixelSize: Theme.size.small
    }
    Repeater {
        model: chart.labels
        Txt {
            required property var modelData
            x: Math.max(0, Math.min(chart.width - implicitWidth, modelData.x * chart.width - implicitWidth * (modelData.a ?? modelData.x)))
            y: chart.h + 3
            text: modelData.t
            color: Theme.c.inkFaint
            font.pixelSize: Theme.size.small
        }
    }
}
