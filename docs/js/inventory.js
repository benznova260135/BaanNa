s.bag ??= {
  seeds: Array(crops.length).fill(0),
  goods: Array(crops.length).fill(0),
  gear: [8, 9, 2, 3, 4],
};
const bag = s.bag,
  panel = $("panel"),
  gear = {
    10: "ขวาน",
    11: "ค้อน",
    12: "ที่ปูทาง",
    0: "มือเปล่า",
    8: "เคียว",
    9: "จอบ",
    2: "บัวรดน้ำ",
    3: "ตะกร้า",
    4: "พลั่ว",
    6: "➕ ที่ดิน",
  };
const hints = {
  10: "ตัดไม้ กิ่งไม้ กอไผ่ • Lv.2 ตัดตอไม้",
  11: "ทุบหิน • Lv.2 ทุบหินก้อนใหญ่",
  0: "แตะพื้นเพื่อเดิน",
  12: "ปูทางบนพื้นว่าง • ใช้ซ้ำเพื่อรื้อ",
  8: "แตะโคนหญ้าเพื่อถาง",
  9: "พรวนช่องว่างก่อนหว่าน",
  2: "แตะต้นกล้าเพื่อรดน้ำ",
  3: "แตะพืชที่โตแล้วเพื่อเก็บเข้ากระเป๋า",
  4: "แตะดินเพื่อขุด หรือแตะร่องเพื่อถม",
  6: "แตะแปลงมืดข้างฟาร์มเพื่อขยายฟรี",
};
for (let t of [10, 11, 12]) if (!bag.gear.includes(t)) bag.gear.push(t);
for(const list of [bag.seeds,bag.goods])while(list.length<crops.length)list.push(0);
tool = s.hand ?? 0;
seed = s.selectedSeed ?? 0;
function equip(t, id = seed, keepOpen=false) {
  if(t && heldPet())return petMenu(heldPet());
  visiting=null;
  ride = 0;
  digging = false;
  queue = [];
  if (t === 1 && !bag.seeds[id]) return showBag(true);
  action=null;
  tool = s.hand = t;
  seed = s.selectedSeed = id;
  if(!keepOpen)panel.close();
  toolbar();
  save();
  say(t===12?hints[t]:t && t!==6 ? "ถือ"+handName()+" • E ใช้ตรงหน้า หรือแตะสองครั้งที่เป้าหมาย" : hints[t]);
}
function slot(t, label, fn) {
  let el = document.createElement("button");
  if ([1, 2, 3, 4, 8, 9, 10, 11, 12].includes(t)) {
    let cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    let ctx = cv.getContext("2d");
    ctx.translate(32, 32);
    ctx.scale(2, 2);
    icon(ctx, t);
    el.append(cv);
  }
  el.append(label);
  el.onclick = fn;
  el.classList.toggle("selected", tool === t);
  return el;
}
function toolbar(){ if(typeof buildBar==="function")buildBar(); }
function trade(i, n) {
  if (n < 0) {
    if (!bag.goods[i]) return;
    const count = bag.goods[i], summary = gradeSummary("c" + i), earned = sellCrop(i);
    save();
    toolbar();
    return showBag(true, "ขาย" + crops[i][0] + " ×" + count + " (" + summary + ") • +" + earned + " บาท");
  }
  let [name, cost] = crops[i], price=marketPrice(i),
    total = n > 0 ? cost * n : price * n;
  if ((n > 0 && s.money < total) || (n < 0 && bag.goods[i] < -n)) return;
  s.money -= total;
  if (n > 0) {
    bag.seeds[i] += n;
    if(tool!==1)seed = s.selectedSeed = i;
  } else bag.goods[i] += n;
  save();
  toolbar();
  showBag(
    true,
    (n > 0 ? "ซื้อเมล็ด" : "ขาย") +
      name +
      " ×" +
      Math.abs(n) +
      " • " +
      (n > 0 ? "-" : "+") +
      Math.abs(total) +
      " บาท",
  );
}
function showBag(shop, notice = "") {
  keys = {};
  panel.innerHTML =
    '<div class="row"><strong>' +
    (shop ? "🏪 ร้านเกษตร" : "🎒 กระเป๋า") +
    "</strong> ฿" +
    s.money +
    '<button onclick="panel.close()">ปิด ×</button></div><div class="row"><button onclick="showBag(false)">ของในกระเป๋า</button><button onclick="showBag(true)">ซื้อและขาย</button></div>';
  let storage = document.createElement("button");
  storage.textContent = "🪵 คลังและงานช่าง";
  storage.onclick = () => workshop();
  if(!shop)choice("👕 สวมใส่",equipment);
  panel.append(storage);
  let livestock = document.createElement("button");
  livestock.textContent =
    "ตลาดสัตว์ • อาหาร • ไข่ " + s.products[0] + " / นม " + s.products[1];
  livestock.onclick = () => petShop();
  panel.append(livestock);
  if (!shop) {
    let belt = document.createElement("section");
    for (let t of [...bag.gear, 6])
      belt.append(slot(t, gear[t], () => equip(t)));
    panel.append(belt);
  }
  let note = document.createElement("div");
  note.className = "note";
  note.textContent =
    notice ||
    (shop
      ? "ซื้อเมล็ดทีละ 1 หรือ 5 เมล็ด • ขายผลผลิตเป็นชุด"
      : "เลือกเมล็ดหรือเครื่องมือเพื่อถือในมือ");
  panel.append(note);
  choice("📅 "+calendarText()+" • ดูตลาด",farmCalendar);
  if (shop) {
    choice("🧺 ตลาดรับซื้อพื้นฐาน · ของป่าและวัสดุ", () => basicMarket());
    const bunches = s.fruit?.banana || 0, each = Math.round(bananaPrice * eventMult("banana"));
    choice("🍌 กล้วยหวี ×" + bunches + " • ขายทั้งหมด ฿" + each * bunches, () => {
      if (!s.fruit.banana) return;
      s.money += each * s.fruit.banana;
      s.fruit.banana = 0;
      save();
      showBag(true, "ขายกล้วยแล้ว • ฿" + each + " ต่อหวี");
    }).disabled = !bunches;
  }
  crops.forEach(([name,cost,base,days,seasonId,repeat],i)=>{
    const price=marketPrice(i);
    let row = document.createElement("div");
    row.className = "row";
    let q = bag.goods[i],
      count = bag.seeds[i];
    row.innerHTML =
      "<div><strong>" +
      name +
      " · " +
      days +
      " วัน</strong> · "+cropWindow(i)+(repeat?" • ซ้ำ "+repeat+" วัน":" • ครั้งเดียว")+"<br>ขาย ฿"+price+" / หน่วย • "+demandLabel(i)+"<br>เมล็ด " +
      count +
      " / ผลผลิต " +
      q + (q ? " (" + gradeSummary("c" + i) + ")" : "") +
      "</div>";
    function btn(title, fn, disabled) {
      let e = document.createElement("button");
      e.textContent = title;
      e.disabled = disabled;
      e.onclick = fn;
      row.append(e);
    }
    if (shop) {
      for (let n of [1, 5])
        btn("+" + n + " ฿" + cost * n, () => trade(i, n), s.money < cost * n);
      btn("ขาย ฿" + (q ? cropSaleTotal(i) : price), () => trade(i, -q), !q);
    } else
      btn(count ? "ถือเมล็ด" : "ไปซื้อ", () =>
        count ? equip(1, i) : showBag(true),
      );
    panel.append(row);
  });
  if (!panel.open) panel.showModal();
}
toolbar();
