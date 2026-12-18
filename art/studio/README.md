# ชุดธีมบ้านนาสำหรับ Spiffy Asset Studio

ไฟล์ในโฟลเดอร์นี้ช่วยให้ภาพที่สร้างใหม่ใน [Spiffy Asset Studio](https://github.com/JaySpiffy/GameAssetStudio) มีสไตล์เดียวกับภาพที่ใช้ในเกมอยู่แล้ว โฟลเดอร์นี้อยู่นอก `docs` จึงไม่ถูกใส่ในแคชออฟไลน์ของเกม

| ไฟล์ | ใช้ทำอะไร |
|---|---|
| `style_bible.json` | ข้อมูลสำหรับ `update_project_style_guide` ได้แก่ ทิศทางศิลป์ แสง สัดส่วน วัสดุ มุมกล้อง จานสี 16 สีจากภาพในเกม และข้อห้าม |
| `profiles/baanna_iso_prop.json` | โปรไฟล์ของประกอบ เช่น ต้นไม้ หิน พืช เครื่องเรือน มุมไอโซเมตริก 2:1 |
| `profiles/baanna_iso_character.json` | โปรไฟล์ตัวละครและสัตว์แบบ SD สูงประมาณ 2.5 หัว |
| `references/*.png` | ภาพอ้างอิงที่ตัดมาจากภาพในเกม (ชาวนา ต้นมะม่วง ตอไม้ หิน หญ้า บ่อ บ้านไทย เล้าไก่ไผ่) ใช้ปักหมุดเป็น Style Reference |
| `prompts/v031_wild_and_water.txt` | ชุด prompt สำหรับงานข้อ 1 และข้อ 3 ใน HANDOFF ได้แก่ กล้วย ไผ่ กิ่งไม้ ตอไม้ 3 ขั้น บ่อเปล่า ปลาแยก และตลิ่งแม่น้ำ |

## ขั้นตอนใน Studio

ใช้ผ่านหน้า Studio หรือผ่าน MCP ก็ได้ ตัวอย่างด้านล่างเป็นชื่อเครื่องมือ MCP

1. `create_project` ตั้งชื่อ `BaanNa` ใช้ perspective `isometric` และ engine `generic` แล้วนำ `project_id` ที่ได้ไปใส่แทน `REPLACE_WITH_BAANNA_PROJECT_ID` ใน `style_bible.json`
2. `update_project_style_guide` ส่งเนื้อหาใน `style_bible.json` ทั้งหมด ยกเว้น `_note`
3. `upload_project_style_reference` อัปโหลดภาพใน `references/` โดยกำหนด role ให้ภาพชาวนาเป็น `character` และภาพอื่นเป็น `environment`
4. `save_profile` สร้างโปรไฟล์ทั้งสองไฟล์ (ชื่อฟิลด์ใน MCP เป็น snake_case เช่น `style_prefix`) หรือคัดลอกไฟล์ JSON ไปไว้ในโฟลเดอร์ `profiles/` ของ Studio
5. `generate_stills` เลือกโปรไฟล์ `baanna_iso_prop.json` ใส่ `project_id` เปิด `use_project_style` และนำ prompt จากไฟล์ใน `prompts/` มาใช้ทีละกลุ่ม ไม่เกิน 24 รายการต่อครั้ง
6. ภาพที่ต้องสอดคล้องกันเป็นชุด เช่น ตอไม้ขั้น 1–3 ให้สร้างภาพแรกก่อน แล้วใช้ `ref_job_id` กับ `ref_file` ของภาพนั้นสร้างขั้นถัดไป
7. `run_asset_qa` และ `run_project_consistency_qa` ตรวจจานสี เส้นขอบ และสเกล แล้วให้เจ้าของเกมตรวจด้วยตาและอนุมัติด้วย `set_review_status`

## กติกาก่อนนำภาพเข้าเกม

- วางภาพข้างตัวละครจริงใน Asset Studio เพื่อตรวจสเกลก่อนทุกครั้ง ต้นไม้ใหญ่ในเกมสูงประมาณ 150% ของต้นแบบแรก
- พื้นหลังของภาพต้องเป็น `#1B1E24` แล้วตัดพื้นหลังด้วย BiRefNet ให้ได้ PNG หรือ WebP แบบโปร่งใส ฐานของวัตถุต้องอยู่กึ่งกลางด้านล่าง
- เมื่อรวมภาพเป็นแผ่นเดียวแบบ `wild30.webp` ให้แต่ละช่องมีขนาดเท่ากันและเรียงตามขั้นความเสียหาย 0 → 1 → 2 → ซาก เพราะ `drawSeasonNode` ใน `docs/js/wild.js` อ่านภาพตามคอลัมน์
- เพิ่มไฟล์ภาพใหม่ใน `docs/assets` แล้วรัน `python3 update_cache.py` หรือเปลี่ยน build ใน `docs/sw.js`
- เปิด PR แยกเป็นงาน ๆ และให้เจ้าของเกมตรวจเองก่อนรวม
