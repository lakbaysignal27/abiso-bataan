export const PANAHON_URL = "https://panahon.gov.ph/api/v1/cap-alerts";
const municipalities = ["Abucay","Bagac","Balanga City","Dinalupihan","Hermosa","Limay","Mariveles","Morong","Orani","Orion","Pilar","Samal"];
const clean = value => String(value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
function time(value) {
  if (typeof value !== "string") return NaN;
  const s = value.trim();
  if (/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(s)) return Date.parse(s.replace(" ", "T") + "+08:00");
  return Date.parse(s);
}
const normalized = value => clean(value).toLocaleLowerCase("en").replace(/[^a-z]+/g," ").trim();
const matchesName = (text, name) => {
  const haystack = ` ${normalized(text)} `;
  const needle = ` ${normalized(name)} `;
  return haystack.includes(needle) || (name === "Balanga City" && haystack.includes(" balanga "));
};
export function parsePanahon(raw, now = Date.now()) {
  if (raw?.success !== true || !Array.isArray(raw?.data?.alert_data)) throw new Error("Invalid PANaHON alert list");
  const alerts = [];
  for (const item of raw.data.alert_data) {
    if (!item || item.event === "NOTE") continue;
    const places = Array.isArray(item.provinces) ? item.provinces : [];
    const inBataan = places.filter(p => /^Bataan$/i.test(clean(p?.province)) || municipalities.some(n => matchesName(clean(p?.municipality), n)));
    const text = clean(`${item.headline || ""} ${item.message || ""}`);
    const fallbackBataan = !places.length && /\bBataan\b/i.test(text);
    if (!inBataan.length && !fallbackBataan) continue;
    const sentMs = time(item.issued_date), endMs = time(item.valid_date);
    if (!item.identifier || !Number.isFinite(sentMs) || !Number.isFinite(endMs) || typeof item.headline !== "string") throw new Error("Incomplete PANaHON alert record");
    if (sentMs > now + 300000 || endMs <= now) continue;
    const named = [...new Set(inBataan.map(p => clean(p?.municipality)).filter(n => municipalities.some(m => matchesName(n, m))).map(n => municipalities.find(m => matchesName(n, m))))];
    alerts.push({ id: `panahon:${String(item.identifier)}`, title: clean(item.headline).slice(0, 180), sent: new Date(sentMs).toISOString(), expires: new Date(endMs).toISOString(), municipalities: named, provinceLevel: inBataan.some(p => /^Bataan$/i.test(clean(p?.province)) && !clean(p?.municipality)) || (fallbackBataan && !named.length), area: inBataan.map(p => [clean(p?.municipality), clean(p?.province)].filter(Boolean).join(", ")).filter(Boolean).join("; ") || "Bataan (text match)", severity: clean(item.severity || "Unknown"), description: clean(item.message).slice(0, 1200), url: "https://panahon.gov.ph/" });
  }
  return alerts.sort((a,b) => Date.parse(b.sent)-Date.parse(a.sent));
}
