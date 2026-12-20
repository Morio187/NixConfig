#!/usr/bin/env python3
"""Downloads sorter for crema's Downloads page. Only ever runs when the button is pressed.

  sortdl.py plan <dir>               -> {"Images": 3, ...}: what a sort would move
  sortdl.py sort <dir> <journal>     -> moves loose files into subfolders by type, adds the batch to the journal
  sortdl.py undo <journal> <index>   -> puts that batch back where it was and drops it from the journal

Folders, hidden files, half-finished downloads and unknown types stay where they are. A name that is
already taken in the subfolder gets " (2)", " (3)", ... Nothing is overwritten or deleted.
"""
import json
import os
import sys
import time

KINDS = {
    "Images": "jpg jpeg png gif webp heic heif bmp tif tiff svg xcf avif psd ico",
    "Documents": "pdf doc docx odt rtf txt md tex epub xls xlsx ods csv ppt pptx odp",
    "Archives": "zip tar gz tgz bz2 xz zst 7z rar",
    "Audio": "mp3 wav flac ogg opus m4a aac",
    "Video": "mp4 mkv webm mov avi m4v",
    "Programs": "iso img deb rpm appimage exe msi dmg apk jar",
}
EXT = {e: k for k, v in KINDS.items() for e in v.split()}
KEEP = 10  # batches remembered for undo


def kind(name):
    if name.startswith("."):
        return None
    return EXT.get(os.path.splitext(name)[1][1:].lower())


def loose(d):
    for n in sorted(os.listdir(d)):
        p = os.path.join(d, n)
        k = kind(n)
        if k and os.path.isfile(p) and not os.path.islink(p):
            yield n, k


def free(path):
    stem, ext = os.path.splitext(path)
    i = 2
    while os.path.lexists(path):
        path = f"{stem} ({i}){ext}"
        i += 1
    return path


def load(journal):
    try:
        with open(journal) as f:
            return json.load(f)
    except (OSError, ValueError):
        return []


def save(journal, batches):
    os.makedirs(os.path.dirname(journal), exist_ok=True)
    tmp = journal + ".tmp"
    with open(tmp, "w") as f:
        json.dump(batches[-KEEP:], f)
    os.replace(tmp, journal)


def plan(d):
    out = {}
    for _, k in loose(d):
        out[k] = out.get(k, 0) + 1
    return out


def sort(d, journal):
    moves = []
    for n, k in list(loose(d)):
        os.makedirs(os.path.join(d, k), exist_ok=True)
        src, dst = os.path.join(d, n), free(os.path.join(d, k, n))
        os.rename(src, dst)
        moves.append([src, dst, os.lstat(dst).st_ino])
    if moves:
        save(journal, load(journal) + [{"t": int(time.time()), "moves": moves}])
    return {"moved": len(moves)}


def undo(journal, i):
    batches = load(journal)
    if not 0 <= i < len(batches):
        return {"back": 0, "missing": 0}
    back = missing = 0
    for src, dst, *ino in reversed(batches[i]["moves"]):
        # the inode tells a file that was moved on and replaced by another of the same name (older journals lack it)
        same = os.path.lexists(dst) and (not ino or os.lstat(dst).st_ino == ino[0])
        if same and not os.path.lexists(src):
            os.rename(dst, src)
            back += 1
        else:
            missing += 1  # moved on, or something new took its old name
    for folder in {os.path.dirname(m[1]) for m in batches[i]["moves"]}:
        try:
            os.rmdir(folder)  # only if empty
        except OSError:
            pass
    del batches[i]
    save(journal, batches)
    return {"back": back, "missing": missing}


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "plan":
        r = plan(sys.argv[2])
    elif cmd == "sort":
        r = sort(sys.argv[2], sys.argv[3])
    else:
        r = undo(sys.argv[2], int(sys.argv[3]))
    print(json.dumps(r))
