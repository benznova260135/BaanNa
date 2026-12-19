// Saving happens only at the computer in the house (save policy B).
// The farm menu holds the delete-save action.
const saveBadge = document.createElement("button");
saveBadge.id = "saveBadge";
saveBadge.onclick = () => say("บันทึกเกมได้ที่คอมในบ้าน • ยังไม่บันทึกจะหายเมื่อปิดเกม");
header.append(saveBadge);
function showSaveState() {
  saveBadge.hidden = !unsaved;
  const days = savedDay == null ? 0 : s.day - savedDay;
  saveBadge.textContent = "● ยังไม่บันทึก" + (days > 0 ? " " + days + " วัน" : "");
}
function savedCopy() {
  try { return JSON.parse(localStorage.baanNaPlay11 || "null"); } catch { return null; }
}
function computerMenu() {
  keys = {}; queue = []; panel.replaceChildren();
  const title = document.createElement("strong");
  title.textContent = "💻 คอมพิวเตอร์";
  const note = document.createElement("p");
  const copy = savedCopy();
  note.textContent = (copy ? "เซฟล่าสุด วันที่ " + copy.day + " • เงิน ฿" + copy.money : "ยังไม่เคยบันทึก") +
    (unsaved ? " • มีความคืบหน้าที่ยังไม่บันทึก" : " • บันทึกครบแล้ว");
  panel.append(title, note);
  choice("💾 บันทึกเกม", () => { if (commitSave()) computerMenu(); });
  choice(copy ? "📤 ส่งออกเซฟล่าสุด วันที่ " + copy.day : "📤 ส่งออก (ยังไม่มีเซฟ)", () => exportSaved()).disabled = !copy;
  choice("📥 นำเข้าไฟล์เซฟ", () => $("restore").click());
  if (typeof registerBrand === "function")
    choice(s.brand ? "🏷 ตราสินค้า: " + s.brand : "🏷 ลงทะเบียนตราสินค้า OTOP ฿" + brandFee, () => registerBrand()).disabled = !!s.brand || s.money < brandFee;
  if (localStorage.getItem("baanNaPlayPrev")) choice("↩ กลับไปเซฟก่อนนำเข้า", restorePrevious);
  choice("ปิด ×", () => panel.close());
  if (!panel.open) panel.showModal();
}
// Export the stored save, not unsaved progress, so a file always matches a real save point.
function exportSaved() {
  const text = localStorage.baanNaPlay11;
  if (!text) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = "BaanNa-Day" + (savedCopy()?.day ?? s.day) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function deleteSave() {
  if (!confirm("ลบเซฟของบ้านนาในเครื่องนี้ แล้วเริ่มเกมใหม่?")) return;
  if (!confirm("ยืนยันอีกครั้ง • ลบแล้วกู้คืนไม่ได้ (ไฟล์ที่ส่งออกไว้ยังนำเข้าได้)")) return;
  saveBlocked = true;
  localStorage.removeItem("baanNaPlay11");
  localStorage.removeItem("baanNaPlayPrev");
  location.reload();
}
extras.append(control("🗑 ลบเซฟ", deleteSave));
showSaveState();
if (!localStorage.baanNaPlay11) say("เกมใหม่ • บันทึกเกมได้ที่คอมในบ้าน");
