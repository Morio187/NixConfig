import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import "../bar"

// The café's wall of fame, between the window and the door: a small black frame with a gold star for each of the
// critic's raves, and under it a polaroid of each famous guest served (the latest six), pinned at a slant, the
// guest in the picture and a signature scrawled under it. Empty until the first of either.
Item {
    id: root

    property int stars: Svc.Counter.stars
    property var photos: Svc.Counter.photos.slice(-6)
    readonly property bool day: !Theme.dark

    // ---- the critic's stars, framed ----
    Rectangle {
        id: plaque
        visible: root.stars > 0
        anchors.horizontalCenter: parent.horizontalCenter
        width: Math.min(parent.width, 104)
        height: 46
        radius: 3
        color: "#16110e"
        border.width: 3
        border.color: "#8a6a32"
        Rectangle { // the gilt's inner line
            anchors.fill: parent
            anchors.margins: 4
            radius: 1
            color: "transparent"
            border.width: 1
            border.color: "#c9a25a"
        }
        Txt {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 7
            text: "THE CRITIC"
            color: "#c9a25a"
            font.pixelSize: 7
            font.letterSpacing: 1.6
        }
        Row {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 19
            spacing: 1
            Repeater {
                model: root.stars > 5 ? 4 : root.stars // past five, four and a count
                Shape { // a five-point star in gold leaf, lit from the top
                    width: 16
                    height: 16
                    preferredRendererType: Shape.CurveRenderer
                    ShapePath {
                        strokeColor: "#8a6a32"
                        strokeWidth: 0.8
                        joinStyle: ShapePath.MiterJoin
                        fillGradient: LinearGradient {
                            x1: 0; y1: 0; x2: 0; y2: 16
                            GradientStop { position: 0; color: "#fbe7a6" }
                            GradientStop { position: 1; color: "#c9962f" }
                        }
                        PathPolyline {
                            path: Array.from({ length: 11 }, (_, i) => {
                                const r = i % 2 ? 3.2 : 7.6, t = -Math.PI / 2 + i * Math.PI / 5;
                                return Qt.point(8 + r * Math.cos(t), 8.6 + r * Math.sin(t));
                            })
                        }
                    }
                }
            }
            Txt {
                visible: root.stars > 5
                anchors.verticalCenter: parent.verticalCenter
                text: `×${root.stars}`
                color: "#f4ece0"
                font.pixelSize: 10
            }
        }
    }

    // ---- the polaroids, two to a row ----
    Grid {
        anchors.horizontalCenter: parent.horizontalCenter
        y: plaque.visible ? plaque.height + 14 : 0
        columns: 2
        columnSpacing: 6
        rowSpacing: 8
        Repeater {
            model: root.photos
            Item {
                id: photo
                required property var modelData
                required property int index
                readonly property real tilt: [-5, 4, 2, -3, -2, 5][index % 6]
                width: 48
                height: 58
                rotation: tilt

                Rectangle { // its shadow on the plaster
                    x: 2
                    y: 3
                    width: parent.width
                    height: parent.height
                    radius: 1
                    color: "#000000"
                    opacity: root.day ? 0.16 : 0.3
                }
                Rectangle { // the white card
                    width: parent.width
                    height: parent.height
                    radius: 1
                    color: root.day ? "#fbf8f1" : "#d9d2c4"
                    Rectangle { // the picture: the guest against a warm studio wash
                        id: pic
                        x: 4
                        y: 4
                        width: parent.width - 8
                        height: 38
                        clip: true
                        gradient: Gradient {
                            GradientStop { position: 0; color: "#e8c98e" }
                            GradientStop { position: 1; color: "#b5835a" }
                        }
                        PropShape {
                            kind: photo.modelData.kind || "bird"
                            x: pic.width / 2
                            y: pic.height / 2 + 3
                            scale: 6
                        }
                        Rectangle { // the flash's glare
                            width: parent.width
                            height: parent.height * 0.45
                            gradient: Gradient {
                                GradientStop { position: 0; color: "#40ffffff" }
                                GradientStop { position: 1; color: "#00ffffff" }
                            }
                        }
                    }
                    Shape { // the signature, a quick scrawl in ink
                        x: 7
                        y: 45
                        width: 34
                        height: 9
                        preferredRendererType: Shape.CurveRenderer
                        ShapePath {
                            fillColor: "transparent"
                            strokeColor: "#2e3a6a"
                            strokeWidth: 0.9
                            capStyle: ShapePath.RoundCap
                            joinStyle: ShapePath.RoundJoin
                            // each photo its own hand, from its index
                            PathSvg {
                                path: {
                                    const j = photo.index * 1.7;
                                    const w = i => (Math.sin(j + i * 2.3) * 2.5).toFixed(1);
                                    return `M 0 6 C 3 ${-1 + +w(1)} 6 9 8 4 S 13 ${+w(2)} 15 6 C 17 9 19 ${2 + +w(3)} 22 4 S 27 8 30 ${3 + +w(4)} M 24 8.5 L 34 7`;
                                }
                            }
                        }
                    }
                }
                Rectangle { // the pin
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: -3
                    width: 7
                    height: 7
                    radius: 3.5
                    color: Theme.c.cherry
                    border.width: 1
                    border.color: Qt.darker(Theme.c.cherry, 1.4)
                    Rectangle {
                        x: 1.5
                        y: 1.5
                        width: 2
                        height: 2
                        radius: 1
                        color: "#c0ffffff"
                    }
                }
            }
        }
    }
}
