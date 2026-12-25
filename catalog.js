// Edit names and prices here. Prices are in INR (placeholders). The server charges from this file.
export const CURRENCY = 'INR', SHIPPING = 49, FREE_OVER = 499, BUNDLE = 399, INSTAGRAM = 'stickonsss';
// Any 3 charms for BUNDLE. Used by both the site and the server.
export const subtotal = lines => {
  const u = lines.flatMap(l => Array(l.qty).fill(l.price)).sort((a, b) => b - a);
  let t = 0;
  for (let i = 0; i < u.length; i += 3) { const g = u.slice(i, i + 3), s = g.reduce((a, b) => a + b, 0); t += g.length === 3 ? Math.min(s, BUNDLE) : s; }
  return t;
};
const p = (id, name, cat, price) => ({ id, name, cat, price });
export const PRODUCTS = [
  p('camel','Desert camel','Saudi',149), p('mashallah','Mashallah script','Saudi',149), p('ahli','Al-Ahli crest','Football',179),
  p('madrid','Real Madrid crest','Football',179), p('messi','Messi with the cup','Football',199), p('messi10','Messi number 10','Football',199),
  p('ronaldo','Ronaldo number 7','Football',199), p('cruiser','White Land Cruiser','Rides',199), p('gclass','Green G-Class','Rides',199),
  p('bike','Classic motorbike','Rides',179), p('controller','Game controller','Fun',179), p('monster','Energy can','Fun',149),
  p('dollar','Dollar sign','Fun',149), p('flower','Pink daisy','Fun',149), p('eiffel','Eiffel Tower','Fun',149),
];
