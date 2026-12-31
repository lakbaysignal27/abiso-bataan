(() => {
  const $ = (id) => document.getElementById(id);
  const strings = {
    en: { subtitle:"PAGASA advisories and official local sources for Bataan", checked:"Last feed check", active:"Active PAGASA Advisories", refresh:"Refresh", refreshing:"Updating…", loading:"Checking the latest feed.", noAlerts:"No active Bataan notices matched in the latest check.", stale:"PAGASA feed is unavailable or outdated. Check official sources below.", count:(n)=>`${n} active notice${n===1?"":"s"} matched Bataan.`, warning:"No matching notice is not an all-clear. Follow PAGASA and your LGU during an emergency.", coverage:"Bataan LGU Coverage", coverageNote:"PAGASA CAP area names are matched against 12 city and municipal names. Polygon-only notices or other place names may not match. No barangay feeds are connected.", none:"No municipality-specific CAP match", province:"Province-level notice; district not specified", official:"Official Sources", pan:"Structured public alert list checked automatically", pagasa:"Official bulletins and warnings", pdrrmo:"Official provincial disaster office and hotline information", provinceSource:"Provincial Government public channels", sourceLimit:"Municipality links are a source directory. Their posts are not automatically monitored unless an authorized structured feed is listed.", weather:"Weather", weatherCopy:"For model forecasts at 12 Bataan LGU centers, open Panahon Bataan.", weatherWarning:"Model forecasts are not observed conditions, flood warnings, or travel clearance.", repo:"GitHub repository", report:"Report an Issue", credit:"Independent community project • Built for Bataan • Open source", independent:"Not an official emergency service. Follow PAGASA, PDRRMO, and LGU instructions.", checking:"CHECKING", live:"LIVE", staleLabel:"STALE", unknown:"UNKNOWN", open:"Open official LGU page", clearNo:"No municipality-specific notice found. This does not mean the area is clear." },
    tl: { subtitle:"Mga abiso ng PAGASA at opisyal na sanggunian para sa Bataan", checked:"Huling tingin sa feed", active:"Mga Aktibong Abiso ng PAGASA", refresh:"I-refresh", refreshing:"Ina-update…", loading:"Sinusuri ang pinakabagong feed.", noAlerts:"Walang aktibong abiso para sa Bataan na tumugma sa pinakahuling pagsusuri.", stale:"Hindi maabot o luma ang feed ng PAGASA. Tingnan ang mga opisyal na sanggunian sa ibaba.", count:(n)=>`${n} aktibong abiso ang tumugma sa Bataan.`, warning:"Ang kawalan ng tumugmang abiso ay hindi nangangahulugang ligtas. Sundin ang PAGASA at LGU sa oras ng emergency.", coverage:"Saklaw ng mga LGU sa Bataan", coverageNote:"Itinutugma ang mga pangalan sa PAGASA CAP sa 12 lungsod at bayan. Maaaring hindi tumugma ang abisong polygon lamang o ibang pangalan ng lugar. Walang konektadong feed para sa mga barangay.", none:"Walang abisong partikular sa munisipalidad na tumugma", province:"Abiso para sa lalawigan; hindi tinukoy ang distrito", official:"Opisyal na Sanggunian", pan:"Awtomatikong sinusuri ang pampublikong listahan ng alerto", pagasa:"Mga opisyal na bulletin at babala", pdrrmo:"Opisyal na tanggapan at hotline ng panlalawigang disaster office", provinceSource:"Mga pampublikong channel ng Pamahalaang Panlalawigan", sourceLimit:"Direktoryo lamang ang mga link ng munisipalidad. Hindi awtomatikong sinusubaybayan ang mga post maliban kung may awtorisadong structured feed.", weather:"Panahon", weatherCopy:"Para sa model forecast sa 12 sentro ng mga LGU sa Bataan, buksan ang Panahon Bataan.", weatherWarning:"Hindi aktuwal na obserbasyon, babala sa baha, o pahintulot bumiyahe ang mga model forecast.", repo:"GitHub repository", report:"Mag-ulat ng Isyu", credit:"Independenteng proyekto ng komunidad • Para sa Bataan • Open source", independent:"Hindi ito opisyal na emergency service. Sundin ang PAGASA, PDRRMO, at mga tagubilin ng LGU.", checking:"SINUSURI", live:"LIVE", staleLabel:"LUMA", unknown:"DI ALAM", open:"Buksan ang opisyal na pahina ng LGU", clearNo:"Walang abisong partikular sa munisipalidad na nakita. Hindi ito nangangahulugang ligtas ang lugar." }
  };
  const coverageFallback = [
    ["Abucay","https://bataan.gov.ph/abucay/"],["Bagac","https://bataan.gov.ph/bagac/"],["Balanga City","https://bataan.gov.ph/city-of-balanga/"],["Dinalupihan","https://bataan.gov.ph/dinalupihan/"],["Hermosa","https://bataan.gov.ph/hermosa/"],["Limay","https://bataan.gov.ph/limay/"],["Mariveles","https://bataan.gov.ph/mariveles/"],["Morong","https://bataan.gov.ph/morong/"],["Orani","https://bataan.gov.ph/orani/"],["Orion","https://bataan.gov.ph/orion/"],["Pilar","https://bataan.gov.ph/pilar/"],["Samal","https://bataan.gov.ph/samal/"]
  ].map(([name,url])=>({name,url}));
  let lang = localStorage.getItem("abiso-bataan-lang") === "tl" ? "tl" : "en";
  let snapshot = globalThis.ABISO_SNAPSHOT || {};
  let busy = false;
  const timeFormat = new Intl.DateTimeFormat("en-PH", { timeZone:"Asia/Manila", dateStyle:"medium", timeStyle:"medium" });
  const pht = (value) => Number.isFinite(Date.parse(value)) ? `${timeFormat.format(new Date(value))} PHT` : "—";
  const ageMinutes = (value) => Number.isFinite(Date.parse(value)) ? (Date.now()-Date.parse(value))/60000 : Infinity;
  const safeLink = (value) => { try { const u=new URL(value); return u.protocol === "https:" ? u.href : "#"; } catch { return "#"; } };
  function sourceHealthy() { return snapshot.source?.status === "ok" && ageMinutes(snapshot.source.lastSuccessAt) <= 90; }
  function setCopy() {
    const s = strings[lang];
    document.documentElement.lang = lang === "tl" ? "fil" : "en";
    const map = { subtitle:s.subtitle,"updated-label":s.checked,"advisory-heading":s.active,refresh:s.refresh,"warning-note":s.warning,"coverage-heading":s.coverage,"coverage-note":s.coverageNote,"panahon-desc":s.pan,"pagasa-desc":s.pagasa,"pdrrmo-desc":s.pdrrmo,"province-desc":s.provinceSource,"source-limit":s.sourceLimit,"weather-heading":s.weather,"weather-link-copy":s.weatherCopy,"weather-warning":s.weatherWarning,"repo-link":s.repo,report:s.report,credit:s.credit,independent:s.independent };
    for (const [id,text] of Object.entries(map)) if ($(id)) $(id).textContent=text;
    document.querySelectorAll("[data-lang]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===(lang==="tl"?"tl":"en"))));
    render();
  }
  function alertLevel(alert) {
    const sev=String(alert.severity||"").toLowerCase();
    return /extreme|severe/.test(sev) ? "severe" : "alert";
  }
  function render() {
    const s = strings[lang], healthy = sourceHealthy(), alerts = Array.isArray(snapshot.alerts)?snapshot.alerts:[];
    $("updated-time").textContent = pht(snapshot.source?.lastSuccessAt);
    const live=$("live"); live.className=`live ${healthy?"ok":""}`; live.lastElementChild.textContent=healthy?s.live:(snapshot.source?.status==="error"?s.staleLabel:s.unknown);
    const status=$("alert-status"); status.className=`status ${healthy?(alerts.length?(alerts.some(a=>alertLevel(a)==="severe")?"status-severe":"status-alert"):"status-unknown"):"status-unknown"}`;
    status.textContent = !healthy ? s.stale : alerts.length ? s.count(alerts.length) : s.noAlerts;
    const list=$("alert-list"); list.replaceChildren();
    alerts.forEach(alert=>{
      const item=document.createElement("details"); item.className="advisory-item";
      const summary=document.createElement("summary"); summary.textContent=alert.title || "PAGASA advisory"; item.append(summary);
      const meta=document.createElement("p"); meta.textContent=`${alert.area || "Bataan"} · Issued ${pht(alert.sent)} · Expires ${pht(alert.expires)}`; item.append(meta);
      if(alert.description){const desc=document.createElement("p");desc.textContent=alert.description;item.append(desc);}
      const link=document.createElement("a");link.href=safeLink(alert.url);link.target="_blank";link.rel="noopener noreferrer";link.textContent="PAGASA source";item.append(link);list.append(item);
    });
    const lgu=$("lgu-list"); lgu.replaceChildren();
    for(const place of (Array.isArray(snapshot.coverage)&&snapshot.coverage.length?snapshot.coverage:coverageFallback)){
      const matching=alerts.filter(a=>(a.municipalities||[]).some(n=>n.toLowerCase()===place.name.toLowerCase() || (place.name==="Balanga City"&&n.toLowerCase()==="balanga")));
      const province=alerts.some(a=>a.provinceLevel);
      const card=document.createElement("article");card.className="lgu";
      const copy=document.createElement("div");
      const name=document.createElement("div");name.className="lgu-name";name.textContent=place.name;copy.append(name);
      const state=document.createElement("span");state.className="lgu-state";
      if(!healthy) state.textContent=`${s.unknown} · ${s.stale}`;
      else if(matching.length) state.textContent=`${matching.length} ${lang==="tl"?"tumutugmang abiso":"matching notice"}${matching.length===1?"":"s"}`;
      else if(province) state.textContent=s.province;
      else state.textContent=s.none;
      copy.append(state);const link=document.createElement("a");link.href=safeLink(place.url);link.target="_blank";link.rel="noopener noreferrer";link.title=s.open;link.setAttribute("aria-label",`${s.open}: ${place.name}`);link.textContent="Official ↗";
      card.append(copy,link);lgu.append(card);
    }
  }
  async function refresh() {
    if(busy) return; busy=true; const button=$("refresh"); button.textContent=strings[lang].refreshing; button.disabled=true;
    try {
      const response=await fetch(`data/snapshot.json?t=${Date.now()}`,{cache:"no-store",headers:{accept:"application/json"}});
      if(!response.ok) throw new Error(`Snapshot fetch failed (${response.status})`);
      const next=await response.json(); if(next&&next.source&&Array.isArray(next.alerts)) { snapshot=next; globalThis.ABISO_SNAPSHOT=next; render(); }
    } catch { /* Keep the last rendered snapshot and retry on the next poll. */ }
    finally { busy=false; button.disabled=false; button.textContent=strings[lang].refresh; }
  }
  function tick() { $("clock").textContent=`${timeFormat.format(new Date())} PHT`; }
  $("refresh").addEventListener("click",refresh);
  document.querySelectorAll("[data-lang]").forEach(b=>b.addEventListener("click",()=>{lang=b.dataset.lang;localStorage.setItem("abiso-bataan-lang",lang);setCopy();}));
  $("theme-toggle").addEventListener("click",()=>{const next=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=next;$("theme-toggle").textContent=next==="dark"?"Light":"Dark";$("theme-toggle").setAttribute("aria-label",next==="dark"?"Switch to light theme":"Switch to dark theme");localStorage.setItem("abiso-bataan-theme",next);});
  const savedTheme=localStorage.getItem("abiso-bataan-theme");if(savedTheme==="light"){document.documentElement.dataset.theme="light";$("theme-toggle").textContent="Dark";$("theme-toggle").setAttribute("aria-label","Switch to dark theme");}
  const repo=globalThis.ABISO_CONFIG?.repositoryUrl;if(repo){$("repo-link").href=repo;$("report").addEventListener("click",()=>{const d=$("report-dialog");d.showModal();});$("report-form").addEventListener("submit",e=>{e.preventDefault();const body=encodeURIComponent($("report-text").value+"\n\nPlease do not include personal information.");location.href=`${repo}/issues/new?title=Abiso%20Bataan%20report&body=${body}`;});} else {$("report").disabled=true;$("report").title="Repository link unavailable";}
  $("close-report").addEventListener("click",()=>$("report-dialog").close());
  tick();setInterval(tick,1000);setCopy();refresh();setInterval(()=>{if(!document.hidden)refresh();},60000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();});window.addEventListener("online",refresh);
})();
