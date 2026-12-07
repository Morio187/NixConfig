import QtQuick
import qs.theme
import "../bar"

// A small thing that turns up in the cat's place on its own: a bird landing on the window sill, a toy mouse
// darting out of its hole. come(x, y) brings it in from where it waits and fires arrived; leave() sends it back
// and hides it. A bird flies (a hop up on its way), a mouse runs flat.
PropShape {
    id: root

    property real homeX
    property real homeY
    property bool flies: false
    signal arrived

    visible: false
    transform: Scale { id: flip }
    x: homeX
    y: homeY

    function come(tx: real, ty: real): void {
        if (go.running || visible)
            return;
        x = homeX;
        y = homeY;
        visible = true;
        go.tx = tx;
        go.ty = ty;
        go.back = false;
        flip.xScale = tx > x ? -1 : 1; // the props face left
        go.restart();
    }
    function leave(): void {
        if (!visible || go.back)
            return;
        go.tx = homeX;
        go.ty = homeY;
        go.back = true;
        flip.xScale = homeX > x ? -1 : 1;
        go.restart();
    }
    SequentialAnimation {
        id: go
        property real tx
        property real ty
        property bool back
        ParallelAnimation {
            NumberAnimation { target: root; property: "x"; to: (root.x + go.tx) / 2; duration: Theme.anim.slow; easing.type: Easing.Linear }
            NumberAnimation { target: root; property: "y"; to: root.flies ? Math.min(root.y, go.ty) - 40 : go.ty; duration: Theme.anim.slow; easing.type: Easing.OutQuad }
        }
        ParallelAnimation {
            NumberAnimation { target: root; property: "x"; to: go.tx; duration: Theme.anim.slow; easing.type: Easing.OutQuad }
            NumberAnimation { target: root; property: "y"; to: go.ty; duration: Theme.anim.slow; easing.type: Easing.InQuad }
        }
        onFinished: {
            if (go.back)
                root.visible = false;
            else
                root.arrived();
        }
    }
}
