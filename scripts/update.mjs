import { readFile, writeFile } from "node:fs/promises";
import { PANAHON_URL, parsePanahon } from "./panahon.mjs";
const file = new URL("../data/snapshot.json", import.meta.url);
let previous;
try { previous = JSON.parse(await readFile(file, "utf8")); } catch { previous = {}; }
const checkedAt = new Date().toISOString();
let snapshot = { ...previous, generatedAt: checkedAt, source: { name:"PAGASA PANaHON", url:PANAHON_URL, status:"error", checkedAt, lastSuccessAt:previous.source?.lastSuccessAt || null, message:"The latest check did not complete. Previous notices are retained and may be outdated." }, alerts:Array.isArray(previous.alerts)?previous.alerts:[], coverage:previous.coverage || [] };
try {
  let raw;
  if (process.argv[2]) raw = JSON.parse(await readFile(process.argv[2], "utf8"));
  else {
    const response = await fetch(PANAHON_URL, { headers:{accept:"application/json","user-agent":"Abiso-Bataan/1.0 (public civic tracker)"}, signal:AbortSignal.timeout(25000) });
    if (!response.ok) throw new Error("PAGASA PANaHON returned HTTP " + response.status);
    raw = await response.json();
  }
  const alerts = parsePanahon(raw);
  snapshot = { ...snapshot, source:{...snapshot.source,status:"ok",lastSuccessAt:checkedAt,message:"Structured public alert list checked."}, alerts };
  console.log("PAGASA PANaHON check succeeded; " + alerts.length + " active Bataan notice(s).");
} catch (error) {
  snapshot.source.message = String(error?.message || error).slice(0,300);
  console.error("PAGASA check failed; keeping previous snapshot: " + snapshot.source.message);
}
await writeFile(file, JSON.stringify(snapshot,null,2)+"\n");
if (snapshot.source.status !== "ok") process.exitCode = 1;
