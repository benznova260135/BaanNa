const seasons=["ร้อน","ฝน","หนาว"];
const season=(day=s.day)=>Math.floor((day-1)/30)%3;
const seasonDay=()=>1+(s.day-1)%30;
const inSeason=(i,day=s.day)=>crops[i][4]<0||crops[i][4]===season(day);
const cropWindow=i=>seasons[crops[i][4]]||"ทุกฤดู";
const calendarText=short=>(short?"":"ปี "+(1+Math.floor((s.day-1)/90))+" • ")+seasons[season()]+" "+seasonDay()+"/30";
const harvestDays=p=>crops[p.id][p.again?5:3];
const nursery=[0,4,8,12];
s.glass??={level:0,beds:[],climate:0,auto:true};
for(const p of Object.values(s.tiles))if(p.kind==="plant")p.planted??=s.day;
function harvestPlant(p){
 gainItem("c"+p.id,1,cropGrade(p));
 if(!crops[p.id][5])return null;
 const next={...p,again:true,age:0,wet:false,hand:false,...startCare()};
 delete next.rd;
 return next;
}
function advanceFields(){
 let wilted=0;
 for(const p of Object.values(s.tiles)){
   if(p.kind!=="plant"||p.wilted)continue;
   nightCare(p,rain());
   if(p.wet||rain())p.age++;
   markReady(p);
   p.wet=p.hand=p.auto=false;
   if((seasonDay()===30&&!inSeason(p.id,s.day+1))||(p.id===3&&s.day+1-p.planted>=20)){
     p.wilted=true;wilted++;
   }
 }
 const h=s.glass;
 for(const p of h.beds){
   if(!p||p.wilted)continue;
   const warm=h.level>=2||crops[p.id][4]<0||h.climate===crops[p.id][4];
   nightCare(p,false,h.level===3&&h.auto);
   if(warm&&(p.wet||(h.level===3&&h.auto)))p.age++;
   markReady(p);
   p.wet=p.hand=false;
   if(p.id===3&&s.day+1-p.planted>=20)p.wilted=true;
 }
 return wilted;
}
// Daily demand is stable across reloads. Scarce out-of-season produce earns a premium.
function demand(i){return (s.day*7+i*3+Math.floor(s.day/3)+i*i)%5}
function demandLabel(i){return ["ล้นตลาด","ซื้อน้อย","ปกติ","ขายดี","ต้องการสูง"][demand(i)]}
// Sale price = base × season × daily demand × events (grade is applied when selling).
function marketPrice(i){
 const seasonal=crops[i][4]<0?[1.08, .92,1][season()]:inSeason(i)?.95:1.25;
 return Math.round(crops[i][2]*seasonal*(.8+.1*demand(i))*(typeof eventMult==="function"?eventMult("c"+i):1));
}
function farmDialog(title,note){
 keys={};queue=[];panel.replaceChildren();
 const h=document.createElement("strong");h.textContent=title;panel.append(h);
 choice("ปิด ×",()=>panel.close());
 farmRow(note);
 if(!panel.open)panel.showModal();
}
function farmRow(label,actions=[]){
 const row=document.createElement("div");row.className="row";
 const span=document.createElement("span");span.textContent=label;row.append(span);
 for(const [name,fn] of actions)row.append(control(name,fn));
 panel.append(row);
}
function farmCalendar(){
 farmDialog(calendarText(),"วันที่ "+s.day+" • อีก "+(31-seasonDay())+" วันเข้าสู่ฤดู"+seasons[(season()+1)%3]+" • พืชผิดฤดูจะเหี่ยว ใช้เคียวถาง • แตงกวาอายุ 20 วัน");
 choice("ร้านเกษตร",()=>showBag(true));choice("โรงเรือน",()=>glassMenu());choice("สวนไม้",()=>orchardMenu());
 const news=typeof activeEvents==="function"?activeEvents():[];
 farmRow("📰 ข่าวตลาด • "+(news.length?news.map(e=>e.label+" ×"+e.mult).join(" • "):"ยังไม่มีอีเวนต์ ราคาตามฤดูและความต้องการรายวัน"));
 for(const i of crops.map((_,i)=>i).sort((a,b)=>demand(b)-demand(a))){
   const [name,,base,days,window,again]=crops[i];
   const late=window>=0&&inSeason(i)&&seasonDay()+days>30;
   farmRow(name+" • "+cropWindow(i)+" • "+days+" วัน"+(again?" / ซ้ำ "+again+" วัน":" / ครั้งเดียว")+" • "+demandLabel(i)+" ฿"+marketPrice(i)+" (ฐาน "+base+")"+(late?" • ปลูกตอนนี้ไม่ทัน":""));
 }
}
const feesGlass=[1800,3200,5400];
function glassMenu(msg=""){
 const h=s.glass,l=h.level;
 farmDialog("โรงเรือน • ระดับ "+l+" • ฿"+s.money,msg||"ระดับ 1 ตั้งฤดูเอง • ระดับ 2 ปรับอุณหภูมิรายแปลง • ระดับ 3 รดน้ำอัตโนมัติ • ฝนไม่เข้าหลังคา");
 if(l<3)choice("สร้างระดับ "+(l+1)+" • "+nursery[l+1]+" ช่อง ฿"+feesGlass[l],()=>{
   if(s.money<feesGlass[l])return glassMenu("เงินไม่พอ");
   if(!confirm("จ่าย ฿"+feesGlass[l]+" เพื่อสร้างโรงเรือนระดับ "+(l+1)+" ทันที?"))return;
   s.money-=feesGlass[l];h.level++;save();glassMenu();
 });
 if(!l)return;
 if(l===1)choice("จำลองฤดู"+seasons[h.climate]+" ⇄",()=>{h.climate=(h.climate+1)%3;save();glassMenu()});
 else farmRow("อุณหภูมิอัตโนมัติ • ปลูกทุกฤดูพร้อมกันได้");
 if(l===3)choice("น้ำอัตโนมัติ "+(h.auto?"เปิด":"ปิด"),()=>{h.auto=!h.auto;save();glassMenu()});
 const select=document.createElement("select");
 bag.seeds.forEach((n,i)=>{if(n)select.add(new Option(crops[i][0]+" ×"+n+" • "+cropWindow(i),i))});
 select.value=String(h.seed??seed);if(select.selectedIndex<0&&select.options.length)select.selectedIndex=0;
 select.onchange=()=>h.seed=Number(select.value);
 panel.append(select);
 choice("ซื้อเมล็ด",()=>showBag(true));
 for(let k=0;k<nursery[l];k++){
   const p=h.beds[k],ready=p&&p.age>=harvestDays(p);
   const verb=!p?"หว่าน":p.wilted?"ถาง":ready?"เก็บ":"รดน้ำ";
   const wrong=p&&l===1&&crops[p.id][4]>=0&&crops[p.id][4]!==h.climate;
   const status=!p?"ว่าง":p.wilted?"เหี่ยว":ready?"พร้อมเก็บ":wrong?"พักโต • ปรับฤดู":p.wet||l===3&&h.auto?"ชุ่ม":"แห้ง";
   const act=()=>{
     if(!s.energy)return glassMenu("พักก่อน พลังหมดแล้ว");
     if(!p){
       const i=Number(select.value);
       if(!select.value||!bag.seeds[i])return glassMenu("เลือกเมล็ดก่อน");
       h.seed=i;bag.seeds[i]--;h.beds[k]={kind:"plant",id:i,age:0,planted:s.day,...startCare()};
       if(tool===1&&seed===i&&!bag.seeds[i])tool=s.hand=0;
       toolbar();
     }else if(p.wilted){
       if(tool!==8)return glassMenu("ถือเคียวก่อนถางต้นเหี่ยว");
       h.beds[k]=null;
     }else if(ready){
       if(!roomFor("bag","c"+p.id,1,cropGrade(p)))return glassMenu(bagFullText);
       h.beds[k]=harvestPlant(p);
     }
     else if(!p.wet&&!(l===3&&h.auto))p.wet=p.hand=true;
     else return;
     s.energy--;save();glassMenu();
   };
   farmRow((k+1)+" • "+(p?crops[p.id][0]+" "+p.age+"/"+harvestDays(p)+" • ":"")+status,status==="ชุ่ม"?[]:[[verb,act]]);
 }
}
const saplings=[["หมาก",1,120,18],["ราชพฤกษ์",2,350,30],["จามจุรี",3,800,60]];
function orchardMenu(msg=""){
 const [x,y]=frontTile(),key=K(x,y),root=s.tiles[key]?.root;
 farmDialog("สวนไม้ • ฿"+s.money,msg||"หันหน้าไปทางช่องว่างก่อนเปิดเมนู • แปลงขยายจากช่องตรงหน้าไปทางด้านหลังของแผนที่");
 if(s.tiles[key]?.kind==="orchard"){
   const p=s.tiles[root];if(!p)return;
   const [name,,,days]=saplings[p.species];
   farmRow(name+" • อายุ "+(s.day-p.planted)+" วัน / โตเต็มที่ "+days+" วัน");
   choice("ถอนต้นไม้",()=>{
     if(!confirm("ถอน"+name+" โดยไม่ได้คืนเงิน?"))return;
     for(const [k,t] of Object.entries(s.tiles))if(t.kind==="orchard"&&t.root===root)delete s.tiles[k];
     save();orchardMenu();
   });return;
 }
 saplings.forEach(([name,w,cost,days],species)=>{
   farmRow(name+" • "+w+"×"+w+" • โต "+days+" วัน",[["ปลูก ฿"+cost,()=>{
     if(s.money<cost)return orchardMenu("เงินไม่พอ");
     const cells=[];
     for(let a=x;a>x-w;a--)for(let b=y;b>y-w;b--){
       if(s.tiles[K(a,b)]||!free(a,b)||fixed(a,b)||weed(a,b)||K(a,b)==="8,8"||(a===s.x&&b===s.y))return orchardMenu("ต้องมีพื้นที่โล่ง "+w+"×"+w+" ช่อง • ถางหญ้าหรือเปลี่ยนตำแหน่ง");
       cells.push(K(a,b));
     }
     if(!confirm("ปลูก"+name+" ที่ "+key+" ราคา ฿"+cost+"?"))return;
     for(const k of cells)s.tiles[k]={kind:"orchard",root:key,species,planted:s.day};
     s.money-=cost;save();orchardMenu("ปลูกแล้ว");
   }]]);
 });
}
function drawOrchard(p,x,y,u,v,list){
 tile("#64341044",23);
 if(K(x,y)!==p.root)return;
 const [,w,,days]=saplings[p.species];
 list.push([u,v-12*(w-1),()=>{
   g.save();
   const k=(.8+w*.35)*(.32+.68*Math.min(1,(s.day-p.planted)/days));
   g.scale(k,k);shade(19);
   if(Math.abs(x-y-camX+camY)<1.6&&v>H/2)g.globalAlpha=.55;
   box(-3,-37,6,39,"#804522");box(-2,-34,2,34,"#d69752");
   for(let n=0;n<5;n++)ball(Math.sin(n*2.5)*14,-38-Math.cos(n*2.5)*10,16,14,p.species===1&&season()===0?"#ffe063":"#9ece43","#24643b");
   g.restore();
 }]);
}
function validExpansion(data){
 const h=data.glass;
 if(h&&(!Number.isInteger(h.level)||!nursery.hasOwnProperty(h.level)||!Array.isArray(h.beds)||h.beds.length>nursery[h.level]||!h.beds.every(p=>!p||Number.isInteger(p.id)&&crops[p.id]&&Number.isInteger(p.age))))return false;
 return Object.values(data.tiles||{}).every(p=>p.kind!=="orchard"||Number.isInteger(p.species)&&saplings[p.species]&&data.tiles[p.root]?.kind==="orchard");
}
