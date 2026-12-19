// Water system: canals from the river water the plots beside them each morning,
// bamboo pipes carry water up to 16 tiles from a canal, sprinklers water around them,
// and wooden bridges let the farmer cross a canal. Art here is placeholder (art/ART_TODO.md).
gear[13] = "ท่อไม้ไผ่";
gear[14] = "สปริงเกลอร์";
hints[13] = "วางท่อบนพื้นว่าง ต่อจากคลองที่มีน้ำ • แตะท่อเดิมเพื่อรื้อ";
hints[14] = "วางติดท่อหรือคลองที่มีน้ำ • แตะหัวเดิมเพื่ออัปเกรดหรือเก็บ";
for (const t of [13, 14]) if (!bag.gear.includes(t)) bag.gear.push(t);
s.kits ??= { sprinkler: 0 };
const pipeReach = 16;
const sprinklerKit = { money: 250, bamboo: 3, stone: 2 };
const sprinklerUpgrade = { money: 400, bamboo: 4, stone: 3 };
const bridgeWood = 2;
const haveMat = (i) => s.materials[i] + s.store[i];
function payMat(i, n) {
  const fromBag = Math.min(n, s.materials[i]);
  s.materials[i] -= fromBag;
  s.store[i] -= n - fromBag;
}
const canPay = (c) => s.money >= c.money && haveMat(5) >= c.bamboo && haveMat(2) >= c.stone;
function pay(c) {
  s.money -= c.money;
  payMat(5, c.bamboo);
  payMat(2, c.stone);
}

// Canal water comes from flow(); pipes take it on, step by step, up to pipeReach tiles.
const canalFlow = flow;
flow = function () {
  canalFlow();
  const at = (x, y) => s.tiles[K(x, y)];
  const queue = [];
  for (const [k, p] of Object.entries(s.tiles)) {
    if (p.kind !== "pipe") continue;
    p.water = false;
    const [x, y] = k.split(",").map(Number);
    if (dirs.some(([a, b]) => at(x + a, y + b)?.kind === "ditch" && at(x + a, y + b).water)) {
      p.water = true;
      p.dist = 1;
      queue.push([x, y]);
    }
  }
  while (queue.length) {
    const [x, y] = queue.shift(), d = at(x, y).dist;
    if (d >= pipeReach) continue;
    for (const [a, b] of dirs) {
      const q = at(x + a, y + b);
      if (q?.kind === "pipe" && !q.water) {
        q.water = true;
        q.dist = d + 1;
        queue.push([x + a, y + b]);
      }
    }
  }
  for (const [k, p] of Object.entries(s.tiles)) {
    if (p.kind === "pipe" && !p.water) delete p.dist;
    if (p.kind !== "sprinkler") continue;
    const [x, y] = k.split(",").map(Number);
    p.water = dirs.some(([a, b]) => {
      const q = at(x + a, y + b);
      return (q?.kind === "pipe" || q?.kind === "ditch") && q.water;
    });
  }
  irrigate();
};
// Tiles watered by the system: beside a canal with water, or within a working sprinkler's reach.
function irrigatedTiles() {
  const out = new Set();
  for (const [k, p] of Object.entries(s.tiles)) {
    const [x, y] = k.split(",").map(Number);
    if (p.kind === "ditch" && p.water) for (const [a, b] of dirs) out.add(K(x + a, y + b));
    if (p.kind === "sprinkler" && p.water)
      for (let a = -p.lv; a <= p.lv; a++) for (let b = -p.lv; b <= p.lv; b++) if (a || b) out.add(K(x + a, y + b));
  }
  return out;
}
// Water today's plants. Auto-watered plants skip the dry penalty and earn half the hand-watering care.
function irrigate() {
  for (const k of irrigatedTiles()) {
    const p = s.tiles[k];
    if (p?.kind === "plant" && !p.wilted && !p.wet) {
      p.wet = true;
      p.auto = true;
    }
  }
}

function pipeAction(x, y, k, p) {
  if (p?.kind === "pipe") {
    delete s.tiles[k];
    s.materials[5]++;
    flow();
    s.energy--;
    save();
    return say("รื้อท่อแล้ว • ได้ไม้ไผ่คืน 1 ท่อน");
  }
  if (p || (x === 8 && y === 8)) return say("วางท่อได้บนพื้นว่าง");
  if (haveMat(5) < 1) return say("ต้องมีไม้ไผ่ 1 ท่อน • ตัดกอไผ่ด้วยขวาน");
  payMat(5, 1);
  s.tiles[k] = { kind: "pipe" };
  s.cleared[k] = 1;
  flow();
  s.energy--;
  save();
  say(s.tiles[k].water ? "วางท่อแล้ว • มีน้ำไหล ห่างคลอง " + s.tiles[k].dist + " ช่อง" : "วางท่อแล้ว • ยังไม่มีน้ำ ต่อให้ถึงคลองที่มีน้ำ (ไม่เกิน " + pipeReach + " ช่อง)");
}
function sprinklerAction(x, y, k, p) {
  if (p?.kind === "sprinkler") {
    farmDialog("💧 สปริงเกลอร์ระดับ " + p.lv, (p.water ? "มีน้ำ" : "ยังไม่มีน้ำ") + " • รดรอบตัว " + (p.lv * 2 + 1) + "×" + (p.lv * 2 + 1) + " ช่องทุกเช้า");
    if (p.lv === 1) choice("อัปเกรดระดับ 2 ฿" + sprinklerUpgrade.money + " ไม้ไผ่ " + sprinklerUpgrade.bamboo + " หิน " + sprinklerUpgrade.stone, () => {
      if (!canPay(sprinklerUpgrade)) return;
      pay(sprinklerUpgrade); p.lv = 2; flow(); save(); panel.close(); say("สปริงเกลอร์ระดับ 2 • รด 5×5 ช่อง");
    }).disabled = !canPay(sprinklerUpgrade);
    choice("เก็บกลับเป็นชุด", () => {
      delete s.tiles[k]; s.kits.sprinkler++; flow(); save(); panel.close(); say("เก็บสปริงเกลอร์แล้ว");
    });
    return;
  }
  if (p || (x === 8 && y === 8) || (x === s.x && y === s.y)) return say("วางสปริงเกลอร์ได้บนพื้นว่าง");
  if (!s.kits.sprinkler) return say("ซื้อชุดสปริงเกลอร์ที่ เมนู → ระบบน้ำ");
  s.kits.sprinkler--;
  s.tiles[k] = { kind: "sprinkler", lv: 1 };
  s.cleared[k] = 1;
  flow();
  s.energy--;
  save();
  say(s.tiles[k].water ? "วางสปริงเกลอร์แล้ว • มีน้ำ รด 3×3 ช่องทุกเช้า" : "วางสปริงเกลอร์แล้ว • ต้องติดท่อหรือคลองที่มีน้ำ");
}
function bridgeAction(k, p) {
  if (p.bridge) {
    delete p.bridge;
    s.materials[0] += bridgeWood;
    s.energy--;
    save();
    return say("รื้อสะพานแล้ว • ได้ไม้คืน " + bridgeWood);
  }
  if (haveMat(0) < bridgeWood) return say("สะพานใช้ไม้ " + bridgeWood + " ชิ้น");
  payMat(0, bridgeWood);
  p.bridge = true;
  s.energy--;
  save();
  say("สร้างสะพานข้ามคลองแล้ว • น้ำยังไหลผ่าน");
}
function waterMenu() {
  farmDialog("💧 ระบบน้ำ", "ใช้พลั่วขุดคลองต่อจากแม่น้ำ แปลงที่ติดคลองที่มีน้ำจะได้น้ำเองทุกเช้า • ท่อไม้ไผ่ใช้ไม้ไผ่ช่องละ 1 ท่อน ส่งน้ำได้ไกล " + pipeReach + " ช่องจากคลอง • สปริงเกลอร์ต้องวางติดท่อหรือคลองที่มีน้ำ • สะพาน: ถือที่ปูทางแล้วแตะคลอง ใช้ไม้ " + bridgeWood + " • แปลงที่ได้น้ำเองไม่โดนหักคะแนนวันแห้ง แต่ได้คะแนนดูแลครึ่งหนึ่งของการรดด้วยมือ");
  choice("ถือท่อไม้ไผ่ • ไม้ไผ่ " + haveMat(5), () => equip(13));
  choice("ถือสปริงเกลอร์ • มี " + s.kits.sprinkler + " ชุด", () => equip(14)).disabled = !s.kits.sprinkler;
  choice("ซื้อชุดสปริงเกลอร์ ฿" + sprinklerKit.money + " ไม้ไผ่ " + sprinklerKit.bamboo + " หิน " + sprinklerKit.stone, () => {
    if (!canPay(sprinklerKit)) return;
    pay(sprinklerKit);
    s.kits.sprinkler++;
    save();
    waterMenu();
  }).disabled = !canPay(sprinklerKit);
}
extras.append(control("💧 ระบบน้ำ", waterMenu));

// --- Placeholder drawing ---
function drawBridge() {
  const g2 = drawingTools(g);
  for (let j = 0; j < 5; j++) {
    const a = j * 5;
    g2.poly("#b8783a", -22 + a, -1 + a / 2, -18 + a, 1 + a / 2, 6 + a, -11 + a / 2, 2 + a, -13 + a / 2);
  }
  g2.poly("#6b3a1c", -24, 0, -20, 2, 4, -10, 0, -12);
}
function drawPipe(x, y, p) {
  const ends = [[12, 6], [-12, -6], [-12, 6], [12, -6]];
  g.lineCap = "round";
  dirs.forEach(([a, b], i) => {
    const q = s.tiles[K(x + a, y + b)];
    if (!q || !["pipe", "ditch", "sprinkler"].includes(q.kind)) return;
    g.strokeStyle = "#5d5a1e"; g.lineWidth = 6;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(...ends[i]); g.stroke();
    g.strokeStyle = p.water ? "#9fc75a" : "#c9b46a"; g.lineWidth = 4;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(...ends[i]); g.stroke();
  });
  oval(0, 0, 4, 2.5, "#5d5a1e");
  oval(0, -0.5, 3, 1.8, p.water ? "#5fc4d8" : "#d8c47a");
}
function drawSprinkler(x, y, p) {
  shade(7);
  box(-1.5, -16, 3, 16, "#6b6b6b");
  oval(0, -17, 5, 3, p.lv > 1 ? "#3d7fb8" : "#8a8a8a");
  oval(0, -18, 3, 1.6, "#d8e8f0");
  if (p.water) {
    const t = (last / 500 + x + y) % 1;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + t;
      oval(Math.cos(a) * (6 + t * 10), -18 + Math.sin(a) * (3 + t * 5) - 4 * (1 - t), 1.2, 1.2, "#9fdcf0");
    }
  }
}
