const symbols = ["🐔", "🐃", "🐄", "🐕", "🐈", "🏠","🐷"];
let room = -1,
  rx = 256,
  ry = 390,
  ox,
  oy,
  unit;
const signs = positions.map((pos, i) => {
  let el = document.createElement("button");
  el.className = "sign";
  el.textContent = symbols[i];
  el.title = "เข้า" + pos[3];
  el.setAttribute("aria-label", el.title);
  el.onclick = () => enter(i);
  $("doors").append(el);
  return el;
});
function buildingList(){
 keys={};queue=[];
 panel.innerHTML='<strong>อาคารและช่างชิด</strong> <button onclick="panel.close()">ปิด ×</button>';
 const msg=document.createElement("p");
 msg.textContent="฿"+s.money+" • "+(s.job?"กำลังต่อเติม"+positions[s.job.i][3]+" เสร็จวันที่ "+s.job.due:"เลือกชื่อเพื่อเข้าอาคาร • ย้ายทันทีเมื่อยืนยัน รวมค่าถางหญ้า");
 panel.append(msg);
 positions.forEach((p,i)=>{
  const row=document.createElement("div");row.className="siteRow";
  row.append(control(symbols[i]+" "+p[3]+" · "+s.buildLv[i],()=>{panel.close();enter(i)}));
  if(i!==5){
    const move=control("ย้าย ฿"+moveCost(i),()=>beginMove(i));
    move.disabled=s.job?.i===i;row.append(move);
  }
  if(s.buildLv[i]<3)row.append(control(s.job?.i===i?"กำลังสร้าง":"ขยาย ฿"+buildRates[i][s.buildLv[i]-1][0],()=>quote(i)));
  else row.append("ระดับสูงสุด");
  panel.append(row);
 });
 if(!panel.open)panel.showModal();
}
function enter(i) {
  $("speech").hidden=true;
  if(heldPet())return petMenu(heldPet());
  visiting=stroking=null;
  ride = 0;
  digging = false;
  queue = [];
  walking = 0;
  action = null;
  if (room >= 0) return;
  carry = follow = false;
  selectedSlot=i===5?-1:s.pets.indexOf(residents(i).find(p=>!p.yard)||residents(i)[0]);
  room = i;
  resetRoomView();
  rx = 256;
  ry = 385;
  keys = {};
  step = performance.now() + 240;
  document.body.classList.add("inside");
  updateBays();
  $("actions").hidden = i !== 5;
  $("info").textContent =
    i === 5
      ? "แตะเตียงเพื่อนอน ตู้เพื่อเปลี่ยนชุด หรือคอมเพื่อบันทึกเกม"
      : "แตะพื้นเพื่อเดิน • เดินลงกลางประตูเพื่อออก";
  careUI();
  draw();
}
function leave() {
  $("speech").hidden=true;
  room = -1;
  walking = 0;
  keys = {};
  step = performance.now() + 240;
  document.body.classList.remove("inside");
  resetRoomView();
  $("zoomLevel").textContent=Math.round(cameraZoom*100)+"%";
  say("กลับมาที่ฟาร์ม • แตะป้ายเพื่อเข้าอาคาร");
  draw();
}
let lastIndoorX=256,lastIndoorY=385;
function roomPosition(){
 const f=Math.max(0,Math.min(1,(walking-performance.now())/duration));
 return [rx+(lastIndoorX-rx)*f,ry+(lastIndoorY-ry)*f];
}
function roomMove(x, y) {
  [lastIndoorX,lastIndoorY]=roomPosition();
  gait ^= 1;
  face(...floorPoint(x-rx,y-ry));
  duration = Math.min(560,Math.max(108,Math.hypot(x-rx,y-ry)*3));
  walking = performance.now() + duration;
  ry = Math.max(room===5?238:150, Math.min(473, y));
  rx = Math.max(63,roomLimitX(ry,24),Math.min(roomWidth()-63,x));
  if (y >= 470 && Math.abs(rx - 256) < 63) {
    if ((carry || follow) && room !== 5) takeOut(selectedSlot, carry?"held":"follow");
    else leave();
  }
}
function indoorTap(e) {
  if(sip)return;
  const u=(e.clientX-ox)/unit,v=(e.clientY-oy)/unit;
  const [x,y]=floorPick(u,v);
  if(room===5&&s.homeJar){
    const [a,b]=floorPoint(...homeJar);
    if(Math.abs(u-a)<56&&v>b-113&&v<b+12)return drinkWater(...homeJar);
  }
  const [exitU,exitV]=floorPoint(256,480);
  if(Math.abs(u-exitU)<54&&Math.abs(v-exitV+12)<20)return roomMove(256,480);
  if(room!==5&&tapHerd(u,v))return;
  if(room===5){
    for(let n=0;n<bayCount();n++){
      const [a,b]=floorPoint(592+n*160,82);
      if(Math.abs(u-a)<79&&v>b-112&&v<b+20)return bayAction(n);
    }
    for(const piece of roomLayouts[room]){
      if(!furnitureHit(piece,u,v))continue;
      if(piece.kind==="bed")return rest();
      if(piece.kind==="wardrobe")return changeInside();
      if(piece.kind==="desk")return computerMenu();
    }
  }
  if (x < 0 || x > roomWidth() || y < 0 || y > 512) return;
  roomMove(x, y);
}
function rest() {
  sleepDay();
  $("info").textContent = "ตื่นแล้ว • วันที่ " + s.day + " • พลังงาน " + s.energy;
}
function changeInside() {
  switchSuit();
  $("info").textContent = s.outfit ? "ชุดชาวสวน" : "ชุดชาวนา";
}
function labelDoors() {
  for (let i = 0; i < positions.length; i++) {
    let node = signs[i],
      q = i === 5 ? [10, 4] : s.sites[i];
    if (!q) {
      node.hidden = true;
      continue;
    }
    let [x, y] = q,
      u = ((W / 2 + (x - y - camX + camY) * 24) * innerWidth) / W,
      v = ((H / 2 + (x + y - camX - camY) * 12 + 5) * innerHeight) / H;
    node.hidden = u < 14 || v < 95 || u > innerWidth-14 || v > innerHeight-112;
    node.style.left = u + "px";
    node.style.top = v + "px";
  }
}
