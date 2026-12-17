// The original doorway stays at x=256. Add bays east of the original room.
function bayCount(){return room<0?0:s.buildLv[room]-1}
function roomWidth(){return 512+160*bayCount()}
function bayName(n){
 return room===5?["น้ำดื่ม","โต๊ะช่าง"][n]:["เสบียง",room===0?"ดูแลขน":"แปรงขน"][n];
}
function bayAction(n){
 if(n<0||n>=bayCount()||panel.open)return;
 if(room===5){
  if(n===1)return workshop();
  const cap=[0,100,120,150][s.buildLv[5]];
  if(s.drinkDay===s.day)return $("info").textContent="วันนี้ดื่มน้ำแล้ว • เติมใหม่พรุ่งนี้";
  if(s.energy>=cap)return $("info").textContent="พลังเต็มแล้ว เก็บน้ำไว้ดื่มภายหลัง";
  const gain=Math.min(15,cap-s.energy);
  s.drinkDay=s.day;s.energy+=gain;save();
  $("info").textContent="น้ำเย็นจากโอ่ง • +"+gain+" พลัง ("+s.energy+"/"+cap+")";return;
 }
 if(n===0)return petShop(feedNames[foodId()]+" เหลือ "+s.food[foodId()]+" มื้อ");
 const p=currentPet();
 if(!p||p.yard)return careUI("ต้องมีสัตว์ในโรงเรือนก่อน");
 if(p.groomDay===s.day)return careUI("ดูแลขนแล้ววันนี้");
 const gain=Math.min(4,100-p.love);
 p.groomDay=s.day;p.love+=gain;celebrate(p);save();careUI("ดูแลขนเรียบร้อย • +"+gain+" ♥");
}
function updateBays(){
 const title=$("roomName");
 title.textContent=symbols[room]+" "+positions[room][3]+" · "+s.buildLv[room];
 for(let n=0;n<bayCount();n++)title.append(control(bayName(n),()=>bayAction(n)));
}
function plank(x,y,w,h,tone){
 box(x,y,w,h,"#502812");box(x+1,y+1,w-2,h-2,tone);box(x+2,y+1,w-4,1,"#ffe09b88");
}
function outsideWing(i,level,w,h){
 const roof=["#ae7025","#996327","#ad4629","#307867","#9b502d","#b02f24","#b65338"][i];
 g.save();g.scale(w/140,h/140);
 if(level===3)g.scale(-1,1);
 g.translate(62,-9);
 oval(0,0,32,7,"#37220666");
 for(const x of [-17,15])plank(x,-42,4,42,"#a86029");
 plank(-20,-14,40,10,"#a55c2c");
 for(let x=-16;x<=16;x+=8)plank(x,-25,3,14,"#d28b47");
 poly("#58260f",-30,-38,0,-64,31,-38,29,-33,-29,-33);
 poly(roof,-28,-39,0,-61,28,-39);
 for(let x=-22;x<=22;x+=7)poly("#ffffff32",x,-39,x*.34,-53,x+2,-39);
 plank(-30,-38,60,4,"#dd9543");
 if(level===3){
  oval(0,-28,6,8,"#c44621");oval(-1,-28,3,6,"#ffce65");box(-1,-20,2,4,"#ecad36");
 }else{
  for(let x=-10;x<=10;x+=5)oval(x,-19-Math.sin(x)*3,4,6,"#77952b");
  for(const x of [-9,0,8])oval(x,-22,2.4,2.4,"#ffad86");
 }
 g.restore();
}
// One carpenter appears beside the active job, outside the doorway hit area.
let carpenterAt=null;
function carpenter(i){
 const swing=Math.max(0,Math.sin(last*.009));
 g.save();g.translate(-positions[i][2]*.45,7);
 const point=g.getTransform().transformPoint(new DOMPoint(0,0));
 carpenterAt=[point.x*W/c.width,point.y*H/c.height];
 shade(12);
 for(const x of [-5,5]){
   plank(x-3,-14,7,13,"#473c45");
   oval(x+1,-2,4.6,2.8,"#462615");
 }
 g.translate(0,swing*1.6);
 oval(0,-18,10,12,"#143d49");oval(0,-19,9,10,"#2c6972");
 plank(-10,-15,20,4,"#aa3920");
 oval(-6,-19,4,5,"#d89552");
 oval(0,-34,13,12,"#452620");oval(1,-33,11.8,10,"#ffbf7b");
 oval(-10,-33,3,4,"#da904f");
 for(const x of [-2,7])oval(x,-34,1.3,2,"#2e2018");
 oval(3,-29,5,1.7,"#503122");oval(3,-30,1.6,1.5,"#de8949");
 oval(0,-42,14,6,"#984029");oval(0,-43,13,4,"#c65735");
 box(-12,-43,24,1.3,"#ffcc77");
 g.save();g.translate(7,-21);g.rotate(-.8+swing*1.35);
 oval(4,0,6,3,"#214f59");g.translate(9,0);
 g.save();g.rotate(.2);g.translate(2,-6);g.scale(.7,.7);icon(g,11);g.restore();
 oval(0,0,3.5,3.5,"#ffbf7b");g.restore();
 plank(9,-10,26,6,"#ce8a3e");plank(12,-5,25,5,"#ac5a23");
 g.restore();
}
function talkBuilder(){
 keys={};queue=[];
 panel.innerHTML="<strong>ช่างชิด · งานต่อเติม</strong>";
 const {i,due}=s.job;
 const line=document.createElement("p");
 line.textContent="กำลังต่อเติม"+positions[i][3]+" ให้เป็นระดับ "+(s.buildLv[i]+1)+" ครับ อีก "+(due-s.day)+" วันก็เสร็จ เช้าวันที่ "+due+" แวะมาดูได้เลย ระหว่างนี้ยังเข้าออกได้ตามปกติ";
 panel.append(line);choice("ดูอาคาร",buildingList);choice("ขอบคุณครับ",()=>panel.close());panel.showModal();
}
