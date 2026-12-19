// Farmer bot: plays BaanNa with a simple, repeatable strategy and records the economy.
// Usage (from the repo root, with the game served at http://127.0.0.1:8000/):
//   node tools/bot/baseline.js [days=120] [out.json]
// Needs Playwright (npm i playwright) with a Chromium browser.
const {chromium}=require('playwright');
const fs=require('fs');
const days=+(process.argv[2]||120), out=process.argv[3];
// BAANNA_SKILLS=max starts every tool skill at level 5 to measure the top of the curve.
const maxSkills=process.env.BAANNA_SKILLS==='max';
// BAANNA_PROCESS=1 buys stations, processes what it can and picks crops by their processed value.
const useProcessing=process.env.BAANNA_PROCESS==='1';
(async()=>{
 const b=await chromium.launch();
 const p=await (await b.newContext({viewport:{width:900,height:600}})).newPage();
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.goto(process.env.BAANNA_URL||'http://127.0.0.1:8000/');
 await p.evaluate(()=>{localStorage.clear();});await p.reload();await p.waitForTimeout(1500);
 const result=await p.evaluate(async([days,maxSkills,useProcessing])=>{
  if(maxSkills&&typeof skillTools!=='undefined')for(const t of skillTools)s.skills[t]=300;
  // The bot does not gather, so in processing mode it starts with the wood, stone and bamboo stations need.
  if(useProcessing)for(const i of [0,2,5])s.materials[i]=20;
  const quiet=()=>{if(panel.open)panel.close();if(room>=0)leave();};
  // Plot candidates: free owned tiles near the house, nearest first.
  const plan=[];
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){
   const k=K(x,y);
   if(fixed(x,y)||yards.has(k)||s.tiles[k]||house(x,y)||(x===8&&y===8))continue;
   if(Math.abs(x-8)+Math.abs(y-8)<=1)continue;
   plan.push([x,y]);
  }
  plan.sort((a,b)=>Math.hypot(a[0]-9,a[1]-10)-Math.hypot(b[0]-9,b[1]-10));
  const act=(x,y,t)=>{s.x=x;s.y=y+1;if(!walkable(s.x,s.y)){s.x=x+1;s.y=y}tool=t;walking=0;sip=null;const e=s.energy;perform(x,y);return e-s.energy;};
  const processed=i=>{if(!useProcessing)return 0;const r=processRecipes.find(r=>r.inputs.length===1&&r.inputs[0][0]==='c'+i&&s.stations[r.at]);return r?productPrice(r.out)*r.n/r.inputs[0][1]:0;};
  const profit=i=>{const [,cost,,first,,again]=crops[i];const price=Math.max(marketPrice(i),processed(i));return again?(price*Math.max(1,Math.floor((30-first)/again)+1)-cost)/30:(price-cost)/first;};
  const energyMax=()=>[0,100,120,150][s.buildLv?.[5]||1]||100;
  const daily=[];let plots=0;
  for(let d=0;d<days;d++){
   const start={money:s.money,energy:s.energy};let spent=0,harvested=0,sold=0;
   let made=0;
   if(useProcessing){
    if(!s.brand&&s.money>5000){s.money-=brandFee;s.brand='บอต';}
    for(const type of ['tray','crock','mill','mortar','pack'])if(!s.stations[type]&&s.money>stationTypes[type].cost.money+3000&&canBuild(stationTypes[type].cost)){build(stationTypes[type].cost);s.stations[type]={lv:1,jobs:[]};}
    for(const [type,st] of Object.entries(s.stations)){
     for(let i=st.jobs.length-1;i>=0;i--)if(st.jobs[i].done<=s.day)collectJob(type,i);
     for(const r of processRecipes.filter(r=>r.at===type))while(hasInputs(r)&&(r.days?st.jobs.length<stationSlots[st.lv]:s.energy>=20)){const before=st.jobs.length+countItem('bag','p'+r.out);startRecipe(type,r);if(st.jobs.length+countItem('bag','p'+r.out)===before)break;}
    }
    if(s.stations.pack&&s.brand){for(let k=0;k<12;k++){stationMenu('pack');const b=[...panel.querySelectorAll('button')].find(b=>b.textContent.startsWith('บรรจุ')&&!b.disabled);if(!b)break;b.click();}}
    quiet();
    // Sell plain goods only when they cannot be packed (grade C); keep B+ for the cabinet.
    for(const pre of ['p','o'])processedGoods.forEach((_,i)=>{const id=pre+i,keep=pre==='p'&&s.stations.pack&&s.brand;const n=keep?countItem('bag',id,'C'):countItem('bag',id);if(!n)return;const v=keep?goodsPrice(id,'C')*n:grades.reduce((a,g)=>a+goodsPrice(id,g)*countItem('bag',id,g),0);removeItem('bag',id,n);s.money+=v;sold+=v;made+=v;});
   }
   // Sell everything.
   // Same arithmetic as trade() without rebuilding the shop panel.
   crops.forEach((_,i)=>{const n=bag.goods[i];if(n>0){if(typeof sellCrop==='function'){sold+=sellCrop(i);return;}const v=marketPrice(i)*n;s.money+=v;bag.goods[i]=0;sold+=v;}});
   const tiles=plan.slice(0,plots).map(([x,y])=>[x,y,s.tiles[K(x,y)]]);
   for(const [x,y,t] of tiles){
    if(!s.energy)break;
    if(t?.kind==='plant'&&t.wilted)spent+=act(x,y,8);
    else if(t?.kind==='plant'&&t.age>=harvestDays(t)){const g=bag.goods[t.id];spent+=act(x,y,3);harvested+=bag.goods[t.id]-g;}
    else if(t?.kind==='plant'&&!t.wet&&!rain())spent+=act(x,y,2);
   }
   // Sow empty soil with the best affordable in-season crop.
   for(const [x,y] of plan.slice(0,plots)){
    const t=s.tiles[K(x,y)];if(t?.kind!=='soil'||!s.energy)continue;
    const best=crops.map((_,i)=>i).filter(i=>inSeason(i)&&crops[i][1]<=s.money).sort((a,b)=>profit(b)-profit(a))[0];
    if(best===undefined)break;
    if(!bag.seeds[best]){s.money-=crops[best][1];bag.seeds[best]++;}
    seed=best;spent+=act(x,y,1);
    if(!rain())spent+=act(x,y,2);
   }
   // Open up to 6 new plots a day, capped where daily watering would use about 60% of energy.
   const cap=Math.min(plan.length,Math.floor(energyMax()*.6)),goal=Math.min(cap,plots+6);
   while(s.energy>15&&plots<goal){
    const [x,y]=plan[plots];const k=K(x,y);
    const node=resourceAt(x,y);
    const t=weed(x,y)?8:node>=0?resources[node][2]:!s.tiles[k]?9:0;
    if(t){const used=act(x,y,t);spent+=used;if(!used){plan.splice(plots,1);}continue;}
    if(s.tiles[k]?.kind==='soil')plots++;else plan.splice(plots,1);
   }
   let nodes=[0,0,0,0,0,0,0],weeds=0;
   for(let x=0;x<16;x++)for(let y=0;y<16;y++){const r=resourceAt(x,y);if(r>=0)nodes[r]++;else if(weed(x,y))weeds++;}
   daily.push({day:s.day,money:s.money,income:sold,processed:made,harvested,energyUsed:start.energy-s.energy,plots,nodes,weeds});
   quiet();sleepDay();
  }
  return daily;
 },[days,maxSkills,useProcessing]);
 const bySeason=[];
 for(let i=0;i<result.length;i+=30){const part=result.slice(i,i+30);
  bySeason.push({days:part[0].day+'-'+part[part.length-1].day,avgIncome:Math.round(part.reduce((a,b)=>a+b.income,0)/part.length),
   avgEnergy:Math.round(part.reduce((a,b)=>a+b.energyUsed,0)/part.length),endMoney:part[part.length-1].money,plots:part[part.length-1].plots,
   harvested:part.reduce((a,b)=>a+b.harvested,0)});}
 const report={days,errors,bySeason,daily:result};
 console.log(JSON.stringify({errors,bySeason,last:result[result.length-1]},null,1));
 if(out)fs.writeFileSync(out,JSON.stringify(report,null,1));
 await b.close();
})();
