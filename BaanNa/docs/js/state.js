const $ = (id) => document.getElementById(id),
  c = $("view"),
  g = c.getContext("2d"),
  help = $("help"),
  N = 16,
  K = (x, y) => x + "," + y,
  F = (x) => Math.floor(x / N);
let s = {
  x: 8,
  y: 8,
  land: { "0,0": 1 },
  tiles: {},
  money: 1500,
  day: 1,
  t: 0,
  energy: 100,
};
try {
  s = JSON.parse(localStorage.baanNaPlay11) || s;
} catch {}
const crops = [
  ["ผักบุ้ง", 10, 25, 2],
  ["พริก", 25, 70, 4],
  ["กะเพรา", 15, 40, 3],
  ["แตงกวา", 20, 55, 3],
  ["ข้าว", 30, 90, 5],
];
let tool = 8,
  seed = 0,
  W,
  H,
  scale,
  keys = {},
  last = 0,
  step = 0;
function say(t) {
  $("msg").textContent = t;
}
function backup() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(s)], { type: "application/json" }),
  );
  a.download = "BaanNa-Day" + s.day + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function save() {
  try {
    localStorage.baanNaPlay11 = JSON.stringify(s);
    say("บันทึกแล้ว • วันที่ " + s.day);
  } catch {
    say("บันทึกไม่ได้ กรุณาตรวจพื้นที่เบราว์เซอร์");
  }
}
function owned(x, y) {
  return s.land[K(F(x), F(y))];
}
function river(x, y) {
  return x === 2 && y !== 7 && y !== 8;
}
function house(x, y) {
  return x >= 8 && x <= 11 && y >= 2 && y <= 5;
}
function tree(x, y) {
  return ((x===4&&[3,11,13].includes(y))||(x===13&&y===6)) && !s.cleared[K(x,y)] && !s.tiles[K(x,y)] && !(s.recover[K(x,y)]>s.day);
}
function fixed(x, y) {
  return river(x, y) || x === 2 || house(x, y) || tree(x, y);
}
function rain() {
  return s.day % 4 === 0;
}
// Never spawn a returning tree or boulder under the farmer.
function deferRegrowth(){
  if(resourceAt(s.x,s.y)>=0)s.recover[K(s.x,s.y)]=s.day+1;
}
function sleepDay() {
  for (const t of Object.values(s.tiles))
    if (t.kind === "pond" && t.fed === s.day) t.growth++;
  night();
  for (let p of Object.values(s.tiles))
    if (p.kind === "plant") {
      if (p.wet || rain()) p.age++;
      p.wet = false;
    }
  s.day++;
  deferRegrowth();
  if (room >= 0 && room !== 5) careUI();
  s.t = 0;
  const construction=builderMorning();
  save();
  say("วันที่ " + s.day + (rain() ? " • ฝนตก ไม่ต้องรดน้ำ" : " • เช้าวันใหม่")+construction);
}
const dirs = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
function buy(x, y) {
  if (s.land[K(x, y)]) return say("มีที่ดินแปลงนี้แล้ว");
  if (!dirs.some(([a, b]) => s.land[K(x + a, y + b)]))
    return say("เลือกแปลงที่ติดกับที่เดิม");
  s.land[K(x, y)] = 1;
  save();
  say("เพิ่มพื้นที่ 16 × 16 ช่อง • รวม " + Object.keys(s.land).length * 256 + " ช่อง");
}
dirs.forEach(([a, b], i) => {
  let el = document.createElement("button");
  el.textContent = "เพิ่ม " + ["↘", "↖", "↙", "↗"][i];
  el.onclick = () => {
    buy(F(s.x) + a, F(s.y) + b);
    help.close();
  };
  $("buy").append(el);
});
