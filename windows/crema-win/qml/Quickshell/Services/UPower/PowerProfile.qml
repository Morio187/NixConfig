import QtQuick

// Stand-in for Quickshell's PowerProfile enum; the order is Windows' power modes in hw.py.
QtObject {
    enum Profile { PowerSaver, Balanced, Performance }
}
