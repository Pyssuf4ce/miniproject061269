import { NextResponse } from 'next/server';
import { pool, ready, T } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ready();
    const p = pool();
    const [categories] = await p.query(`SELECT id, name FROM ${T.category} ORDER BY id`);
    const [foods] = await p.query(
      `SELECT id, category_id, name, price, emoji, image_url FROM ${T.food} WHERE is_available = 1 ORDER BY id`
    );
    return NextResponse.json({ categories, foods: foods.map((f) => ({ ...f, price: Number(f.price) })) });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'โหลดเมนูไม่สำเร็จ' }, { status: 500 });
  }
}
