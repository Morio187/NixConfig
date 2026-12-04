import QtQuick

// A menu line that switches something on or off with a bean; the whole line takes the click.
PageRow {
    id: tg

    property bool on
    signal flip(bool on)

    onClicked: flip(!on)

    BeanSwitch {
        on: tg.on
        onClicked: tg.flip(!tg.on)
    }
}
