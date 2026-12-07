'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { STATUS_TH, STEPS, fmt, orderNo } from '@/lib/ui';

const NEXT = { Pending: 'Preparing', Preparing: 'Ready', Ready: 'Completed' };
const ACTION = { Pending: 'เริ่มทำอาหาร → Preparing', Preparing: 'อาหารเสร็จ → Ready', Ready: 'ส่งมอบแล้ว → Completed' };

export default function Vendor() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('All');
  const [err, setErr] = useState('');
  const [busyId, setBusyId] = useState(0);
  const [fresh, setFresh] = useState([]);
  const seen = useRef(null);

  const load = useCallback(async () => {
    try {
      const d = await fetch('/api/orders').then((r) => r.json());
      if (d.orders) {
        const ids = d.orders.map((o) => o.id);
        if (seen.current) {
          const n = ids.filter((i) => !seen.current.includes(i));
          if (n.length) { setFresh(n); setTimeout(() => setFresh([]), 1600); }
        }
        seen.current = ids;
        setOrders(d.orders); setErr('');
      } else setErr(d.error || 'โหลดไม่สำเร็จ');
    } catch { setErr('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'); }
  }, []);

  useEffect(() => { load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, [load]);

  async function advance(o) {
    setBusyId(o.id);
    const r = await fetch(`/api/orders/${o.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: NEXT[o.status] }),
    });
    if (!r.ok) setErr((await r.json()).error || 'เกิดข้อผิดพลาด'); else setErr('');
    setBusyId(0);
    load();
  }

  const count = (s) => orders.filter((o) => o.status === s).length;
  const shown = (filter === 'All' ? orders : orders.filter((o) => o.status === filter))
    // งานค้างก่อน (เรียงตามคิว เก่าสุดก่อน) ส่วน Completed ไว้ท้ายสุด
    .slice().sort((a, b) => (a.status === 'Completed') - (b.status === 'Completed') || a.id - b.id);

  return (
    <>
      <div className="top">
        <h1>👩‍🍳 Vendor Dashboard</h1>
        <nav><span className="live">LIVE</span><Link className="tab" href="/">หน้าลูกค้า</Link></nav>
      </div>
      <div className="wrap">
        <div className="stats">
          {STEPS.map((s) => (
            <button key={s} style={{ '--i': STEPS.indexOf(s) }} className={`stat ${s} ${filter === s ? 'on' : ''}`} onClick={() => setFilter(filter === s ? 'All' : s)}>
              <b key={count(s)} className="bumpn">{count(s)}</b><span>{s} · {STATUS_TH[s]}</span>
            </button>
          ))}
        </div>
        <div className="chips">
          <button className={`chip ${filter === 'All' ? 'on' : ''}`} onClick={() => setFilter('All')}>ทั้งหมด ({orders.length})</button>
          {STEPS.map((s) => <button key={s} className={`chip ${filter === s ? 'on' : ''}`} onClick={() => setFilter(s)}>{s} ({count(s)})</button>)}
        </div>
        {err && <p className="err">{err}</p>}
        {!shown.length && <div className="empty">ไม่มีออเดอร์</div>}
        <div className="ogrid">
          {shown.map((o) => (
            <div className={`ocard ${fresh.includes(o.id) ? 'new' : ''}`} key={o.id}>
              <header>
                <span className="no">{orderNo(o.id)} · {o.customer_name}</span>
                <span className={`pill ${o.status}`}>{o.status}</span>
              </header>
              <div className="meta">{new Date(o.created_at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}</div>
              <ul className="items" style={{ margin: '8px 0' }}>
                {o.items.map((i) => <li key={i.name}><span>{i.name} × {i.qty}</span><span>{fmt(i.price * i.qty)}</span></li>)}
              </ul>
              <div className="total" style={{ padding: '4px 0 10px' }}><span>ยอดรวม</span><span>{fmt(o.total)}</span></div>
              {NEXT[o.status]
                ? <button className="btn" style={{ width: '100%' }} disabled={busyId === o.id} onClick={() => advance(o)}>{ACTION[o.status]}</button>
                : <div className="meta" style={{ textAlign: 'center' }}>✔ เสร็จสิ้น</div>}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
