import { NextResponse } from 'next/server';
import { pool, ready, T, STATUSES } from '@/lib/db';

export const dynamic = 'force-dynamic';

// PATCH: เลื่อนสถานะไปขั้นถัดไปเท่านั้น (ห้ามข้าม/ย้อน)
export async function PATCH(req, { params }) {
  try {
    await ready();
    const { id } = await params;
    const { status } = await req.json();
    const next = STATUSES.indexOf(status);
    if (next < 1) return NextResponse.json({ error: 'สถานะไม่ถูกต้อง' }, { status: 400 });
    const prev = STATUSES[next - 1];
    // UPDATE แบบมีเงื่อนไขสถานะก่อนหน้า กันการข้ามขั้น/ย้อนกลับ/กดซ้ำ
    const [r] = await pool().query(
      `UPDATE ${T.order} SET status = ? WHERE id = ? AND status = ?`,
      [status, Number(id), prev]
    );
    if (!r.affectedRows)
      return NextResponse.json({ error: `ต้องเปลี่ยนจาก ${prev} → ${status} ตามลำดับเท่านั้น` }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'อัปเดตสถานะไม่สำเร็จ' }, { status: 500 });
  }
}
