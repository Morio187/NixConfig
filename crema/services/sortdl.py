#!/usr/bin/env python3
"""Downloads sorter for crema's Downloads page. Only ever runs when the button is pressed.

  sortdl.py plan <dir>               -> {"Images": 3, ...}: what a sort would move
  sortdl.py sort <dir> <journal>     -> moves loose files into subfolders by type, adds the batch to the journal
  sortdl.py undo <journal> <index>   -> puts that batch back where it was and drops it from the journal
  sortdl.py stale <home>             -> [{"path", "months", "preview"}]: folders in the user's own folders untouched long
  sortdl.py trash <home> <journal> <path>...  -> those of them to the trash (XDG), as a batch the journal can undo

Folders, hidden files, half-finished downloads and unknown types stay where they are. A name that is
already taken in the subfolder gets " (2)", " (3)", ... Nothing is overwritten or deleted.
Unused folders: only the subfolders of the user's own folders (OWN), never hidden ones or links, nothing
changed inside for STALE_DAYS; they go only when the user ticks them, to the trash, never deleted.
"""
import json
import os
import sys
import time
import urllib.parse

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
OWN = ["Desktop", "Documents", "Downloads", "Music", "Pictures", "Videos"]  # the user's own folders, as the phone's STANDARD
STALE_DAYS = 180  # as the phone's Clean.STALE_DAYS
MONTH = 30.44 * 86400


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


def newest(p):
    t = os.lstat(p).st_mtime
    for dp, dns, fns in os.walk(p):  # links are not followed
        for n in dns + fns:
            try:
                t = max(t, os.lstat(os.path.join(dp, n)).st_mtime)
            except OSError:
                pass
    return t


def stale(home, now=None):
    now = time.time() if now is None else now
    home = os.path.realpath(home)
    out = []
    for own in OWN:
        base = os.path.join(home, own)
        if os.path.islink(base) or not os.path.isdir(base):
            continue
        for n in sorted(os.listdir(base)):
            p = os.path.join(base, n)
            if n.startswith(".") or os.path.islink(p) or not os.path.isdir(p) or not os.path.realpath(p).startswith(home + os.sep):
                continue
            age = now - newest(p)
            if age >= STALE_DAYS * 86400:
                preview = sorted(f for f in os.listdir(p) if not f.startswith("."))[:3]
                out.append({"path": p, "months": int(age // MONTH), "preview": preview})
    return out


def trash_dir():
    return os.path.join(os.environ.get("XDG_DATA_HOME") or os.path.expanduser("~/.local/share"), "Trash")


def trash(home, journal, paths, now=None):
    ok = {s["path"] for s in stale(home, now)}  # only what the list offers, checked again here
    files, info = os.path.join(trash_dir(), "files"), os.path.join(trash_dir(), "info")
    os.makedirs(files, exist_ok=True)
    os.makedirs(info, exist_ok=True)
    moves, infos = [], []
    for p in paths:
        if p not in ok:
            continue
        dst = free(os.path.join(files, os.path.basename(p)))
        note = os.path.join(info, os.path.basename(dst) + ".trashinfo")
        with open(note, "w") as f:
            f.write("[Trash Info]\nPath=%s\nDeletionDate=%s\n" % (urllib.parse.quote(p), time.strftime("%Y-%m-%dT%H:%M:%S")))
        try:
            os.rename(p, dst)
        except OSError:  # another disk: it stays where it is
            os.remove(note)
            continue
        moves.append([p, dst, os.lstat(dst).st_ino])
        infos.append(note)
    if moves:
        save(journal, load(journal) + [{"t": int(time.time()), "moves": moves, "trash": infos}])
    return {"trashed": len(moves)}


def undo(journal, i):
    batches = load(journal)
    if not 0 <= i < len(batches):
        return {"back": 0, "missing": 0}
    back = missing = 0
    notes = batches[i].get("trash")
    for k, (src, dst, *ino) in reversed(list(enumerate(batches[i]["moves"]))):
        # the inode tells a file that was moved on and replaced by another of the same name (older journals lack it)
        same = os.path.lexists(dst) and (not ino or os.lstat(dst).st_ino == ino[0])
        if same and not os.path.lexists(src):
            os.rename(dst, src)
            back += 1
            if notes:
                try:
                    os.remove(notes[k])  # out of the trash: its note goes too
                except OSError:
                    pass
        else:
            missing += 1  # moved on, or something new took its old name
    for folder in {os.path.dirname(m[1]) for m in batches[i]["moves"]} if not notes else []:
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
    elif cmd == "stale":
        r = stale(sys.argv[2])
    elif cmd == "trash":
        r = trash(sys.argv[2], sys.argv[3], sys.argv[4:])
    else:
        r = undo(sys.argv[2], int(sys.argv[3]))
    print(json.dumps(r))
