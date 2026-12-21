.pragma library

// The wallpaper's grade toward a café theme (WallGrade.qml; dev/grade.py proves it on every look): a wash in the
// theme's accent, laid over the wallpaper at a strength worked out from the wallpaper itself. Its mean colour (from
// Steam's preview) and the accent are compared in OKLCH: within 20° of hue (or a grey wallpaper) it is left alone;
// further off the wash grows with the gap, times the owner's strength, at most 14 %, and never so much that the
// wallpaper's mean moves more than 15° of hue, so the art leans toward the palette without being washed out.
function lin(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function oklch(rgb) { // sRGB 0..1 -> [L, C, h°]
    var r = lin(rgb[0]), g = lin(rgb[1]), b = lin(rgb[2]);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    var L = 0.2104542553 * l + 0.7936178508 * m - 0.0040720468 * s;
    var A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    var B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    return [L, Math.sqrt(A * A + B * B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
function hueGap(a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
// the wash's strength (0..0.14) for a wallpaper of mean colour `mean` under a theme accent `tint`, both sRGB 0..1
function alphaFor(mean, tint, scale) {
    var w = oklch(mean), t = oklch(tint);
    if (w[1] < 0.02) // a grey wallpaper has no hue to bend: lean it only a little, toward the palette's colour
        return Math.min(0.06, 0.04 * scale);
    var gap = hueGap(w[2], t[2]);
    if (gap < 20)
        return 0;
    var want = Math.min(0.14, (0.06 + 0.08 * Math.min(1, (gap - 20) / 120)) * scale);
    for (var a = want; a > 0; a -= 0.005) { // no more than 15° of hue on the wallpaper's own mean
        var mix = [0, 1, 2].map(function (i) { return mean[i] * (1 - a) + tint[i] * a; });
        if (hueGap(oklch(mix)[2], w[2]) <= 15)
            return Math.round(a * 1000) / 1000;
    }
    return 0;
}
