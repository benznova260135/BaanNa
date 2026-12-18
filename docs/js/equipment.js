function handName(){
 return tool===1?"เมล็ด"+crops[seed][0]+" ×"+bag.seeds[seed]:gear[tool];
}
const jackets=["เสื้อม่อฮ่อม","เสื้อชาวสวน"];
function equipment(tab=0){
 if(typeof tab!=="number")tab=0;
 cancelStep();keys={};queue=[];panel.replaceChildren();
 const view=document.createElement("div");
 view.className="pack";
 view.innerHTML='<div class="packTop"><b>สัมภาระชาวนา</b><span></span></div><div class="paper"><canvas width="300" height="326"></canvas><div class="worn"></div></div><nav></nav><div class="packGrid"></div><div class="packFoot"></div>';
 const find=q=>view.querySelector(q),top=find(".packTop");
 top.querySelector("span").textContent="⚡ "+s.energy+"   •   ฿"+s.money;
 top.append(control("ปิด ×",()=>panel.close()));
 const ctx=find("canvas").getContext("2d");
 function render(){
   if(!panel.contains(view))return;
   if(!sheet.width){requestAnimationFrame(render);return}
   ctx.save();ctx.translate(126,294);ctx.imageSmoothingQuality="high";
   ctx.fillStyle="#613a2140";ctx.beginPath();ctx.ellipse(0,0,65,14,0,0,7);ctx.fill();
   stride(265,s.outfit,null,0,1,ctx,true);ctx.restore();
 }
 function wear(id){
   s.shirtOff=id===null;
   s.outfit=id??0;save();equipment(0);
 }
 function shirt(id,label,fn){
   const b=control(label,fn),cv=document.createElement("canvas");
   cv.width=cv.height=64;const d=cv.getContext("2d");
   d.lineJoin="round";d.lineWidth=3;d.strokeStyle="#55331d";
   const shape=new Path2D("M20 6Q32 22 44 6L62 19L53 33L48 30V58H16V30L11 33L2 19Z");
   d.fillStyle=id===null?"#fff5d8":id?"#bc4b2c":"#354770";d.fill(shape);d.stroke(shape);
   d.fillStyle="#ffcb68";for(let y=22;y<50;y+=9)d.fillRect(26,y,12,3);
   b.prepend(cv);return b;
 }
 const worn=find(".worn"),grid=find(".packGrid");
 function hold(t,id=seed){
   if(heldPet())return petMenu(heldPet());
   equip(t,id,true);equipment(t===1?2:tab);
 }
 const coat=shirt(s.shirtOff?null:s.outfit,s.shirtOff?"เสื้อ • ว่าง":jackets[s.outfit]+" · ถอด",()=>s.shirtOff?equipment(0):wear(null));
 const hand=slot(tool,tool?handName()+" · เก็บ":"มือ • ว่าง",()=>tool?hold(0):equipment(1));
 worn.append(coat,hand);
 ["เสื้อผ้า","อุปกรณ์","เมล็ด","ผลผลิต"].forEach((label,i)=>{
   const b=control(label,()=>equipment(i));b.setAttribute("aria-pressed",String(i===tab));find("nav").append(b);
 });
 if(tab===0)jackets.forEach((name,i)=>{
   if(s.shirtOff||i!==s.outfit)grid.append(shirt(i,name,()=>wear(i)));
 });
 if(tab===1)for(const t of [...bag.gear,6])if(t!==tool)grid.append(slot(t,gear[t],()=>hold(t)));
 if(tab===2)bag.seeds.forEach((n,i)=>{
   if(n&&!(tool===1&&seed===i))grid.append(slot(1,crops[i][0]+" ×"+n,()=>hold(1,i)));
 });
 if(tab===3)bag.goods.forEach((n,i)=>{
   if(n)grid.append(control(crops[i][0]+" ×"+n,()=>showBag(true)));
 });
 if(!grid.childElementCount)grid.textContent="ไม่มีของในช่องนี้";
 const foot=find(".packFoot");
 foot.append(control("คลัง / ตลาดสัตว์",()=>showBag(false)),control("ร้านเกษตร",()=>showBag(true)),control("กลับฟาร์ม",()=>panel.close()));
 panel.append(view);if(!panel.open)panel.showModal();render();
}
function frontTile(){
 const a=[1,facing>0?1:0,facing,facing>0?0:-1,-1][dir];
 const b=[1,facing>0?0:1,-facing,facing>0?-1:0,-1][dir];
 return [s.x+a,s.y+b];
}
function useHand(tile=frontTile()){
 cancelStep();
 if(room>=0||panel.open||help.open||action)return;
 if(ride)return say("ลงจากจักรยานก่อนใช้ของ");
 if(heldPet())return petMenu(heldPet());
 if(!tool)return equipment();
 visiting=null;
 use(...tile);
}
function toolTarget(tile,x,y){
 const px=x*W/innerWidth,py=y*H/innerHeight;
 for(let n=toolHits.length-1;n>=0;n--){
   const hit=toolHits[n];
   if(hit.tool===tool && Math.abs(px-hit.u)<=hit.r && py>=hit.v-hit.h && py<=hit.v+5)
     return [hit.x,hit.y];
 }
 return tile;
}
let pendingStep=null;
function cancelStep(){
 clearTimeout(pendingStep?.timer);pendingStep=null;
}
function tapOrUse(tile,x,y){
 const first=pendingStep;
 cancelStep();
 if(first&&first.tool===tool&&first.seed===seed&&
   (K(...tile)===K(...first.tile)||Math.hypot(x-first.x,y-first.y)<15)){
   queue=[];return useHand(first.aim);
 }
 queue=[];
 const tap={tile,x,y,tool,seed,aim:toolTarget(tile,x,y)};
 pendingStep=tap;
 tap.timer=setTimeout(()=>{
   if(pendingStep!==tap)return;
   pendingStep=null;
   if(room<0&&!planning&&!panel.open&&!help.open&&!ride&&!heldPet()&&tool===tap.tool)travel(...tile);
 },300);
}
window.addEventListener("blur",cancelStep);
window.addEventListener("keydown",cancelStep,true);
document.addEventListener("pointerdown",e=>{if(e.target!==c)cancelStep()},true);
let pressTile=null;
function touchGround(e,tile){
 if(e.button===2||e.shiftKey)return useHand(tile);
 if(!e.isPrimary||e.button!==0)return;
 const press={tile,id:e.pointerId,x:e.clientX,y:e.clientY};
 pressTile=press;
 c.setPointerCapture(e.pointerId);
 press.timer=setTimeout(()=>{
   if(pressTile!==press)return;
   pressTile=null;
   useHand(tile);
 },370);
}
function cancelGround(){
 if(pressTile)clearTimeout(pressTile.timer);
 pressTile=null;
}
c.onpointercancel=cancelGround;
c.onlostpointercapture=cancelGround;
c.oncontextmenu=e=>e.preventDefault();
c.onpointerup=e=>{
 if(pressTile?.id!==e.pointerId)return;
 const {tile,x,y}=pressTile;
 cancelGround();
 if(room<0&&!panel.open&&!help.open&&Math.hypot(x-e.clientX,y-e.clientY)<18)tapOrUse(tile,x,y);
};
