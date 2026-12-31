import test from "node:test";
import assert from "node:assert/strict";
import { parsePanahon } from "../scripts/panahon.mjs";

const now = Date.parse("2026-12-29T04:00:00Z");
const notice = (overrides={}) => ({ identifier:"cap-1", event:"Rainfall", headline:"Heavy rainfall advisory", message:"Bataan", issued_date:"2026-12-29 11:00:00", valid_date:"2026-12-29 14:00:00", provinces:[], ...overrides });
const payload = (...alert_data) => ({ success:true, data:{alert_data} });

test("matches structured municipality locations in Bataan", () => {
  const got=parsePanahon(payload(notice({provinces:[{province:"Bataan",municipality:"Bagac"}]})),now);
  assert.equal(got.length,1); assert.deepEqual(got[0].municipalities,["Bagac"]); assert.equal(got[0].provinceLevel,false);
});
test("keeps province-wide notices distinct from municipality matches", () => {
  const got=parsePanahon(payload(notice({provinces:[{province:"Bataan",municipality:""}]})),now);
  assert.equal(got.length,1); assert.equal(got[0].provinceLevel,true); assert.deepEqual(got[0].municipalities,[]);
});
test("ignores expired notices and unrelated provinces", () => {
  const expired=notice({valid_date:"2026-12-29 11:59:59",provinces:[{province:"Bataan",municipality:"Bagac"}]});
  const unrelated=notice({provinces:[{province:"Bulacan",municipality:"Malolos"}]});
  assert.deepEqual(parsePanahon(payload(expired,unrelated),now),[]);
});
test("accepts only a valid PANaHON response envelope", () => {
  assert.throws(()=>parsePanahon({success:false,data:{alert_data:[]}},now),/Invalid PANaHON/);
});
