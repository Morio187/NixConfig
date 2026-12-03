import QtQuick

// Stand-in for Quickshell's Singleton, so crema's theme and services load unchanged. Holds child objects
// (timers, connections) as Quickshell's does.
QtObject {
    default property list<QtObject> data
}
