function flow() {
  let q = [];
  for (let [k, p] of Object.entries(s.tiles))
    if (p.kind === "ditch") {
      let [x, y] = k.split(",").map(Number);
      p.water = dirs.some(([a, b]) => river(x + a, y + b));
      if (p.water) q.push([x, y]);
    }
  while (q.length) {
    let [x, y] = q.pop();
    for (let [a, b] of dirs) {
      let p = s.tiles[K(x + a, y + b)];
      if (p?.kind === "ditch" && !p.water) {
        p.water = true;
        q.push([x + a, y + b]);
      }
    }
  }
}
function walkable(x,y){
  const k=K(x,y);
  return owned(x,y)&&!river(x,y)&&!house(x,y)&&!yards.has(k)&&
    !["jar","pond","orchard","sprinkler"].includes(s.tiles[k]?.kind)&&!(s.tiles[k]?.kind==="ditch"&&!s.tiles[k].bridge)&&resourceAt(x,y)<0;
}
// Test both sides of a diagonal for keyboard, bicycle and tap navigation.
function openStep(a,b,x,y){
  return Math.max(Math.abs(x-a),Math.abs(y-b))===1 &&
    (x===a||y===b||(walkable(a,y)&&walkable(x,b)));
}
function walk(x, y) {
  if (room >= 0) return false;
  face(x-s.x-y+s.y,x-s.x+y-s.y);
  if(!openStep(s.x,s.y,x,y))return false;
  let gate = yards.get(K(x, y)) ?? (house(x, y) ? 5 : null);
  if (gate !== null) {
    if (ride) return false;
    enter(gate);
    return true;
  }
  if (walkable(x,y)) {
    stroking=null;
    gait ^= 1;
    fromX = s.x;
    fromY = s.y;

    duration = ride ? 94 : fast || keys.shift ? 109 : 190;
    moved = performance.now();
    walking = moved + duration;
    tone(124, 0.09, "triangle");
    s.x = x;
    s.y = y;
    if (typeof pickForage === "function") pickForage();
    return true;
  }
  return false;
}
function perform(x, y) {
  if(sip)return;
  if(s.tiles[K(x,y)]?.kind==="jar")return drinkWater(x,y);
  if (ride) return travel(x, y);
  if (digging) return digPond(x, y);
  if (s.tiles[K(x, y)]?.kind === "pond") return pondMenu(x, y);
  if (tool === 6) return buy(F(x), F(y));
  if (!owned(x, y)) return say("เปิดกระเป๋า เลือกที่ดิน เพื่อเปิดพื้นที่นี้");
  let d = Math.hypot(x - s.x, y - s.y),
    k = K(x, y),
    p = s.tiles[k];
  if (yards.has(k)) return enter(yards.get(k));
  if (house(x, y)) return enter(5);
  if (!tool) return travel(x, y);
  if (d > 4) return say("เดินเข้าใกล้อีกนิด");
  if (fixed(x, y)&&!tree(x,y)) return say("พื้นที่สงวน");
  if (outsidePets().some((p) => p.yard.x === x && p.yard.y === y))
    return say("มีสัตว์อยู่ตรงนี้");
  if (!s.energy) return say("พลังหมดแล้ว กดนอนเพื่อพัก");
  if(p?.kind==="orchard")return say("จัดการไม้ยืนต้นจากเมนูสวนไม้");
  if(p?.wilted){
    if(tool!==8)return say("ต้นเหี่ยว • ใช้เคียวกำจัด");
    s.tiles[k]={kind:"soil"};s.energy--;return say("กำจัดต้นเหี่ยวแล้ว • พร้อมหว่าน");
  }
  if (tool === 3 && s.forage?.[k] !== undefined) return pickForage(x, y);
  let node = resourceAt(x, y);
  if (tool === 4 && node >= 0 && transplantable(node)) return digUpTree(k, node);
  if (tool === 4 && s.carried && node < 0 && !weed(x, y) && !p) return plantCarried(x, y);
  if (node >= 0) return gather(node, k);
  if (tool === 8) {
    if (!weed(x, y)) return say("ใช้เคียวที่โคนกอวัชพืช");
    if(!strikeNode(k,-1,"หญ้ารก"))return;
    s.food[1] += skillLevel(8) >= 3 ? 2 : 1;
    s.cleared[k] = 1;
    if (s.nodes) delete s.nodes[k];
    say("หญ้า +1 • ใช้จอบพรวนดิน");
    return;
  }
  if (weed(x, y)) return say("ใช้เคียวถาง ก่อนทำแปลง");
  if (tool === 13) return pipeAction(x, y, k, p);
  if (tool === 14) return sprinklerAction(x, y, k, p);
  if (tool === 12 && p?.kind === "ditch") return bridgeAction(k, p);
  if(tool===12){
    if(p&&p.kind!=="path")return say("ปูทางได้เฉพาะช่องดินว่าง");
    if(p)delete s.tiles[k];
    else s.tiles[k]={kind:"path"};
    s.cleared[k]=1;
    say(p?"รื้อทางแล้ว":"ปูทางแล้ว • ใช้ซ้ำเพื่อรื้อ");
  } else if (tool === 9 && !p) {
    s.tiles[k] = skillLevel(9) >= 3 ? { kind: "soil", prep: 10 } : { kind: "soil" };
    say("พรวนแล้ว • เลือกเมล็ดจากกระเป๋า");
  } else if (tool === 1) {
    if (p?.kind !== "soil") return say("ใช้จอบพรวนดินก่อนหว่าน");
    if (!bag.seeds[seed]) return say("เมล็ดหมด • ซื้อเพิ่มที่ร้านค้า");
    if(!inSeason(seed))return say("ปลูกได้ช่วง"+cropWindow(seed)+" หรือใช้โรงเรือน");
    bag.seeds[seed]--;
    s.tiles[k] = { kind: "plant", id: seed, age: 0, planted:s.day, ...startCare((p.prep || 0) + (typeof sowFertilizer === "function" ? sowFertilizer() : 0)) };
    if (!bag.seeds[seed]) tool = s.hand = 0;
    toolbar();
    say("หว่านแล้ว • ถือบัวรดน้ำแล้วกดใช้");
  } else if (tool === 2 && rain()) return say("วันนี้ฝนช่วยรดน้ำแล้ว");
  else if (tool === 2 && p?.wet) return say("แปลงนี้รดน้ำแล้ว");
  else if (tool === 2 && p?.kind === "plant" && !p.wet) {
    p.wet = true;
    p.hand = true;
    say("รดน้ำแล้ว");
  } else if (tool === 3 && p?.kind === "plant") {
    let [name, , price, days] = crops[p.id];
    days=harvestDays(p);
    if (p.age < days) return say(name + " • เหลือ " + (days - p.age) + " วัน");
    if (!roomFor("bag", "c" + p.id, 1, cropGrade(p))) return say(bagFullText);
    const grade=cropGrade(p);
    s.tiles[k]=harvestPlant(p)||{kind:"soil"};
    say("เก็บ" + name + " เกรด " + grade + " เข้ากระเป๋าแล้ว • ขายที่ร้านค้า");
  } else if (tool === 4 && !p && d) {
    if(x===8&&y===8)return say("ลานกลับบ้าน");
    s.tiles[k] = { kind: "ditch" };
    flow();
    say("ขุดแล้ว • เชื่อมกับคลองเพื่อรับน้ำ");
  } else if (tool === 4 && p?.kind === "ditch") {
    delete s.tiles[k];
    flow();
    say("ถมดินแล้ว");
  } else return say("ใช้เครื่องมือนี้กับช่องอื่น");
  s.energy--;
}
