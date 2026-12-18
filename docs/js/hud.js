const defaults=[0,8,9,2,3,4,10,11,1];
const bindings=new Map([[0,gear[0]],...bag.gear.map(t=>[t,gear[t]]),[1,"เมล็ดที่เลือก"],
 ...crops.map((c,i)=>[20+i,"เมล็ด"+c[0]]),[-1,"🎒 กระเป๋า"],[-2,"🏪 ร้านค้า"],[-3,"🚲 จักรยาน"],[-4,"🐾 สวน"],[-5,"🏡 กลับลาน"],[-6,"🗺 อาคาร"],[-7,"🔍 ซูม"]]);
if(!Array.isArray(s.shortcuts)||s.shortcuts.length!==9||!s.shortcuts.every(t=>bindings.has(t)))s.shortcuts=defaults.slice();
function yardHome(){
 visiting=stroking=null;equip(0);walking=0;s.x=8;s.y=8;say("กลับถึงลานบ้านแล้ว");
}
function bike(){if(ride)equip(0);else mount()}
function runSlot(t){
 if(room>=0||help.open||panel.open)return;
 if(t>=20)return equip(1,t-20);
 if(t>=0)return equip(t);
 [null,()=>equipment(1),()=>showBag(true),bike,gardenMenu,yardHome,buildingList,()=>setZoom(cameraZoom>1?1:1.5)][-t]();
}
function buildBar(){
 const bar=$("bar");bar.replaceChildren();
 const dock=document.createElement("div");dock.className="handDock";
 const useButton=slot(tool,tool?"ใช้ · "+handName():"เลือกถือ",()=>useHand());
 useButton.title="E / Space ใช้ของตรงหน้า";
 dock.append(control("👕 สวมใส่",equipment),useButton);bar.append(dock);
 s.shortcuts.forEach((t,index)=>{
   const id=t>=20?t-20:seed;
   const plant=t===1||t>=20;
   const b=slot(plant?1:t,plant?crops[id][0]+" ×"+bag.seeds[id]:bindings.get(t),()=>runSlot(t));
   b.dataset.key=index+1;
   b.classList.toggle("selected",plant?tool===1&&seed===id:t===tool);
   b.oncontextmenu=e=>{e.preventDefault();settings(index)};
   bar.append(b);
 });
 bar.append(slot(-1,"🎒 กระเป๋า",()=>equipment(1)),slot(-2,"🏪 ร้านค้า",()=>showBag(true)),slot(-9,"⚙ ตั้งปุ่ม",()=>settings()));
}
function settings(start=0){
 keys={};queue=[];
 panel.innerHTML='<strong>ตั้งปุ่มลัด 1–9</strong><p>เดินด้วย WASD หรือปุ่มลูกศร • Shift วิ่ง • I สวมใส่ • E หรือ Space ใช้ของ</p>';
 const rows=document.createElement("div");rows.className="bindings";
 const selects=s.shortcuts.map((t,i)=>{
    const label=document.createElement("label"),sel=document.createElement("select");
    label.append(String(i+1),sel);rows.append(label);
    for(const [n,name] of bindings)sel.add(new Option(name,n));
    sel.value=t;return sel;
 });
 panel.append(rows);
 choice("บันทึกปุ่ม",()=>{s.shortcuts=selects.map(el=>Number(el.value));panel.close();buildBar();save();say("บันทึกปุ่มลัดแล้ว")});
 choice("ค่าเริ่มต้น",()=>selects.forEach((el,i)=>el.value=defaults[i]));
 choice("ยกเลิก",()=>panel.close());
 panel.showModal();selects[start].focus();
}
function control(label,fn,id){
 const el=document.createElement("button");el.textContent=label;el.onclick=fn;if(id)el.id=id;return el;
}
const header=document.querySelector("header"), extras=document.createElement("div");
extras.className="farmExtras";
const seniorToggle=control("",()=>{
 s.pauseSenior=!s.pauseSenior;
 updateSeniorLabel();save();say(seniorToggle.textContent);
});
function updateSeniorLabel(){
 seniorToggle.textContent=s.pauseSenior?"🐾 หยุดวัยสัตว์เมื่อโตเต็มวัย":"🐾 สัตว์แก่ตามวัย";
}
updateSeniorLabel();
extras.append(seniorToggle,control("🏺 ตุ่มน้ำ ฿500",jarMenu),control("📅 ฤดูและตลาด",farmCalendar),control("🌱 โรงเรือน",()=>glassMenu()),control("🌳 สวนไม้",()=>orchardMenu()),...header.querySelectorAll("button"),...$("speed").querySelectorAll("button"),
 control("เลือกอาคาร",buildingList),control("🚲 จักรยานของปู่",bike),control("🏡 กลับลาน",yardHome),control("⚙ ตั้งปุ่ม",()=>settings()));
extras.addEventListener("click",e=>{if(e.target.closest("button"))panel.close()},true);
function farmMenu(){
 jarPlacement=false;
 keys={};queue=[];panel.replaceChildren();
 const h=document.createElement("strong");h.textContent="เมนูฟาร์ม";panel.append(h);
 choice("ปิด ×",()=>panel.close());panel.append(extras);panel.showModal();
}
header.replaceChildren(control("☰ เมนู",farmMenu),$("mapBtn"),$("petMap"),control("🚲",bike,"bikeBtn"),
 control("ปล่อย",()=>{if(heldPet())visitPet(heldPet(),"free")},"putDown"),$("stats"));
$("bikeBtn").title="จักรยานของปู่";
$("putDown").hidden=true;
buildBar();
