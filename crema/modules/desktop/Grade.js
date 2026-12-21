.pragma library

// The wallpaper's grade toward a café theme (WallGrade.qml; dev/grade.py proves it on every look): a wash in the
// theme's accent, laid over the wallpaper at a strength worked out from the wallpaper itself. Its mean colour (from
// Steam's preview) and the accent are compared in OKLCH: within 20° of hue (or a grey wallpaper) it is left alone;
// further off the wash grows steeply with the gap, times the owner's strength: a near fit gets a few %, a clash up
// to 30 %. The wallpaper's mean may move 15° of hue on a near fit, up to 40° on a clash, so it still reads as itself.
// On a clash (90°+ apart) the wash is not the accent itself, which sits across the colour wheel and would only grey
// the art, but `steer`: a vivid colour 70° from the wallpaper's own hue, toward the accent, so the hue turns instead.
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
function unlin(c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
function rgbOf(L, C, h) { // OKLCH -> sRGB 0..1, chroma pulled in until it fits the screen's gamut
    for (; C >= 0; C -= 0.005) {
        var A = C * Math.cos(h * Math.PI / 180), B = C * Math.sin(h * Math.PI / 180);
        var l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3), m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3),
            s = Math.pow(L - 0.0894841775 * A - 1.2914855480 * B, 3);
        var rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
        if (rgb.every(function (v) { return v >= -0.0005 && v <= 1.0005; }))
            return rgb.map(function (v) { return Math.min(1, Math.max(0, unlin(v))); });
    }
    return [L, L, L];
}
// the colour the wash is laid in: the accent, or on a clash a vivid hue between the wallpaper's and the accent's
function steer(mean, tint) {
    var w = oklch(mean), t = oklch(tint), gap = hueGap(w[2], t[2]);
    if (w[1] < 0.02 || gap < 90)
        return tint;
    var dir = ((t[2] - w[2] + 540) % 360) - 180 > 0 ? 1 : -1;
    return rgbOf(w[0], Math.max(0.12, t[1], w[1] * 1.5), (w[2] + dir * 70 + 360) % 360);
}
function hueGap(a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
// the wash's strength (0..0.30) for a wallpaper of mean colour `mean` under a theme accent `tint`, both sRGB 0..1
function alphaFor(mean, tint, scale) {
    var w = oklch(mean), t = oklch(tint);
    if (w[1] < 0.02) // a grey wallpaper has no hue to bend: lean it only a little, toward the palette's colour
        return Math.min(0.06, 0.04 * scale);
    var gap = hueGap(w[2], t[2]);
    if (gap < 20)
        return 0;
    var k = Math.min(1, (gap - 20) / 140); // 0 near a fit .. 1 at a clash (160°+ apart)
    var want = Math.min(0.30, (0.05 + 0.25 * Math.pow(k, 1.3)) * scale), most = 15 + 25 * k, c = steer(mean, tint);
    for (var a = want; a > 0; a -= 0.005) { // no more than `most` degrees of hue on the wallpaper's own mean
        var mix = [0, 1, 2].map(function (i) { return mean[i] * (1 - a) + c[i] * a; });
        if (hueGap(oklch(mix)[2], w[2]) <= most)
            return Math.round(a * 1000) / 1000;
    }
    return 0;
}
