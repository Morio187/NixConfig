import QtQuick
import QtQuick.Layouts
import QtQuick.Shapes
import Quickshell
import Quickshell.Io
import qs.theme
import qs.components
import qs.services as Svc

// A paper napkin to jot on. What is written stays, saved a moment after the typing stops.
// Escape puts the pen down first; the next Escape closes the panel.
Item {
    id: root

    property bool ready: false // the saved note is in; typing before that would overwrite it

    Layout.fillWidth: true
    implicitHeight: scroll.height + 32

    // The same napkin as crema-win's: whichever copy was written last (this one or the one on the Windows disk)
    // is read, and every save goes to both.
    // shortcut: the Windows user (drago) is fixed here; change it if that account is ever renamed.
    Process {
        running: true
        command: ["sh", "-c", 'ls -t -- "$@" 2>/dev/null | head -n1', "sh", shared.path, local.path]
        stdout: StdioCollector {
            onStreamFinished: {
                const newest = text.trim();
                if (newest === shared.path)
                    shared.reload();
                else if (newest)
                    local.reload();
                else
                    root.ready = true; // no note yet
            }
        }
    }
    FileView {
        id: shared
        path: "/mnt/windows/Users/drago/AppData/Local/crema/napkin.txt"
        preload: false
        printErrors: false // missing until either crema writes a note, or Windows is not mounted
        onLoaded: {
            note.text = text();
            root.ready = true;
        }
        onLoadFailed: local.reload()
    }
    FileView {
        id: local
        path: Svc.Vault.kept("napkin.txt")
        preload: false
        printErrors: false // missing until the first note
        onLoaded: {
            note.text = text();
            root.ready = true;
        }
        onLoadFailed: root.ready = true
    }
    Timer {
        id: save
        interval: 600
        onTriggered: root.write()
    }
    function write(): void {
        local.setText(note.text);
        shared.setText(note.text);
    }
    Component.onDestruction: if (save.running) write()

    FontMetrics {
        id: line
        font: note.font
    }

    Paper {
        anchors.fill: parent
        fold: true
    }

    // the ring a cup left when it was set down on the napkin: closed and doubled where the rim pressed, so it reads as
    // a stain, not a loading arc. A café thing: theme worlds leave it off.
    Shape {
        visible: !Theme.world.props && note.activeFocus // only while writing (the user's call: at rest it read as a spinner)
        x: parent.width - 58
        y: 8
        width: 44
        height: 44
        opacity: 0.16
        preferredRendererType: Shape.CurveRenderer

        ShapePath {
            fillColor: "transparent"
            strokeColor: Theme.c.liquid
            strokeWidth: 2.5
            PathAngleArc { centerX: 22; centerY: 22; radiusX: 18; radiusY: 17.4; startAngle: 0; sweepAngle: 360 }
        }
        ShapePath {
            fillColor: "transparent"
            strokeColor: Theme.c.liquid
            strokeWidth: 1
            PathAngleArc { centerX: 21; centerY: 23; radiusX: 16.2; radiusY: 16.6; startAngle: 0; sweepAngle: 360 }
        }
    }

    // clicks on the margin still pick up the pen
    MouseArea {
        anchors.fill: parent
        cursorShape: Qt.IBeamCursor
        onClicked: {
            note.forceActiveFocus();
            note.cursorPosition = note.length;
        }
    }

    Flickable {
        id: scroll
        x: 16
        y: 16
        width: parent.width - 32
        height: Math.min(Math.max(note.implicitHeight, 2 * line.lineSpacing), 6 * line.lineSpacing)
        contentHeight: note.implicitHeight
        clip: true
        interactive: contentHeight > height
        boundsBehavior: Flickable.StopAtBounds

        Behavior on height { Anim { duration: Theme.anim.fast } }

        TextEdit {
            id: note
            width: scroll.width
            wrapMode: TextEdit.Wrap
            readOnly: !root.ready
            selectByMouse: true
            color: Theme.c.ink
            selectionColor: Theme.c.accentSoft
            selectedTextColor: Theme.c.ink
            font.family: Theme.ui
            font.pixelSize: Theme.size.body
            onTextChanged: if (root.ready) save.restart()
            // keep the line being written in view
            onCursorRectangleChanged: {
                const r = cursorRectangle;
                if (r.y < scroll.contentY)
                    scroll.contentY = r.y;
                else if (r.y + r.height > scroll.contentY + scroll.height)
                    scroll.contentY = r.y + r.height - scroll.height;
            }
            Keys.onEscapePressed: root.forceActiveFocus() // Escape travels up to the panel again
        }
    }

    Txt {
        x: scroll.x
        y: scroll.y
        visible: note.text === ""
        text: "Jot something down…"
        color: Theme.c.inkFaint
        font.italic: true
    }
}
