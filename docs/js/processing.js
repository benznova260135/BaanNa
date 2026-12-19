// Tools shop, processing stations, OTOP packing and brand.
// Stations live behind the house as a menu for now (placeholder until yard art, art/ART_TODO.md).
const processedGoods = [
  { name: "กล้วยตาก", icon: "🍌" },
  { name: "กล้วยกวน", icon: "🍯" },
  { name: "พริกแห้ง", icon: "🌶" },
  { name: "ผักกาดดอง", icon: "🫙" },
  { name: "น้ำพริกแกง", icon: "🥣" },
  { name: "ข้าวหอมมะลิสาร", icon: "🍚" },
  { name: "ข้าวเหนียวสาร", icon: "🍙" },
  { name: "ไข่เค็ม", icon: "🥚" },
];
// inputs: [item id, count]; days 0 = done at once for 5 energy; value = output price over input value.
const processRecipes = [
  { out: 0, n: 2, at: "tray", days: 3, value: 1.8, inputs: [["banana", 3]] },
  { out: 1, n: 3, at: "stove", days: 2, value: 1.7, inputs: [["banana", 4], ["m4", 1]] },
  { out: 2, n: 4, at: "tray", days: 2, value: 1.4, inputs: [["c1", 5]] },
  { out: 3, n: 3, at: "crock", days: 4, value: 1.2, inputs: [["c21", 4]] },
  { out: 4, n: 2, at: "mortar", days: 0, value: 1.4, inputs: [["c1", 2], ["c27", 2], ["c30", 1], ["c33", 1]] },
  { out: 5, n: 1, at: "mill", days: 1, value: 1.3, inputs: [["c4", 2]] },
  { out: 6, n: 1, at: "mill", days: 1, value: 1.3, inputs: [["c13", 2]] },
  { out: 7, n: 3, at: "crock", days: 5, value: 1.5, inputs: [["egg", 3]] },
];
const stationTypes = {
  tray: { name: "ถาดตากแดด (ไม้ไผ่)", cost: { money: 180, mats: [[5, 4]] } },
  stove: { name: "เตาฟืนกับกระทะ", cost: { money: 350, mats: [[2, 6], [0, 4]] } },
  crock: { name: "โอ่งหมักดอง", cost: { money: 250, mats: [] } },
  mortar: { name: "ครกหิน", cost: { money: 300, mats: [[2, 4]] } },
  mill: { name: "โรงสีข้าว", cost: { money: 600, mats: [[0, 6], [2, 4]] } },
  pack: { name: "ตู้บรรจุ OTOP", cost: { money: 800, mats: [[0, 4]] } },
  compost: { name: "ถังหมักปุ๋ย", cost: { money: 200, mats: [] } },
};
const stationSlots = [0, 4, 6, 8];
const otopPremium = 1.3, brandFee = 500, packDays = 1, packBatch = 5;
const bagUpgrades = [
  { name: "เป้ผ้า", money: 300, add: 8 },
  { name: "ตะกร้าหาบ", money: 450, add: 8 },
];
s.stations ??= {};
s.bagLevel ??= 0;
const itemBase = (id) =>
  id[0] === "c" ? crops[+id.slice(1)][2] : id === "banana" ? bananaPrice : id === "egg" ? 30 : id === "milk" ? 75 :
  floorPrices[id] || 0;
function productPrice(i) {
  const r = processRecipes.find((r) => r.out === i);
  return Math.round(r.inputs.reduce((sum, [id, n]) => sum + itemBase(id) * n, 0) * r.value / r.n);
}
const stars = { B: "★★★", A: "★★★★", S: "★★★★★" };

const coreItemInfo = itemInfo;
itemInfo = function (id) {
  if (/^p[0-7]$/.test(id)) return { name: processedGoods[+id[1]].name, icon: processedGoods[+id[1]].icon, stack: 30, kind: "สินค้าแปรรูป" };
  if (/^o[0-7]$/.test(id)) return { name: processedGoods[+id[1]].name + (s.brand ? " " + s.brand : "") + " OTOP", icon: "🎁", stack: 30, kind: "สินค้า OTOP" };
  if (id === "fert") return { name: "ปุ๋ยหมัก", icon: "🟫", stack: 50, kind: "ปุ๋ย" };
  return coreItemInfo(id);
};
const coreValidItem = validItemId;
validItemId = (id) => coreValidItem(id) || (typeof id === "string" && /^(p[0-7]|o[0-7]|fert)$/.test(id));

// Take n units, best grade first, and return the grades taken.
function takeBest(id, n) {
  const taken = [], list = slotsOf("bag");
  for (const g of [...grades].reverse())
    for (let i = list.length - 1; i >= 0 && taken.length < n; i--) {
      const u = list[i];
      if (u.id !== id || u.g !== g) continue;
      while (u.n && taken.length < n) { u.n--; taken.push(g); }
      if (!u.n) list.splice(i, 1);
    }
  return taken;
}
const gradeScore = { C: 40, B: 62, A: 82, S: 95 };
function blendGrade(taken, lv) {
  const avg = taken.reduce((sum, g) => sum + gradeScore[g], 0) / taken.length;
  return gradeOf(avg + 8 * (lv - 1));
}
const instantLeft = (st) => stationSlots[st.lv] - (st.usedDay === s.day ? st.used || 0 : 0);
const hasInputs = (r) => r.inputs.every(([id, n]) => countItem("bag", id) >= n);
function canBuild(c) {
  return s.money >= c.money && c.mats.every(([i, n]) => haveMat(i) >= n);
}
function build(c) {
  s.money -= c.money;
  for (const [i, n] of c.mats) payMat(i, n);
}
const upgradeCost = (type, lv) => {
  const c = stationTypes[type].cost, f = lv === 1 ? 1.5 : 2.5;
  return { money: Math.round(c.money * f), mats: c.mats.map(([i, n]) => [i, Math.ceil(n * f)]) };
};
const costText = (c) => "฿" + c.money + c.mats.map(([i, n]) => " " + materialNames[i] + " " + n).join("");

function startRecipe(type, r) {
  const st = s.stations[type];
  if (st.jobs.length >= stationSlots[st.lv]) return stationMenu(type, "ช่องเต็ม • รอให้เสร็จหรือเก็บก่อน");
  if (!hasInputs(r)) return stationMenu(type, "วัตถุดิบไม่พอ");
  if (!r.days && s.energy < 5) return stationMenu(type, "ตำน้ำพริกใช้พลังงาน 5");
  // Instant recipes still count against the station's slots, once per slot per day.
  if (!r.days && instantLeft(st) <= 0) return stationMenu(type, "วันนี้ใช้ครบ " + stationSlots[st.lv] + " ครั้งแล้ว • พรุ่งนี้ใช้ได้อีก");
  const taken = r.inputs.flatMap(([id, n]) => takeBest(id, n));
  const job = { r: processRecipes.indexOf(r), done: s.day + r.days, g: blendGrade(taken, st.lv) };
  if (!r.days) {
    st.usedDay = s.day;
    st.used = (st.used || 0) + 1;
    s.energy -= 5;
    gainItem("p" + r.out, r.n, job.g);
    save();
    return stationMenu(type, "ได้" + processedGoods[r.out].name + " ×" + r.n + " เกรด " + job.g);
  }
  st.jobs.push(job);
  save();
  stationMenu(type, "เริ่มทำ" + processedGoods[r.out].name + " • เสร็จวันที่ " + job.done);
}
function collectJob(type, index) {
  const st = s.stations[type], job = st.jobs[index];
  if (!job || job.done > s.day) return;
  const [id, n] = job.pack != null ? ["o" + job.pack, job.n] : job.fert ? ["fert", 2] : ["p" + processRecipes[job.r].out, processRecipes[job.r].n];
  if (!roomFor("bag", id, n, job.g)) return stationMenu(type, bagFullText);
  addItem("bag", id, n, job.g);
  st.jobs.splice(index, 1);
  save();
  stationMenu(type, "เก็บ" + itemInfo(id).name + " ×" + n + " เกรด " + job.g);
}
function stationMenu(type, msg = "") {
  const st = s.stations[type], info = stationTypes[type];
  farmDialog("🏭 " + info.name + " ระดับ " + st.lv + " • " + st.jobs.length + "/" + stationSlots[st.lv] + " ช่อง", msg ||
    (type === "pack" ? "บรรจุสินค้าแปรรูปเกรด B ขึ้นไป ครั้งละ " + packBatch + " ชิ้น ใช้ " + packDays + " วัน • ได้ป้าย OTOP ราคา ×" + otopPremium :
     type === "compost" ? "หญ้า 5 กำ หมัก 3 วัน ได้ปุ๋ยหมัก 2 ถุง • เปิดใช้ปุ๋ยตอนหว่านได้ในเมนูแปรรูป" :
     "ใช้วัตถุดิบเกรดดีก่อน เกรดสินค้ามาจากเกรดวัตถุดิบและระดับเครื่อง"));
  st.jobs.forEach((job, i) => {
    const name = job.pack != null ? processedGoods[job.pack].name + " OTOP ×" + job.n : job.fert ? "ปุ๋ยหมัก ×2" : processedGoods[processRecipes[job.r].out].name + " ×" + processRecipes[job.r].n;
    farmRow((i + 1) + ". " + name + " เกรด " + job.g + " • " + (job.done <= s.day ? "เสร็จแล้ว" : "อีก " + (job.done - s.day) + " วัน"),
      job.done <= s.day ? [["เก็บ", () => collectJob(type, i)]] : []);
  });
  if (type === "pack") packChoices();
  else if (type === "compost") choice("หมักปุ๋ย • หญ้า 5 (มี " + s.food[1] + ")", () => {
    if (st.jobs.length >= stationSlots[st.lv] || s.food[1] < 5) return stationMenu(type, "ต้องมีหญ้า 5 กำและช่องว่าง");
    s.food[1] -= 5;
    st.jobs.push({ fert: true, done: s.day + 3, g: "C" });
    save();
    stationMenu(type, "เริ่มหมักปุ๋ย • เสร็จวันที่ " + (s.day + 3));
  });
  else for (const r of processRecipes.filter((r) => r.at === type)) {
    const need = r.inputs.map(([id, n]) => itemInfo(id).name + " " + countItem("bag", id) + "/" + n).join(", ");
    choice((r.days ? "" : "⚡5 ") + processedGoods[r.out].name + " ×" + r.n + " (" + need + ")" + (r.days ? " • " + r.days + " วัน" : " • วันนี้เหลือ " + instantLeft(st) + " ครั้ง"), () => startRecipe(type, r))
      .disabled = !hasInputs(r) || (r.days ? st.jobs.length >= stationSlots[st.lv] : instantLeft(st) <= 0);
  }
  if (st.lv < 3) {
    const c = upgradeCost(type, st.lv);
    choice("อัปเกรดระดับ " + (st.lv + 1) + " • " + costText(c), () => {
      if (!canBuild(c)) return;
      build(c); st.lv++; save(); stationMenu(type, "อัปเกรดแล้ว • " + stationSlots[st.lv] + " ช่อง");
    }).disabled = !canBuild(c);
  }
  choice("↩ กลับ", () => processingMenu());
}
function packChoices() {
  const st = s.stations.pack;
  if (!s.brand) return farmRow("ต้องลงทะเบียนตราสินค้าที่คอมในบ้านก่อน (฿" + brandFee + ")");
  processedGoods.forEach((p, i) => {
    const ok = ["S", "A", "B"].map((g) => [g, countItem("bag", "p" + i, g)]).find(([, n]) => n > 0);
    if (!ok) return;
    const [g, have] = ok, n = Math.min(packBatch, have);
    choice("บรรจุ " + p.name + " เกรด " + g + " ×" + n + " " + stars[g], () => {
      if (st.jobs.length >= stationSlots[st.lv]) return stationMenu("pack", "ช่องเต็ม");
      let left = n;
      for (let k = slotsOf("bag").length - 1; k >= 0 && left; k--) {
        const u = slotsOf("bag")[k];
        if (u.id !== "p" + i || u.g !== g) continue;
        const t = Math.min(left, u.n); u.n -= t; left -= t;
        if (!u.n) slotsOf("bag").splice(k, 1);
      }
      st.jobs.push({ pack: i, n, done: s.day + packDays, g });
      save();
      stationMenu("pack", "เริ่มบรรจุ " + p.name + " • เสร็จวันที่ " + (s.day + packDays));
    }).disabled = st.jobs.length >= stationSlots[st.lv];
  });
}
// Sale prices: processed goods use their recipe value; OTOP adds a packaging premium. Events apply.
function goodsPrice(id, g) {
  const i = +id[1], base = productPrice(i) * (id[0] === "o" ? otopPremium : 1);
  return unitPrice(base * eventMult(id[0] === "o" ? "otop" : id), g);
}
function sellGoods(msg = "") {
  farmDialog("💰 ขายสินค้าแปรรูป • ฿" + s.money, msg || "ราคาตามเกรด • สินค้า OTOP ราคา ×" + otopPremium);
  let any = false;
  for (const prefix of ["o", "p"]) processedGoods.forEach((_, i) => {
    const id = prefix + i, n = countItem("bag", id);
    if (!n) return;
    any = true;
    const total = grades.reduce((sum, g) => sum + goodsPrice(id, g) * countItem("bag", id, g), 0);
    farmRow(itemInfo(id).icon + " " + itemInfo(id).name + " ×" + n + " (" + gradeSummary(id) + ")", [["ขาย ฿" + total, () => {
      removeItem("bag", id, n); s.money += total; save(); sellGoods("ขาย " + itemInfo(id).name + " • +" + total + " บาท");
    }]]);
  });
  if (!any) farmRow("ยังไม่มีสินค้าแปรรูปในกระเป๋า");
  choice("↩ กลับ", () => processingMenu());
}
function processingMenu(msg = "") {
  farmDialog("🏭 แปรรูปและเครื่องมือ • ฿" + s.money, msg || "ซื้อเครื่องแปรรูป ทำสินค้า และบรรจุเป็น OTOP • กระเป๋า " + usedSlots("bag") + "/" + slotCapacity("bag") + " ช่อง");
  const nextBag = bagUpgrades[s.bagLevel];
  if (nextBag) choice("🎒 " + nextBag.name + " ฿" + nextBag.money + " • กระเป๋า +" + nextBag.add + " ช่อง", () => {
    if (s.money < nextBag.money) return;
    s.money -= nextBag.money; s.inv.bagSize += nextBag.add; s.bagLevel++; save(); processingMenu("กระเป๋า " + s.inv.bagSize + " ช่องแล้ว");
  }).disabled = s.money < nextBag.money;
  choice((s.useFert ? "✓ " : "") + "ใช้ปุ๋ยหมักตอนหว่าน (+10 คะแนนดูแล) • มี " + countItem("bag", "fert"), () => {
    s.useFert = !s.useFert; save(); processingMenu();
  });
  for (const [type, info] of Object.entries(stationTypes)) {
    const st = s.stations[type];
    if (st) {
      const ready = st.jobs.filter((j) => j.done <= s.day).length;
      choice("🏭 " + info.name + " ระดับ " + st.lv + " • " + st.jobs.length + "/" + stationSlots[st.lv] + (ready ? " • เสร็จ " + ready : ""), () => stationMenu(type));
    } else choice("ซื้อ" + info.name + " • " + costText(info.cost), () => {
      if (!canBuild(info.cost)) return;
      build(info.cost); s.stations[type] = { lv: 1, jobs: [] }; save(); stationMenu(type, "ได้" + info.name + "แล้ว");
    }).disabled = !canBuild(info.cost);
  }
  choice("💰 ขายสินค้าแปรรูป", () => sellGoods());
}
function registerBrand() {
  if (s.brand) return;
  if (s.money < brandFee) return say("ลงทะเบียนตราสินค้า ฿" + brandFee);
  const name = (prompt("ชื่อตราสินค้าของฟาร์ม (ไม่เกิน 20 ตัวอักษร)", "บ้านนา") || "").trim().slice(0, 20);
  if (!name) return;
  s.money -= brandFee;
  s.brand = name;
  save();
  computerMenu();
  say("ลงทะเบียนตรา \"" + name + "\" แล้ว • บรรจุ OTOP ได้ที่ตู้บรรจุ");
}
// Fertilizer on sowing: called by farming.js; returns extra starting care.
function sowFertilizer() {
  if (!s.useFert || !countItem("bag", "fert")) return 0;
  removeItem("bag", "fert", 1);
  return 10;
}
extras.append(control("🏭 แปรรูปและเครื่องมือ", () => processingMenu()));
