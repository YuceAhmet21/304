// Yazboz • 101 Okey (Tekli + Eşli) — Stabil
// Tekli: 4 sütun (oyuncu)
// Eşli: 2 sütun (takım)
// Ortak:
// - Hücre → bottom sheet
// - Kaydet → otomatik sıradaki sütuna geçer
// - CEZA/KAFA sayaçlı: her basış +1 (geri alma yok)
// - Elden Biter: bitiren -101, diğerleri +400
// - SİLER/OKEY/ELDEN/ÇİFT: el bitirir, bitiren taş yazamaz
// - Elden Okey: diğerleri +800
// - ÇİFT: sadece TAŞ ×2 (ceza/kafa/400/800 çarpılmaz)
// - Toplam: en düşük yeşil, en yüksek kırmızı
// - Geri Al: mevcut elde giriş varsa sıfırlar; yoksa son eli siler

const FINISH_SCORE = -101;
const FINISH_TYPES = ["SILER","CIFT_SILER","AUTO_800","AUTO_ELOKEY"];

const NAME_POOL = ["Ahmet","Halitcan","Kübra","Zekos","Mert","Elif","Can","Ece","Burak","Ayşe","Emre","Derya","Kerem","Selin"];
function pickRandomUnique(arr, n){
  const a = [...arr];
  for(let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a.slice(0,n);
}


let mode = "tekli"; // "tekli" | "esli"

const playersTekli = [
  { id: 1, name: "Ahmet" },
  { id: 2, name: "Halitcan" },
  { id: 3, name: "Kübra" },
  { id: 4, name: "Zekos" },
];

const teamsEsli = [
  { id: 1, name: "Takım 1" },
  { id: 2, name: "Takım 2" },
];

let hands = [];        // completed hands
let currentHand = null;
let currentColIndex = 0;
let nameEditIndex = null;

const el = (id)=>document.getElementById(id);

document.addEventListener("DOMContentLoaded", init);

function cols(){
  return mode === "esli" ? teamsEsli : playersTekli;
}

function init(){
  // navigation
  el("btnGo101").addEventListener("click", ()=>{
    el("homeMain").classList.add("hidden");
    el("modeScreen").classList.remove("hidden");
  });

  el("btnGoOkey").addEventListener("click", ()=>{
    el("homeMain").classList.add("hidden");
    el("okeyModeScreen").classList.remove("hidden");
  });
  el("btnBackHome").addEventListener("click", ()=>{
    el("modeScreen").classList.add("hidden");
    el("homeMain").classList.remove("hidden");
  });

  el("btnBackOkeyHome").addEventListener("click", ()=>{
    el("okeyModeScreen").classList.add("hidden");
    el("homeMain").classList.remove("hidden");
  });

  el("btnTekli").addEventListener("click", ()=> startMode("tekli"));
  el("btnEsli").addEventListener("click", ()=> startMode("esli"));

  // Okey (Step-1 placeholder)
    el("btnOkeyEsli").addEventListener("click", ()=> alert("Okey Eşli motoru daha sonra eklenecek."));

  el("btnMenu").addEventListener("click", ()=>{
    closeEntrySheet();
    closeNameSheet();
    // go back to mode selection
    el("gameScreen").classList.add("hidden");
    el("modeScreen").classList.remove("hidden");
  });

  el("btnUndo").addEventListener("click", undo);

  // Entry sheet events
  el("sheetBackdrop").addEventListener("click", closeEntrySheet);
  el("btnCloseSheet").addEventListener("click", closeEntrySheet);

  el("btnCeza").addEventListener("click", ()=>incFlag("cezaCount"));
  el("btnKafa").addEventListener("click", ()=>incFlag("kafaCount"));
  });

  el("btnClear").addEventListener("click", clearCell);
  el("btnSiler").addEventListener("click", ()=>pressSiler("SILER"));
  el("btnCiftSiler").addEventListener("click", ()=>pressSiler("CIFT_SILER"));
  el("btn202").addEventListener("click", press202);
  el("btn800").addEventListener("click", press800);
  el("btnElOkey").addEventListener("click", pressElOkey);
  el("btnSaveInline").addEventListener("click", saveAndAdvance);
  // legacy hidden save
  el("btnSave")?.addEventListener("click", saveAndAdvance);

  el("stoneInput").addEventListener("keydown", (e)=>{
    if(e.key==="Enter"){
      e.preventDefault();
      saveAndAdvance();
    }
  });

  // Name sheet events
  el("nameBackdrop").addEventListener("click", closeNameSheet);
  el("btnCloseName").addEventListener("click", closeNameSheet);
  el("btnCancelName").addEventListener("click", closeNameSheet);
  el("btnSaveName").addEventListener("click", saveName);
  el("nameInput").addEventListener("keydown", (e)=>{
    if(e.key==="Enter"){
      e.preventDefault();
      saveName();
    }
  });

  // init default (but stay on homeMain)
  resetAll();
}

function startMode(newMode){
  mode = newMode;
  // Rastgele isimler (101 Tekli)
  if(mode==="tekli"){
    const picks = pickRandomUnique(NAME_POOL, 4);
    for(let i=0;i<playersTekli.length;i++) playersTekli[i].name = picks[i];
  }
  document.body.classList.toggle("mode-esli", mode==="esli");
  document.body.classList.toggle("mode-tekli", mode==="tekli");
  el("modeBadge").textContent = (mode==="esli" ? "Eşli" : "Tekli");

  resetAll();
  buildHeader();
  refreshTable();

  // show game
  el("modeScreen").classList.add("hidden");
  el("gameScreen").classList.remove("hidden");

  // open first column sheet immediately for keyboard
  openEntrySheet(0);
}

function resetAll(){
  hands = [];
  resetToNewHand();
}

function buildHeader(){
  const nameRow = el("nameRow");
  nameRow.innerHTML = "";
  cols().forEach((p, idx)=>{
    const th = document.createElement("th");
    th.textContent = p.name;
    th.title = "İsmi değiştir";
    th.addEventListener("click", ()=> openNameSheet(idx));
    nameRow.appendChild(th);
  });

  const totalRow = el("totalRow");
  totalRow.innerHTML = "";
  cols().forEach(()=>{
    const td = document.createElement("td");
    td.textContent = "0";
    totalRow.appendChild(td);
  });
}

function openNameSheet(idx){
  nameEditIndex = idx;
  el("nameSub").textContent = `Mevcut: ${cols()[idx].name}`;
  el("nameInput").value = cols()[idx].name;

  el("nameBackdrop").classList.remove("hidden");
  el("nameSheet").classList.remove("hidden");
  setTimeout(()=>el("nameInput").focus(),0);
}

function closeNameSheet(){
  el("nameBackdrop").classList.add("hidden");
  el("nameSheet").classList.add("hidden");
  nameEditIndex = null;
}

function saveName(){
  if(nameEditIndex===null) return;
  const raw = (el("nameInput").value||"").trim();
  if(!raw) return;
  const newName = raw.slice(0,12);

  // duplicates (case-insensitive)
  const lower = newName.toLocaleLowerCase("tr-TR");
  const arr = cols();
  const dup = arr.some((p,i)=> i!==nameEditIndex && p.name.toLocaleLowerCase("tr-TR")===lower);
  if(dup) return;

  arr[nameEditIndex].name = capitalizeTr(newName);
  buildHeader();
  refreshTable();
  closeNameSheet();
}

function capitalizeTr(s){
  if(!s) return s;
  return s[0].toLocaleUpperCase("tr-TR") + s.slice(1);
}

/* ---------- Hand model ---------- */
function resetToNewHand(){
  currentHand = {
    entries: cols().map(()=>({ stone:null, cezaCount:0, kafaCount:0, noOpen202:false, locked:false })),
    finisherIndex: null,
    finisherType: null, // "SILER" | "CIFT_SILER" | "AUTO_800" | "AUTO_ELOKEY"
  };
  currentColIndex = 0;
  updateRoundNo();
}

function updateRoundNo(){
  el("roundNo").textContent = String(hands.length + 1);
}

function handHasProgress(hand){
  if(!hand) return false;
  if(hand.finisherIndex!==null || hand.finisherType) return true;
  return hand.entries.some(e =>
    (e.noOpen202===true) ||
    (e.locked===true) ||
    (e.cezaCount||0)>0 ||
    (e.kafaCount||0)>0 ||
    typeof e.stone==="number"
  );
}

function sanitizeHand(hand){
  return {
    entries: hand.entries.map(e=>({
      stone: (typeof e.stone==="number"? e.stone : null),
      cezaCount: (e.cezaCount||0),
      kafaCount: (e.kafaCount||0),
      noOpen202: !!e.noOpen202,
      locked: !!e.locked,
    })),
    finisherIndex: hand.finisherIndex,
    finisherType: hand.finisherType,
  };
}

/* ---------- Rendering ---------- */
function refreshTable(){
  const tbody = el("handsBody");
  tbody.innerHTML = "";
  const allHands = [...hands, currentHand];

  allHands.forEach((hand, hIdx)=>{
    const tr = document.createElement("tr");
    cols().forEach((_, ci)=>{
      const td = document.createElement("td");
      const disp = displayCell(hand, ci);
      td.textContent = disp.text;
      if(disp.muted) td.classList.add("cell-muted");
      if(disp.locked) td.classList.add("cell-locked");

      const isCurrent = (hIdx===allHands.length-1);
      if(isCurrent){
        td.addEventListener("click", ()=>openEntrySheet(ci));
      }
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  const totals = computeTotals(allHands, {includePartial:true});
  paintTotals(totals);
}

function displayCell(hand, ci){
  const e = hand.entries[ci];
  const isFinisher = (hand.finisherIndex===ci && !!hand.finisherType);

  const flags = [];
  if((e.cezaCount||0)>0) flags.push("C"+(e.cezaCount||0));
  if((e.kafaCount||0)>0) flags.push("K"+(e.kafaCount||0));

  let text = "—";
  let muted = true;
  let locked = !!e.locked;

  if(e.noOpen202){
    text = "202";
    muted = false;
    locked = true;
  }else if(isFinisher){
    text = String(FINISH_SCORE); // -101
    muted = false;
    locked = true;
    if(hand.finisherType==="CIFT_SILER" && hand.finisherIndex!==null && ci!==hand.finisherIndex){
    if(typeof e.stone==="number") flags.push("x2");
  }

  if(flags.length) text += ` (${flags.join("")})`;
  return {text, muted, locked};
}

function paintTotals(totals){
  const trow = el("totalRow");
  const tds = [...trow.children];
  tds.forEach((td,i)=>{
    td.classList.remove("leader","trailer");
    td.textContent = String(totals[i]);
  });
  const min = Math.min(...totals);
  const max = Math.max(...totals);
  tds.forEach((td,i)=>{
    if(totals[i]===min) td.classList.add("leader");
    if(totals[i]===max) td.classList.add("trailer");
  });
}

/* ---------- Entry Sheet ---------- */
function openEntrySheet(ci){
  currentColIndex = ci;

  el("sheetPlayerName").textContent = cols()[ci].name;
  el("sheetSub").textContent = `El ${hands.length + 1} • ${ci + 1}/${cols().length}`;

  const entry = currentHand.entries[ci];

  // counts
  const xC = entry.cezaCount||0;
  const xK = entry.kafaCount||0;
  if(el("xCeza")) el("xCeza").textContent = "x"+xC;
  if(el("xKafa")) el("xKafa").textContent = "x"+xK;

  // lock logic
  const isFinisher = (currentHand.finisherIndex===ci && !!currentHand.finisherType);
  const locked = !!entry.locked || !!entry.noOpen202 || isFinisher ||
    (currentHand.finisherType==="AUTO_800") || (currentHand.finisherType==="AUTO_ELOKEY");

  el("stoneInput").disabled = locked;
  el("stoneInput").value = (!locked && typeof entry.stone==="number") ? String(entry.stone) : "";

  el("stoneLockNote").textContent = locked ? "Bu elde taş girişi kilitli." : "";

  el("sheetBackdrop").classList.remove("hidden");
  el("entrySheet").classList.remove("hidden");

  if(!locked){
    setTimeout(()=>{ try{ el("stoneInput").focus(); }catch(e){} }, 0);
  }
}

function closeEntrySheet()function closeEntrySheet(){
  el("sheetBackdrop").classList.add("hidden");
  el("entrySheet").classList.add("hidden");
}

function incFlag(which){
  const entry = currentHand.entries[currentColIndex];
  entry[which] = (entry[which]||0)+1;
  refreshTable();
  openEntrySheet(currentColIndex);
}

function pressSiler(kind){
  // kind: "SILER" | "CIFT_SILER"
  currentHand.finisherIndex = currentColIndex;
  currentHand.finisherType = kind;

  const e = currentHand.entries[currentColIndex];
  e.locked = true;
  e.stone = null; // no stone for finisher
  refreshTable();
  openEntrySheet(currentColIndex);
}

function press202(){
  const e = currentHand.entries[currentColIndex];
  e.noOpen202 = true;
  e.locked = true;
  e.stone = null;
  refreshTable();
  advanceCol();
}

function closeHandAuto(kind){
  // kind: "AUTO_800" | "AUTO_ELOKEY"
  currentHand.finisherIndex = currentColIndex;
  currentHand.finisherType = kind;

  const n = cols().length;
  const finIdx = currentColIndex;

  // lock finisher
  const fin = currentHand.entries[finIdx];
  fin.locked = true;
  fin.stone = null;

  if(mode==="tekli"){
    const autoVal = (kind==="AUTO_800") ? 400 : 800;
    for(let i=0;i<n;i++){
      if(i===finIdx) continue;
      const e = currentHand.entries[i];
      e.stone = autoVal;
      e.locked = true;
    }
  }else{ // esli: 2 columns
    const opp = (finIdx===0 ? 1 : 0);
    const autoVal = (kind==="AUTO_800") ? 800 : 1600;
    for(let i=0;i<n;i++){
      const e = currentHand.entries[i];
      if(i===opp) e.stone = autoVal;
      else if(i!==finIdx) e.stone = 0;
      e.locked = true;
    }
  }

  // finalize immediately
  if(!isHandComplete(currentHand)) {
    // auto hands considered complete
  }
  saveHandIfComplete(true);
}

function press800(){ closeHandAuto("AUTO_800"); }
function pressElOkey(){ closeHandAuto("AUTO_ELOKEY"); }

  refreshTable();
  openEntrySheet(currentColIndex);
}

function clearCell(){
  const e = currentHand.entries[currentColIndex];
  e.stone = null;
  e.cezaCount = 0;
  e.kafaCount = 0;
  e.noOpen202 = false;
  e.locked = false;

  if(currentHand.finisherIndex===currentColIndex){
    currentHand.finisherIndex = null;
    currentHand.finisherType = null;
  }
  refreshTable();
  openEntrySheet(currentColIndex);
}
  refreshTable();
  openEntrySheet(currentColIndex);
}

function readStoneOrNull(){
  if(el("stoneInput").disabled) return null;
  const raw = (el("stoneInput").value||"").trim();
  if(raw==="") return null;
  const v = Number(raw);
  if(!Number.isFinite(v) || v<0) return null;
  return Math.floor(v);
}

function isStoneRequiredFor(hand, idx){
  const e = hand.entries[idx];
  if(e.noOpen202) return false;
  if(e.locked) return false;
  if(hand.finisherIndex===idx && hand.finisherType) return false;
  // auto-closed hands: no manual stones needed
  if(hand.finisherType==="AUTO_800" || hand.finisherType==="AUTO_ELOKEY") return false;
  return true;
}

function isHandComplete(hand){
  if(hand.finisherIndex===null || !hand.finisherType) return false;

  if(hand.finisherType==="AUTO_800" || hand.finisherType==="AUTO_ELOKEY") return true;

  const n = cols().length;
  for(let i=0;i<n;i++){
    if(i===hand.finisherIndex) continue;
    if(!isStoneRequiredFor(hand,i)) continue;
    if(typeof hand.entries[i].stone !== "number") return false;
  }
  return true;
}
  return true;
}

function advanceCol(){
  const next = (currentColIndex + 1) % cols().length;
  openEntrySheet(next);
}

function saveHandIfComplete(force=false){
  if(force || isHandComplete(currentHand)){
    hands.push(sanitizeHand(currentHand));
    resetToNewHand();
    refreshTable();
    openEntrySheet(0);
    return true;
  }
  return false;
}

function saveAndAdvance(){
  const e = currentHand.entries[currentColIndex];
  const isFinisher = (currentHand.finisherIndex===currentColIndex && !!currentHand.finisherType);
  const locked = !!e.locked || !!e.noOpen202 || isFinisher || (currentHand.finisherType==="AUTO_800") || (currentHand.finisherType==="AUTO_ELOKEY");

  if(!locked){
    const stone = readStoneOrNull();
    if(stone===null){
      el("stoneLockNote").textContent = "Taş gir (0 veya daha büyük).";
      return;
    }
    e.stone = stone;
  }

  refreshTable();

  if(saveHandIfComplete(false)) return;
  advanceCol();
}

/* ---------- Scoring ---------- */
function computeTotals(allHands, opts={includePartial:true}){
  const n = cols().length;
  const totals = new Array(n).fill(0);

  for(let hi=0; hi<allHands.length; hi++){
    const hand = allHands[hi];
    const isLast = (hi===allHands.length-1);
    const preview = (opts.includePartial && isLast && !isHandComplete(hand));
    const contrib = computeHandContrib(hand, {preview});

    for(let i=0;i<n;i++) totals[i] += contrib[i];
  }

  return totals;
}

function computeHandContrib(hand, {preview=false}={}){
  const n = cols().length;
  const out = new Array(n).fill(0);

  const hasFin = (hand.finisherIndex!==null && hand.finisherType);

  if(hasFin){
    // finisher always -101
    out[hand.finisherIndex] += FINISH_SCORE;

    for(let i=0;i<n;i++){
      if(i===hand.finisherIndex) continue;

      const e = hand.entries[i];

      // base stone (or 202)
      let stone = 0;
      if(e.noOpen202) stone = 202;
      else if(typeof e.stone==="number") stone = e.stone;

      if(hand.finisherType==="CIFT_SILER"){
        // only TAŞ x2 (ceza/kafa/202 çarpılmaz)
        if(typeof e.stone==="number") out[i] += e.stone*2;
        else out[i] += stone; // 202 veya boş
      }else{
        out[i] += stone;
      }
    }
  }else if(preview){
    // preview: show partial contributions
    for(let i=0;i<n;i++){
      const e = hand.entries[i];
      let stone = 0;
      if(e.noOpen202) stone = 202;
      else if(typeof e.stone==="number") stone = e.stone;
      out[i] += stone;
    }
  }

  // counts always apply
  for(let i=0;i<n;i++){
    out[i] += (hand.entries[i].cezaCount||0)*101;
    out[i] -= (hand.entries[i].kafaCount||0)*101;
  }
  return out;
}

/* ---------- Undo ---------- */
function undo(){
  if(handHasProgress(currentHand)){
    resetToNewHand();
    refreshTable();
    openEntrySheet(0);
    return;
  }
  if(hands.length===0) return;
  hands.pop();
  updateRoundNo();
  refreshTable();
}


// ===== OKEY STEP-2 =====
let okeyStartScore = null;
let okeyModeType = 'tekli';
let okeyPoints = [];

const OKEY_SCORES = [7,11,13,15,17,19,21,25,31,35,41,45,51];

document.addEventListener("DOMContentLoaded", ()=>{
  const box = document.getElementById("okeyStartOptions");
  if(box){
    OKEY_SCORES.forEach(s=>{
      const btn = document.createElement("div");
      btn.className="okey-start-btn";
      btn.textContent = s;
      btn.onclick = ()=> startOkeyGame(s);
      box.appendChild(btn);
    });
  }
});

function startOkeyGame(score){
  if(okeyModeType==='esli'){
    alert("Eşli modu Step-5B'de oyun ekranı ile gelecek.");
    document.getElementById("okeyStartPopup").classList.add("hidden");
    document.getElementById("okeyStartBox").classList.add("hidden");
    return;
  }
  okeyStartScore = score;
  okeyPoints = [score,score,score,score];
  document.getElementById("okeyStartPopup").classList.add("hidden");
  document.getElementById("okeyStartBox").classList.add("hidden");
  alert("Okey Tekli başlatıldı. Başlangıç: "+score+"\n(Step-3'te event sistemi eklenecek)");
}

document.addEventListener("click",(e)=>{
  if(e.target && e.target.id==="btnOkeyTekli"){
    okeyModeType = 'tekli';
    document.getElementById("okeyStartPopup").classList.remove("hidden");
    document.getElementById("okeyStartBox").classList.remove("hidden");
  }
});
// ===== END STEP-2 =====


// ===== STEP3_OKEY_ENGINE =====
let okeyNames = [];
let okeyActive = [];
let okeyEvents = [];

function startOkeyGame(score){
  if(okeyModeType==='esli'){
    alert("Eşli modu Step-5B'de oyun ekranı ile gelecek.");
    document.getElementById("okeyStartPopup").classList.add("hidden");
    document.getElementById("okeyStartBox").classList.add("hidden");
    return;
  }
  okeyStartScore = score;
  okeyPoints = [score,score,score,score];
  okeyNames = pickRandomUnique(NAME_POOL,4);
  okeyActive = [true,true,true,true];
  okeyEvents = [];

  document.getElementById("okeyStartPopup").classList.add("hidden");
  document.getElementById("okeyStartBox").classList.add("hidden");
  document.getElementById("okeyModeScreen").classList.add("hidden");
  document.getElementById("okeyGameScreen").classList.remove("hidden");

  renderOkeyTable();
  renderOkeyActions();
}

function renderOkeyTable(){
  const head = document.getElementById("okeyNameRow");
  const body = document.getElementById("okeyEventBody");
  head.innerHTML = "";
  body.innerHTML = "";

  okeyNames.forEach((n,i)=>{
    const th = document.createElement("th");
    th.textContent = n+" ("+okeyPoints[i]+")";
    if(!okeyActive[i]) th.style.opacity="0.4";
    head.appendChild(th);
  });

  okeyEvents.forEach(ev=>{
    const tr = document.createElement("tr");
    for(let i=0;i<4;i++){
      const td = document.createElement("td");
      td.textContent = ev[i]||"";
      tr.appendChild(td);
    }
    body.appendChild(tr);
  });
}

function renderOkeyActions(){
  const row = document.getElementById("okeyActionRow");
  row.innerHTML = "";

  okeyNames.forEach((name,i)=>{
    if(!okeyActive[i]) return;
    const div = document.createElement("div");
    div.innerHTML = "<strong>"+name+"</strong><br/>";
    const actions = [
      ["Biter",-2,"okey-green"],
      ["Okey",-4,"okey-green"],
      ["Çifte",-4,"okey-green"],
      ["Ç+Okey",-8,"okey-green"],
      ["Gösterge",-1,"okey-yellow"],
      ["Ceza",-1,"okey-red"]
    ];
    actions.forEach(a=>{
      const btn = document.createElement("button");
      btn.className="okey-btn "+a[2];
      btn.textContent=a[0];
      btn.onclick=()=>applyOkeyAction(i,a[0],a[1]);
      div.appendChild(btn);
    });
    row.appendChild(div);
  });
}


function recalcFromEvents(){
  okeyPoints = [okeyStartScore,okeyStartScore,okeyStartScore,okeyStartScore];
  okeyActive = [true,true,true,true];

  okeyEvents.forEach(ev=>{
    const {actor,label,value} = ev;

    if(label==="Ceza"){
      okeyPoints[actor]+=value;
    }else if(label==="Gösterge"){
      for(let i=0;i<4;i++){
        if(i!==actor && okeyActive[i] && okeyPoints[i]>1){
          okeyPoints[i]-=1;
        }
      }
    }else{
      for(let i=0;i<4;i++){
        if(i!==actor && okeyActive[i]){
          okeyPoints[i]+=value;
        }
      }
    }

    for(let i=0;i<4;i++){
      if(okeyPoints[i]<=0){
        okeyActive[i]=false;
      }
    }
  });
}

function applyOkeyAction(actor,label,value){
  okeyEvents.push({actor,label,value});
  recalcFromEvents();
  renderOkeyTable();
  renderOkeyActions();

  const activeCount = okeyActive.filter(a=>a).length;
  if(activeCount===1){
    const winner = okeyNames[okeyActive.findIndex(a=>a)];
    setTimeout(()=>showWinner(winner),200);
  }
}

function renderOkeyTable(){
  const head = document.getElementById("okeyNameRow");
  const body = document.getElementById("okeyEventBody");
  head.innerHTML = "";
  body.innerHTML = "";

  okeyNames.forEach((n,i)=>{
    const th = document.createElement("th");
    th.textContent = n+" ("+okeyPoints[i]+")";
    if(!okeyActive[i]) th.style.opacity="0.4";
    head.appendChild(th);
  });

  let tempPoints = [okeyStartScore,okeyStartScore,okeyStartScore,okeyStartScore];
  let tempActive = [true,true,true,true];

  okeyEvents.forEach(ev=>{
    const tr = document.createElement("tr");
    const {actor,label,value} = ev;

    if(label==="Ceza"){
      tempPoints[actor]+=value;
    }else if(label==="Gösterge"){
      for(let i=0;i<4;i++){
        if(i!==actor && tempActive[i] && tempPoints[i]>1){
          tempPoints[i]-=1;
        }
      }
    }else{
      for(let i=0;i<4;i++){
        if(i!==actor && tempActive[i]){
          tempPoints[i]+=value;
        }
      }
    }

    for(let i=0;i<4;i++){
      if(tempPoints[i]<=0){
        tempActive[i]=false;
      }
    }

    for(let i=0;i<4;i++){
      const td = document.createElement("td");
      td.textContent = tempPoints[i];
      if(!tempActive[i]) td.style.opacity="0.4";
      tr.appendChild(td);
    }

    body.appendChild(tr);
  });
}

document.addEventListener("click",(e)=>{
  if(e.target && e.target.id==="btnUndoOkey"){
    if(okeyEvents.length>0){
      okeyEvents.pop();
      recalcFromEvents();
      renderOkeyTable();
      renderOkeyActions();
    }
  }
});

// ===== END STEP4_OKEY_ENGINE =====


document.addEventListener("click",(e)=>{
  if(e.target && e.target.id==="btnOkeyEsli"){
    okeyModeType = 'esli';
    document.getElementById("okeyStartPopup").classList.remove("hidden");
    document.getElementById("okeyStartBox").classList.remove("hidden");
  }
});


// ===== STEP5B_ESLI =====
let esliTeams = [];
let esliPoints = [];
let esliActive = [];
let esliEvents = [];

function startOkeyGame(score){
  okeyStartScore = score;

  if(okeyModeType==='esli'){
    const players = pickRandomUnique(NAME_POOL,4);
    esliTeams = [
      players[0] + " & " + players[2],
      players[1] + " & " + players[3]
    ];
    esliPoints = [score,score];
    esliActive = [true,true];
    esliEvents = [];

    document.getElementById("okeyStartPopup").classList.add("hidden");
    document.getElementById("okeyStartBox").classList.add("hidden");
    document.getElementById("okeyModeScreen").classList.add("hidden");
    document.getElementById("okeyEsliGameScreen").classList.remove("hidden");

    renderEsliTable();
    renderEsliActions();
    return;
  }

  // Tekli normal akış devam
}


function renderEsliTable(){
  const head = document.getElementById("okeyEsliNameRow");
  const body = document.getElementById("okeyEsliEventBody");
  head.innerHTML = "";
  body.innerHTML = "";

  esliTeams.forEach((t,i)=>{
    const th = document.createElement("th");
    th.textContent = t + " ("+esliPoints[i]+")";
    if(!esliActive[i]) th.style.opacity="0.4";
    head.appendChild(th);
  });

  let tempPoints = [okeyStartScore, okeyStartScore];
  let tempActive = [true,true];

  esliEvents.forEach(ev=>{
    const {actor,label,value} = ev;

    if(label==="Ceza"){
      tempPoints[actor] += value;
    }else if(label==="Gösterge"){
      const target = actor===0 ? 1 : 0;
      if(tempActive[target] && tempPoints[target] > 1){
        tempPoints[target] -= 1;
      }
    }else{
      const target = actor===0 ? 1 : 0;
      if(tempActive[target]){
        tempPoints[target] += value;
      }
    }

    for(let i=0;i<2;i++){
      if(tempPoints[i] <= 0){
        tempActive[i] = false;
      }
    }

    const tr = document.createElement("tr");
    for(let i=0;i<2;i++){
      const td = document.createElement("td");
      td.textContent = tempPoints[i];
      if(!tempActive[i]) td.style.opacity="0.4";
      tr.appendChild(td);
    }
    body.appendChild(tr);
  });
}



document.addEventListener("click",(e)=>{
  if(e.target && e.target.id==="btnBackFromOkeyEsli"){
    document.getElementById("okeyEsliGameScreen").classList.add("hidden");
    document.getElementById("homeMain").classList.remove("hidden");
  }
});
// ===== END STEP5B_ESLI =====

document.addEventListener("click",(e)=>{
  if(e.target && e.target.id==="btnUndoEsli"){
    if(esliEvents.length>0){
      esliEvents.pop();
      recalcEsli();
      renderEsliTable();
      renderEsliActions();
    }
  }
});

function showWinner(name){
  document.getElementById("winnerText").textContent = "Kazanan: " + name;
  document.getElementById("winnerModal").classList.remove("hidden");
  document.getElementById("winnerBox").classList.remove("hidden");
}

document.addEventListener("click",(e)=>{
  if(e.target && e.target.id==="btnCloseWinner"){
    document.getElementById("winnerModal").classList.add("hidden");
    document.getElementById("winnerBox").classList.add("hidden");
    location.reload();
  }
});
