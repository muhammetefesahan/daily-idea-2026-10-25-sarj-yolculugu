// Şarj Yolculuğu: ekran ve düğmeler
import { CHARGERS, CARS, SAMPLE, compare, kmPerMinute, fmtDk } from './core.mjs';

const $ = id => document.getElementById(id);
const STORE = 'sarj-yolculugu-v1';
const FIELDS = ['mesafe', 'hiz', 'batarya', 'tuketim', 'maxKw', 'baslangic', 'hedef', 'rezerv', 'depoMenzil', 'dolumDk', 'litre100', 'kwhFiyat', 'litreFiyat', 'durakEk'];
const tl = n => `${Math.round(n).toLocaleString('tr-TR')} ₺`;

let p = { ...SAMPLE };
let last = null;

function save() { try { localStorage.setItem(STORE, JSON.stringify(p)); } catch { /* gizli sekme */ } }
function load() { try { const d = JSON.parse(localStorage.getItem(STORE)); if (d) p = { ...SAMPLE, ...d }; } catch { /* örnekle başla */ } }

/* ---------- form ---------- */
$('arac').innerHTML = CARS.map(c => `<option value="${c.id}">${c.ad} (${c.batarya} kWh, en çok ${c.maxKw} kW)</option>`).join('') + '<option value="ozel">Kendi değerlerim</option>';
$('chargers').innerHTML = CHARGERS.map(c => `<button type="button" data-kw="${c.kw}">${c.ad}</button>`).join('');

function fill() {
  for (const f of FIELDS) $(f).value = p[f];
  $('arac').value = p.arac || 'ozel';
  document.querySelectorAll('#chargers button').forEach(b => b.classList.toggle('on', +b.dataset.kw === +p.istasyonKw));
}

for (const f of FIELDS) $(f).addEventListener('input', e => {
  p[f] = e.target.value === '' ? '' : Number(e.target.value);
  if (['batarya', 'tuketim', 'maxKw'].includes(f)) { p.arac = 'ozel'; $('arac').value = 'ozel'; }
  render();
});
$('arac').onchange = e => {
  const c = CARS.find(x => x.id === e.target.value);
  p.arac = e.target.value;
  if (c) Object.assign(p, { batarya: c.batarya, tuketim: c.tuketim, maxKw: c.maxKw });
  fill(); render();
};
$('chargers').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  p.istasyonKw = +b.dataset.kw; fill(); render();
});
document.querySelectorAll('.routes button').forEach(b => b.onclick = () => { p.mesafe = +b.dataset.km; fill(); render(); });

/* ---------- sonuç ---------- */
function segments(plan, total, kind) {
  // sürüş ve durakları sırayla diz
  const segs = [];
  let prevKm = 0;
  const mesafe = +p.mesafe;
  for (const s of plan.stops) {
    segs.push({ t: 'd', dk: (s.km - prevKm) / mesafe * plan.surusDk });
    segs.push({ t: kind, dk: s.toplamDk });
    prevKm = s.km;
  }
  segs.push({ t: 'd', dk: (mesafe - prevKm) / mesafe * plan.surusDk });
  return segs.map(s => `<div class="seg ${s.t}" style="width:${(s.dk / total * 100).toFixed(2)}%" title="${s.t === 'd' ? 'sürüş' : s.t === 'c' ? 'şarj' : 'benzin'} ${fmtDk(s.dk)}"></div>`).join('');
}

function render() {
  let r;
  try { r = compare(p); $('err').textContent = ''; }
  catch (e) { $('err').textContent = e.message; save(); return; }
  last = r;
  const total = Math.max(r.ev.toplamDk, r.gaz.toplamDk);
  $('evTrack').innerHTML = segments(r.ev, total, 'c') + '<span class="car" id="evCar">🚙</span>';
  $('gasTrack').innerHTML = segments(r.gaz, total, 'f') + '<span class="car" id="gasCar">🚗</span>';
  $('evCar').style.left = $('gasCar').style.left = '3%';
  $('evTotal').textContent = fmtDk(r.ev.toplamDk);
  $('gasTotal').textContent = fmtDk(r.gaz.toplamDk);
  const fark = fmtDk(Math.abs(r.farkDk));
  $('winner').innerHTML = r.kazanan === 'berabere' ? 'Berabere! 🤝'
    : r.kazanan === 'ev' ? `<span class="ev">Elektrikli</span> ${fark} önde varıyor`
    : `<span class="gaz">Benzinli</span> ${fark} önde varıyor`;
  $('sStops').textContent = r.ev.stops.length;
  $('sCharge').textContent = fmtDk(r.ev.durakDk);
  $('sKmMin').textContent = kmPerMinute(p).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  $('stops').innerHTML = r.ev.stops.length
    ? r.ev.stops.map(s => `<li>${s.km}. km: %${s.from} → %${s.to} <span>(${fmtDk(s.dk)} şarj + ${p.durakEk} dk)</span></li>`).join('')
    : `<li>Hiç durmadan varıyorum, kalan şarj %${r.ev.varis}.</li>`;
  $('cost').innerHTML = `<div><b>${tl(r.ev.maliyet)}</b><span>⚡ ${Math.round(r.ev.enerji)} kWh</span></div>
    <div><b>${tl(r.gaz.maliyet)}</b><span>⛽ ${Math.round(r.gaz.enerji)} L</span></div>`;
  save();
}

/* ---------- yarış animasyonu ---------- */
function posAt(plan, total, tMin) {
  // tMin anında arabanın çubuk üzerindeki yeri (zaman çubuğu, yani yüzde = t / total)
  return Math.min(97, Math.max(3, Math.min(plan.toplamDk, tMin) / total * 100));
}
$('bRace').onclick = () => {
  if (!last) return;
  const total = Math.max(last.ev.toplamDk, last.gaz.toplamDk);
  const start = performance.now(), dur = 4000;
  const step = now => {
    const k = Math.min(1, (now - start) / dur), t = k * total;
    $('evCar').style.left = `${posAt(last.ev, total, t)}%`;
    $('gasCar').style.left = `${posAt(last.gaz, total, t)}%`;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

load(); fill(); render();
