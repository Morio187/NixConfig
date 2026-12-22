// crema sync: merge two state docs. Pure ES5-level JS so the phone can run it in its JS sandbox
// and the laptop in node. A doc is
//   { fields:   { key: { v: <any JSON>, t: <ms since epoch>, d: "<device id>" } },
//     counters: { key: { "<device id>": { n: <its share>, s: <its write count> } } } }
// Fields: the newer write wins; equal times go to the larger device id, so every device agrees.
// Counters: each device writes only its own share (which may go down, e.g. beans spent), raising s each
// time; the copy with the larger s wins. The value is the sum of all shares (see total()).

function merge(a, b) {
  var out = { fields: {}, counters: {} };
  var fa = (a && a.fields) || {}, fb = (b && b.fields) || {};
  var k;
  for (k in fa) out.fields[k] = fa[k];
  for (k in fb) {
    var x = out.fields[k], y = fb[k];
    if (!x || y.t > x.t || (y.t === x.t && y.d > x.d)) out.fields[k] = y;
  }
  var ca = (a && a.counters) || {}, cb = (b && b.counters) || {};
  var keys = {};
  for (k in ca) keys[k] = 1;
  for (k in cb) keys[k] = 1;
  for (k in keys) {
    var m = {}, da = ca[k] || {}, db = cb[k] || {}, dev;
    for (dev in da) m[dev] = da[dev];
    for (dev in db) if (!(dev in m) || db[dev].s > m[dev].s) m[dev] = db[dev];
    out.counters[k] = m;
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

if (typeof module !== "undefined") module.exports = { merge: merge, setField: setField, bump: bump, setTotal: setTotal, total: total };
