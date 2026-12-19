const kinds = ["ไก่", "ควาย", "วัว", "สุนัข", "แมว",null,"หมู"],
  costs = [120, 600, 700, 350, 300,null,450],
  feedNames = ["อาหารไก่", "หญ้า", "อาหารสุนัข", "อาหารแมว","อาหารหมู"],
  fees = [10, 5, 20, 20, 12],
  stages = ["วัยเด็ก", "วัยรุ่น", "วัยโต", "วัยชรา"];
function baby(i) {
  return {
    name: ["ไข่ตุ๋น", "ทองดี", "มะลิ", "ข้าวปั้น", "ฟักทอง",null,"หมูเด้ง"][i],
    born: s.day,
    days: 0,
    love: 20,
  };
}
s.pets ??= [null, null, null, baby(3), baby(4)];
s.food ??= [0, 0, 5, 5];
s.products ??= [0, 0];
function age(p, i) {
  return [
    [3, 7, 60],
    [9, 21, 120],
    [8, 18, 110],
    [6, 15, 90],
    [5, 12, 90],null,[7,16,110],
  ][i].filter((d) => p.days >= d).length;
}
const outsidePets = () => s.pets.filter((p) => p?.yard);
let tickPets = 0;
function free(x, y, who) {
  return (
    owned(x, y) &&
    resourceAt(x, y) < 0 &&
    !river(x, y) &&
    !tree(x, y) &&
    !house(x, y) &&
    !yards.has(K(x, y)) &&
    (!s.tiles[K(x,y)]||s.tiles[K(x,y)].kind==="path") &&
    !outsidePets().some((p) => p !== who && p.yard.x === x && p.yard.y === y)
  );
}
function releasePet(i, mode = "play") {
  let p = s.pets[i];
  if (!p) return false;
  for (let d = 1; d <= 5; d++)
    for (let dx = -d; dx <= d; dx++)
      for (let dy = -d; dy <= d; dy++) {
        if (Math.abs(dx) + Math.abs(dy) !== d) continue;
        let x = s.x + dx,
          y = s.y + dy;
        if (!free(x, y, p)) continue;
        p.yard = { x, y, mode, face: 1 };
        return true;
      }
  return false;
}
function takeOut(i, mode) {
  let ok = releasePet(i, mode);
  if (!ok) {
    let msg = "ไม่มีที่ว่างใกล้ตัว ลองเดินไปที่โล่ง";
    if (room >= 0) careUI(msg);
    else gardenMenu(msg);
    return;
  }
  if (room >= 0) leave();
  save();
  say(s.pets[i].name + " ออกสวนแล้ว • กด 🐾 เพื่อเรียกกลับ");
}
function recall(i) {
  if (s.pets[i]) delete s.pets[i].yard;
}
function gardenMenu(note = "") {
  if (ride || digging) {
    equip(0);
    return;
  }
  keys = {};
  panel.innerHTML =
    '<div class="row"><strong>🐾 สัตว์ในฟาร์ม</strong><button onclick="panel.close()">ปิด ×</button></div>';
  if (room < 0) gardenTools();
  for (let [i, p] of s.pets.entries()) {
    if (!p) continue;
    let row = document.createElement("div");
    row.className = "row";
    let name = document.createElement("span");
    name.textContent =
      symbols[petKind(i)] +
      " " +
      p.name +
      " · " +
      (p.yard ? (p.yard.mode==="held"?"กำลังอุ้ม":p.yard.mode === "play" ? "เดินเล่น" : "เดินตาม") : "ในโรงเรือน") +
      (p.fed === s.day ? " ✓" : " • หิว");
    row.append(name);
    function option(label, act) {
      let b = document.createElement("button");
      b.textContent = label;
      b.onclick = () => {
        if(label==="จัดการ")return act();
        act();
        save();
        gardenMenu();
      };
      row.append(b);
    }
    if (p.yard) {
      option("จัดการ",()=>petMenu(p));
      option("เรียกกลับ", () => recall(i));
    } else
      option("ออกสวน", () => {
        if (!releasePet(i)) note = "ไม่มีที่ว่างใกล้ตัว";
      });
    panel.append(row);
  }
  let all = document.createElement("button");
  all.textContent = "เรียกกลับทุกตัว";
  all.onclick = () => {
    s.pets.forEach((_, i) => recall(i));
    save();
    gardenMenu("กลับโรงเรือนแล้ว");
  };
  panel.append(
    all,
    document.createElement("br"),
    note || "สัตว์กลับเองเมื่อสิ้นวัน • ให้อาหารในโรงเรือน",
  );
  if (!panel.open) panel.showModal();
}
function route(p) {
  let q = p.yard,
    pass = (x, y) => free(x, y, p) && (x !== s.x || y !== s.y);
  if (q.mode === "play") {
    if (Math.random()<.21) return;
    if(q.roam && q.steps-->0 && pass(q.x+q.roam[0],q.y+q.roam[1]))return [q.x+q.roam[0],q.y+q.roam[1]];
    let [a, b] = dirs[Math.floor(Math.random() * 4)];
    if (pass(q.x+a,q.y+b)){q.roam=[a,b];q.steps=2+Math.floor(Math.random()*7);return [q.x+a,q.y+b];}
    return;
  }
  let queue = [[q.x, q.y]],
    seen = new Set([K(q.x, q.y)]);
  for (let z = 0; z < queue.length && z < 1800; z++) {
    let [x, y, start] = queue[z];
    if (Math.hypot(x - s.x, y - s.y) <= 1.5) return start;
    for (let [a, b] of dirs) {
      let X = x + a,
        Y = y + b,
        k = K(X, Y);
      if (seen.has(k) || !pass(X, Y)) continue;
      seen.add(k);
      queue.push([X, Y, start || [X, Y]]);
    }
  }
}
function petsOutside(list) {
  let stepNow = last > tickPets;
  if (stepNow) tickPets = last + 480;
  $("petMap").textContent = ride ? "ลงรถ" : digging ? "ยกเลิกขุด" : "🐾 สวน";
  s.pets.forEach((p, slot) => {
    const i=petKind(slot);
    if (!p?.yard) return;
    let q = p.yard;
    if(q.mode==="held"){
      q.x=s.x;q.y=s.y;animalBounds.set(p,{u:W/2+facing*13*Math.sin(dir*Math.PI/4),v:H/2-17,size:26});return;
    }
    const following=q.mode==="follow";
    const nextDelay=following?(Math.hypot(q.x-s.x,q.y-s.y)>2.5?88:155):480;
    let delay=q.delay||nextDelay;
    const resting=(!following && Date.now()-(q.time||0)<delay)?false:restPet(p,i,!following);
    if(!movement(p).since){
      const m=movement(p);m.since=1;m.face=q.face||1;m.dir=q.heading??1;
    }
    if(!resting && (following ? Date.now()-(q.time||0)>=delay : stepNow) && !happy(p) && visiting?.pet!==p){
      let next = route(p);
      if (next) {
        q.delay=delay=nextDelay;
        q.oldX = q.x;
        q.oldY = q.y;
        const dx=next[0]-q.x,dy=next[1]-q.y;
        const heading=aimPet(p,dx-dy,(dx+dy)*.5);
        q.face=heading.face;q.heading=heading.dir;
        [q.x, q.y] = next;
        q.time = Date.now();
      }
    }
    let f = Math.max(0, Math.min(1, 1 - (Date.now() - (q.time || 0)) / delay));
    let x = q.x - camX + ((q.oldX ?? q.x) - q.x) * f,
      y = q.y - camY + ((q.oldY ?? q.y) - q.y) * f;
    let u = W / 2 + (x - y) * 24,
      v = H / 2 + (x + y) * 12;
    const radius=petScale(p,i);
    if(p===stroking && happy(p) && !ride && performance.now()>=walking && Math.hypot(x,y)<=2.1){
      const ageMs=performance.now()-smiles.get(p);
      const blend=Math.min(1,ageMs/200,(1900-ageMs)/240);
      const sign=Math.sign(x-y)||facing;
      u+=(W/2+sign*(i===0?20:i===1||i===2?31:i===3?23:21)-u)*blend;
      v+=(H/2+radius*.78-19-v)*blend;
    }
    animalBounds.set(p,{u,v,size:radius});
    list.push([
      u,
      v,
      () => {
        if (!animalReady()) return;
        g.save();
        shade(radius*.27);
        const pat=p===stroking && happy(p);
        g.scale((pat ? -facing : movement(p).face)<0?-1:1,1);
        animalSprite(p,i,radius,f);
        if(following)collar(p,i,radius);
        g.restore();
      },
    ]);
  });
}

function night() {
  s.pets.forEach((_, i) => recall(i));
  s.pets.forEach((p, i) => {
    if (!p) return;
    if (p.fed === s.day) {
      if (s.pauseSenior && age(p,petKind(i)) === 2) p.restDays=(p.restDays||0)+1;
      else p.days++;
    }
    else p.love = Math.max(0, p.love - 8);
  });
  carry = false;
  follow = false;
}
function petShop(note = "") {
  keys = {};
  panel.innerHTML =
    '<div class="row"><strong>ตลาดปศุสัตว์</strong> ฿' +
    s.money +
    '<button onclick="panel.close()">ปิด ×</button></div>';
  function line(text, title, disabled, act) {
    let r = document.createElement("div"),
      b = document.createElement("button");
    r.className = "row";
    r.textContent = text;
    b.disabled = disabled;
    b.textContent = title;
    b.onclick = () => {
      act();
      save();
      petShop("อัปเดตกระเป๋าแล้ว");
      if (room >= 0) careUI();
    };
    r.append(b);
    panel.append(r);
  }
  penKinds.forEach(i=>{
    const c=costs[i];
    const count=residents(i).length,max=capacity(i);
    line(symbols[i]+" ลูก"+kinds[i]+" · "+count+"/"+max,count>=max?"เต็ม":"ซื้อ ฿"+c,count>=max||s.money<c,()=>buyAnimal(i));
  });
  fees.forEach((c, i) =>
    line(
      feedNames[i] + " ×" + s.food[i],
      "ซื้อ 5 มื้อ ฿" + 5 * c,
      s.money < 5 * c,
      () => {
        if (s.money < 5 * c) return;
        s.food[i] += 5;
        s.money -= 5 * c;
      },
    ),
  );
  ["egg", "milk"].forEach((id, i) => {
    const q = countItem("bag", id), total = grades.reduce((sum, g) => sum + unitPrice([30, 75][i] * eventMult(id), g) * countItem("bag", id, g), 0);
    line(["ไข่", "นม"][i] + " ×" + q + (q ? " (" + gradeSummary(id) + ")" : ""), "ขายทั้งหมด ฿" + total, !q, () => {
      s.money += total;
      removeItem("bag", id, q);
    });
  });
  panel.append(note + " • ถางหญ้าด้วยเคียวเพื่อเก็บอาหารวัวและควาย");
  if (!panel.open) panel.showModal();
}
let carry=false,follow=false;
const foodId = (i=room) => [0,1,1,2,3,null,4][i];
function portable() {
  return room === 0 || room === 4 || (room === 3 && age(currentPet(), 3) === 0);
}
function careUI(note = "") {
  let ui = $("care");
  ui.replaceChildren();
  if (room < 0 || room === 5) return;
  herdControls(ui);
  let p = currentPet(),
    i = room;
  function add(t, cb) {
    let b = document.createElement("button");
    b.textContent = t;
    b.onclick = cb;
    ui.append(b);
  }
  if (p) {
    let a = age(p, i),
      status = document.createElement("strong");
    status.textContent =
      p.name +
      " · " +
      stages[a] +
      " · " +
      (s.day - p.born + 1) +
      " วัน  " +
      "♥".repeat(Math.floor(p.love / 20)) +
      "♡".repeat(5 - Math.floor(p.love / 20)) +
      " " +
      p.love +
      "/100";
    ui.append(status);
    add("ตั้งชื่อ",()=>renameAnimal(p));
    if (p.yard) {
      add("เรียกกลับโรงเรือน", () => {
        recall(selectedSlot);
        save();
        careUI();
      });
      $("info").textContent = note || "กำลังเดินเล่นในสวน";
      return;
    }
    add("ออกสวน", () => takeOut(selectedSlot, "play"));
    add(p.fed === s.day ? "✓ อิ่มแล้ว" : "เติมราง ×" + s.food[foodId()], () =>
      care("feed"),
    );
    add(p.talk === s.day ? "✓ คุย" : "คุย", () => care("talk"));
    add(p.pat === s.day ? "✓ ลูบ" : "ลูบหัว", () => care("pat"));
    add(portable() ? (carry ? "วางลง" : "อุ้ม") : follow ? "หยุดจูง" : "จูง", () =>
      care("hold"),
    );
    if (i === 0 || i === 2) add(i ? "รีดนม" : "เก็บไข่", () => care("collect"));
  }
  $("info").textContent =
    note ||
    (p
      ? (p.fed === s.day ? "อิ่มแล้ว" : "หิว • " + feedNames[foodId()]) +
        " · ดูแลครบ " +
        (p.days + (p.restDays||0)) +
        " วัน"
      : "ยังไม่มีสัตว์ • เลือกซื้อจากตลาด");
}
function care(act) {
  let i = room,
    p = currentPet(),
    d = s.day;
  if (!p) return;
  let text = "",
    a = age(p, i);
  if (act === "hold") {
    if (portable()) {
      carry = !carry;
      if(carry)liftPet(p);
      text = carry ? "อุ้ม " + p.name + " อยู่" : "วางลงเบา ๆ";
      if(!carry)penStates.set(p,{x:rx,y:Math.min(376,ry),next:0,chew:0});
    } else {
      follow = !follow;
      text = follow ? "เดินช้า ๆ แล้วฉันจะตามไป" : "พักตรงนี้นะ";
    }
  }
  if (act === "feed") {
    if (p.fed === d) return careUI("กินอิ่มแล้ววันนี้");
    if (!s.food[foodId()]) return petShop("อาหารหมด");
    const gain=Math.min(100-p.love,s.buildLv[i]>=2?7:5);
    if(!feedOne(p))return;
    carry=follow=false;
    text = "เติม" + feedNames[foodId()] + "แล้ว • +"+gain+" ♥";
  }
  if (act === "talk" || act === "pat") {
    let first = p[act] !== d,
      points = act === "talk" ? 2 : 3;
    if (first) p.love += points;
    p[act] = d;
    text =
      act === "pat"
        ? p.name + " หลับตาพริ้ม"
        : "“สวัสดี " +
          p.name +
          "” " +
          ["กุ๊ก ๆ", "มอออ", "มอ~", "โฮ่ง!", "เหมียว~",null,"อู๊ด ๆ"][i] +
          (p.fed !== d
            ? " มองไปที่ราง"
            : p.love >= 60
              ? " เดินเข้ามาคลอเคลีย"
              : " ทักทายอย่างอารมณ์ดี");
    if (first) text += " +" + points + " ♥";
  }
  if (act === "collect") {
    if (a < 2) return careUI("รอให้โตเต็มวัยก่อน");
    if (p.fed !== d) return careUI("ต้องให้อาหารก่อน");
    if (p.got === d) return careUI("เก็บวันนี้แล้ว");
    if (!roomFor("bag", i === 0 ? "egg" : "milk", 1, productGrade(p.love))) return careUI(bagFullText);
    p.got = d;
    gainItem(i === 0 ? "egg" : "milk", 1, productGrade(p.love));
    text = "เก็บ" + (i ? "นม" : "ไข่") + " 1 หน่วย • ขายได้ที่ตลาด";
  }
  p.love = Math.min(p.love, 100);
  if (["feed", "talk", "pat"].includes(act)) celebrate(p);
  save();
  careUI(text);
  if(["talk","pat","feed","hold"].includes(act))speakPet(p,text,act!=="hold");
}
const atlas = document.createElement("canvas"),
  srcPet = new Image();
// A new canvas is 300x150 even while empty. Publish only a finished sheet.
atlas.width=atlas.height=0;
let atlasReady=false;
srcPet.onload = () => {
  atlas.width = srcPet.width;
  atlas.height = srcPet.height;
  let ctx = atlas.getContext("2d");
  ctx.drawImage(srcPet, 0, 0);
  let buf = ctx.getImageData(0, 0, atlas.width, atlas.height);
  for (let i = 3; i < buf.data.length; i += 4)
    buf.data[i] = Math.max(0, (buf.data[i] - 145) * 2.5);
  ctx.putImageData(buf, 0, 0);
  atlasReady=true;
};
srcPet.src = "assets/animals.png";
