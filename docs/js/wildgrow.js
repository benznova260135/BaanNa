// Wild growth: trees, branches, bamboo, banana and weeds are stored in s.nodes and
// new ones appear each morning on empty land. Rocks and stumps keep the fixed layout.
// Node: {t: type, b: day born, lv?: fixed level, r?: banana ripe day, m?: moved by the player}
const wildTypes = {
  "-1": { name: "หญ้ารก", share: 0.18, rate: 0.25, cap: 4 },
  4: { name: "กิ่งไม้", share: 0.025, rate: 0.3, cap: 2 },
  5: { name: "กอไผ่", share: 0.015, rate: 0.08, cap: 1 },
  6: { name: "กอกล้วย", share: 0.006, rate: 0.06, cap: 1 },
  0: { name: "ต้นไม้", share: 0.03, rate: 0.05, cap: 1 },
};
const bigNodes = new Set([0, 1, 2, 3, 5, 6]);
const bananaPrice = 20, bananaRegrow = 5;
// Moving a plant costs only the farmer's energy: bigger plants take more digging.
const moveEnergy = { 0: 12, 5: 8, 6: 10 };
s.fruit ??= { banana: 0 };
s.carried ??= null;

function nodeLevel(n) {
  if (n.lv) return n.lv;
  const age = s.day - n.b;
  if (n.t === -1) return Math.min(3, 1 + Math.floor(age / 3));
  if (n.t === 0) return Math.min(3, 1 + Math.floor(age / 6));
  if (n.t === 5) return Math.min(3, 1 + Math.floor(age / 4));
  if (n.t === 6) return Math.min(2, 1 + Math.floor(age / 5));
  return 1;
}
function transplantable(type) {
  return type in moveEnergy;
}
function ownedTiles() {
  const out = [];
  for (const key of Object.keys(s.land)) {
    const [cx, cy] = key.split(",").map(Number);
    for (let x = cx * N; x < cx * N + N; x++)
      for (let y = cy * N; y < cy * N + N; y++) out.push([x, y]);
  }
  return out;
}

// One-time move of the hash-generated layout into the save, so an old farm looks the same.
if (!s.nodes) {
  const nodes = {};
  for (const [x, y] of ownedTiles()) {
    const k = K(x, y);
    if (legacyTree(x, y)) {
      nodes[k] = { t: 6, b: s.day - 20, lv: 2, r: s.day + 2 };
      continue;
    }
    const r = legacyResource(x, y);
    if (r === 0 || r === 4 || r === 5) nodes[k] = { t: r, b: s.day - 30, lv: legacyWildLevel(x, y, r) };
    else if (r < 0 && legacyWeed(x, y)) nodes[k] = { t: -1, b: s.day - 30, lv: legacyWildLevel(x, y, -1) };
  }
  s.nodes = nodes;
}

function wildRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Land that wild plants may ever cover: owned, not water, house, pens, sites or worked tiles.
function wildLand(x, y) {
  const k = K(x, y);
  return owned(x, y) && !river(x, y) && x !== 2 && !house(x, y) && !yards.has(k) &&
    !reservedSites.has(k) && !s.tiles[k];
}
function nearWork(x, y) {
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) {
      const t = s.tiles[K(x + a, y + b)];
      if (t && t.kind !== "path" && t.kind !== "pipe") return true;
    }
  return false;
}
function nearBig(x, y) {
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++)
      if ((a || b) && bigNodes.has(resourceAt(x + a, y + b))) return true;
  return false;
}
function canSpawn(x, y, type) {
  const k = K(x, y);
  if (!wildLand(x, y) || s.nodes[k] || resourceAt(x, y) >= 0) return false;
  if (Math.max(Math.abs(x - s.x), Math.abs(y - s.y)) < 2) return false;
  if (Math.abs(x - 8) + Math.abs(y - 8) <= 2) return false;
  if (outsidePets().some((p) => p.yard.x === x && p.yard.y === y)) return false;
  if (nearWork(x, y)) return false;
  return !(bigNodes.has(type) && nearBig(x, y));
}
// Tiles the farmer can walk to from the yard. Weeds never block walking.
function reachable(blocked) {
  const seen = new Set(["8,8"]), queue = [[8, 8]];
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [a, b] of dirs) {
      const k = K(x + a, y + b);
      if (seen.has(k) || k === blocked || !walkable(x + a, y + b)) continue;
      seen.add(k);
      queue.push([x + a, y + b]);
    }
  }
  return seen;
}
function keepsPaths(x, y, before) {
  const k = K(x, y), after = reachable(k);
  return after.size >= before.size - (before.has(k) ? 1 : 0);
}
function placeWild(type, tiles, count, rnd, born) {
  let placed = 0, before = null;
  const pool = tiles.filter(([x, y]) => canSpawn(x, y, type));
  for (let tries = 0; placed < count && pool.length && tries < 40; tries++) {
    const [x, y] = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    if (!canSpawn(x, y, type)) continue;
    if (type !== -1) {
      before ??= reachable();
      if (!keepsPaths(x, y, before)) continue;
      before = null;
    }
    s.nodes[K(x, y)] = type === 6 ? { t: 6, b: born, r: born + 10 } : { t: type, b: born };
    placed++;
  }
  return placed;
}
function wildCounts(tiles) {
  const count = {};
  let land = 0;
  for (const [x, y] of tiles) {
    if (!wildLand(x, y)) continue;
    land++;
    const n = s.nodes[K(x, y)];
    if (n) count[n.t] = (count[n.t] || 0) + 1;
  }
  return { count, land };
}
// Called at the start of each day. Seeded by the day, so the same morning always grows the same way.
function spawnWild() {
  const tiles = ownedTiles(), { count, land } = wildCounts(tiles);
  const chunks = Object.keys(s.land).length, grown = {};
  for (const [key, info] of Object.entries(wildTypes)) {
    const type = Number(key), rnd = wildRandom(s.day * 2654435761 + (type + 3) * 40503);
    const expected = info.rate * Math.max(0, info.share * land - (count[type] || 0));
    const n = Math.min(info.cap * chunks, Math.floor(expected) + (rnd() < expected % 1 ? 1 : 0));
    if (n > 0) grown[type] = placeWild(type, tiles, n, rnd, s.day);
  }
  return grown;
}
// Newly bought land starts at 60% of each target, with grown plants.
function seedChunk(cx, cy) {
  const tiles = [];
  for (let x = cx * N; x < cx * N + N; x++) for (let y = cy * N; y < cy * N + N; y++) tiles.push([x, y]);
  const { land } = wildCounts(tiles);
  for (const [key, info] of Object.entries(wildTypes)) {
    const type = Number(key), rnd = wildRandom((cx * 73856093) ^ (cy * 19349663) ^ ((type + 3) * 83492791));
    placeWild(type, tiles, Math.round(info.share * land * 0.6), rnd, s.day - 15);
  }
}

function bananaAction(k) {
  const n = s.nodes[k];
  if (tool === 3) {
    if (n.r > s.day) return say("กอกล้วย • อีก " + (n.r - s.day) + " วันจะเก็บได้");
    if (!roomFor("bag", "banana")) return say(bagFullText);
    s.fruit.banana++;
    n.r = s.day + bananaRegrow;
    s.energy--;
    save();
    return say("เก็บกล้วย 1 หวี • มี " + s.fruit.banana + " หวี ขายที่ร้านค้า");
  }
  if (tool === 10) {
    if (!strikeNode(k, 6, "กอกล้วย")) return;
    delete s.nodes[k];
    save();
    return say("โค่นกอกล้วยแล้ว");
  }
  say("กอกล้วย • ใช้ตะกร้าเก็บผล ขวานโค่น หรือพลั่วขุดล้อมเพื่อย้าย");
}
function digUpTree(k, type) {
  if (s.carried) return say("ถือต้นไม้อยู่แล้ว • ปลูกต้นเดิมก่อน");
  if (usedSlots("bag") >= slotCapacity("bag")) return say("ต้นไม้ที่ขุดใช้ 1 ช่องในกระเป๋า • " + bagFullText);
  const cost = moveEnergy[type], name = wildTypes[type].name;
  farmDialog("🌱 ขุดล้อมย้าย" + name, "ใช้พลังงาน " + cost + " • พลังงานตอนนี้ " + s.energy + " • ปลูกลงช่องว่างในที่ดินของเราด้วยพลั่ว");
  choice("ขุดล้อม ⚡" + cost, () => {
    const n = s.nodes[k];
    if (!n || n.t !== type || s.energy < cost || s.carried) return farmDialog("ขุดล้อมไม่ได้", "ต้องมีพลังงานอย่างน้อย " + cost);
    s.energy -= cost;
    s.carried = { t: n.t, b: n.b, ...(n.lv ? { lv: n.lv } : {}), ...(n.r ? { r: n.r } : {}) };
    delete s.nodes[k];
    delete s.hits[k];
    panel.close();
    save();
    showCarried();
    say("ขุดล้อม" + name + "แล้ว • ถือพลั่วแตะช่องว่างเพื่อปลูก");
  }).disabled = s.energy < cost;
}
function plantCarried(x, y) {
  const k = K(x, y), c = s.carried;
  if (!wildLand(x, y) || s.nodes[k] || (x === s.x && y === s.y) ||
      outsidePets().some((p) => p.yard.x === x && p.yard.y === y) || (x === 8 && y === 8))
    return say("ปลูกต้นไม้ได้เฉพาะช่องว่างในที่ดินของเรา");
  if (bigNodes.has(c.t) && nearBig(x, y)) return say("ชิดต้นไม้หรือหินมากไป • เว้นอย่างน้อย 1 ช่อง");
  if (!keepsPaths(x, y, reachable())) return say("ปลูกตรงนี้จะปิดทางเดิน");
  s.nodes[k] = { ...c, m: true };
  // A moved banana rests 3 days before it fruits again.
  if (c.t === 6) s.nodes[k].r = Math.max(c.r || 0, s.day + 3);
  s.carried = null;
  s.energy--;
  save();
  showCarried();
  say("ปลูก" + wildTypes[c.t].name + "แล้ว");
}
const carriedBadge = document.createElement("button");
carriedBadge.id = "carriedBadge";
carriedBadge.onclick = () => say("ถือ" + wildTypes[s.carried?.t]?.name + " • ถือพลั่วแตะช่องว่างเพื่อปลูก");
header.append(carriedBadge);
function showCarried() {
  carriedBadge.hidden = !s.carried;
  if (s.carried) carriedBadge.textContent = "🌱 " + wildTypes[s.carried.t].name;
}
showCarried();
