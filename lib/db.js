import mysql from 'mysql2/promise';

const SUFFIX = (process.env.TABLE_SUFFIX || '269').replace(/[^0-9]/g, '');
export const T = {
  category: `category_${SUFFIX}_tb`,
  food: `food_${SUFFIX}_tb`,
  order: `order_${SUFFIX}_tb`,
  item: `order_item_${SUFFIX}_tb`,
};

export const STATUSES = ['Pending', 'Preparing', 'Ready', 'Completed'];

const g = globalThis;
export function pool() {
  if (!g.__pool) {
    g.__pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 5,
      charset: 'utf8mb4',
    });
  }
  return g.__pool;
}

const img = () => null; // รูปจริงเก็บใน public/foods/<id>.jpg (ผูกตอน seed)

const CATEGORIES = ['จานเดียว', 'ผัด/ทอด', 'ต้ม/แกง', 'เครื่องดื่ม'];
const FOODS = [
  [1, 'ข้าวกะเพราหมูสับไข่ดาว', 60, '🍳', img()],
  [1, 'ข้าวผัดกุ้ง', 70, '🍤', img()],
  [1, 'ข้าวมันไก่', 55, '🍗', img()],
  [1, 'ข้าวหน้าเป็ด', 80, '🦆', img()],
  [2, 'ผัดไทยกุ้งสด', 75, '🍜', img()],
  [2, 'ไก่ทอดสมุนไพร', 65, '🍗', img()],
  [2, 'ผัดผักบุ้งไฟแดง', 50, '🥬', img()],
  [2, 'ปลาทอดน้ำปลา', 90, '🐟', img()],
  [3, 'ต้มยำกุ้ง', 120, '🍲', img()],
  [3, 'แกงเขียวหวานไก่', 85, '🥘', img()],
  [3, 'ต้มจืดเต้าหู้หมูสับ', 60, '🥣', img()],
  [4, 'ชาไทยเย็น', 35, '🧋', img()],
  [4, 'น้ำมะนาวโซดา', 30, '🍋', img()],
  [4, 'น้ำเปล่า', 10, '💧', img()],
];

async function init() {
  const p = pool();
  await p.query(`CREATE TABLE IF NOT EXISTS ${T.category} (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL
  ) CHARACTER SET utf8mb4`);
  await p.query(`CREATE TABLE IF NOT EXISTS ${T.food} (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    emoji VARCHAR(16) NULL,
    image_url VARCHAR(500) NULL,
    is_available TINYINT(1) NOT NULL DEFAULT 1
  ) CHARACTER SET utf8mb4`);
  await p.query(`CREATE TABLE IF NOT EXISTS ${T.order} (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    status ENUM('Pending','Preparing','Ready','Completed') NOT NULL DEFAULT 'Pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) CHARACTER SET utf8mb4`);
  await p.query(`CREATE TABLE IF NOT EXISTS ${T.item} (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    food_id INT NOT NULL,
    food_name VARCHAR(150) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    qty INT NOT NULL,
    INDEX (order_id)
  ) CHARACTER SET utf8mb4`);

  const [[{ c }]] = await p.query(`SELECT COUNT(*) c FROM ${T.category}`);
  if (c === 0) {
    for (const n of CATEGORIES) await p.query(`INSERT INTO ${T.category} (name) VALUES (?)`, [n]);
    for (const [i, f] of FOODS.entries())
      await p.query(
        `INSERT INTO ${T.food} (category_id,name,price,emoji,image_url) VALUES (?,?,?,?,?)`,
        [f[0], f[1], f[2], f[3], `/foods/${i + 1}.jpg`]
      );
  }
}

export function ready() {
  if (!g.__ready) g.__ready = init().catch((e) => { g.__ready = null; throw e; });
  return g.__ready;
}

export async function getOrders(where = '', params = []) {
  await ready();
  const p = pool();
  const [orders] = await p.query(
    `SELECT id, customer_name, total, status, created_at, updated_at FROM ${T.order} ${where} ORDER BY id DESC LIMIT 200`,
    params
  );
  if (!orders.length) return [];
  const [items] = await p.query(
    `SELECT order_id, food_name, unit_price, qty FROM ${T.item} WHERE order_id IN (?)`,
    [orders.map((o) => o.id)]
  );
  return orders.map((o) => ({
    ...o,
    total: Number(o.total),
    items: items
      .filter((i) => i.order_id === o.id)
      .map((i) => ({ name: i.food_name, price: Number(i.unit_price), qty: i.qty })),
  }));
}
