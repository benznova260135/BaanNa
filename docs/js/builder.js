// The site coordinate is the door. Keep older one-tile saves intact until moved.
let planning=null;
const moveRates=[100,200,200,50,50,0,160];
const buildRates=[
 [[600,8,4,2],[1400,16,8,3]],
 [[1000,12,6,2],[2200,24,12,4]],
 [[1000,12,6,2],[2200,24,12,4]],
 [[350,4,2,1],[800,8,4,2]],
 [[350,4,2,1],[800,8,4,2]],
 [[2500,20,10,3],[6000,40,20,5]],
 [[800,10,5,2],[1800,20,10,4]]
];
s.buildLv=positions.map((_,i)=>[2,3].includes(s.buildLv?.[i])?s.buildLv[i]:1);
s.movedPens=moveRates.map((_,i)=>s.movedPens?.[i]===true);

function indexPens(){
 yards.clear();
 penKinds.forEach(i=>{
  const q=s.sites[i];
  if(!q)return;
  for(const cell of s.movedPens[i]?footprint(i,...q):[q])yards.set(K(...cell),i);
 });
}
indexPens();
function moveCost(i){return moveRates[i]*s.buildLv[i]}
function siteError(i,x,y){
 const q=s.sites[i];
 if(q[0]===x&&q[1]===y)return "ตำแหน่งเดิม";
 const pets=outsidePets();
 for(const [a,b] of footprint(i,x,y)){
  const k=K(a,b);
  if(!owned(a,b))return "นอกที่ดิน";
  if(fixed(a,b)||k==="8,8")return "ทับทางน้ำ ต้นไม้ หรือพื้นที่สงวน";
  if(yards.has(k)&&yards.get(k)!==i)return "ทับคอกอื่น";
  if(s.tiles[k])return "ทับแปลงหรือบ่อน้ำ";
  if(resourceAt(a,b)>=0)return "เก็บไม้หรือหินออกก่อน";
  if((s.x===a&&s.y===b)||pets.some(p=>p.yard.x===a&&p.yard.y===b))return "มีคนหรือสัตว์อยู่";
 }
 if(![[x+1,y],[x,y+1]].some(([a,b])=>free(a,b)&&!fixed(a,b)))return "เว้นทางเข้าด้านหน้า";
 return "";
}
const planner=document.createElement('aside');
planner.id="planner";
planner.innerHTML='<strong></strong><div role="status"></div><div class="panKeys"></div><button id="moveOK">ยืนยันย้าย</button><button id="moveCancel">ยกเลิก</button>';
document.body.append(planner);
const panDirs={KeyW:[-1,-1],KeyS:[1,1],KeyA:[-1,1],KeyD:[1,-1]};
function panPlan(code){
 const [a,b]=panDirs[code];
 planning.cx+=a;planning.cy+=b;
 planning.x+=a;planning.y+=b;
 draw();
}
for(const [code,label] of [["KeyA","←"],["KeyW","↑"],["KeyS","↓"],["KeyD","→"]])
 planner.querySelector(".panKeys").append(control(label,()=>panPlan(code)));
function beginMove(i){
 if(s.job?.i===i||!s.sites[i])return;
 const [x,y]=s.sites[i];
 keys={};queue=[];visiting=null;walking=0;cancelGround();panel.close();
 planning={i,x,y,cx:x,cy:y,zoom:cameraZoom};
 cameraZoom=null;resize();
 document.body.classList.add("planning");
 planner.querySelector("strong").textContent="ย้าย"+positions[i][3]+" · ฿"+moveCost(i)+" · แตะเลือกจุด / WASD เลื่อนแผนที่";
 draw();
}
function endMove(){
 cameraZoom=planning.zoom;planning=null;focusTile=null;keys={};
 document.body.classList.remove("planning");resize();draw();
}
function movePreview(){
 const {i,x,y}=planning,err=siteError(i,x,y);
 const u=W/2+(x-y-camX+camY)*24,v=H/2+(x+y-camX-camY)*12;
 const color=err?"#ff6057":"#60ef96";
 for(const [a,b] of footprint(i,x,y)){
   place(u+(a-b-x+y)*24,v+(a+b-x-y)*12);
   tile(color+"88",23);g.strokeStyle=color;g.lineWidth=1.5;g.stroke();
 }
 place(u,v);g.save();g.globalAlpha=.54;shelter(i);g.restore();
 oval(0,5,7,3,color);place(0,0);
 const text=(err||"วางได้")+" · ("+x+", "+y+")"+(s.money<moveCost(i)?" · เงินไม่พอ":"");
 const status=planner.querySelector('[role=status]');
 if(status.textContent!==text)status.textContent=text;
 status.style.color=err?"#ffb39e":"#aaffbb";
 $("moveOK").disabled=!!err||s.money<moveCost(i);
}
function commitMove(){
 if(!planning)return;
 const {i,x,y}=planning;
 if(siteError(i,x,y)||s.money<moveCost(i)||s.job?.i===i)return;
 s.money-=moveCost(i);
 for(const cell of footprint(i,x,y)){s.cleared[K(...cell)]=1;delete s.hits[K(...cell)];if(s.nodes?.[K(...cell)]?.t===-1)delete s.nodes[K(...cell)]}
 s.sites[i]=[x,y];s.movedPens[i]=true;indexPens();
 endMove();save();say("ย้าย"+positions[i][3]+" แล้ว • เหลือ ฿"+s.money);
}
$("moveOK").onclick=commitMove;
$("moveCancel").onclick=()=>{endMove();buildingList()};
function planKey(e){
 e.preventDefault();
 if(e.code==="Escape")return $("moveCancel").click();
 if(e.code==="Enter"&&!e.repeat)return commitMove();
 const code=({ArrowLeft:"KeyA",ArrowRight:"KeyD",ArrowUp:"KeyW",ArrowDown:"KeyS"})[e.code]||e.code;
 if(Object.hasOwn(panDirs,code))panPlan(code);
}
function pointPlan(e){
 [planning.x,planning.y]=target(e);if(planning.locked)draw();
}
function quote(i){
 const lv=s.buildLv[i],price=buildRates[i][lv-1];
 if(!price)return;
 const [fee,wood,stone,days]=price;
 const have=n=>s.materials[n]+s.store[n];
 const allowed=()=>!s.job&&s.money>=fee&&have(0)>=wood&&have(2)>=stone&&s.buildLv[i]===lv;
 const perk=i===5?"นอนแล้วฟื้นพลังเต็ม "+(lv===1?120:150)+" หน่วย":
   lv===1?"รางใหม่ • ให้อาหารเองได้ 7 ♥ ต่อวัน":"รางอัตโนมัติ • เติมอาหารตอนเช้าจากเสบียงวันละ 1 ส่วนถ้ามี";
 panel.innerHTML='<strong>ช่างชิด · ใบเสนอราคา</strong>';
 const details=document.createElement("p");
 details.innerText=positions[i][3]+" ระดับ "+lv+" → "+(lv+1)+"\nเพิ่ม"+(i===5?(lv===1?"มุมน้ำดื่ม":"โต๊ะช่าง"):(lv===1?"มุมเสบียง":"มุมดูแลขน"))+(i!==5?" • ความจุ "+capacity(i)+" → "+limits[i][lv]+" ตัว":"")+"\n"+perk+"\nค่าแรง ฿"+fee+" / มี ฿"+s.money+"\nไม้ "+wood+" / มี "+have(0)+" · หิน "+stone+" / มี "+have(2)+"\nใช้เวลา "+days+" วัน • เสร็จเช้าวันที่ "+(s.day+days)+"\nจ่ายตอนจ้าง ใช้วัสดุในกระเป๋าก่อนคลัง เข้าอาคารได้ระหว่างซ่อม";
 panel.append(details);
 choice("กลับ",buildingList);
 choice(s.job?"ช่างกำลังทำงาน":allowed()?"จ้างช่าง ฿"+fee:"เงินหรือวัสดุไม่พอ",()=>{
  if(!allowed())return;
  for(const [n,count] of [[0,wood],[2,stone]]){
   const used=Math.min(count,s.materials[n]);s.materials[n]-=used;s.store[n]-=count-used;
  }
  s.money-=fee;s.job={i,due:s.day+days};save();buildingList();
 }).disabled=!allowed();
}
function builderMorning(){
 let notice="";
 if(s.job&&s.day>=s.job.due){
  const i=s.job.i;
  s.buildLv[i]=Math.min(3,s.buildLv[i]+1);s.job=null;
  if(room===i)updateBays();
  notice=" • ช่างต่อเติม"+positions[i][3]+" เสร็จแล้ว";
 }
 s.pets.forEach((p,slot)=>{
  const i=petKind(slot);
  const food=foodId(i);
  if(p&&s.buildLv[i]===3&&p.fed!==s.day&&s.food[food]>0){
    s.food[food]--;p.fed=s.day;p.love=Math.min(100,p.love+7);
  }
 });
 s.energy=[0,100,120,150][s.buildLv[5]];
 return notice;
}
