import express from 'express';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { PRODUCTS, SHIPPING, FREE_OVER, CURRENCY, subtotal } from './catalog.js';
try { process.loadEnvFile(); } catch {}
const { RAZORPAY_KEY_ID: KID, RAZORPAY_KEY_SECRET: KEY, ADMIN_KEY, BASE_URL = 'http://localhost:3000', PORT = 3000 } = process.env;
const orders = fs.existsSync('orders.json') ? JSON.parse(fs.readFileSync('orders.json')) : {};
const save = () => fs.writeFileSync('orders.json', JSON.stringify(orders, null, 2));
const razorpay = async (path, body) => {
  const r = await fetch('https://api.razorpay.com/v1/payment_links' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Basic ' + Buffer.from(KID + ':' + KEY).toString('base64'), 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!r.ok) throw new Error('Razorpay ' + r.status + ' ' + await r.text());
  return r.json();
};
// Always ask Razorpay for the real status; never trust the browser.
async function refresh(o) {
  if (o.linkId && o.status === 'awaiting payment') {
    const l = await razorpay('/' + o.linkId);
    if (l.status === 'paid' && l.amount_paid === o.total * 100 && l.currency === CURRENCY) { o.status = 'paid'; save(); }
  }
}
const app = express();
app.use(express.json({ limit: '50kb' }));
app.post('/api/orders', async (req, res) => {
  const { cart, customer = {}, method } = req.body || {};
  const c = Object.fromEntries(['name','phone','city','address'].map(k => [k, String(customer[k] || '').trim().slice(0, 200)]));
  const items = (Array.isArray(cart) ? cart : []).map(i => ({ ...PRODUCTS.find(p => p.id === i?.id), qty: i?.qty }));
  if (Object.values(c).some(v => !v) || !items.length || items.some(i => !i.id || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 20) || !['online','cod'].includes(method))
    return res.status(400).json({ error: 'Check your details and bag, then try again.' });
  if (method === 'online' && !(KID && KEY)) return res.status(503).json({ error: 'Card payment is not set up yet. Choose cash on delivery.' });
  const sub = subtotal(items);
  const id = crypto.randomUUID();
  const o = { id, items, customer: c, method, total: sub + (sub >= FREE_OVER ? 0 : SHIPPING), status: method === 'cod' ? 'cash on delivery' : 'awaiting payment', date: new Date().toISOString() };
  try {
    let url = '/?order=' + id;
    if (method === 'online') {
      const l = await razorpay('', { amount: o.total * 100, currency: CURRENCY, reference_id: id.replaceAll('-', ''), description: 'Stick Ons order ' + id.slice(0, 8), callback_url: BASE_URL + url, callback_method: 'get' });
      o.linkId = l.id; o.payUrl = url = l.short_url;
    }
    orders[id] = o; save(); res.json({ url });
  } catch (e) { console.error(e); res.status(502).json({ error: 'Payment page did not open. Try again or choose cash on delivery.' }); }
});
const show = async (req, res) => {
  const o = orders[req.params.id];
  if (!o) return res.status(404).json({ error: 'Order not found.' });
  try { await refresh(o); } catch (e) { console.error(e); }
  res.json({ id: o.id, status: o.status, total: o.total, items: o.items, payUrl: o.status === 'awaiting payment' ? o.payUrl : null });
};
app.get('/api/orders/:id', show);
const admin = (req, res, next) => ADMIN_KEY && req.get('x-admin-key') === ADMIN_KEY ? next() : res.status(401).json({ error: 'Wrong admin key.' });
app.get('/api/admin', admin, (req, res) => res.json(Object.values(orders).reverse()));
app.post('/api/admin/:id', admin, (req, res) => {
  const o = orders[req.params.id];
  if (!o || !['shipped','delivered','cancelled'].includes(req.body.status)) return res.sendStatus(400);
  o.status = req.body.status; save(); res.json(o);
});
app.use(express.static('dist'));
app.get('/admin', (req, res) => res.sendFile('index.html', { root: 'dist' }));
app.listen(PORT, () => console.log('http://localhost:' + PORT));
