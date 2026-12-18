function drawingTools(g){
  function box(x, y, w, h, col) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  }
  function poly(col, ...a) {
    g.fillStyle = col;
    g.beginPath();
    for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
    g.fill();
  }
  function tile(col, r = 24) {
    poly(col, -r, 0, 0, -r / 2, r, 0, 0, r / 2);
  }
  function oval(x, y, w, h, color) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, 7);
    g.fill();
  }
  function shade(w) {
    oval(2, 0, w, w * 0.36, "#383c2466");
  }
  function shape(path, color, edge = "#502e29", width = 1.3) {
    let q = new Path2D(path);
    g.fillStyle = color;
    g.fill(q);
    if (edge) {
      g.lineWidth = width;
      g.lineJoin = "round";
      g.strokeStyle = edge;
      g.stroke(q);
    }
  }

  function ball(x, y, w, h, a, b) {
    let grad = g.createRadialGradient(
      x - w * 0.28,
      y - h * 0.42,
      0,
      x,
      y,
      Math.max(w, h),
    );
    grad.addColorStop(0, a);
    grad.addColorStop(1, b);
    oval(x, y, w, h, grad);
  }
  return {box,poly,tile,oval,shade,shape,ball};
}
const {box,poly,tile,oval,shade,shape,ball}=drawingTools(g);
let facing=1,moved=-500;
const art = new Image(),
  man = new Image();
art.src = "assets/buildings.png";
man.src = "assets/farmer.png";
const positions = [
  [5, 15, 106, "เล้าไก่"],
  [0, 5, 141, "คอกควาย"],
  [4, -1, 140, "คอกวัว"],
  [16, 6, 54, "บ้านสุนัข"],
  [17, 12, 61, "บ้านแมว"],
  [10, 4, 178, "บ้านไม้"],
  [14, 15, 121, "คอกหมู"],
];
const frames = [
  [8, 22, 469, 458],
  [482, 8, 534, 472],
  [1020, 10, 516, 470],
  [6, 540, 453, 470],
  [467, 505, 490, 485],
  [968, 484, 568, 532],
  [1020, 10, 516, 470],
];
s.outfit = s.outfit === 1 ? 1 : 0;
s.cleared ??= {};
if (!s.wide) {
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) s.land[K(i, j)] = 1;
  s.wide = true;
  s.sites = [];
}
s.sites ??= [];
let yards = new Map();
function footprint(i,x,y){
 const width=[2,3,3,2,2,0,3][i],cells=[];
 for(let a=0;a<width;a++)for(let b=0;b<width;b++)cells.push([x-a,y-b]);
 return cells;
}
const penKinds=[0,1,2,3,4,6];
const reservedSites=new Set();
for(const id of penKinds){
 const site=s.sites[id];
 if(site)for(const cell of s.movedPens?.[id]?footprint(id,...site):[site])reservedSites.add(K(...cell));
}
for (const i of penKinds) {
  let [x, y] = positions[i],
    q = s.sites[i];
  if (q && s.tiles[K(...q)]) {
    s.sites[i] = null;
    q = null;
  }
  if (!q) {
    let choices = [];
    for (let a = -16; a < 32; a++)
      for (let b = -16; b < 32; b++)
        if (
          !(s.pets || []).some((p) => p?.yard?.x === a && p.yard.y === b) &&
          owned(a,b) && !fixed(a, b) &&
          !reservedSites.has(K(a,b)) &&
          !s.tiles[K(a, b)] &&
          (s.x !== a || s.y !== b) &&
          !yards.has(K(a, b))
        )
          choices.push([a, b]);
    let dist = ([a, b]) => Math.hypot(x - a, y - b);
    q = choices.sort((a, b) => dist(a) - dist(b))[0];
    if (q) s.sites[i] = q;
  }
  if (q) yards.set(K(...q), i);
}
function switchSuit() {
  s.outfit=s.shirtOff?0:1-s.outfit;
  s.shirtOff=false;
  save();
  say(s.outfit ? "ชุดชาวสวน • ผ้าโพกหัวและกระบุง" : "ชุดชาวนา • หมวกสานและเสื้อม่อฮ่อม");
}
let gait = 0;
