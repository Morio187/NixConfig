import QtQuick
import CremaWin

// Stand-in for Quickshell's FileView as the napkin uses it: read once, write on setText().
QtObject {
    id: root

    property string path: ""
    property bool printErrors: true
    property var contents: null

    signal loaded
    signal loadFailed(var error)

    function text(): string {
        return contents ?? "";
    }
    function setText(t: string): void {
        contents = t;
        Apps.writeFile(path, t);
    }
    function reload(): void {
        if (path === "")
            return;
        contents = Apps.readFile(path);
        contents === null || contents === undefined ? loadFailed(0) : loaded();
    }

    onPathChanged: Qt.callLater(reload)
}
