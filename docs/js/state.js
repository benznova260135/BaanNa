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
// name, seed, base price, first harvest, season (-1 = all), regrowth
const crops = [
 ["ผักบุ้ง",10,25,2,-1,0],["พริก",25,35,4,-1,3],["กะเพรา",15,20,3,-1,2],
 ["แตงกวา",20,30,3,-1,3],["ข้าวหอมมะลิ",30,180,10,1,0],
 ["ข้าวโพด",40,65,7,0,4],["แตงโม",80,280,10,0,0],["แคนตาลูป",120,420,12,0,0],
 ["สับปะรด",150,550,15,0,0],["ฟักทอง",60,220,8,0,0],["ถั่วลิสง",35,110,6,0,0],
 ["มะระ",50,55,6,0,3],["บวบ",45,45,5,0,3],
 ["ข้าวเหนียว",35,210,11,1,0],["ถั่วฝักยาว",30,35,5,1,2],["มะเขือเปราะ",40,50,6,1,3],
 ["มะเขือยาว",45,55,6,1,3],["ฟักเขียว",50,180,8,1,0],["เผือก",55,210,9,1,0],["กระเจี๊ยบเขียว",35,40,5,1,2],
 ["แครอท",30,100,5,2,0],["ผักกาดขาว",25,85,4,2,0],["บรอกโคลี",60,230,7,2,0],
 ["มันฝรั่ง",45,155,6,2,0],["มะเขือเทศ",60,70,7,2,3],["สตรอว์เบอร์รี",150,130,10,2,3],
 ["หอมหัวใหญ่",40,130,6,2,0],["กระเทียม",45,165,7,2,0],["กะหล่ำปลี",45,150,6,2,0],
 ["โหระพา",20,20,3,-1,2],["ตะไคร้",30,40,5,-1,4],["ต้นหอม",15,40,3,-1,0],
 ["ผักชี",20,60,4,-1,0],["ข่า",40,65,7,-1,5],["ขิง",45,145,7,-1,0],
 ["มันสำปะหลัง",40,180,10,-1,0],["มันเทศ",35,120,7,-1,0]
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
// Set when another tab owns the save or a reload is about to replace it.
let saveBlocked = false;
// The game only writes to storage from the house computer (commitSave).
// save() is kept at every call site and now only marks unsaved progress.
let unsaved = !localStorage.baanNaPlay11,
  savedDay = localStorage.baanNaPlay11 ? s.day : null;
function save() {
  if (saveBlocked) return;
  unsaved = true;
  if (typeof showSaveState === "function") showSaveState();
}
function commitSave() {
  if (saveBlocked) return false;
  try {
    s.saveVer = 1;
    s.savedAt = Date.now();
    localStorage.baanNaPlay11 = JSON.stringify(s);
  } catch {
    say("บันทึกไม่ได้ กรุณาตรวจพื้นที่เบราว์เซอร์");
    return false;
  }
  unsaved = false;
  savedDay = s.day;
  if (typeof showSaveState === "function") showSaveState();
  say("บันทึกแล้ว • วันที่ " + s.day);
  return true;
}
addEventListener("beforeunload", (e) => {
  if (!unsaved || saveBlocked) return;
  e.preventDefault();
  e.returnValue = "";
});
function owned(x, y) {
  return s.land[K(F(x), F(y))];
}
function river(x, y) {
  return x === 2 && y !== 7 && y !== 8;
}
function house(x, y) {
  return x >= 8 && x <= 11 && y >= 2 && y <= 5;
}
// The four starting banana clumps were fixed tiles. After migration they are banana nodes.
function tree(x, y) {
  return !s.nodes && legacyTree(x, y);
}
function legacyTree(x, y) {
  return ((x===4&&[3,11,13].includes(y))||(x===13&&y===6)) && !s.cleared[K(x,y)] && !s.tiles[K(x,y)] && !(s.recover[K(x,y)]>s.day);
}
function fixed(x, y) {
  return river(x, y) || x === 2 || house(x, y) || tree(x, y);
}
function rain() {
  return s.day%[7,2,6][season()]===0;
}
// Never spawn a returning tree or boulder under the farmer.
function deferRegrowth(){
  if(resourceAt(s.x,s.y)>=0)s.recover[K(s.x,s.y)]=s.day+1;
}
function sleepDay() {
  for (const t of Object.values(s.tiles))
    if (t.kind === "pond" && t.fed === s.day) t.growth++;
  night();
  const wilted=advanceFields();
  s.day++;
  deferRegrowth();
  if (typeof spawnWild === "function") spawnWild();
  if (typeof irrigate === "function") irrigate();
  const help = typeof morningMarket === "function" ? morningMarket() : "";
  if (room >= 0 && room !== 5) careUI();
  s.t = 0;
  const construction=builderMorning();
  save();
  say(calendarText() + (wilted?" • เหี่ยว "+wilted+" แปลง ใช้เคียวถาง":"") + (rain() ? " • ฝนตก ไม่ต้องรดน้ำ" : " • เช้าวันใหม่")+construction+help);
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
  if (typeof seedChunk === "function") seedChunk(x, y);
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
