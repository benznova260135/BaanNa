let visiting=null;
function heldPet(){return s.pets.find(p=>p?.yard?.mode==="held")}
function canLift(i){return petKind(i)===0||petKind(i)===4||(petKind(i)===3 && age(s.pets[i],petKind(i))===0)}
function petMenu(p){
 if(!p?.yard)return;
 keys={};queue=[];visiting=null;
 const i=s.pets.indexOf(p),held=heldPet(),mode=p.yard.mode;
 panel.replaceChildren();
 const title=document.createElement("strong");
 title.textContent=symbols[petKind(i)]+" "+p.name+" · "+stages[age(p,petKind(i))]+"   ♥ "+p.love+"/100";
 panel.append(title);
 choice("ปิด ×",()=>panel.close());
 const line=document.createElement("p");
 line.textContent=held?"กำลังอุ้ม "+held.name+" • ปล่อยก่อนทำอย่างอื่น":
    (mode==="follow"?"กำลังเดินตาม":"เดินเล่นในสวน")+(canLift(i)?"":" • ตัวนี้จูงได้ แต่อุ้มไม่ได้");
 panel.append(line);
 for(const [id,label] of [["pat","ลูบ"],["lead","จูง"],["lift","อุ้ม"],["free","ปล่อย"]]){
   const b=choice(label,()=>{panel.close();visitPet(p,id)});
   b.disabled=id==="free"?mode==="play":!!held || (id==="lift"&&!canLift(i)) || (id==="lead"&&mode==="follow");
 }
 if(held && held!==p)choice("ดูตัวที่อุ้ม",()=>petMenu(held));
 if(!panel.open)panel.showModal();
}
function visitPet(p,id){
 if(!p.yard)return;
 queue=[];stroking=null;smiles.delete(p);
 if(id==="free"){
   if(p===heldPet()&&!releasePet(s.pets.indexOf(p)))return say("ไปที่โล่งก่อนวางลง");
   p.yard.mode="play";save();return say(p.name+" กลับไปเดินเล่นแล้ว");
 }
 equip(0);
 visiting={pet:p,id};
 const q=p.yard;
 if(Math.hypot(q.x-s.x,q.y-s.y)>1.5){
    travel(q.x,q.y);
    if(!queue.length){visiting=null;return}
    queue.pop();
 }
 finishVisit();
}
function finishVisit(){
 const held=heldPet();
 $("putDown").hidden=!held;
 if(!visiting || queue.length || performance.now()<walking)return;
 const {pet:p,id}=visiting;visiting=null;
 if(!p.yard||room>=0||Math.hypot(p.yard.x-s.x,p.yard.y-s.y)>2)return;
 if(id==="pat"){patYard(p);dir=2;return}
 if(id==="lift" && canLift(s.pets.indexOf(p)) && !held){
   for(const other of s.pets)if(other?.yard?.mode==="follow")other.yard.mode="play";
   liftPet(p);p.yard.mode="held";p.yard.x=s.x;p.yard.y=s.y;say("อุ้ม "+p.name+" แล้ว");
 }else if(id==="lead"){
   p.yard.mode="follow";say(p.name+" จะเดินตามคุณ");
 }
 save();
 speakPet(p,id==="lift"?"มาให้อุ้มหน่อยนะ "+p.name:"ไปเดินเล่นกันเถอะ "+p.name,id==="lift");
}
