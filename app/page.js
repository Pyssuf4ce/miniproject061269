'use client';
import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { STATUS_TH, STEPS, fmt, orderNo } from '@/lib/ui';

function Thumb({ f, n }) {
  const [bad, setBad] = useState(false);
  return (
    <div className="thumb">
      <span>{f.emoji || '🍽️'}</span>
      {n > 0 && <span className="incart" key={n}>× {n}</span>}
      {f.image_url && !bad && <img src={f.image_url} alt={f.name} onError={() => setBad(true)} />}
    </div>
  );
}

function OrderCard({ o }) {
  const idx = STEPS.indexOf(o.status);
  return (
    <div className="ocard">
      <header>
        <span className="no">{orderNo(o.id)}</span>
        <span className={`pill ${o.status}`}>{o.status} · {STATUS_TH[o.status]}</span>
      </header>
      <div className="steps">{STEPS.map((s, i) => <i key={s} className={i <= idx ? 'on' : ''} />)}</div>
      <ul className="items">
        {o.items.map((i) => <li key={i.name}><span>{i.name} × {i.qty}</span><span>{fmt(i.price * i.qty)}</span></li>)}
      </ul>
      <div className="total" style={{ padding: '8px 0 0' }}><span>{o.customer_name}</span><span>{fmt(o.total)}</span></div>
      {o.status === 'Ready' && <div className="readybox"><span>🔔</span> อาหารของคุณพร้อมแล้ว กรุณามารับที่เคาน์เตอร์</div>}
    </div>
  );
}

export default function Customer() {
  const [tab, setTab] = useState('menu');
  const [data, setData] = useState({ categories: [], foods: [] });
  const [loadErr, setLoadErr] = useState('');
  const [cat, setCat] = useState(0);
  const [cart, setCart] = useState({}); // foodId -> qty
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [myIds, setMyIds] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tap, setTap] = useState(0);
  const [toast, setToast] = useState('');
  const prev = useRef(null);
  const cartRef = useRef(null);

  useEffect(() => {
    fetch('/api/foods').then((r) => r.json()).then((d) => (d.error ? setLoadErr(d.error) : setData(d)))
      .finally(() => setLoading(false))
      .catch(() => setLoadErr('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'));
    try { setMyIds(JSON.parse(localStorage.getItem('myOrders') || '[]')); setName(localStorage.getItem('custName') || ''); } catch {}
  }, []);

  const loadOrders = useCallback(async () => {
    if (!myIds.length) return setOrders([]);
    const r = await fetch(`/api/orders?ids=${myIds.join(',')}`).then((r) => r.json()).catch(() => null);
    if (r?.orders) {
      const ready = r.orders.find((o) => o.status === 'Ready' && prev.current && prev.current[o.id] && prev.current[o.id] !== 'Ready');
      if (ready) { setToast(`🔔 ออเดอร์ ${orderNo(ready.id)} พร้อมรับแล้ว!`); setTimeout(() => setToast(''), 4600); }
      prev.current = Object.fromEntries(r.orders.map((o) => [o.id, o.status]));
      setOrders(r.orders);
    }
  }, [myIds]);

  useEffect(() => {
    loadOrders();
    const t = setInterval(loadOrders, 4000);
    return () => clearInterval(t);
  }, [loadOrders]);

  const foods = useMemo(() => data.foods.filter((f) => !cat || f.category_id === cat), [data, cat]);
  const byId = useMemo(() => Object.fromEntries(data.foods.map((f) => [f.id, f])), [data]);
  const lines = Object.entries(cart).map(([id, qty]) => ({ f: byId[id], qty })).filter((l) => l.f);
  const total = lines.reduce((s, l) => s + l.f.price * l.qty, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const active = orders.filter((o) => o.status !== 'Completed').length;

  const setQty = (id, q) => setCart((c) => {
    const n = { ...c };
    if (q <= 0) delete n[id]; else n[id] = Math.min(q, 99);
    return n;
  });

  async function submit() {
    setErr('');
    if (!name.trim()) return setErr('กรุณากรอกชื่อลูกค้า');
    if (!lines.length) return setErr('ยังไม่ได้เลือกอาหาร');
    setBusy(true);
    try {
      const r = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName: name, items: lines.map((l) => ({ foodId: l.f.id, qty: l.qty })) }),
      });
      const d = await r.json();
      if (!r.ok) return setErr(d.error || 'เกิดข้อผิดพลาด');
      const ids = [d.orderId, ...myIds];
      setMyIds(ids);
      try { localStorage.setItem('myOrders', JSON.stringify(ids)); localStorage.setItem('custName', name.trim()); } catch {}
      setDone({ id: d.orderId, total: d.total });
      setCart({});
    } catch { setErr('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'); } finally { setBusy(false); }
  }

  return (
    <>
      <div className="top">
        <h1>🍛 ร้านอาหารตามสั่ง</h1>
        <nav>
          <button className={`tab ${tab === 'menu' ? 'on' : ''}`} onClick={() => setTab('menu')}>เมนู</button>
          <button className={`tab ${tab === 'track' ? 'on' : ''}`} onClick={() => setTab('track')}>
            ออเดอร์ของฉัน{active > 0 && <span className="badge">{active}</span>}
          </button>
          <Link className="tab" href="/vendor">แม่ค้า</Link>
        </nav>
      </div>

      <div className="wrap">
        {tab === 'menu' ? (
          <div className="layout">
            <div>
              <div className="hero"><h2>หิวแล้วใช่ไหม? สั่งเลย ไม่ต้องรอคิว</h2><p>เลือกเมนู กรอกชื่อ แล้วติดตามสถานะอาหารได้แบบเรียลไทม์</p><div className="big">🍳</div></div>
              {loadErr && <p className="err">{loadErr}</p>}
              <div className="chips">
                <button className={`chip ${!cat ? 'on' : ''}`} onClick={() => setCat(0)}>ทั้งหมด</button>
                {data.categories.map((c) => (
                  <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.name}</button>
                ))}
              </div>
              <div className="grid">
                {loading && Array.from({ length: 8 }).map((_, i) => <div className="skel" key={i} />)}
                {foods.map((f, i) => (
                  <div className="food" key={`${cat}-${f.id}`} style={{ '--i': i }}>
                    <Thumb f={f} n={cart[f.id] || 0} />
                    <div className="b">
                      <h3>{f.name}</h3>
                      <span className="price">{fmt(f.price)}</span>
                      <button className={`btn ${Math.floor(tap / 1000) === f.id ? 'tap' : ''}`} key={tap && Math.floor(tap / 1000) === f.id ? tap : 0} onClick={() => { setQty(f.id, (cart[f.id] || 0) + 1); setTap(f.id * 1000 + (cart[f.id] || 0)); }}>
                        + เพิ่มลงตะกร้า{cart[f.id] ? ` (${cart[f.id]})` : ''}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <aside className="cart" ref={cartRef}>
              <h2>🛒 ตะกร้า <span className="cnt" key={count}>{count}</span></h2>
              {!lines.length ? <div className="empty">ยังไม่มีรายการ</div> : lines.map(({ f, qty }) => (
                <div className="line" key={f.id}>
                  <div className="n">{f.name}<div className="s">{fmt(f.price)} × {qty} = {fmt(f.price * qty)}</div></div>
                  <div className="qty">
                    <button onClick={() => setQty(f.id, qty - 1)} aria-label="ลด">−</button>
                    <b key={qty} style={{animation:'bump .3s'}}>{qty}</b>
                    <button onClick={() => setQty(f.id, qty + 1)} aria-label="เพิ่ม">+</button>
                  </div>
                  <button className="del" onClick={() => setQty(f.id, 0)} aria-label="ลบ">🗑</button>
                </div>
              ))}
              <div className="total"><span>ยอดรวม</span><span className="amt" key={total}>{fmt(total)}</span></div>
              <input className="txt" placeholder="ชื่อลูกค้า" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
              {err && <p className="err">{err}</p>}
              <button className="btn" style={{ width: '100%' }} disabled={busy || !lines.length} onClick={submit}>
                {busy ? 'กำลังส่ง...' : 'ยืนยันคำสั่งซื้อ'}
              </button>
            </aside>
          </div>
        ) : (
          <div style={{ maxWidth: 640, margin: '0 auto' }}>
            {!orders.length ? <div className="empty">ยังไม่มีออเดอร์ — ไปเลือกอาหารได้เลย</div> : orders.map((o) => <OrderCard key={o.id} o={o} />)}
          </div>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
      {tab === 'menu' && count > 0 && (
        <button className="fab" onClick={() => cartRef.current?.scrollIntoView({ behavior: 'smooth' })}>
          <span>🛒 {count} รายการ</span><span>{fmt(total)} ›</span>
        </button>
      )}
      {done && (
        <div className="modal" onClick={() => setDone(null)}>
          <div className="box" onClick={(e) => e.stopPropagation()}>
            {Array.from({ length: 28 }).map((_, i) => (
              <i className="conf" key={i} style={{ '--x': `${(Math.random() - .5) * 340}px`, '--y': `${-80 + Math.random() * 300}px`, '--r': `${Math.random() * 720}deg`, background: ['#f0591a', '#ffb347', '#2da44e', '#2f80ed', '#e64980'][i % 5], animationDelay: `${Math.random() * .15}s` }} />
            ))}
            <div style={{ fontSize: '2.8rem', animation: 'pop .6s' }}>✅</div>
            <div>สั่งอาหารสำเร็จ หมายเลขออเดอร์ของคุณ</div>
            <div className="no">{orderNo(done.id)}</div>
            <div className="meta" style={{ marginBottom: 16 }}>ยอดรวม {fmt(done.total)}</div>
            <button className="btn" onClick={() => { setDone(null); setTab('track'); }}>ติดตามสถานะ</button>{' '}
            <button className="btn ghost" onClick={() => setDone(null)}>ปิด</button>
          </div>
        </div>
      )}
    </>
  );
}
