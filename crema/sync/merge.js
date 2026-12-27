// crema sync: merge two state docs. Pure ES5-level JS so the phone can run it in its JS sandbox
// and the laptop in node. A doc is
//   { fields:   { key: { v: <any JSON>, t: <ms since epoch>, d: "<device id>" } },
//     counters: { key: { "<device id>": { n: <its share>, s: <its write count> } } } }
// Fields: the newer write wins; equal times go to the larger device id, so every device agrees.
// Counters: each device writes only its own share (which may go down, e.g. beans spent), raising s each
// time; the copy with the larger s wins. The value is the sum of all shares (see total()).
// Map counters (v2): the share is { n: { key: number }, s }, one counter for a whole map of counts (owned skins,
// stats); the value of a key is the sum of the shares' n[key] (see sums()). Same merge rule, so one entry per map.
// Joined fields (v2): both copies are kept, whichever is newer (see join()):
//   FIRST  a map of dates: per key the earlier one
//   MOST   a map of high marks (club.json:stats.max): per key the larger one
//   ALL    a list that only grows (things bought, skins worn): every entry of both, sorted
// Paid once (ONCE): a map counter of payments, "what:beans" -> how many devices paid it; one paid on several devices
// while apart is paid back from the beans by a share no device owns ("once:<key>"), worked out the same on every device
var ONCE = { "club.json:heartsPaid": "wardrobe.json:beans" };
var FIRST = /:(gotOn|found)$/, MOST = /\.max$/, ALL = /:(worn|accs|furniture|themes|told|perks|decorOwned|photos)$/;

function newer(x, y) { return y.t > x.t || (y.t === x.t && y.d > x.d); }

function joined(id) { return FIRST.test(id) || MOST.test(id) || ALL.test(id); }

function join(id, x, y) {
  var w = newer(x, y) ? y : x, v = {}, k;
  if (ALL.test(id)) {
    x.v.concat(y.v).forEach(function (e) { v[typeof e === "string" ? e : JSON.stringify(e)] = e; }); // photos are objects
    return { v: Object.keys(v).sort().map(function (k) { return v[k]; }), t: w.t, d: w.d };
  }
  for (k in x.v) v[k] = x.v[k];
  for (k in y.v) if (!(k in v) || (MOST.test(id) ? y.v[k] > v[k] : y.v[k] < v[k])) v[k] = y.v[k];
  return { v: v, t: w.t, d: w.d };
}

function merge(a, b) {
  var out = { fields: {}, counters: {} };
  var fa = (a && a.fields) || {}, fb = (b && b.fields) || {};
  var k;
  for (k in fa) out.fields[k] = fa[k];
  for (k in fb) {
    var x = out.fields[k], y = fb[k];
    if (!x) out.fields[k] = y;
    else if (joined(k)) out.fields[k] = join(k, x, y);
    else if (newer(x, y)) out.fields[k] = y;
  }
  var ca = (a && a.counters) || {}, cb = (b && b.counters) || {};
  var keys = {};
  for (k in ca) keys[k] = 1;
  for (k in cb) keys[k] = 1;
  for (k in keys) {
    var m = {}, da = ca[k] || {}, db = cb[k] || {}, dev;
    for (dev in da) m[dev] = da[dev];
    // equal s but different n (the same migration made twice from different copies): the same pick on both sides
    for (dev in db) if (!(dev in m) || db[dev].s > m[dev].s || (db[dev].s === m[dev].s && JSON.stringify(db[dev].n) > JSON.stringify(m[dev].n))) m[dev] = db[dev];
    out.counters[k] = m;
  }
  for (k in ONCE) {
    var paid = sums(out, k), key;
    for (key in paid) if (paid[key] > 1) {
      var to = out.counters[ONCE[k]] = out.counters[ONCE[k]] || {};
      to["once:" + key] = { n: -(paid[key] - 1) * (+key.split(":").pop() || 0), s: paid[key] };
    }
  }
  return out;
}

function setField(doc, key, value, device, now) {
  doc.fields[key] = { v: value, t: now, d: device };
  return doc;
}

function bump(doc, key, device, by) {
  var c = doc.counters[key] || (doc.counters[key] = {});
  var e = c[device] || { n: 0, s: 0 };
  c[device] = { n: e.n + (by === undefined ? 1 : by), s: e.s + 1 };
  return doc;
}

// make the counter read `value` by changing only this device's share
function setTotal(doc, key, device, value) {
  var delta = value - total(doc, key);
  return delta === 0 ? doc : bump(doc, key, device, delta);
}

function total(doc, key) {
  var c = doc.counters[key] || {}, s = 0;
  for (var dev in c) s += c[dev].n;
  return s;
}

// map counters: add `by` ({ key: number }) to this device's share, one write
function bumpMap(doc, id, device, by) {
  var c = doc.counters[id] || (doc.counters[id] = {}), e = c[device] || { n: {}, s: 0 }, n = {}, k, any = false;
  for (k in e.n) n[k] = e.n[k];
  for (k in by) { n[k] = (n[k] || 0) + by[k]; any = true; }
  if (any) c[device] = { n: n, s: e.s + 1 };
  return doc;
}

// every key's sum over the devices, as stored (may be 0 or below when keys were sold on two devices at once)
function sums(doc, id) {
  var c = doc.counters[id] || {}, out = {}, dev, k;
  for (dev in c) for (k in c[dev].n) out[k] = (out[k] || 0) + c[dev].n[k];
  return out;
}

// what a file should hold: the sums above 0 (a zero or negative count means the thing is gone), and the map's
// high marks (the field <id>.max), which don't add up
function totals(doc, id) {
  var all = sums(doc, id), max = doc.fields[id + ".max"], out = {}, k;
  for (k in all) if (all[k] > 0) out[k] = all[k];
  if (max) for (k in max.v) out[k] = max.v[k];
  return out;
}

if (typeof module !== "undefined") module.exports = { merge: merge, setField: setField, bump: bump, setTotal: setTotal, total: total, joined: joined, join: join, bumpMap: bumpMap, sums: sums, totals: totals };
