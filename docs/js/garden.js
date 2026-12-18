// Keep the original tile coordinates and preserve all previously purchased land.
for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) s.land[K(x, y)] = 1;
const smiles = new WeakMap();
let stroking = null,
  ride = 0,
  digging = false,
  phase = 0,
  rideTime = 0;
function choice(label, fn) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  panel.append(b);
  return b;
}
function gardenTools() {
  const d = document.createElement("p");
  d.textContent =
    "สวน " +
    Object.keys(s.land).length * 256 +
    " ช่อง • ปู่ทิ้งจักรยานคันนี้ไว้ให้หลาน ขี่ไปดูสวนกันนะ";
  panel.append(d);
  choice("🚲 จักรยานของปู่", () => mount(1));

  choice("🐟 ขุดบ่อ 2×2", () => {
    if(heldPet())return petMenu(heldPet());
    equip(4);
    digging = true;
    say("แตะพื้นที่ว่างใกล้ตัว • ขุดบ่อ 2×2 ใช้ 8 พลัง");
  });
  panel.append(document.createElement("hr"));
}
function mount() {
  if(tethered().length)return say("ปล่อยสายจูงก่อนขี่จักรยาน");
  if(heldPet())return petMenu(heldPet());
  equip(0);
  ride = 1;
  action = null;
  rideTime = last;
  keys = {};
  say(
    "🚲 จักรยานของปู่" +
      " • แตะทางหรือใช้ WASD • กดลงรถก่อนทำงาน",
  );
}
function digPond(x, y) {
  if(x<=8&&x>=7&&y<=8&&y>=7)return say("เว้นลานกลับบ้านไว้หนึ่งช่อง")
  if (s.energy < 8) return say("ต้องมีพลัง 8 หน่วย");
  let cells = [
    [x, y],
    [x + 1, y],
    [x, y + 1],
    [x + 1, y + 1],
  ];
  if (
    !cells.every(
      ([a, b]) =>
        Math.hypot(a - s.x, b - s.y) <= 4 &&
        (a !== s.x || b !== s.y) &&
        free(a, b) && !s.tiles[K(a,b)] &&
        !fixed(a, b) &&
        !weed(a, b),
    )
  )
    return say("ต้องใช้ที่ว่าง 2×2 ในระยะ 4 ช่อง • ถางหญ้าหรือเปลี่ยนจุด");
  const root = K(x, y);
  for (let [a, b] of cells) s.tiles[K(a, b)] = { kind: "pond", root };
  Object.assign(s.tiles[root], { growth: 0, fish: 0 });
  s.energy -= 8;
  digging = false;
  save();
  say("ขุดบ่อแล้ว • แตะบ่อเพื่อปล่อยลูกปลานิล");
}
function pondMenu(x, y) {
  if (Math.hypot(x - s.x, y - s.y) > 4) return say("เดินไปใกล้ขอบบ่อก่อน");
  const root = s.tiles[K(x, y)].root,
    t = s.tiles[root];
  keys = {};
  panel.innerHTML = "<strong>🐟 บ่อปลานิล</strong> ";
  choice("ปิด ×", () => panel.close());
  const d = document.createElement("p");
  d.textContent = t.fish
    ? "ปลา 3 ตัว • โต " +
      t.growth +
      "/3 วัน • " +
      (t.growth >= 3
        ? "พร้อมขาย"
        : t.fed === s.day
          ? "ให้อาหารแล้ว"
          : "ให้อาหารวันละครั้ง")
    : "บ่อว่าง • ให้อาหาร 3 วันแล้วขายได้ 210 ฿";
  panel.append(d);
  // Re-check at click time: a stale button must not charge or pay twice.
  function paid(label, cost, fn, ok = () => true) {
    choice(label, () => {
      if (s.money < cost || !ok()) return pondMenu(x, y);
      s.money -= cost;
      fn();
      save();
      pondMenu(x, y);
    }).disabled = s.money < cost;
  }
  if (!t.fish) {
    paid("ปล่อยลูกปลา 3 ตัว • 60 ฿", 60, () => (t.fish = 3), () => !t.fish);
    choice("ถมบ่อ", () => {
      if (!confirm("ถมบ่อว่างนี้หรือไม่?")) return;
      for (const k in s.tiles)
        if (s.tiles[k].kind === "pond" && s.tiles[k].root === root)
          delete s.tiles[k];
      panel.close();
      save();
    });
  } else if (t.growth >= 3)
    paid("จับขายทั้งบ่อ +210 ฿", -210, () => {
      t.fish = t.growth = 0;
      delete t.fed;
    }, () => t.fish && t.growth >= 3);
  else if (t.fed !== s.day) paid("ให้อาหาร 10 ฿", 10, () => (t.fed = s.day), () => t.fish && t.fed !== s.day && t.growth < 3);
  if (!panel.open) panel.showModal();
}
// Painted pond without fish; fish are drawn separately so an empty pond stays empty.
const pondArt=new Image();
pondArt.src="assets/pond30.webp";
function drawPondArt(t){
  const k=.35,w=pondArt.naturalWidth/3,h=pondArt.naturalHeight;
  // Anchor the water centre on the middle of the 2x2 footprint (12px above the front tile).
  g.drawImage(pondArt,season()*w,0,w,h,-149.5*k,-12-119*k,w*k,h*k);
  if(!t?.fish)return;
  const r=3+t.growth*.7;
  for(let i=0;i<t.fish;i++){
    const a=last/(1500+i*260)+i*2.1,dir=Math.cos(a)>0?-1:1;
    g.save();
    g.translate(-4+20*Math.sin(a),-13+7*Math.sin(a*1.7+i));
    g.scale(dir,1);g.globalAlpha=.92;
    poly("#f09a46",-r,0,-r-3.5,-2.6,-r-3.5,2.6);
    ball(0,0,r,r*.5,"#fff1d4","#f07a2e");
    oval(r*.55,-.3,.7,.7,"#362314");
    g.restore();
  }
}
function drawPond(p, x, y) {
  const t = s.tiles[p.root],
    a = last / 680 + x + y;
  if(pondArt.naturalWidth){
    const [px,py]=p.root.split(",").map(Number);
    if(x===px+1&&y===py+1)drawPondArt(t);
    return;
  }
  tile("#2d746d", 25);
  tile(["#4da79a","#40b6bc","#59acae"][season()], [18,24,21][season()]);
  oval(3, 2, 12, 4, "#299ca9");
  oval(7, -5, 5, 2, "#bdf5dc");
  if (K(x, y) === p.root) {
    oval(-5, 1, 8, 4, "#72b650");
    oval(-6, -2, 3, 2, "#ffd8ed");
    return;
  }
  if (!t?.fish) return;
  g.save();
  g.translate(8 * Math.cos(a), 3 * Math.sin(a));
  g.scale(Math.sin(a) > 0 ? -1 : 1, 1);
  let r = 3 + t.growth;
  poly("#ffbd57", -r, 0, -r - 4, -3, -r - 4, 3);
  ball(0, 0, r, r * 0.52, "#fff4c5", "#fa7828");
  oval(r * 0.55, 0, 0.8, 0.8, "#362314");
  g.restore();
}
function celebrate(p) {
  smiles.set(p, performance.now());
  tone(900, 0.19);
  tone(1240, 0.18, "sine", 0.1);
}
function happy(p) {
  return performance.now() - smiles.get(p) < 1900;
}
function strokePath(path, color, width) {
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke(new Path2D(path));
}
function patYard(p) {
  const dx = p.yard.x - s.x,
    dy = p.yard.y - s.y;
  if (Math.hypot(dx, dy) > 2) return say("เข้าใกล้สัตว์ในระยะ 2 ช่องก่อน");
  queue = [];
  face(dx - dy, dx + dy);
  const first = p.pat !== s.day;
  if (first) p.love = Math.min(100, p.love + 3);
  p.pat = s.day;
  stroking = p;
  celebrate(p);
  save();
  speakPet(p,"เก่งมาก "+p.name+"!"+(first?"  +3 ♥":""));
  say(p.name + " ดีใจ" + (first ? " +3 ♥" : ""));
}
function drawRide() {
  const go = performance.now() < walking;
  if (go) phase += Math.min(60, last - rideTime) * (0.016);
  rideTime = last;
  g.save();
  shade(27);
  g.scale(facing, 1);
  const ink = "#302532",
    paint = "#198979";
  for (const j of [-18, 18]) {
    g.save();
    g.translate(j, -10);
    g.rotate(phase);
    oval(0, 0, 11, 11, ink);
    oval(0, 0, 9, "#c8e4d6");
    strokePath(
      "M-8 0H8 M0 -8V8 M-6 -6L6 6M-6 6L6 -6",
      "#81949c",
      1.2,
    );
    g.restore();
  }
  strokePath(
    "M-18 -10L-7 -24L0 -10H-18L-7 -24H12L0 -10 M18 -10L10 -31H5",
    ink,
    3.8,
  );
  strokePath(
    "M-18 -10L-7 -24L0 -10H-18L-7 -24H12L0 -10 M18 -10L10 -31H5",
    paint,
    2,
  );
  {
    box(13, -30, 11, 7, "#c58640");
    box(12, -31, 13, 2, "#ffd381");
  }
  strokePath("M-16 -26H-2", ink, 5);
  const x = 6 * Math.cos(phase),
    y = -11 + 6 * Math.sin(phase);
  strokePath("M-7 -25L4 -22L" + x + " " + y, ink, 6);
  strokePath("M" + x + " " + y + "h5", "#8b4821", 4);
  g.translate(0, go ? Math.sin(phase * 2) * (1.4) : 0);
  strokePath("M-7 -29L-4 -39", s.outfit ? "#974328" : "#214d81", 13);
  strokePath("M-10 -37L-2 -33", "#ff5945", 3);
  strokePath("M-4 -37L4 -30H11", "#2e6596", 5);
  oval(11, -30, 3, 3, "#ffbf7c");
  ball(-3, -46, 10, 10, "#754327", ink);
  ball(0, -45, 8, 7, "#ffdf9d", "#d67b3c");
  oval(4, -46, 1.4, 2, ink);
  {
    ball(-3, -55, 10, 7, "#ffeb91", "#ba6719");
    ball(-3, -51, 16, 3, "#fff1a1", "#c67017");
  }
  g.restore();
}

