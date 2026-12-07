import { NextResponse } from 'next/server';
import { pool, ready, T, getOrders } from '@/lib/db';

export const dynamic = 'force-dynamic';

// GET /api/orders            -> ออเดอร์ทั้งหมด (Vendor)
// GET /api/orders?ids=1,2,3  -> เฉพาะออเดอร์ของลูกค้า (ติดตามสถานะ)
export async function GET(req) {
  try {
    const ids = new URL(req.url).searchParams.get('ids');
    if (ids !== null) {
      const list = ids.split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 50);
      if (!list.length) return NextResponse.json({ orders: [] });
      return NextResponse.json({ orders: await getOrders('WHERE id IN (?)', [list]) });
    }
    return NextResponse.json({ orders: await getOrders() });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'โหลดออเดอร์ไม่สำเร็จ' }, { status: 500 });
  }
}

export async function POST(req) {
  let conn;
  try {
    await ready();
    const body = await req.json();
    const name = String(body.customerName || '').trim().slice(0, 100);
    const cart = Array.isArray(body.items) ? body.items : [];
    if (!name) return NextResponse.json({ error: 'กรุณากรอกชื่อลูกค้า' }, { status: 400 });
    if (!cart.length) return NextResponse.json({ error: 'ตะกร้าว่างเปล่า' }, { status: 400 });

    const qtyById = new Map();
    for (const c of cart) {
      const id = Number(c.foodId), qty = Number(c.qty);
      if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1 || qty > 99)
        return NextResponse.json({ error: 'ข้อมูลรายการไม่ถูกต้อง' }, { status: 400 });
      qtyById.set(id, (qtyById.get(id) || 0) + qty);
    }

    const p = pool();
    // คิดราคาจากฐานข้อมูลเสมอ ไม่เชื่อราคาจาก client
    const [foods] = await p.query(
      `SELECT id, name, price FROM ${T.food} WHERE is_available = 1 AND id IN (?)`,
      [[...qtyById.keys()]]
    );
    if (foods.length !== qtyById.size)
      return NextResponse.json({ error: 'มีรายการอาหารที่ไม่พร้อมจำหน่าย' }, { status: 400 });

    const total = foods.reduce((s, f) => s + Number(f.price) * qtyById.get(f.id), 0);

    conn = await p.getConnection();
    await conn.beginTransaction();
    const [r] = await conn.query(
      `INSERT INTO ${T.order} (customer_name, total, status) VALUES (?, ?, 'Pending')`,
      [name, total]
    );
    for (const f of foods)
      await conn.query(
        `INSERT INTO ${T.item} (order_id, food_id, food_name, unit_price, qty) VALUES (?,?,?,?,?)`,
        [r.insertId, f.id, f.name, f.price, qtyById.get(f.id)]
      );
    await conn.commit();
    return NextResponse.json({ orderId: r.insertId, total });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    console.error(e);
    return NextResponse.json({ error: 'สั่งอาหารไม่สำเร็จ' }, { status: 500 });
  } finally {
    if (conn) conn.release();
  }
}
