#!/usr/bin/env python3
# The Downloads sorter on a temporary folder only (never the real ~/Downloads):
# python3 crema/dev/tests/sortdl-test.py
import json, os, sys, tempfile

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../../services"))
from sortdl import plan, sort, undo, load

with tempfile.TemporaryDirectory() as d:
    j = os.path.join(d, "state", "journal.json")
    dl = os.path.join(d, "Downloads")
    os.makedirs(os.path.join(dl, "Images"))
    os.makedirs(os.path.join(dl, "a folder"))
    files = ["Scan.PDF", "photo.jpg", "x.tar.gz", "song.flac", "setup.exe", "notes", ".hidden.png",
             "big.iso.part", "weird.xyz", "Images/photo.jpg"]
    for n in files:
        with open(os.path.join(dl, n), "w") as f:
            f.write(n)
    os.symlink("photo.jpg", os.path.join(dl, "link.png"))

    assert plan(dl) == {"Documents": 1, "Images": 1, "Archives": 1, "Audio": 1, "Programs": 1}, plan(dl)
    assert sort(dl, j) == {"moved": 5}
    # the taken name gets " (2)", the old one is untouched
    assert open(os.path.join(dl, "Images", "photo (2).jpg")).read() == "photo.jpg"
    assert open(os.path.join(dl, "Images", "photo.jpg")).read() == "Images/photo.jpg"
    assert os.path.exists(os.path.join(dl, "Documents", "Scan.PDF"))
    for stays in ["notes", ".hidden.png", "big.iso.part", "weird.xyz", "link.png", "a folder"]:
        assert os.path.lexists(os.path.join(dl, stays)), stays
    assert plan(dl) == {} and sort(dl, j) == {"moved": 0} and len(load(j)) == 1  # nothing loose: no empty batch

    # undo puts everything back and removes the folders it emptied, but keeps Images (it had a file before)
    with open(os.path.join(dl, "song.flac"), "w") as f:  # something new took one old name
        f.write("new")
    assert undo(j, 0) == {"back": 4, "missing": 1}
    assert open(os.path.join(dl, "photo.jpg")).read() == "photo.jpg"
    assert open(os.path.join(dl, "song.flac")).read() == "new"
    assert os.path.exists(os.path.join(dl, "Audio", "song.flac"))  # left where it was, not overwritten
    assert not os.path.exists(os.path.join(dl, "Documents")) and os.path.isdir(os.path.join(dl, "Images"))
    assert load(j) == [] and undo(j, 3) == {"back": 0, "missing": 0}

    # only the last 10 batches are kept
    for i in range(12):
        with open(os.path.join(dl, f"f{i}.txt"), "w") as f:
            f.write("x")
        sort(dl, j)
    assert len(load(j)) == 10 and load(j)[-1]["moves"][0][0].endswith("f11.txt")
# undo after the file moved on and another sort put a different file under its name: that one stays put
with tempfile.TemporaryDirectory() as d:
    j, dl = os.path.join(d, "j.json"), os.path.join(d, "Downloads")
    os.makedirs(dl)
    def w(n, t):
        with open(os.path.join(dl, n), "w") as f:
            f.write(t)
    w("a.pdf", "first")
    sort(dl, j)
    os.rename(os.path.join(dl, "Documents", "a.pdf"), os.path.join(d, "a.pdf"))  # the user moved it out
    w("a.pdf", "second")
    sort(dl, j)
    assert undo(j, 0) == {"back": 0, "missing": 1}
    assert open(os.path.join(dl, "Documents", "a.pdf")).read() == "second"
    assert undo(j, 0) == {"back": 1, "missing": 0} and open(os.path.join(dl, "a.pdf")).read() == "second"
    # a journal from before the inode was kept still undoes
    w("b.txt", "old")
    sort(dl, j)
    old = load(j); old[0]["moves"] = [m[:2] for m in old[0]["moves"]]
    with open(j, "w") as f:
        json.dump(old, f)
    assert undo(j, 0) == {"back": 2, "missing": 0} and os.path.exists(os.path.join(dl, "b.txt"))  # a.pdf and b.txt
print("sortdl ok")
