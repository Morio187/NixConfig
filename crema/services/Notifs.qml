pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Services.Notifications
import qs.theme

// Notification history plus the popups currently showing.
// Each entry is an Order (below), so fake orders and real ones look the same to the UI.
// The DBus server is off under CREMA_DEV=1 (the running shell owns the name); use fake() there.
Singleton {
    id: root

    property list<Order> list: []
    readonly property list<Order> popups: list.filter(o => o.popup)
    property bool dnd: false
    property int timeout: 6000

    function clear(): void {
        for (const o of list.slice())
            o.dismiss();
    }
    function fake(summary: string, body: string, appName: string): void {
        add(orderComp.createObject(root, { summary, body, appName, popup: !dnd }));
    }
    function add(order: Order): void {
        list = [order, ...list];
    }
    function remove(order: Order): void {
        if (!list.includes(order))
            return;
        list = list.filter(o => o !== order);
        order.destroy();
    }

    component Order: QtObject {
        id: order

        property Notification notif: null
        property string summary: notif?.summary ?? ""
        property string body: notif?.body ?? ""
        property string appName: notif?.appName ?? ""
        property string appIcon: notif?.appIcon ?? ""
        property string image: notif?.image ?? ""
        property int urgency: notif?.urgency ?? NotificationUrgency.Normal
        readonly property var actions: notif?.actions ?? []
        readonly property date time: new Date()
        property bool popup: false

        // Hide the popup but keep it in history.
        function hide(): void {
            popup = false;
        }
        // Remove everywhere and tell the sender.
        function dismiss(): void {
            notif?.dismiss();
            root.remove(order);
        }

        readonly property Timer timer: Timer {
            running: order.popup && order.urgency !== NotificationUrgency.Critical
            // The clock includes the print, so a ticket stays readable for its whole timeout.
            interval: (order.notif?.expireTimeout > 0 ? order.notif.expireTimeout : root.timeout) + Theme.anim.printerSlide + Theme.anim.printTime
            onTriggered: order.popup = false
        }
        readonly property Connections closed: Connections {
            target: order.notif
            function onClosed(): void {
                root.remove(order);
            }
        }
    }

    Component {
        id: orderComp
        Order {}
    }

    LazyLoader {
        active: !Quickshell.env("CREMA_DEV")

        NotificationServer {
            keepOnReload: false
            actionsSupported: true
            bodyMarkupSupported: true
            bodyHyperlinksSupported: true
            imageSupported: true
            persistenceSupported: true

            onNotification: n => {
                n.tracked = true;
                root.add(orderComp.createObject(root, { notif: n, popup: !root.dnd }));
            }
        }
    }
}
