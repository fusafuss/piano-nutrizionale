// Ricerca web (Google tramite Serper.dev) dei valori nutrizionali per 100 g.
// La chiave sta nella variabile d'ambiente SERPER_API_KEY su Vercel, mai nel codice.
function num(s) { return Number(String(s).replace(",", ".")); }
function grab(text, re) { var m = text.match(re); return m ? num(m[1]) : NaN; }

function first(t, list) {
  for (var i = 0; i < list.length; i++) {
    var m = t.match(list[i]);
    if (m) { var v = num(m[1]); if (!isNaN(v)) return v; }
  }
  return NaN;
}
var N = "(\\d{1,3}(?:[.,]\\d+)?)";
function macro(t, word) {
  return first(t, [
    new RegExp(N + "\\s*g\\s+di\\s+" + word, "i"),
    new RegExp(word + "\\w*\\s*\\(g\\)[,:\\s]*" + N, "i"),
    new RegExp(word + "\\w*[^\\d%]{0,14}" + N + "\\s*g\\b", "i")
  ]);
}
function parseText(text) {
  var t = text.replace(/\s+/g, " ");
  var k = NaN, m, re = /(\d{1,4}(?:[.,]\d+)?)\s*(?:kcal|calorie)\b/gi;
  while ((m = re.exec(t))) { var v = num(m[1]); if (v >= 5) { k = v; break; } }
  if (isNaN(k)) k = first(t, [/calorie[^\d]{0,14}(\d{1,4}(?:[.,]\d+)?)/i]);
  var p = macro(t, "prote"), c = macro(t, "carboidrat"), f = macro(t, "(?:grassi|lipidi)");
  var pc = t.match(/(\d+(?:[.,]\d+)?)\s*%\s*carboidrati,\s*(\d+(?:[.,]\d+)?)\s*%\s*proteine,\s*(\d+(?:[.,]\d+)?)\s*%\s*grassi/i);
  if (pc && !isNaN(k) && (isNaN(p) || isNaN(c) || isNaN(f))) {
    c = Math.round(k * num(pc[1]) / 4) / 100; p = Math.round(k * num(pc[2]) / 4) / 100; f = Math.round(k * num(pc[3]) / 9) / 100;
  }
  var per = /100\s?(?:g|gr|grammi)\b/i.test(t), porz = /porzion|fetta|cucchiai|bicchier|\bpezzo|\bscatol|\btazza|serving/i.test(t);
  return { k: k, p: p, c: c, f: f, per100: per || !porz };
}

function plausible(v) {
  if ([v.k, v.p, v.c, v.f].some(isNaN)) return false;
  if (v.k < 0 || v.k > 950 || v.p + v.c + v.f > 105) return false;
  var calc = 4 * v.p + 4 * v.c + 9 * v.f;
  if (calc < 5 && v.k < 15) return true;
  return v.k >= calc * 0.6 && v.k <= calc * 1.5 + 15;
}

module.exports = async function (req, res) {
  var q = String((req.query && req.query.q) || "").trim().slice(0, 60);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (q.length < 2) return res.status(400).json({ error: "query" });
  var key = process.env.SERPER_API_KEY;
  if (!key) return res.status(503).json({ error: "no_key" });
  try {
    var r = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: { "X-API-KEY": key, "Content-Type": "application/json" },
      body: JSON.stringify({ q: q + " valori nutrizionali per 100 g calorie proteine carboidrati grassi", gl: "it", hl: "it", num: 10 })
    });
    if (!r.ok) return res.status(502).json({ error: "search_" + r.status });
    var js = await r.json();
    var rows = [];
    if (js.answerBox) rows.push({ text: [js.answerBox.title, js.answerBox.snippet, js.answerBox.answer].join(" "), host: "Google" });
    (js.organic || []).forEach(function (o) {
      var host = "";
      try { host = new URL(o.link).hostname.replace(/^www\./, ""); } catch (e) {}
      rows.push({ text: [o.title, o.snippet].join(" "), host: host });
    });
    var items = [], seen = {};
    rows.forEach(function (row) {
      var v = parseText(row.text);
      if (!v.per100 || !plausible(v)) return;
      var key2 = [v.k, v.p, v.c, v.f].join("|");
      if (seen[key2]) return;
      seen[key2] = 1;
      var st = /\bcrud[oa]\b/i.test(row.text) ? " crudo" : /\b(?:cott[oa]|bollit[oa]|lessat[oa])\b/i.test(row.text) ? " cotto" : "";
      items.push({ n: (q + st + (row.host ? " (" + row.host + ")" : "")).slice(0, 80), k: v.k, p: v.p, c: v.c, f: v.f, tag: "Web" });
    });
    if (items.length) res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    return res.status(200).json({ items: items.slice(0, 6) });
  } catch (e) {
    return res.status(502).json({ error: "fetch" });
  }
};
module.exports.parseText = parseText;
module.exports.plausible = plausible;
