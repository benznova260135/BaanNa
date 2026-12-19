// Tool skills (each tool levels on its own, 1–5), hold-to-charge, and produce grades.
// Grades come only from the farmer's care: hand watering, no dry days, harvest timing.
const skillTools = [8, 9, 2, 3, 4, 10, 11];
const skillSteps = [0, 20, 60, 150, 300];
const skillPerks = {
  8: ["ถางทีละช่อง", "กดค้างชาร์จ ถาง 2 ช่อง", "ถางแล้วได้หญ้า +1", "ชาร์จใช้พลังงานแค่ 1", "ชาร์จถางเป็นแนว 3 ช่อง"],
  9: ["พรวนทีละช่อง", "กดค้างชาร์จ พรวน 2 ช่อง", "ดินที่พรวน คะแนนดูแลเริ่ม +10", "ชาร์จพรวน 3 ช่อง", "ชาร์จใช้พลังงานแค่ 1"],
  2: ["รดทีละช่อง", "กดค้างชาร์จ รด 3 ช่อง", "รดมือได้คะแนนดูแล 8 (เพดาน 30)", "ชาร์จรด 5 ช่อง", "ชาร์จใช้พลังงานแค่ 1"],
  3: ["เก็บทีละช่อง", "กดค้างชาร์จ เก็บ 2 ช่อง", "เวลาเก็บให้ทันยาวขึ้น 1 วัน", "ชาร์จเก็บ 3 ช่อง", "เวลาเก็บให้ทันยาวขึ้นอีก 1 วัน"],
  4: ["ขุดทีละช่อง", "กดค้างชาร์จ ขุด 2 ช่อง", "ชาร์จขุด 3 ช่อง", "ชาร์จใช้พลังงานแค่ 1", "ชาร์จถมหรือขุดเป็นแนว 4 ช่อง"],
  10: ["ตีทีละครั้ง", "กดค้างชาร์จ ตีแรง 2 ครั้ง", "ชาร์จครั้งสุดท้าย ไม้เกรดดีขึ้น", "ชาร์จใช้พลังงานแค่ 1", "ตอไม้ใช้การตีน้อยลง 1 ครั้ง"],
  11: ["ตีทีละครั้ง", "กดค้างชาร์จ ตีแรง 2 ครั้ง", "ชาร์จครั้งสุดท้าย หินเกรดดีขึ้น", "ชาร์จใช้พลังงานแค่ 1", "หินก้อนใหญ่ใช้การตีน้อยลง 1 ครั้ง"],
};
s.skills ??= {};
s.hitDay ??= {};
function skillXp(t) { return s.skills[t] || 0; }
function skillLevel(t) {
  if (!skillTools.includes(t)) return 0;
  return skillSteps.filter((n) => skillXp(t) >= n).length;
}
function addXp(t, n = 1) {
  if (!skillTools.includes(t)) return;
  const before = skillLevel(t);
  s.skills[t] = skillXp(t) + n;
  const after = skillLevel(t);
  if (after > before) {
    say("⭐ " + gear[t] + " ชำนาญระดับ " + after + " • " + skillPerks[t][after - 1]);
    tone(880, 0.12); tone(1320, 0.18, "sine", 0.1);
  }
}

// --- Grades ---
const gradeSteps = [50, 75, 90];
const gradeMult = { C: 1, B: 1.1, A: 1.25, S: 1.45 };
function gradeOf(score) { return grades[gradeSteps.filter((n) => score >= n).length]; }
// Crop care groups: daily penalty for a dry day and days to harvest before it counts as late.
const careGroups = {
  leaf: { dry: 15, window: 1, crops: [0, 2, 29, 31, 32, 21] },
  head: { dry: 15, window: 2, crops: [28, 22] },
  fruit: { dry: 10, window: 2, crops: [1, 3, 11, 12, 14, 15, 16, 19, 24] },
  berry: { dry: 12, window: 1, crops: [25] },
  melon: { dry: 8, window: 3, crops: [6, 7, 8] },
  gourd: { dry: 8, window: 4, crops: [9, 17] },
  grain: { dry: 12, window: 3, crops: [4, 13, 5, 10] },
  root: { dry: 5, window: 4, crops: [20, 23, 26, 27, 30, 33, 34, 35, 36, 18] },
};
function careGroup(id) {
  return Object.values(careGroups).find((g) => g.crops.includes(id)) || careGroups.fruit;
}
const careStart = 20;
function startCare(prep = 0) { return { care: careStart + prep, cw: 0 }; }
// Called once per plant per night, before the plant grows.
function nightCare(p, rained, autoWater = false) {
  if (p.age >= harvestDays(p)) return;
  p.care ??= careStart;
  if (p.wet && p.hand) {
    const gain = skillLevel(2) >= 3 ? 8 : 6, cap = skillLevel(2) >= 3 ? 30 : 24;
    const add = Math.max(0, Math.min(gain, cap - (p.cw || 0)));
    p.care += add;
    p.cw = (p.cw || 0) + add;
  } else if (p.wet && p.auto) {
    // Canal or sprinkler water: no dry penalty, half the hand-watering care.
    const gain = Math.floor((skillLevel(2) >= 3 ? 8 : 6) / 2), cap = skillLevel(2) >= 3 ? 30 : 24;
    const add = Math.max(0, Math.min(gain, cap - (p.cw || 0)));
    p.care += add;
    p.cw = (p.cw || 0) + add;
  } else if (!p.wet && !rained && !autoWater) p.care -= careGroup(p.id).dry;
  p.care = Math.max(0, Math.min(100, p.care));
}
function markReady(p) {
  if (p.age >= harvestDays(p) && p.rd == null) p.rd = s.day + 1;
}
function cropGrade(p) {
  const late = Math.max(0, s.day - (p.rd ?? s.day));
  const window = careGroup(p.id).window + (skillLevel(3) >= 3 ? 1 : 0) + (skillLevel(3) >= 5 ? 1 : 0);
  let score = p.care ?? careStart;
  if (late === 0) score += 30;
  else if (late < window) score += 20;
  else score -= 10 * (late - window + 1);
  return gradeOf(score);
}
function productGrade(love) { return gradeOf(love); }
function unitPrice(base, g) { return Math.round(base * gradeMult[g]); }
// Sell every unit of a crop at its grade's price; returns the money earned.
function sellCrop(i) {
  const id = "c" + i, base = marketPrice(i);
  let total = 0;
  for (const g of grades) {
    const n = countItem("bag", id, g);
    if (!n) continue;
    total += unitPrice(base, g) * n;
    for (let k = slotsOf("bag").length - 1; k >= 0; k--) if (slotsOf("bag")[k].id === id && slotsOf("bag")[k].g === g) slotsOf("bag").splice(k, 1);
  }
  s.money += total;
  return total;
}
function cropSaleTotal(i) {
  return grades.reduce((sum, g) => sum + unitPrice(marketPrice(i), g) * countItem("bag", "c" + i, g), 0);
}
function gradeSummary(id) {
  return grades.map((g) => [g, countItem("bag", id, g)]).filter(([, n]) => n).map(([g, n]) => g + n).join(" ");
}

// --- Using tools: XP, charged actions ---
let chargeHit = false;
const baseUse = use;
use = function (x, y) {
  const t = tool, before = s.energy;
  baseUse(x, y);
  if (s.energy < before) addXp(t);
};
function chargeSpec(t) {
  const lv = skillLevel(t);
  if (lv < 2) return null;
  const free = { 8: 4, 9: 5, 2: 5, 4: 4, 10: 4, 11: 4 }[t] <= lv;
  if (t === 10 || t === 11) return { hits: 2, free };
  const tiles = {
    8: lv >= 5 ? 3 : 2, 9: lv >= 4 ? 3 : 2, 2: lv >= 4 ? 5 : 3, 3: lv >= 4 ? 3 : 2, 4: lv >= 5 ? 4 : lv >= 3 ? 3 : 2,
  }[t];
  return { tiles, free };
}
function chargedUse(x, y) {
  const spec = chargeSpec(tool);
  if (!spec) return use(x, y);
  const before = s.energy;
  if (spec.hits) {
    for (let i = 0; i < spec.hits && s.energy > 0; i++) {
      chargeHit = true;
      const node = resourceAt(x, y), e = s.energy;
      use(x, y);
      chargeHit = false;
      if (s.energy === e || resourceAt(x, y) !== node) break;
    }
  } else {
    let dx = Math.sign(x - s.x), dy = Math.sign(y - s.y);
    if (dx && dy) Math.abs(x - s.x) >= Math.abs(y - s.y) ? (dy = 0) : (dx = 0);
    if (!dx && !dy) { const [fx, fy] = frontTile(); dx = fx - s.x; dy = fy - s.y; }
    for (let i = 0; i < spec.tiles && s.energy > 0 && !panel.open; i++) use(x + dx * i, y + dy * i);
  }
  if (spec.free && before - s.energy > 1) s.energy = before - 1;
  say("⚡ ชาร์จ • " + $("msg").textContent);
}

// Hold to charge: the long press that used to act at once now charges when the tool can.
const chargeMs = 1000;
let charging = null;
const ring = document.createElement("div");
ring.id = "chargeRing";
ring.hidden = true;
document.body.append(ring);
function canCharge() {
  return room < 0 && !ride && !heldPet() && !!chargeSpec(tool);
}
function holdUse(tile, x, y, start = performance.now() - 370) {
  if (!canCharge()) return useHand(tile);
  charging = { tile, start, x: x ?? innerWidth / 2, y: y ?? innerHeight / 2 - 60 };
  ring.hidden = false;
  drawRing();
}
function drawRing() {
  if (!charging) return;
  const p = Math.min(1, (performance.now() - charging.start) / chargeMs);
  ring.style.left = charging.x + "px";
  ring.style.top = charging.y + "px";
  ring.style.setProperty("--p", p);
  ring.classList.toggle("full", p >= 1);
  requestAnimationFrame(drawRing);
}
function releaseCharge(cancel = false) {
  if (!charging) return;
  const { tile, start } = charging;
  charging = null;
  ring.hidden = true;
  if (cancel) return;
  useHand(tile, performance.now() - start >= chargeMs);
}
addEventListener("pointerup", () => releaseCharge(), true);
addEventListener("pointercancel", () => releaseCharge(true), true);
addEventListener("blur", () => releaseCharge(true));
addEventListener("keyup", (e) => {
  if (["Space", "KeyE"].includes(e.code)) releaseCharge();
});

function skillsMenu() {
  keys = {}; queue = []; panel.replaceChildren();
  const h = document.createElement("strong");
  h.textContent = "📈 ทักษะเครื่องมือ";
  panel.append(h);
  choice("ปิด ×", () => panel.close());
  const note = document.createElement("p");
  note.textContent = "ใช้เครื่องมือสำเร็จ 1 ครั้งได้ 1 แต้ม • ตั้งแต่ระดับ 2 กดค้าง 1 วินาทีเพื่อชาร์จ • เกรด C B A S มาจากการรดน้ำด้วยมือ ไม่ปล่อยให้แห้ง และเก็บตรงเวลา";
  panel.append(note);
  for (const t of skillTools) {
    const lv = skillLevel(t), next = skillSteps[lv];
    const row = document.createElement("div");
    row.className = "row skillRow";
    const title = document.createElement("b");
    title.textContent = gear[t] + " ระดับ " + lv + " • " + skillXp(t) + (next ? "/" + next : " (สูงสุด)");
    const list = document.createElement("div");
    list.textContent = skillPerks[t].map((perk, i) => (i < lv ? "✓ " : "🔒 ") + (i + 1) + ". " + perk).join("\n");
    list.style.whiteSpace = "pre-line";
    row.append(title, list);
    panel.append(row);
  }
  if (!panel.open) panel.showModal();
}
extras.append(control("📈 ทักษะเครื่องมือ", skillsMenu));
