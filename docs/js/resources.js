// Material index = resource type. Tool 10 is the axe, 11 is the hammer.
const resources = [
  ["ต้นไม้", "ไม้", 10, 3, 8, 1],
  ["ตอไม้", "ไม้เนื้อแข็ง", 10, 2, 12, 2],
  ["ก้อนหิน", "หิน", 11, 3, 7, 1],
  ["หินก้อนใหญ่", "แร่", 11, 2, 14, 2],
  ["กิ่งไม้", "ฟืน", 10, 2, 3, 1],
  ["กอไผ่", "ไม้ไผ่", 10, 3, 5, 1],
];
s.materials ??= resources.map(() => 0);
s.store ??= resources.map(() => 0);
s.levels ??= { 10: 1, 11: 1 };
s.recover ??= {};
const recipes = { 10: [5, 0, 3, 0, 0, 0], 11: [3, 0, 5, 0, 0, 0] };
const nearbyResources = {
    "5,9": 0,
    "6,6": 2,
    "9,10": 4,
    "11,9": 5,
    "10,11": 0,
    "5,7": 2,
  };
// Trees, branches, bamboo, banana and weeds live in s.nodes once wildgrow.js has
// migrated the save. Rocks and stumps keep the fixed layout below with regrowth.
function resourceAt(x, y) {
  if (!s.nodes) return legacyResource(x, y);
  const k = K(x, y);
  if (!owned(x, y) || s.tiles[k] || yards.has(k)) return -1;
  const node = s.nodes[k];
  if (node) return node.t;
  const r = legacyResource(x, y);
  return r === 1 || r === 2 || r === 3 ? r : -1;
}
function legacyResource(x, y) {
  let k = K(x, y);
  if(owned(x,y)&&tree(x,y))return 0;
  if (
    !owned(x, y) ||
    fixed(x, y) ||
    yards.has(k) ||
    s.tiles[k] ||
    s.cleared[k] ||
    (Math.abs(x-8)+Math.abs(y-8)<=1) ||
    s.recover[k] > s.day
  )
    return -1;
  if (k in nearbyResources) return nearbyResources[k];
  const roll=hash(x+221,y-132);
  // Thin the old distribution without changing a partially worked node.
  if(roll<.32 || (roll<.405&&!s.hits[k]))return -1;
  return [0, 0, 1, 2, 2, 3, 4, 5][
    Math.min(7, Math.floor((hash(x - 13, y + 160) + 0.5) * 8))
  ];
}
function gather(i, k) {
  if (i === 6) return bananaAction(k);
  let [name, item, t, n, days, lvl] = resources[i];
  if (tool !== t) return say(name + " • ใช้" + gear[t]);
  if (s.levels[t] < lvl)
    return say("ต้องอัปเกรด" + gear[t] + " ในกระเป๋า → คลังและงานช่าง");
  if (!roomFor("bag", "m" + i, n + 1)) return say(bagFullText);
  if(!strikeNode(k,i,name))return;
  const node = s.nodes?.[k];
  // Young spawned trees and bamboo give one unit less until they reach level 2.
  if (node && nodeLevel(node) < 2 && n > 1) n--;
  if (s.levels[t] > 1) n++;
  gainItem("m" + i, n, lastNodeGrade);
  if (node) delete s.nodes[k];
  else s.recover[k] = s.day + days;
  say(item + " เกรด " + lastNodeGrade + " +" + n + " • ในกระเป๋า " + s.materials[i]);
}
function workshop(msg = "วัสดุในคลังใช้ในการอัปเกรดได้") {
  keys = {};
  panel.innerHTML =
    '<div class="row"><strong>คลังและงานช่าง</strong><button onclick="panel.close()">ปิด ×</button></div>';
  function row(title, buttons) {
    let div = document.createElement("div");
    div.className = "row";
    let span = document.createElement("span");
    span.textContent = title;
    div.append(span);
    for (let [name, enabled, fn] of buttons) {
      let b = document.createElement("button");
      b.textContent = name;
      b.disabled = !enabled;
      b.onclick = () => {
        fn();
        save();
        workshop("บันทึกแล้ว");
      };
      div.append(b);
    }
    panel.append(div);
  }
  if(room<0)choice("🔨 ช่างชิด · ย้ายและขยายอาคาร",buildingList);
  row(msg + " • คลัง " + usedSlots("store") + "/" + slotCapacity("store") + " ช่อง • กระเป๋า " + usedSlots("bag") + "/" + slotCapacity("bag"), [
    [
      "ฝากทั้งหมด",
      slotsOf("bag").length > 0,
      () => {
        for (let i = slotsOf("bag").length - 1; i >= 0; i--) moveUnit("bag", "store", i);
      },
    ],
  ]);
  // Store units, one row per slot. Withdrawals stop when the bag has no room.
  slotsOf("store").forEach((u, i) => {
    const info = itemInfo(u.id);
    row(info.icon + " " + info.name + " เกรด " + u.g + " • คลัง " + u.n + " / พก " + countItem("bag", u.id, u.g), [
      ["ถอน 1", roomFor("bag", u.id, 1, u.g), () => {
        if (addItem("bag", u.id, 1, u.g)) { u.n--; if (!u.n) slotsOf("store").splice(i, 1); }
      }],
      ["ถอนทั้งช่อง", roomFor("bag", u.id, 1, u.g), () => moveUnit("store", "bag", i)],
    ]);
  });
  for (let t of [10, 11]) {
    let need = recipes[t],
      lv = s.levels[t];
    row(
      gear[t] +
        " Lv." +
        lv +
        (lv === 1 ? " • ไม้ " + need[0] + " หิน " + need[2] : " • เก็บเพิ่ม 1 หน่วย"),
      [
        [
          "อัปเกรด",
          lv === 1 && need.every((n, i) => n <= s.materials[i] + s.store[i]),
          () => {
            need.forEach((n, i) => {
              let used = Math.min(n, s.materials[i]);
              s.materials[i] -= used;
              s.store[i] -= n - used;
            });
            s.levels[t] = 2;
          },
        ],
      ],
    );
  }
  if (!panel.open) panel.showModal();
}
function drawResource(g,i,variant) {
  const {shade,poly,oval,box}=drawingTools(g);
  if(i===0)return orchardTree(g,variant);
  if(i===2||i===3)return boulder(g,i===3,variant);
  shade(14);
  if (i === 4) {
    for (let d of [-2, 3]) {
      poly("#774023", -12, d, 9, d - 8, 12, d - 4, -10, d + 4);
      oval(-11, d + 2, 2, 2, "#f4c88a");
    }
    return;
  }
  if (i === 5) {
    for (let j = -2; j <= 2; j++) {
      g.save();
      g.rotate(j * 0.12);
      box(-2, -35, 4, 35, "#438034");
      for (let y = 0; y < 4; y++) box(-2, -y * 9, 4, 1, "#cad959");
      poly("#6fae36", 0, -25, 10, -37, 2, -32, 0, -38, -8, -29);
      g.restore();
    }
    return;
  }
  if (i === 1) {
    box(-10, -10, 20, 11, "#81512c");
    oval(0, -10, 10, 5, "#ebba72");
    oval(0, -10, 7, 3, "#9a653b");
    oval(0, -10, 5, 2, "#e7b16f");
    return;
  }
}

function orchardTree(ctx,variant){
  const {shape,oval,shade}=drawingTools(ctx);
  const palettes=[
    ["#184932","#296635","#549533","#88bc40","#c5dc61"],
    ["#17463a","#226747","#3b8953","#76ad47","#b9d959"],
    ["#354820","#516826","#83972b","#acbd37","#e4de64"]
  ];
  const colors=palettes[variant];
  shade(21);
  oval(0,-1,11,4,"#35281668");
  shape("M-12 2 Q-3 -4 -5 -21 L-16 -35 L-11 -36 L-2 -27 L1 -43 L7 -42 L5 -25 L17 -34 L18 -29 Q3 -19 6 -7 L13 1 L6 0 L2 -2 L0 3 L-4 -1Z","#784022","#4a301f",1);
  shape("M-9 0 Q-1 -6 -4 -22 L-9 -29 L0 -23 L1 -15 L-1 -5Z","#c08342",null);
  shape("M3 -3 Q0 -13 5 -21 L4 -10 L7 -2Z","#a96432",null);
  const crown="M-14 3 Q-20 -3 -13 -9 Q-13 -15 -5 -15 Q0 -21 7 -15 Q15 -15 15 -7 Q21 -1 14 5 Q13 11 5 10 Q-2 16 -8 10 Q-14 11 -14 3Z";
  const clusters=[
    [[0,-37,1.13],[-14,-38,.86],[14,-42,.87],[1,-54,1.03],[-5,-42,.8]],
    [[1,-39,1.08],[-12,-44,.85],[12,-46,.95],[-3,-56,.91],[4,-39,.76]],
    [[2,-36,1.06],[14,-40,.83],[-14,-43,.93],[-2,-52,1.06],[4,-42,.74]]
  ][variant];
  clusters.forEach(([x,y,k],i)=>{
    ctx.save();ctx.translate(x,y);ctx.scale(k,k);
    const fill=ctx.createLinearGradient(-5,-17,5,12);
    fill.addColorStop(0,colors[4]);fill.addColorStop(.32,colors[3]);
    fill.addColorStop(.63,colors[2]);fill.addColorStop(1,colors[1]);
    shape(crown,fill,colors[1],.8);
    shape("M-15 0 Q-9 7 -5 3 Q0 9 5 4 Q12 6 16 -3 Q19 5 12 7 Q9 13 4 10 Q-2 16 -8 10 Q-14 10 -15 0","#103d274f",null);
    for(let j=0;j<15;j++){
      const px=hash(i*31+j,variant+15)*24,py=hash(42+j,i)*17-5;
      ctx.save();ctx.translate(px,py);ctx.rotate(j%2?.6:-.55);
      oval(0,0,2.6,1.1,colors[py<-5?4:j%3?3:1]+"b0");ctx.restore();
    }
    ctx.restore();
  });
}
function boulder(ctx,large,variant){
  const {shade,shape,oval}=drawingTools(ctx);
  shade(large?22:14);
  ctx.save();
  if(!large)ctx.scale(.65,.57);
  if(variant)ctx.scale(-1,1);
  const stone=ctx.createLinearGradient(-12,-29,12,3);
  stone.addColorStop(0,"#dedacd");stone.addColorStop(.42,"#a9b1b2");
  stone.addColorStop(1,"#535e6b");
  shape("M-20 -5 L-17 -19 Q-16 -23 -10 -26 L-4 -30 Q1 -32 10 -28 L17 -22 L21 -9 L19 -3 Q11 3 -4 2 L-15 0Z",stone,"#505660",1.1);
  shape("M-17 -19 L-9 -26 L-3 -30 L8 -28 L13 -23 L5 -19 L-6 -18Z","#e7e3d7",null);
  shape("M-17 -19 L-7 -17 L-10 -9 L-17 -6Z","#bec6c3",null);
  shape("M-6 -17 L6 -18 L11 -13 L8 -5 L-2 -2 L-10 -8Z","#9aa5ac",null);
  shape("M6 -18 L15 -22 L20 -9 L17 -5 L9 -5 L12 -13Z","#707c89",null);
  shape("M-19 -6 L-9 -6 L-4 -3 L9 -6 L20 -8 L18 -3 Q8 3 -6 1 L-15 -1Z","#47515e99",null);
  if(large){
    shape("M-9 -26 L-4 -21 L-6 -16 L-1 -12 L-2 -8 L-3 -12 L-8 -16 L-6 -21Z","#646b70",null);
    shape("M16 -22 L12 -14 L16 -10 L12 -12 L8 -10 L11 -14Z","#455363",null);
    shape("M-23 -2 L-21 -11 L-15 -14 L-10 -10 L-8 -3 L-14 1Z","#828d95","#515761",.75);
    shape("M-21 -11 L-15 -14 L-11 -10 L-18 -8Z","#cccfc9",null);
  }
  for(let n=0;n<18;n++)oval(hash(n,3)*26,-13+hash(78,n)*16,.65,.4,n%2?"#41445760":"#fffce577");
  ctx.restore();
}
