#!/usr/bin/env python3
"""Build the crema VS Code themes (Crema Latte / Crema Espresso) from the caelestia coffee schemes.

Usage: python3 vscode-crema/build.py OUT.vsix   then   code --install-extension OUT.vsix
Rerun after editing caelestia-schemes/coffee/*.txt.
"""
import json
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).parent
SCHEMES = HERE.parent / "caelestia-schemes/coffee"
VARIANTS = [("Crema Latte", "vs", "latte/light.txt"), ("Crema Espresso", "vs-dark", "espresso/dark.txt")]


def load(path):
    return {k: "#" + v for k, v in (l.split() for l in path.read_text().splitlines() if l.strip())}


def lum(hex_):
    c = [int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def contrast(a, b):
    hi, lo = sorted((lum(a), lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def theme(name, ui, s):
    dark = ui == "vs-dark"
    faint = s["outline"] if dark else s["overlay2"]  # DESIGN.md ink-faint: inactive chrome only (3.7:1 on latte surface)
    comment = s["outline"] if dark else s["onSurfaceVariant"]  # readable text: 4.5:1+ on both surfaces
    a = lambda key, alpha: s[key] + alpha  # noqa: E731
    clear = "#00000000"
    colors = {
        "foreground": s["onSurface"],
        "descriptionForeground": s["onSurfaceVariant"],
        "disabledForeground": faint,
        "errorForeground": s["error"],
        "focusBorder": s["primary"],
        "selection.background": a("primary", "40"),
        "widget.border": a("outline", "66"),
        "widget.shadow": "#0a060473" if dark else "#3a271a38",
        "sash.hoverBorder": s["primary"],
        "textLink.foreground": s["primary"],
        "textLink.activeForeground": s["primary"],
        "icon.foreground": s["onSurfaceVariant"],
        # window chrome: counter (surfaceContainer) around the cup (surface), like the Firefox toolbar
        "titleBar.activeBackground": s["surfaceContainer"],
        "titleBar.activeForeground": s["onSurface"],
        "titleBar.inactiveBackground": s["surfaceContainer"],
        "titleBar.inactiveForeground": s["onSurfaceVariant"],
        "titleBar.border": a("outline", "33"),
        "activityBar.background": s["surfaceContainer"],
        "activityBar.foreground": s["onSurface"],
        "activityBar.inactiveForeground": faint,
        "activityBar.activeBorder": clear,  # DESIGN.md: no one-sided stripes; the active item gets a fill instead
        "activityBar.activeBackground": a("onSurface", "14"),
        "activityBar.border": a("outline", "33"),
        "activityBarBadge.background": s["primary"],
        "activityBarBadge.foreground": s["onPrimary"],
        "sideBar.background": s["surfaceContainerLow"],
        "sideBar.foreground": s["onSurface"],
        "sideBar.border": a("outline", "33"),
        "sideBarTitle.foreground": s["onSurfaceVariant"],
        "sideBarSectionHeader.background": s["surfaceContainerLow"],
        "sideBarSectionHeader.foreground": s["onSurface"],
        "sideBarSectionHeader.border": a("outline", "26"),
        "statusBar.background": s["surfaceContainer"],
        "statusBar.foreground": s["onSurfaceVariant"],
        "statusBar.border": a("outline", "33"),
        "statusBar.noFolderBackground": s["surfaceContainer"],
        "statusBar.debuggingBackground": s["tertiaryContainer"],
        "statusBar.debuggingForeground": s["onTertiaryContainer"],
        "statusBarItem.hoverBackground": a("onSurface", "14"),
        "statusBarItem.remoteBackground": s["primary"],
        "statusBarItem.remoteForeground": s["onPrimary"],
        "editorGroupHeader.tabsBackground": s["surfaceContainer"],
        "editorGroupHeader.tabsBorder": a("outline", "26"),
        "editorGroup.border": a("outline", "40"),
        "tab.activeBackground": s["surface"],
        "tab.activeForeground": s["onSurface"],
        "tab.inactiveBackground": s["surfaceContainer"],
        "tab.inactiveForeground": s["onSurfaceVariant"],
        "tab.hoverBackground": s["surfaceContainerLow"],
        "tab.border": s["surfaceContainer"],
        "tab.activeBorderTop": clear,
        "tab.activeBorder": clear,
        "tab.unfocusedActiveForeground": s["onSurfaceVariant"],
        "breadcrumb.background": s["surface"],
        "breadcrumb.foreground": s["onSurfaceVariant"],
        "breadcrumb.focusForeground": s["onSurface"],
        "panel.background": s["surface"],
        "panel.border": a("outline", "40"),
        "panelTitle.activeForeground": s["onSurface"],
        "panelTitle.inactiveForeground": faint,
        "panelTitle.activeBorder": clear,
        # editor
        "editor.background": s["surface"],
        "editor.foreground": s["onSurface"],
        "editorCursor.foreground": s["primary"],
        "editor.lineHighlightBackground": a("onSurface", "0d"),
        "editor.lineHighlightBorder": clear,
        "editor.selectionBackground": a("primary", "38"),
        "editor.inactiveSelectionBackground": a("primary", "1f"),
        "editor.selectionHighlightBackground": a("primary", "1a"),
        "editor.wordHighlightBackground": a("onSurface", "14"),
        "editor.findMatchBackground": a("tertiary", "59"),
        "editor.findMatchHighlightBackground": a("tertiary", "2e"),
        "editorLineNumber.foreground": faint,
        "editorLineNumber.activeForeground": s["onSurface"],
        "editorIndentGuide.background1": a("outline", "33"),
        "editorIndentGuide.activeBackground1": a("outline", "99"),
        "editorWhitespace.foreground": a("outline", "4d"),
        "editorRuler.foreground": a("outline", "33"),
        "editorBracketMatch.background": a("primary", "1f"),
        "editorBracketMatch.border": a("primary", "99"),
        "editorOverviewRuler.border": clear,
        "editorError.foreground": s["error"],
        "editorWarning.foreground": s["term3"],
        "editorInfo.foreground": s["term4"],
        "editorGutter.addedBackground": s["term2"],
        "editorGutter.modifiedBackground": s["term3"],
        "editorGutter.deletedBackground": s["error"],
        "diffEditor.insertedTextBackground": a("term2", "26"),
        "diffEditor.removedTextBackground": a("error", "26"),
        "editorWidget.background": s["surfaceContainerLow"],
        "editorWidget.border": a("outline", "66"),
        "editorHoverWidget.background": s["surfaceContainerLow"],
        "editorHoverWidget.border": a("outline", "66"),
        "editorSuggestWidget.background": s["surfaceContainerLow"],
        "editorSuggestWidget.border": a("outline", "66"),
        "editorSuggestWidget.selectedBackground": s["primaryContainer"],
        "editorSuggestWidget.selectedForeground": s["onPrimaryContainer"],
        "editorSuggestWidget.highlightForeground": s["primary"],
        # lists, menus, inputs
        "list.activeSelectionBackground": s["primaryContainer"],
        "list.activeSelectionForeground": s["onPrimaryContainer"],
        "list.inactiveSelectionBackground": a("onSurface", "14"),
        "list.hoverBackground": a("onSurface", "0f"),
        "list.focusOutline": s["primary"],
        "list.highlightForeground": s["primary"],
        "quickInput.background": s["surfaceContainerLow"],
        "quickInputList.focusBackground": s["primaryContainer"],
        "quickInputList.focusForeground": s["onPrimaryContainer"],
        "menu.background": s["surfaceContainerLow"],
        "menu.foreground": s["onSurface"],
        "menu.selectionBackground": s["primaryContainer"],
        "menu.selectionForeground": s["onPrimaryContainer"],
        "menu.border": a("outline", "66"),
        "menu.separatorBackground": a("outline", "40"),
        "notifications.background": s["surfaceContainerLow"],
        "notifications.border": a("outline", "40"),
        "notificationCenterHeader.background": s["surfaceContainer"],
        "input.background": s["surfaceContainerLowest"],
        "input.foreground": s["onSurface"],
        "input.border": a("outline", "73"),
        "input.placeholderForeground": comment,
        "inputOption.activeBorder": s["primary"],
        "inputOption.activeBackground": s["primaryContainer"],
        "inputOption.activeForeground": s["onPrimaryContainer"],
        "dropdown.background": s["surfaceContainerLow"],
        "dropdown.border": a("outline", "73"),
        "checkbox.background": s["surfaceContainerLowest"],
        "checkbox.border": a("outline", "99"),
        "button.background": s["primary"],
        "button.foreground": s["onPrimary"],
        "button.hoverBackground": a("primary", "e6"),
        "button.secondaryBackground": s["surfaceContainerHigh"],
        "button.secondaryForeground": s["onSurface"],
        "badge.background": s["primary"],
        "badge.foreground": s["onPrimary"],
        "progressBar.background": s["primary"],
        "scrollbarSlider.background": a("outline", "40"),
        "scrollbarSlider.hoverBackground": a("outline", "66"),
        "scrollbarSlider.activeBackground": a("outline", "8c"),
        "gitDecoration.addedResourceForeground": s["term2"],
        "gitDecoration.untrackedResourceForeground": s["term2"],
        "gitDecoration.modifiedResourceForeground": s["term3"],
        "gitDecoration.deletedResourceForeground": s["error"],
        "gitDecoration.conflictingResourceForeground": s["tertiary"],
        "gitDecoration.ignoredResourceForeground": faint,
        # integrated terminal: same palette as foot
        "terminal.background": s["surface"],
        "terminal.foreground": s["onSurface"],
        "terminalCursor.foreground": s["primary"],
        "terminal.selectionBackground": a("primary", "38"),
    }
    names = ["Black", "Red", "Green", "Yellow", "Blue", "Magenta", "Cyan", "White"]
    for i, n in enumerate(names):
        colors[f"terminal.ansi{n}"] = s[f"term{i}"]
        colors[f"terminal.ansiBright{n}"] = s[f"term{i + 8}"]

    tok = lambda scope, fg, style=None: {"scope": scope, "settings": {"foreground": fg, **({"fontStyle": style} if style else {})}}  # noqa: E731
    tokens = [
        tok(["comment", "punctuation.definition.comment"], comment, "italic"),
        tok(["keyword", "storage", "keyword.control", "storage.type", "storage.modifier"], s["primary"]),
        tok(["keyword.operator", "punctuation"], s["secondary"]),
        tok(["string", "string.quoted", "markup.inline.raw"], s["term2"]),
        tok(["constant.character.escape", "string.regexp"], s["term6"]),
        tok(["constant.numeric", "constant.language", "constant.other", "support.constant"], s["term3"]),
        tok(["entity.name.function", "support.function", "meta.function-call"], s["term4"]),
        tok(["entity.name.type", "entity.name.class", "support.type", "support.class", "entity.other.inherited-class"], s["term6"]),
        tok(["variable", "meta.definition.variable"], s["onSurface"]),
        tok(["variable.parameter"], s["tertiary"], "italic"),
        tok(["variable.language", "variable.other.object.property", "variable.other.property"], s["term5"]),
        tok(["entity.name.tag"], s["primary"]),
        tok(["entity.other.attribute-name"], s["term3"], "italic"),
        tok(["markup.heading", "entity.name.section"], s["primary"], "bold"),
        tok(["markup.bold"], s["onSurface"], "bold"),
        tok(["markup.italic"], s["onSurface"], "italic"),
        tok(["markup.underline.link", "string.other.link"], s["term4"]),
        tok(["markup.inserted"], s["term2"]),
        tok(["markup.deleted", "invalid"], s["error"]),
        tok(["markup.changed"], s["term3"]),
    ]
    for t in tokens:  # self-check: every code colour stays readable on the editor surface
        c = contrast(t["settings"]["foreground"], s["surface"])
        assert c >= 4.5, f"{name}: {t['scope'][0]} {t['settings']['foreground']} is {c:.2f}:1 on {s['surface']}"
    return {"name": name, "type": "dark" if dark else "light", "semanticHighlighting": True,
            "colors": colors, "tokenColors": tokens}


def main(out):
    contributes, files = [], {}
    for name, ui, src in VARIANTS:
        path = f"themes/{name.lower().replace(' ', '-')}.json"
        files[f"extension/{path}"] = json.dumps(theme(name, ui, load(SCHEMES / src)), indent=2)
        contributes.append({"label": name, "uiTheme": ui, "path": f"./{path}"})
    pkg = {"name": "crema-theme", "displayName": "Crema", "publisher": "crema", "version": "1.0.0",
           "description": "Latte and Espresso themes for the crema desktop", "engines": {"vscode": "^1.70.0"},
           "categories": ["Themes"], "contributes": {"themes": contributes}}
    files["extension/package.json"] = json.dumps(pkg, indent=2)
    files["[Content_Types].xml"] = (
        '<?xml version="1.0" encoding="utf-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension=".json" ContentType="application/json"/><Default Extension=".vsixmanifest" ContentType="text/xml"/></Types>')
    files["extension.vsixmanifest"] = (
        '<?xml version="1.0" encoding="utf-8"?><PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">'
        '<Metadata><Identity Language="en-US" Id="crema-theme" Version="1.0.0" Publisher="crema"/><DisplayName>Crema</DisplayName>'
        '<Description xml:space="preserve">Latte and Espresso themes for the crema desktop</Description><Categories>Themes</Categories>'
        '<Properties><Property Id="Microsoft.VisualStudio.Code.Engine" Value="^1.70.0"/></Properties></Metadata>'
        '<Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation><Dependencies/>'
        '<Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/></Assets>'
        '</PackageManifest>')
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for p, data in files.items():
            z.writestr(p, data)
    print(f"wrote {out}")


if __name__ == "__main__":
    main(sys.argv[1])
