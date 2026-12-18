// Slots 0–4 retain the original save order. Each subsequent row adds one of each kind.
// The eighth chicken occupies slot 35. Pigs follow the legacy range.
const petKind=slot=>slot>=36?6:slot%5;
const limits=[[3,5,8],[2,3,4],[2,3,4],[1,2,3],[1,2,3],null,[2,3,4]];
const capacity=i=>limits[i][s.buildLv[i]-1];
const residents=i=>s.pets.filter((p,k)=>p&&petKind(k)===i);
const kindOf=p=>petKind(s.pets.indexOf(p));
let selectedSlot=-1;
const currentPet=()=>room>=0&&room!==5&&petKind(selectedSlot)===room?s.pets[selectedSlot]:null;
const penStates=new WeakMap();
function buyAnimal(i){
 if(residents(i).length>=capacity(i)||s.money<costs[i])return;
 let slot=i===6?36:i;
 while(s.pets[slot])slot+=i===6?1:5;
 const p=baby(i);
 const base=p.name;let suffix=2;
 while(residents(i).some(a=>a.name===p.name))p.name=base+" "+suffix++;
 s.money-=costs[i];s.pets[slot]=p;
 if(room===i&&!carry&&!follow)selectedSlot=slot;
 return p;
}
function selectAnimal(p){
 if((carry||follow)&&currentPet()!==p){careUI("วางหรือหยุดจูงตัวเดิมก่อน");return false}
 selectedSlot=s.pets.indexOf(p);careUI();return true;
}
function herdControls(ui){
 const list=residents(room),bar=document.createElement("div");
 bar.className="herdBar";
 const sel=document.createElement("select");sel.setAttribute("aria-label","เลือกสัตว์ในคอก");
 list.forEach(p=>{
  const opt=document.createElement("option");
  opt.value=s.pets.indexOf(p);opt.textContent=p.name+(p.yard?" (สวน)":p.fed===s.day?" ✓":" • หิว");
  sel.append(opt);
 });
 sel.value=selectedSlot;sel.disabled=!list.length||carry||follow;
 sel.onchange=()=>selectAnimal(s.pets[Number(sel.value)]);
 bar.append(list.length+"/"+capacity(room)+" ตัว",sel,control("ตลาด",()=>petShop()));
 const feed=control("เติมทุกช่อง",feedHerd);
 feed.disabled=carry||follow||!list.some(p=>!p.yard&&p.fed!==s.day);
 bar.append(feed);ui.append(bar);
}
function feedOne(p){
 if(!p||p.yard||p.fed===s.day||s.food[foodId()]<=0)return false;
 s.food[foodId()]--;p.fed=s.day;
 p.love=Math.min(100,p.love+(s.buildLv[room]>=2?7:5));
 const state=penStates.get(p);
 if(state)state.chew=performance.now()+4300;
 return true;
}
function feedHerd(){
 const hungry=residents(room).filter(p=>!p.yard&&p.fed!==s.day);
 let count=0;
 for(const p of hungry)if(feedOne(p))count++;
 save();careUI("เติมแล้ว "+count+" ช่อง • อาหารเหลือ "+s.food[foodId()]+(count<hungry.length?" • อาหารไม่พอ อีก "+(hungry.length-count)+" ตัวหิว":""));
}
function renameAnimal(p){
 panel.innerHTML='<label>ชื่อสัตว์ <input maxlength="20" id="petName"></label><p id="nameError"></p>';
 const input=$("petName");input.value=p.name;
 const submit=()=>{
   const name=input.value.trim();
   if(!name||residents(room).some(a=>a!==p&&a.name===name)){
     $("nameError").textContent="ใส่ชื่อที่ยังไม่ซ้ำในคอกนี้";return;
   }
   p.name=name;panel.close();save();careUI();
 };
 choice("ตกลง",submit);choice("ยกเลิก",()=>panel.close());
 input.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)submit()};
 panel.showModal();input.focus();input.select();
}
function stalls(){
 const list=residents(room),count=capacity(room);
 const start=roomLimitX(troughFront+50,20),w=(roomWidth()-start-30)/count;
 return Array.from({length:count},(_,n)=>({p:list[n],n,w,x:start+(n+.5)*w}));
}
function stateFor({p,x,n}){
 if(!penStates.has(p))penStates.set(p,{x,y:315+n%2*39,next:0,chew:0});
 return penStates.get(p);
}
function tapHerd(u,v){
 const list=stalls();
 // Pick the opening and front board using the same dimensions as the art.
 const [x,y]=floorPick(u,v+16);
 for(const row of list){
   if(Math.abs(x-row.x)>Math.min(troughRadius(row.w)+7,row.w/2)||
      y<troughFront-troughDepth-20||y>troughFront+20)continue;
   if(!row.p)petShop();
   else if(selectAnimal(row.p)&&!row.p.yard)care("feed");
   return true;
 }
 const hit=list.filter(a=>a.p&&!a.p.yard&&!(a.p===currentPet()&&carry)).find(a=>{
   const pos=stateFor(a);
   const [x,y]=floorPoint(pos.x,pos.y);
   const size=petScale(a.p,room)*roomActorScale;
   return Math.abs(u-x)<Math.min(size*.48,a.w*.48)&&v<=y+4&&v>y-size*.94;
 });
 if(!hit)return false;
 if(selectAnimal(hit.p))care("talk");
 return true;
}
function pen(actors){
 const rows=stalls(),now=performance.now(),live=[];
 rows.forEach(trough);
 for(const row of rows){
  const {p,x,w}=row;
  if(!p||p.yard||(p===currentPet()&&carry))continue;
  const pos=stateFor(row),m=movement(p),linked=p===currentPet()&&follow;
  if(linked||now<pos.chew){
   pos.tx=linked?Math.min(roomWidth()-65,Math.max(65,rx-58*facing)):x;
   pos.ty=linked?Math.min(430,ry+10):troughFront+50;pos.next=0;
  }else if(now>pos.next){
   pos.tx=Math.max(126,x+(Math.random()-.5)*Math.max(12,w-95));
   pos.ty=220+Math.random()*144;pos.next=now+2000+Math.random()*2400;
  }
  pos.tx=Math.max(pos.tx,roomLimitX(pos.ty,22));
  const dx=pos.tx-pos.x,dy=pos.ty-pos.y,len=Math.hypot(dx,dy);
  const rest=restPet(p,room,!linked&&now>=pos.chew&&len<2);
  m.moving=!rest&&!happy(p)&&len>1;
  if(m.moving){
   aimPet(p,...floorPoint(dx,dy));
   const step=Math.min(len,Math.min(70,now-(pos.time||now))*.13);
   pos.x+=dx*step/len;pos.y+=dy*step/len;
  }
  pos.x=Math.max(pos.x,roomLimitX(pos.y,22));
  pos.time=now;live.push({p,pos,linked});
 }
 for(const {p,pos,linked} of live){
   const size=petScale(p,room)*roomActorScale;
   actors.push({x:pos.x,y:pos.y,draw:()=>{
   if(p===currentPet()){g.strokeStyle="#ffe064";g.lineWidth=2;g.beginPath();g.ellipse(0,0,size*.36,9,0,0,7);g.stroke()}
   shade(size*.26);g.save();g.scale(movement(p).face,1);
   animalSprite(p,room,size,movement(p).moving?1:0);
   if(linked)collar(p,room,size);g.restore();
   const h=size*(room===6?.76:room===0&&age(p,0)===0?.59:.94)+12;
   g.font="bold 14px system-ui";
   const nameWidth=Math.min(96,g.measureText(p.name).width+20);
   g.fillStyle=p===currentPet()?"#195549":"#492712ce";
   g.beginPath();g.roundRect(-nameWidth/2,-h-15,nameWidth,22,6);g.fill();
   g.fillStyle="#fff4ca";g.textAlign="center";g.fillText(p.name,0,-h+1,nameWidth-12);
   }});
 }
}
