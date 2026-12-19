// Safety net and market frame:
// - six wild foods appear each morning on open land and go by the next morning;
// - the basic market buys wild food and building materials every day at fixed prices;
// - the village headman gives seeds once a season when the farm is stuck;
// - sale prices pass through event multipliers (s.events), empty until events are added.
const forageKinds = [
  { id: "f0", name: "ผักป่า", icon: "🌿", price: 8 },
  { id: "f1", name: "เห็ดป่า", icon: "🍄", price: 14 },
  { id: "f2", name: "ใบตอง", icon: "🍃", price: 6 },
  { id: "f3", name: "มะขามป่า", icon: "🟤", price: 10 },
  { id: "m4", name: "ฟืนแห้ง", icon: "🔥", price: 4 },
];
const foragePerDay = 6;
const floorPrices = { f0: 8, f1: 14, f2: 6, f3: 10, m0: 4, m1: 10, m2: 6, m3: 15, m4: 4, m5: 5 };
const cheapestSeed = Math.min(...crops.map((c) => c[1]));
s.forage ??= {};
s.events ??= [];

function spawnForage() {
  s.forage = {};
  const rnd = wildRandom(s.day * 374761393 + 668265263);
  const pool = ownedTiles().filter(([x, y]) => {
    const k = K(x, y);
    return wildLand(x, y) && !s.nodes[k] && resourceAt(x, y) < 0 && walkable(x, y) &&
      (x !== s.x || y !== s.y) && Math.abs(x - 8) + Math.abs(y - 8) > 2;
  });
  for (let i = 0; i < foragePerDay && pool.length; i++) {
    const [x, y] = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    s.forage[K(x, y)] = Math.floor(rnd() * forageKinds.length);
  }
}
// Pick up by walking onto the spot, or with the basket from up to 4 tiles away.
function pickForage(x = s.x, y = s.y) {
  const k = K(x, y), type = s.forage[k];
  if (type === undefined) return false;
  const kind = forageKinds[type];
  if (!s.energy) { say(kind.name + " • พลังหมดแล้ว กดนอนเพื่อพัก"); return true; }
  if (!roomFor("bag", kind.id)) { say(bagFullText); return true; }
  addItem("bag", kind.id, 1);
  delete s.forage[k];
  s.energy--;
  save();
  say("เก็บ" + kind.name + " • ขายที่ตลาดรับซื้อ ฿" + kind.price);
  return true;
}
function drawForage(x, y) {
  const type = s.forage[K(x, y)];
  if (type === undefined) return;
  shade(6);
  oval(0, -9, 8, 8, "#5a3410aa");
  oval(0, -9, 6.5, 6.5, "#fff4d0");
  g.font = "10px system-ui";
  g.textAlign = "center";
  g.fillText(forageKinds[type].icon, 0, -5);
}

// Event multiplier for an item id, from active events. Scope: "all", "crop", "animal", or an item id.
function eventMult(id) {
  let m = 1;
  for (const e of s.events) {
    if (s.day < e.start || s.day > e.end) continue;
    const kind = id[0] === "c" ? "crop" : id === "egg" || id === "milk" ? "animal" : id;
    if (e.scope === "all" || e.scope === kind || e.scope === id) m *= e.mult;
  }
  return Math.min(1.6, Math.max(0.6, m));
}
function activeEvents() {
  return s.events.filter((e) => s.day >= e.start && s.day <= e.end);
}

function basicMarket(msg = "") {
  farmDialog("🧺 ตลาดรับซื้อพื้นฐาน • ฿" + s.money, msg || "รับซื้อของป่าและวัสดุทุกวัน ราคาคงที่ ไม่ขึ้นลงตามอีเวนต์ • เกรดสูงได้ราคาเพิ่ม");
  for (const [id, base] of Object.entries(floorPrices)) {
    const n = countItem("bag", id);
    if (!n) continue;
    const total = grades.reduce((sum, g) => sum + unitPrice(base, g) * countItem("bag", id, g), 0);
    const info = itemInfo(id);
    farmRow(info.icon + " " + info.name + " ×" + n + " (" + gradeSummary(id) + ") • ฿" + base + " ต่อหน่วย", [["ขายทั้งหมด ฿" + total, () => {
      removeItem("bag", id, n);
      s.money += total;
      save();
      basicMarket("ขาย" + info.name + " ×" + n + " • +" + total + " บาท");
    }]]);
  }
  if (!Object.keys(floorPrices).some((id) => countItem("bag", id))) farmRow("ยังไม่มีของป่าหรือวัสดุในกระเป๋า • ของป่าขึ้นใหม่ทุกเช้า " + foragePerDay + " จุด");
}

// The farm is stuck when it cannot buy the cheapest seed and has nothing to sell, sow or harvest.
function farmStuck() {
  const growing = Object.values(s.tiles).some((p) => p.kind === "plant" && !p.wilted) ||
    s.glass.beds.some((p) => p && !p.wilted);
  const sellable = slotsOf("bag").length > 0 || slotsOf("store").length > 0;
  return s.money < cheapestSeed && !bag.seeds.some((n) => n > 0) && !sellable && !growing;
}
function headmanHelp() {
  const term = Math.floor((s.day - 1) / 30);
  if (!farmStuck() || s.helpTerm === term) return "";
  s.helpTerm = term;
  bag.seeds[0] += 5;
  return " • ผู้ใหญ่บ้านมาเยี่ยม ให้เมล็ดผักบุ้ง 5 เมล็ด";
}
// Called each morning from sleepDay; returns text to add to the morning message.
function morningMarket() {
  spawnForage();
  s.forageDay = s.day;
  return headmanHelp();
}
if (s.forageDay !== s.day) {
  spawnForage();
  s.forageDay = s.day;
}
