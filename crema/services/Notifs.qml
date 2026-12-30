pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Services.Notifications
import qs.theme
import qs.services as Svc // bare State would be QtQuick's State type

// Notification history plus the popups currently showing.
// Each entry is an Order (below), so fake orders and real ones look the same to the UI.
// The DBus server is off under CREMA_DEV=1 (the running shell owns the name); use fake() there.
Singleton {
    id: root

    property list<Order> list: []
    readonly property list<Order> popups: list.filter(o => o.popup)
    // Orders not yet seen on the spike (the control centre's main page): the bar's Now serving count.
    readonly property int unread: list.filter(o => !o.seen).length
    readonly property bool spikeOpen: Svc.State.open === "control" && Svc.State.page === "main"
    onSpikeOpenChanged: if (spikeOpen) for (const o of list) o.seen = true
    property bool dnd: false
    property int timeout: 6000

    function clear(): void {
        for (const o of list.slice())
            o.dismiss();
    }
    // extra: optional Order properties, e.g. { urgency: NotificationUrgency.Critical }
    function fake(summary: string, body: string, appName: string, extra: var): void {
        add(orderComp.createObject(root, Object.assign({ summary, body, appName, popup: !dnd }, extra ?? {})));
    }
    function add(order: Order): void {
        order.seen = spikeOpen;
        order.printed = !Svc.Prefs.tickets || Svc.Prefs.still; // printing switched off (or Less motion): the ticket just appears
        order.instant = order.printed;
        if (order.urgency === NotificationUrgency.Critical && order.popup)
            Svc.Brightness.pulse(); // the kitchen light for a rush ticket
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
        property var actions: notif?.actions ?? [] // a fake passes plain { identifier, text, invoke() } objects
        property bool lasting: false // a fake whose buttons and whole text stay in the history: a text from the phone
        property var lines: [] // a fake's itemised rows, printed like a receipt: { text, value, beans }
        property bool hasReply: notif?.hasInlineReply ?? false
        property string replyHint: notif?.inlineReplyPlaceholder ?? ""
        // Came out of the printer once: shown again later (unclipped, or next under the clip), it just appears.
        property bool printed: false
        property bool instant: false // never printed: its clock leaves out the print time
        property bool seen: false
        readonly property date time: new Date()
        property bool popup: false
        // The pointer rests on the ticket: its clock stops, and restarts with the print time already spent.
        property bool held: false
        property bool rested: false
        onHeldChanged: if (held) rested = true

        // Hide the popup but keep it in history.
        function hide(): void {
            popup = false;
        }
        function reply(text: string): void {
            notif?.sendInlineReply(text);
        }
        // Remove everywhere and tell the sender.
        function dismiss(): void {
            Svc.Sounds.play("dismiss");
            notif?.dismiss();
            root.remove(order);
        }

        readonly property Timer timer: Timer {
            running: order.popup && !order.held && order.urgency !== NotificationUrgency.Critical
            // The clock includes the print, so a ticket stays readable for its whole timeout.
            interval: (order.notif?.expireTimeout > 0 ? order.notif.expireTimeout : root.timeout) + (order.rested || order.instant ? 0 : Theme.anim.printerSlide + Theme.anim.printTime)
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
            inlineReplySupported: true
            persistenceSupported: true

            onNotification: n => {
                n.tracked = true;
                root.add(orderComp.createObject(root, { notif: n, popup: !root.dnd }));
                if (!root.dnd)
                    Sounds.play("notification");
            }
        }
    }
}
