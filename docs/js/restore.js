async function restoreSave(input) {
  const file = input.files[0];
  input.value = "";
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const counts = (list, n) =>
      Array.isArray(list) &&
      list.length === n &&
      list.every((x) => Number.isSafeInteger(x) && x >= 0);
    if (
      !data ||
      (data.job && (!Number.isInteger(data.job.i)||data.job.i<0||data.job.i>6||!Number.isSafeInteger(data.job.due))) ||
      ![data.x, data.y, data.day, data.money, data.energy].every(
        Number.isSafeInteger,
      ) ||
      !Number.isFinite(data.t) ||
      !data.land?.[K(F(data.x), F(data.y))] ||
      (data.hits && (typeof data.hits!=="object"||Array.isArray(data.hits)||Object.values(data.hits).some(v=>v!==1&&v!==2))) ||
      !validExpansion(data) ||
      !data.tiles ||
      typeof data.tiles !== "object" ||
      (data.inv ? !validInventory(data.inv) : !counts(data.bag?.goods,5)&&!counts(data.bag?.goods,crops.length)) ||
      (!counts(data.bag?.seeds,5)&&!counts(data.bag?.seeds,crops.length)) ||
      !Array.isArray(data.bag.gear) ||
      !Array.isArray(data.pets) ||
      data.pets.length < 5 || data.pets.length>40 ||
      !data.pets.every((p,k)=>p==null||(typeof p.name==="string"&&(p.restDays===undefined||Number.isSafeInteger(p.restDays)&&p.restDays>=0)&&Number.isInteger(p.days)&&p.days>=0&&Number.isFinite(p.love)&&p.love>=0&&p.love<=100&&(k>=36?k-36:Math.floor(k/5))<limits[petKind(k)][([2,3].includes(data.buildLv?.[petKind(k)])?data.buildLv[petKind(k)]:1)-1])) ||
      (!counts(data.food,4)&&!counts(data.food,5)) ||
      (!data.inv && !counts(data.products, 2)) ||
      !Object.values(data.tiles).every(
        (t) =>
          t.kind !== "pond" ||
          (typeof t.root === "string" &&
            data.tiles[t.root]?.kind === "pond" &&
            [0, 3].includes(data.tiles[t.root].fish) &&
            [0, 1, 2, 3].includes(data.tiles[t.root].growth)),
      ) ||
      !Object.values(data.tiles).every(
        (p) =>
          ["jar","orchard","soil", "plant", "ditch", "pond", "path", "pipe", "sprinkler"].includes(p.kind) &&
          (p.kind !== "sprinkler" || [1, 2].includes(p.lv)) &&
          (p.kind !== "plant" || crops[p.id]),
      ) ||
      (data.materials && !counts(data.materials, 6)) ||
      (data.store && !counts(data.store, 6)) ||
      (data.sites && (!Array.isArray(data.sites) || !data.sites.every(
        (q) => q == null || (Array.isArray(q) && q.length === 2 && q.every(Number.isSafeInteger)),
      ))) ||
      (data.buildLv && !Array.isArray(data.buildLv)) ||
      (data.movedPens && !Array.isArray(data.movedPens)) ||
      (data.nodes && (typeof data.nodes !== "object" || Array.isArray(data.nodes) ||
        !Object.entries(data.nodes).every(([k, n]) => /^-?\d+,-?\d+$/.test(k) && n &&
          [-1, 0, 4, 5, 6].includes(n.t) && Number.isSafeInteger(n.b) &&
          (n.lv === undefined || [1, 2, 3].includes(n.lv)) && (n.r === undefined || Number.isSafeInteger(n.r))))) ||
      (data.carried && (![0, 5, 6].includes(data.carried.t) || !Number.isSafeInteger(data.carried.b))) ||
      (data.fruit && !(Number.isSafeInteger(data.fruit.banana) && data.fruit.banana >= 0)) ||
      (data.skills && (typeof data.skills !== "object" || !Object.entries(data.skills).every(([t, xp]) => skillTools.includes(+t) && Number.isSafeInteger(xp) && xp >= 0))) ||
      (data.forage && (typeof data.forage !== "object" || !Object.values(data.forage).every((t) => [0, 1, 2, 3, 4].includes(t)))) ||
      (data.events && (!Array.isArray(data.events) || !data.events.every((e) => e && typeof e.scope === "string" && Number.isFinite(e.mult) && e.mult > 0 &&
        Number.isSafeInteger(e.start) && Number.isSafeInteger(e.end) && typeof e.label === "string"))) ||
      (data.stations && (typeof data.stations !== "object" || !Object.entries(data.stations).every(([type, st]) =>
        type in stationTypes && st && [1, 2, 3].includes(st.lv) && Array.isArray(st.jobs) &&
        st.jobs.every((j) => j && Number.isSafeInteger(j.done) && grades.includes(j.g) &&
          (j.fert || (j.pack != null ? Number.isInteger(j.pack) && j.pack >= 0 && j.pack < processedGoods.length && Number.isSafeInteger(j.n) : processRecipes[j.r])))))) ||
      (data.brand !== undefined && (typeof data.brand !== "string" || data.brand.length > 20)) ||
      (data.kits && !(Number.isSafeInteger(data.kits.sprinkler) && data.kits.sprinkler >= 0)) ||
      (data.hitDay && (typeof data.hitDay !== "object" || !Object.values(data.hitDay).every(Number.isSafeInteger)))
    )
      throw Error();
    if (
      !confirm(
        "นำเข้าเซฟวันที่ " +
          data.day +
          " เงิน " +
          data.money +
          " บาท แทนเซฟปัจจุบันหรือไม่?",
      )
    )
      return;
    // Keep the last saved game (not unsaved progress) so the import can be undone.
    localStorage.setItem("baanNaPlayPrev", localStorage.baanNaPlay11 || JSON.stringify(s));
    localStorage.setItem("baanNaPlay11", JSON.stringify(data));
    saveBlocked = true;
    location.reload();
  } catch {
    alert("นำเข้าไม่ได้ โปรดตรวจไฟล์เซฟ และพื้นที่จัดเก็บ");
  }
}
// Importing keeps the replaced save. Swap back to it, keeping the imported one in its place.
function restorePrevious() {
  const prev = localStorage.getItem("baanNaPlayPrev");
  if (!prev) return;
  let data;
  try { data = JSON.parse(prev); } catch { return alert("เซฟก่อนนำเข้าเสียหาย กู้คืนไม่ได้"); }
  if (!confirm("กลับไปใช้เซฟก่อนนำเข้า วันที่ " + data.day + " เงิน " + data.money + " บาท? เซฟปัจจุบันจะเก็บไว้แทน กดซ้ำเพื่อสลับกลับได้")) return;
  localStorage.setItem("baanNaPlayPrev", localStorage.baanNaPlay11 || JSON.stringify(s));
  localStorage.setItem("baanNaPlay11", prev);
  saveBlocked = true;
  location.reload();
}
