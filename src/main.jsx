import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PRODUCTS, CURRENCY, SHIPPING, FREE_OVER, INSTAGRAM, BUNDLE, subtotal } from '../catalog.js';
import './style.css';
const img = id => `/s/${id}.webp`;
const money = n => `₹${n.toLocaleString('en-IN')}`;
const api = async (url, opt = {}) => {
  const r = await fetch(url, { ...opt, headers: { 'Content-Type': 'application/json', ...opt.headers } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Something failed. Try again.');
  return d;
};
const load = () => { try { return JSON.parse(localStorage.bag).filter(i => PRODUCTS.some(p => p.id === i.id)); } catch { return []; } };

function Backdrop() {
  return <div className="backdrop" aria-hidden="true">{Array.from({ length: 30 }, (_, i) =>
    <img key={i} src={img(PRODUCTS[(i * 7) % PRODUCTS.length].id)} alt="" style={{
      left: `${(i % 5) * 21 + (Math.floor(i / 5) % 2) * 9}%`, top: `${Math.floor(i / 5) * 17 + (i % 2) * 4}%`, '--r': `${((i * 47) % 50) - 25}deg`, animationDuration: `${6 + (i % 5) * 1.5}s`, animationDelay: `-${i * 0.9}s` }} />)}</div>;
}

function Card({ p, add, fav, liked, view }) {
  return <article>
    <button className={'heart' + (liked ? ' liked' : '')} onClick={() => fav(p.id)} aria-pressed={liked} aria-label={'Favourite ' + p.name}>{liked ? '♥' : '♡'}</button>
    <button className="pic" onClick={() => view(p)} aria-label={'View ' + p.name}><img src={img(p.id)} alt="" loading="lazy" /></button>
    <h3>{p.name}</h3><div><b>{money(p.price)}</b><button className="btn" onClick={() => add(p.id, 1)}>Add to bag</button></div>
  </article>;
}

function Shop({ q, add, favs, fav }) {
  const [cat, setCat] = useState('All'), [sort, setSort] = useState(''), [max, setMax] = useState(999), [item, setItem] = useState();
  const cats = [['All', 'camel'], ['Football', 'messi'], ['Rides', 'cruiser'], ['Saudi', 'mashallah'], ['Fun', 'controller'], ['Favourites', 'flower']];
  const list = PRODUCTS.filter(p => (cat === 'All' || (cat === 'Favourites' ? favs.includes(p.id) : p.cat === cat)) && p.price <= max && (p.name + ' ' + p.cat).toLowerCase().includes(q.toLowerCase()));
  if (sort) list.sort((a, b) => sort === 'low' ? a.price - b.price : b.price - a.price);
  const card = p => <Card key={p.id} p={p} add={add} fav={fav} liked={favs.includes(p.id)} view={setItem} />;
  return <>
    <header className="hero"><h1>Elevate your everyday carry.</h1></header>
    <div className="cats">{cats.map(([c, i]) => <button key={c} className={c === cat ? 'on' : ''} onClick={() => setCat(c)}><img src={img(i)} alt="" />{c}</button>)}</div>
    <section id="shop">
      <div className="toolbar"><span>{list.length} charms</span>
        <select value={max} onChange={e => setMax(+e.target.value)} aria-label="Price"><option value="999">All prices</option><option value="149">Up to ₹149</option><option value="179">Up to ₹179</option></select>
        <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort"><option value="">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select>
      </div>
      <div className="grid">{list.map(card)}</div>
      {!list.length && <p>{cat === 'Favourites' ? 'Tap a heart to save a charm here.' : 'No charms match. Try another word or price.'}</p>}
    </section>
    <section><h2>On phones and laptops</h2><div className="photos">{[1, 2, 3].map(n => <img key={n} src={img('photo' + n)} alt="Stick Ons charms on devices" loading="lazy" />)}</div></section>
    {item && <div className="overlay" onClick={() => setItem()}><div className="modal" role="dialog" aria-label={item.name} onClick={e => e.stopPropagation()}>
      <button onClick={() => setItem()}>Close</button>
      <img src={img(item.id)} alt={item.name} /><h2>{item.name}</h2><p><b>{money(item.price)}</b>, or any 3 for {money(BUNDLE)}</p>
      <p>Metal adhesive charm for phones and laptops. Stick it on a clean, dry, flat surface.</p>
      <button className="btn" onClick={() => { add(item.id, 1); setItem(); }}>Add to bag</button>
      <h3>You may also like</h3><div className="related">{PRODUCTS.filter(p => p.cat === item.cat && p.id !== item.id).slice(0, 3).map(p => <button key={p.id} onClick={() => setItem(p)}><img src={img(p.id)} alt={p.name} /></button>)}</div>
    </div></div>}
  </>;
}

function Bag({ bag, add, close }) {
  const [step, setStep] = useState(false), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const lines = bag.map(i => ({ qty: i.qty, price: PRODUCTS.find(p => p.id === i.id).price }));
  const sub = subtotal(lines), saved = lines.reduce((s, l) => s + l.price * l.qty, 0) - sub;
  const ship = sub >= FREE_OVER ? 0 : SHIPPING;
  const submit = async e => {
    e.preventDefault(); setBusy(true); setError('');
    const { method, ...customer } = Object.fromEntries(new FormData(e.target));
    try { location.href = (await api('/api/orders', { method: 'POST', body: JSON.stringify({ cart: bag, customer, method }) })).url; }
    catch (x) { setError(x.message); setBusy(false); }
  };
  return <aside className="bag" aria-label="Your bag">
    <button onClick={close}>Close</button><h2>Your bag</h2>
    {!bag.length ? <p>Your bag is empty. Add a charm to start.</p> : <>
      {bag.map(i => { const p = PRODUCTS.find(x => x.id === i.id); return <div className="row" key={i.id}>
        <img src={img(i.id)} alt="" /><span>{p.name}<br />{money(p.price * i.qty)}</span>
        <button onClick={() => add(i.id, -1)} aria-label={'Remove one ' + p.name}>−</button>{i.qty}
        <button onClick={() => add(i.id, 1)} aria-label={'Add one ' + p.name}>+</button></div>; })}
      {saved > 0 && <p>Bundle saving: {money(saved)}</p>}
      <p>Delivery: {ship ? money(ship) : 'Free'}<br /><b>Total: {money(sub + ship)}</b></p>
      {!step ? <button className="btn" onClick={() => setStep(true)}>Checkout</button> : <form onSubmit={submit}>
        {[['name', 'Full name'], ['phone', 'Mobile number'], ['city', 'City'], ['address', 'Street address']].map(([n, l]) => <input key={n} name={n} placeholder={l} aria-label={l} required />)}
        <label><input type="radio" name="method" value="online" defaultChecked /> Pay online</label>
        <label><input type="radio" name="method" value="cod" /> Cash on delivery</label>
        {error && <p role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
      </form>}
    </>}
  </aside>;
}

function Order({ id, clear }) {
  const [o, setO] = useState(), [error, setError] = useState('');
  useEffect(() => { api('/api/orders/' + id).then(d => { setO(d); if (d.status !== 'awaiting payment') clear(); }).catch(e => setError(e.message)); }, [id]);
  if (!o) return <section><p>{error || 'Checking your order…'}</p></section>;
  return <section className="panel"><h2>Order {o.id.slice(0, 8)}</h2><p>Status: <b>{o.status}</b></p>
    {o.items.map(i => <p key={i.id}>{i.qty} × {i.name}</p>)}<p>Total: {money(o.total)}</p>
    {o.payUrl && <p><a className="btn" href={o.payUrl}>Finish payment</a></p>}
    <p>Save this page’s link to track your order.</p><a href="/">Back to shop</a></section>;
}

function Admin() {
  const [key, setKey] = useState(''), [list, setList] = useState(), [error, setError] = useState('');
  const refresh = () => api('/api/admin', { headers: { 'x-admin-key': key } }).then(d => { setList(d); setError(''); }).catch(e => setError(e.message));
  const set = (id, status) => api('/api/admin/' + id, { method: 'POST', headers: { 'x-admin-key': key }, body: JSON.stringify({ status }) }).then(refresh);
  return <section className="panel"><h2>Orders</h2>
    <input type="password" value={key} onChange={e => setKey(e.target.value)} placeholder="Admin key" aria-label="Admin key" /> <button className="btn" onClick={refresh}>Load orders</button>
    <p role="alert">{error}</p>{list && !list.length && <p>No orders yet.</p>}
    {list?.map(o => <div key={o.id} className="order"><b>{o.customer.name}</b>, {o.customer.phone}<br />{o.customer.address}, {o.customer.city}<br />
      {o.items.map(i => `${i.qty} × ${i.name}`).join(', ')}<br />{money(o.total)}, {o.status}<br />
      {['shipped', 'delivered', 'cancelled'].map(s => <button key={s} onClick={() => set(o.id, s)}>Mark {s}</button>)}</div>)}
  </section>;
}

function App() {
  const [bag, setBag] = useState(load), [open, setOpen] = useState(false), [q, setQ] = useState(''), [toast, setToast] = useState('');
  const [favs, setFavs] = useState(() => { try { return JSON.parse(localStorage.favs) || []; } catch { return []; } });
  useEffect(() => { localStorage.favs = JSON.stringify(favs); }, [favs]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2000); return () => clearTimeout(t); }, [toast]);
  const fav = id => setFavs(f => f.includes(id) ? f.filter(x => x !== id) : [...f, id]);
  useEffect(() => { localStorage.bag = JSON.stringify(bag); }, [bag]);
  const add = (id, n) => setBag(b => {
    const qty = Math.min(20, (b.find(i => i.id === id)?.qty || 0) + n);
    if (qty < 1) return b.filter(i => i.id !== id);
    return b.some(i => i.id === id) ? b.map(i => i.id === id ? { id, qty } : i) : [...b, { id, qty }];
  });
  const order = new URLSearchParams(location.search).get('order');
  return <><Backdrop />
    <nav><a href="/" className="brand"><img src={img('logo')} alt="" />Stick Ons</a>
      {location.pathname === '/' && !order && <input className="search" type="search" value={q} onChange={e => { setQ(e.target.value); document.getElementById('shop')?.scrollIntoView(); }} placeholder="Search for camel, football, cars…" aria-label="Search charms" />}<button className="btn" onClick={() => setOpen(true)}>Bag ({bag.reduce((s, i) => s + i.qty, 0)})</button></nav>
    <main>{location.pathname === '/admin' ? <Admin /> : order ? <Order id={order} clear={() => setBag([])} /> : <Shop q={q} favs={favs} fav={fav} add={(id, n) => { add(id, n); setToast('Added to your bag'); }} />}</main>
    {toast && <div className="toast" role="status">{toast}</div>}
    {open && <Bag bag={bag} add={add} close={() => setOpen(false)} />}
    <footer><a className="btn" href={`https://instagram.com/${INSTAGRAM}`}>DM to order @{INSTAGRAM}</a></footer></>;
}
createRoot(document.getElementById('root')).render(<App />);
