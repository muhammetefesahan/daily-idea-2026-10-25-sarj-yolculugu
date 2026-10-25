// Şarj Yolculuğu: ekrana dokunmayan hesaplar (test.mjs bunları sınar)
// Şarj eğrisi ve araç değerleri benim seçtiğim basit örneklerdir; gerçek bir aracın verisi değildir.

export const CHARGERS = [
  { id: 'ac', ad: 'Ev / AC 11 kW', kw: 11 },
  { id: 'dc50', ad: 'Yavaş DC 50 kW', kw: 50 },
  { id: 'dc150', ad: 'Hızlı DC 150 kW', kw: 150 },
  { id: 'dc350', ad: 'Çok hızlı 350 kW', kw: 350 },
  { id: 'mw', ad: 'Megawatt 1000 kW', kw: 1000 }
];

export const CARS = [
  { id: 'orta', ad: 'Orta boy elektrikli', batarya: 60, tuketim: 16, maxKw: 130 },
  { id: 'buyuk', ad: 'Büyük bataryalı', batarya: 85, tuketim: 18, maxKw: 250 },
  { id: 'mw', ad: 'Megawatt destekli', batarya: 83, tuketim: 17, maxKw: 1000 }
];

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Batarya doldukça şarj yavaşlar: %50'ye kadar tam güç, %80'de %35, %100'de %10
export function powerAt(soc, kw) {
  if (soc < 0.5) return kw;
  if (soc < 0.8) return kw * (1 - (soc - 0.5) / 0.3 * 0.65);
  return kw * (0.35 - (soc - 0.8) / 0.2 * 0.25);
}

// a'dan b'ye (0–1) şarj kaç dakika sürer?
export function chargeMinutes(cap, from, to, kw) {
  if (!(to > from) || !(kw > 0) || !(cap > 0)) return 0;
  let min = 0;
  const step = 0.001;
  for (let s = from; s < to - 1e-9; s += step) {
    const ds = Math.min(step, to - s);
    min += (cap * ds) / powerAt(s + ds / 2, kw) * 60;
  }
  return min;
}

export function sanitize(p) {
  const n = (v, def) => (Number.isFinite(Number(v)) ? Number(v) : def);
  return {
    mesafe: clamp(n(p.mesafe, 450), 1, 5000),
    hiz: clamp(n(p.hiz, 100), 10, 200),
    batarya: clamp(n(p.batarya, 60), 10, 200),
    tuketim: clamp(n(p.tuketim, 16), 5, 50),
    maxKw: clamp(n(p.maxKw, 130), 3, 1500),
    istasyonKw: clamp(n(p.istasyonKw, 150), 3, 1500),
    baslangic: clamp(n(p.baslangic, 90), 5, 100) / 100,
    hedef: clamp(n(p.hedef, 80), 20, 100) / 100,
    rezerv: clamp(n(p.rezerv, 10), 0, 40) / 100,
    durakEk: clamp(n(p.durakEk, 3), 0, 30),
    kwhFiyat: Math.max(0, n(p.kwhFiyat, 0)),
    depoMenzil: clamp(n(p.depoMenzil, 600), 50, 2000),
    dolumDk: clamp(n(p.dolumDk, 5), 1, 30),
    litre100: clamp(n(p.litre100, 7), 1, 30),
    litreFiyat: Math.max(0, n(p.litreFiyat, 0))
  };
}

// Elektrikli yolculuk: rezerve inince durur, gerekirse hedefe kadar, son durakta sadece yetecek kadar şarj eder
export function planEV(raw) {
  const p = sanitize(raw);
  if (p.hedef <= p.rezerv + 0.05) throw new Error('Şarj hedefi rezervden yüksek olmalı.');
  const kw = Math.min(p.istasyonKw, p.maxKw);
  const kmPerFull = p.batarya / p.tuketim * 100;           // %100 bataryayla gidilen km
  let soc = p.baslangic, km = 0;
  const stops = [];
  let guard = 0;
  while (km < p.mesafe - 1e-9) {
    if (++guard > 200) throw new Error('Bu ayarlarla yolculuk bitmiyor.');
    const kalan = p.mesafe - km;
    const gidebilir = (soc - p.rezerv) * kmPerFull;
    if (gidebilir >= kalan - 1e-9) { soc -= kalan / kmPerFull; km = p.mesafe; break; }
    if (gidebilir <= 0 && stops.length && stops.at(-1).km === km) throw new Error('Şarj yetmiyor.');
    km += Math.max(0, gidebilir);
    soc = Math.min(soc, p.rezerv);
    const lazim = (p.mesafe - km) / kmPerFull + p.rezerv + 0.02;  // %2 pay
    const to = Math.min(p.hedef, Math.max(lazim, soc));
    if (to <= soc + 1e-9) throw new Error('Şarj hedefi çok düşük.');
    const dk = chargeMinutes(p.batarya, soc, to, kw);
    stops.push({ km: Math.round(km), from: Math.round(soc * 100), to: Math.round(to * 100), dk, toplamDk: dk + p.durakEk, kwh: p.batarya * (to - soc) });
    soc = to;
  }
  const surusDk = p.mesafe / p.hiz * 60;
  const sarjDk = stops.reduce((t, s) => t + s.toplamDk, 0);
  const kwh = p.mesafe / 100 * p.tuketim;
  return { tip: 'ev', kw, stops, surusDk, durakDk: sarjDk, toplamDk: surusDk + sarjDk, varis: Math.round(soc * 100), enerji: kwh, maliyet: kwh * p.kwhFiyat };
}

// Benzinli yolculuk: depo dolu çıkar, menzil bitmeden doldurur
export function planGas(raw) {
  const p = sanitize(raw);
  const durak = Math.max(0, Math.ceil(p.mesafe / (p.depoMenzil * 0.9)) - 1); // %10 yedek bırakır
  const stops = Array.from({ length: durak }, (_, i) => ({ km: Math.round((i + 1) * p.mesafe / (durak + 1)), dk: p.dolumDk, toplamDk: p.dolumDk }));
  const surusDk = p.mesafe / p.hiz * 60;
  const durakDk = durak * p.dolumDk;
  const litre = p.mesafe / 100 * p.litre100;
  return { tip: 'gaz', stops, surusDk, durakDk, toplamDk: surusDk + durakDk, enerji: litre, maliyet: litre * p.litreFiyat };
}

export function compare(raw) {
  const ev = planEV(raw), gaz = planGas(raw);
  const fark = ev.toplamDk - gaz.toplamDk;
  return { ev, gaz, farkDk: fark, kazanan: Math.abs(fark) < 1 ? 'berabere' : fark < 0 ? 'ev' : 'gaz' };
}

export function fmtDk(min) {
  const m = Math.round(min);
  const h = Math.floor(m / 60), r = m % 60;
  return h ? `${h} sa ${r} dk` : `${r} dk`;
}

// 1 dakikada kaç km menzil kazanılır (verilen başlangıçtan itibaren ortalama)
export function kmPerMinute(raw, from = 0.1, to = 0.8) {
  const p = sanitize(raw);
  const kw = Math.min(p.istasyonKw, p.maxKw);
  const dk = chargeMinutes(p.batarya, from, to, kw);
  const km = (to - from) * p.batarya / p.tuketim * 100;
  return km / dk;
}

// Örnek: İstanbul–Ankara civarı. Fiyatlar uydurma örnek değerlerdir.
export const SAMPLE = {
  mesafe: 450, hiz: 100, arac: 'orta', batarya: 60, tuketim: 16, maxKw: 130, istasyonKw: 150,
  baslangic: 90, hedef: 80, rezerv: 10, durakEk: 3, kwhFiyat: 12,
  depoMenzil: 650, dolumDk: 5, litre100: 7, litreFiyat: 50
};
