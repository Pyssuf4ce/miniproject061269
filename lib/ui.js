export const STATUS_TH = {
  Pending: 'รอร้านรับออเดอร์',
  Preparing: 'กำลังทำอาหาร',
  Ready: 'อาหารพร้อมรับแล้ว',
  Completed: 'รับอาหารแล้ว',
};
export const STEPS = ['Pending', 'Preparing', 'Ready', 'Completed'];
export const fmt = (n) => `฿${Number(n).toLocaleString('th-TH')}`;
export const orderNo = (id) => `#${String(id).padStart(3, '0')}`;
