// One save, one writer. The newest tab takes over; older tabs stop and cannot save.
(() => {
  if (typeof BroadcastChannel !== "function") return;
  const channel = new BroadcastChannel("baanna-save");
  const loaded = localStorage.baanNaPlay11;
  let paused = false;
  function pause() {
    const lost = unsaved;
    saveBlocked = paused = true;
    keys = {};
    const d = document.createElement("dialog");
    d.id = "tabLock";
    const text = document.createElement("p");
    text.textContent = "บ้านนาเปิดอยู่ในแท็บอื่น • แท็บนี้หยุดเล่นเพื่อไม่ให้เซฟทับกัน" +
      (lost ? " • ความคืบหน้าที่ยังไม่บันทึกในแท็บนี้จะไม่ถูกเก็บ" : "");
    const go = document.createElement("button");
    go.textContent = "เล่นที่แท็บนี้";
    go.onclick = () => location.reload();
    d.append(text, go);
    d.oncancel = (e) => e.preventDefault();
    document.body.append(d);
    d.showModal();
  }
  channel.onmessage = ({ data }) => {
    if (paused) return;
    if (data === "hello") {
      pause();
      channel.postMessage("saved");
    } else if (data === "saved" && localStorage.baanNaPlay11 !== loaded) {
      // The older tab had newer progress than this tab loaded.
      saveBlocked = true;
      location.reload();
    }
  };
  channel.postMessage("hello");
})();
