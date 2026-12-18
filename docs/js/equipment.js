function handName(){
 return tool===1?"เมล็ด"+crops[seed][0]+" ×"+bag.seeds[seed]:gear[tool];
}
function equipment(){
 keys={};queue=[];panel.replaceChildren();
 const row=document.createElement("div");
 row.className="row";
 row.innerHTML="<strong>ตัวละครและอุปกรณ์</strong>";
 row.append(control("ปิด ×",()=>panel.close()));
 panel.append(row);
 const card=document.createElement("div");
 card.className="loadout";
 const portrait=document.createElement("canvas");
 portrait.width=270;portrait.height=318;
 const ctx=portrait.getContext("2d");
 function render(){
   if(!panel.contains(card))return;
   if(!sheet.width){requestAnimationFrame(render);return}
   ctx.save();
   ctx.translate(120,292);
   ctx.imageSmoothingQuality="high";
   stride(265,s.outfit,null,0,1,ctx,true);
   ctx.restore();
 }
 const slots=document.createElement("div");
 const outfit=control("ชุด · "+(s.outfit?"ชาวสวน":"ชาวนา")+" ⇄",()=>{switchSuit();equipment()});
 const hand=slot(tool,"มือ · "+handName(),()=>equip(0));
 hand.title="เก็บของเข้ากระเป๋า";
 slots.append(outfit,hand,control("เก็บของในมือ",()=>equip(0)));
 card.append(portrait,slots);panel.append(card);render();
 const note=document.createElement("p");
 note.textContent="เลือกของที่จะถือ • กดใช้หรือ E ที่ช่องตรงหน้า";
 panel.append(note);
 const belt=document.createElement("section");
 for(const t of bag.gear)belt.append(slot(t,gear[t],()=>equip(t)));
 panel.append(belt);
 bag.seeds.forEach((n,id)=>{
   if(!n)return;
   const b=slot(1,crops[id][0]+" ×"+n,()=>equip(1,id));
   b.classList.toggle("selected",tool===1&&seed===id);
   panel.append(b);
 });
 choice("🎒 กระเป๋า",()=>showBag(false));
 if(!panel.open)panel.showModal();
}
function frontTile(){
 const a=[1,facing>0?1:0,facing,facing>0?0:-1,-1][dir];
 const b=[1,facing>0?0:1,-facing,facing>0?-1:0,-1][dir];
 return [s.x+a,s.y+b];
}
function useHand(tile=frontTile()){
 if(room>=0||panel.open||help.open||action)return;
 if(ride)return say("ลงจากจักรยานก่อนใช้ของ");
 if(heldPet())return petMenu(heldPet());
 if(!tool)return equipment();
 visiting=null;
 use(...tile);
}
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
 if(room<0&&!panel.open&&!help.open&&Math.hypot(x-e.clientX,y-e.clientY)<18)travel(...tile);
};
