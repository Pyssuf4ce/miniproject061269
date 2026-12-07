# Food Ordering Web Application (Mini Project)

Next.js (App Router) + MySQL — หน้าลูกค้า `/` และ Vendor Dashboard `/vendor`

## รัน
1. `npm install`
2. ตั้งค่า `.env.local` (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, TABLE_SUFFIX=รหัส 3 ตัวท้าย)
3. `npm run dev` → http://localhost:3000

ตารางจะถูกสร้างและ seed เมนูอัตโนมัติเมื่อเรียก API ครั้งแรก:
`category_269_tb`, `food_269_tb`, `order_269_tb`, `order_item_269_tb`

## Deploy ที่ Vercel
Import โปรเจกต์ แล้วเพิ่ม Environment Variables ตามข้างบนทั้ง 6 ตัว

## Workflow
Pending → Preparing → Ready → Completed (ตรวจฝั่ง server ด้วย `UPDATE ... WHERE status = <ก่อนหน้า>` ห้ามข้าม/ย้อน)
