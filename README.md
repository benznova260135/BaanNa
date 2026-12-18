# บ้านนา v0.30 PWA • คู่มือสำหรับ VS Code

## เปิดเล่นบนเครื่อง
1. แตก ZIP แล้วเลือก File → Open Folder → BaanNa ใน VS Code ให้เห็น README.md และ docs ข้างกัน
2. ติดตั้ง Python 3 หากยังไม่มี เปิด Terminal → New Terminal ในโฟลเดอร์นี้ บน Windows ใช้คำสั่งด้านล่าง บน macOS หรือ Linux เปลี่ยน py เป็น python3

    py -m http.server 8000 --bind 127.0.0.1 --directory docs

3. เปิด http://localhost:8000/ ให้คงหน้าต่าง Terminal ไว้ กด Ctrl+C เมื่อต้องการหยุด หลีกเลี่ยงการดับเบิลคลิก index.html เพราะ Service Worker ต้องใช้ localhost หรือ HTTPS
4. ระหว่างพัฒนา เปิด Chrome DevTools → Application → Service Workers → Bypass for network เพื่อดูไฟล์ที่แก้ทันที ปิดตัวเลือกนี้ก่อนทดสอบออฟไลน์

## โครงสร้าง
- docs/index.html โหลดสคริปต์ตามลำดับ และ docs/css/game.css จัดหน้าจอ
- docs/js/main.js วงจรเกม, state.js เวลาและเซฟ, controls.js ปุ่มควบคุม
- herd.js และ animals.js ระบบสัตว์, builder.js ระบบย้ายคอก, extensions.js ส่วนต่อเติม
- docs/assets ภาพเกมและไอคอน เก็บชื่อไฟล์ให้ตรงตัวพิมพ์เล็กใหญ่
- docs/manifest.webmanifest ตั้งชื่อและไอคอน, docs/js/install.js เมนูติดตั้ง, docs/sw.js แคชออฟไลน์
- ไม่มี npm dependencies ใช้ URL สัมพัทธ์ เช่น ./assets/ เพื่อรองรับเว็บในโฟลเดอร์ย่อย

## เผยแพร่ครั้งแรก
1. เข้าสู่ระบบ GitHub สร้าง repository ชื่อ BaanNa แบบ Public หากใช้ GitHub Free ให้ปล่อยว่าง ไม่สร้าง README เพิ่ม ตรวจว่าเต็มใจเผยแพร่โค้ดและภาพทั้งหมดก่อนเลือก Public
2. ติดตั้ง Git หากยังไม่มี แล้วใช้ Terminal ที่โฟลเดอร์ BaanNa แทน YOURNAME ด้วยชื่อผู้ใช้จริง หาก Git ขอชื่อและอีเมลให้ตั้งค่าก่อน commit
```sh
git init
git add .
git commit -m "BaanNa v0.30 PWA"
git branch -M main
git remote add origin https://github.com/YOURNAME/BaanNa.git
git push -u origin main
```
3. เปิด repository → Settings → Pages → Build and deployment → Source → Deploy from a branch → main → /docs → Save
4. รอให้ Actions สำเร็จ เปิด Visit site หรือ https://YOURNAME.github.io/BaanNa/ หากเจอ 404 ตรวจชื่อ repo และตำแหน่ง docs/index.html บน main
5. หากใช้การอัปโหลดผ่านเว็บ ให้อัปโหลดโฟลเดอร์ docs ทั้งโฟลเดอร์ รวมทั้ง README.md และ update_cache.py ที่ระดับบนสุด อย่าอัปโหลดเฉพาะ ZIP

## ติดตั้งและตรวจออฟไลน์
- เปิด URL ของเกมในเบราว์เซอร์ปกติขณะออนไลน์ กด ☰ เมนู รอ “พร้อมเล่นออฟไลน์ ✓” แล้วเลือก “ติดตั้งเกม”
- Chrome บนคอมพิวเตอร์ ใช้ไอคอนติดตั้งในแถบที่อยู่ หรือเมนูติดตั้งของเบราว์เซอร์ บน Android ใช้ Chrome → ⋮ → เพิ่มลงในหน้าจอหลัก → ติดตั้ง
- iPhone/iPad ใช้ Safari → แชร์ → เพิ่มไปยังหน้าจอโฮม → เปิดเป็นเว็บแอป (ถ้ามี) → เพิ่ม
- เปิดจากไอคอนขณะออนไลน์อีกครั้ง รอข้อความพร้อม แล้วปิดแอป ตัดอินเทอร์เน็ตและเปิดใหม่ ลองเดินและเข้าโรงเรือน
- หากติดตั้งไม่ได้ ตรวจ HTTPS และ DevTools → Application → Manifest / Service Workers ดูว่ามีไฟล์โหลดไม่ได้หรือไม่

## เซฟและอัปเดต
เซฟอยู่ในเบราว์เซอร์และโดเมนนั้น ก่อนย้ายเครื่องหรือเปลี่ยนเว็บ เปิด ☰ เมนู → ? → สำรองเซฟ JSON ที่เว็บเดิม แล้วเลือกนำเข้าเซฟ JSON ที่เว็บใหม่ การนำเข้าจะแทนที่เซฟปัจจุบัน เก็บไฟล์สำรองนอก docs ห้ามเก็บรหัสผ่านหรือข้อมูลส่วนตัวใน repo
หลังแก้ไฟล์ใน docs ให้รันจากโฟลเดอร์ BaanNa ทุกครั้งก่อนส่งขึ้น GitHub
```sh
py update_cache.py
git add docs
git commit -m "Update farm"
git push
```
สคริปต์สร้างรายการไฟล์และรหัสแคชใหม่ให้ sw.js หากแก้ตัว Service Worker ให้คงบรรทัด const base=self.registration.scope; ไว้ เมื่อเว็บอัปเดต เปิดออนไลน์หนึ่งครั้ง รอดาวน์โหลด ปิดแท็บและหน้าต่างเกมทั้งหมดแล้วเปิดใหม่

[คู่มือ GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [คู่มือ Chrome](https://support.google.com/chrome/answer/9658361) · [คู่มือ iPhone](https://support.apple.com/guide/iphone/iphea86e5236/ios)

```sh
python3 update_cache.py
```
ถ้าเซิร์ฟเวอร์ยังไม่เปิด ให้รันเพิ่ม
```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```
