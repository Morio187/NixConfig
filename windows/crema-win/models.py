"""Quickshell's ScriptModel: a list for a Repeater that changes by rows, not all at once, so the rows
that stay keep their delegates (and whatever those were showing) when the list is filtered again."""
from PySide6.QtCore import Property, QAbstractListModel, QModelIndex, Qt, Signal

ROLE = Qt.UserRole


def find(items, v, start):
    for j in range(start, len(items)):
        if items[j] is v:
            return j
    return -1


class ListValues(QAbstractListModel):
    valuesChanged = Signal()

    def __init__(self, parent=None):
        super().__init__(parent)
        self._items = []

    def rowCount(self, parent=QModelIndex()):
        return 0 if parent.isValid() else len(self._items)

    def data(self, index, role=ROLE):
        return self._items[index.row()] if role == ROLE and 0 <= index.row() < len(self._items) else None

    def roleNames(self):
        return {ROLE: b"modelData"}

    def _set(self, values):
        new = list(values or [])
        items = self._items
        for i in range(len(items) - 1, -1, -1):  # drop what left
            if find(new, items[i], 0) < 0:
                self.beginRemoveRows(QModelIndex(), i, i)
                items.pop(i)
                self.endRemoveRows()
        for i, v in enumerate(new):  # then move or add, in order
            if i < len(items) and items[i] is v:
                continue
            j = find(items, v, i + 1)
            if j >= 0:
                self.beginMoveRows(QModelIndex(), j, j, QModelIndex(), i)
                items.insert(i, items.pop(j))
                self.endMoveRows()
            else:
                self.beginInsertRows(QModelIndex(), i, i)
                items.insert(i, v)
                self.endInsertRows()
        self.valuesChanged.emit()

    values = Property(list, lambda s: list(s._items), _set, notify=valuesChanged)
