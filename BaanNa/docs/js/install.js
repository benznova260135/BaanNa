(()=>{
 let promptEvent;
 const installed=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone;
 const status=document.createElement("small");
 status.style.cssText="grid-column:1/-1;text-align:center";
 const button=control(installed()?"สถานะเกม":"ติดตั้งเกม",async()=>{
   if(promptEvent){
     const event=promptEvent;promptEvent=null;
     await event.prompt();return;
   }
   panel.replaceChildren();
   const message=document.createElement("p");
   message.textContent=installed()?"กำลังเปิดแบบแอป": "หากยังไม่มีหน้าต่างติดตั้ง ให้เปิดเว็บใน Chrome หรือ Edge แล้วเลือกติดตั้งจากเมนูเบราว์เซอร์ บน iPhone หรือ iPad เปิดด้วย Safari เลือกแชร์ → เพิ่มไปยังหน้าจอโฮม";
   panel.append(message,status.cloneNode(true));
   choice("ปิด",()=>panel.close());panel.showModal();
 });
 extras.append(button,status);
 window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();promptEvent=e;button.textContent="ติดตั้งเกม"});
 window.addEventListener("appinstalled",()=>{promptEvent=null;button.textContent="สถานะเกม"});
 if(!isSecureContext||!("serviceWorker" in navigator)){
   status.textContent="ออฟไลน์ไม่พร้อม • ใช้ HTTPS หรือ localhost ในเบราว์เซอร์ที่รองรับ";return;
 }
 status.textContent="กำลังเตรียมข้อมูลออฟไลน์…";
 navigator.serviceWorker.register("./sw.js",{scope:"./"}).then(reg=>{
   const update=()=>{
     if(reg.waiting)status.textContent="มีรุ่นใหม่ • ปิดเกมทุกหน้าต่างแล้วเปิดอีกครั้ง";
     else if(reg.installing?.state==="redundant")status.textContent="ดาวน์โหลดไม่ครบ • ลองเปิดใหม่เมื่อออนไลน์";
   };
   const watch=()=>{const worker=reg.installing;worker?.addEventListener("statechange",()=>{
     if(worker.state==="redundant"&&!reg.active)status.textContent="ดาวน์โหลดไม่ครบ • ลองเปิดใหม่เมื่อออนไลน์";
     else update();
   })};
   watch();reg.addEventListener("updatefound",watch);
   navigator.serviceWorker.ready.then(()=>{status.textContent="พร้อมเล่นออฟไลน์ ✓";update()});
 }).catch(()=>status.textContent="ยังไม่พร้อมออฟไลน์ • ลองเปิดเว็บโดยตรงอีกครั้ง");
})();
