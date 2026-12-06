import assert from 'node:assert/strict';
import { CHARGERS, CARS, SAMPLE, powerAt, chargeMinutes, sanitize, planEV, planGas, compare, fmtDk, kmPerMinute } from './core.mjs';

let checks = 0;
const ok = fn => { fn(); checks++; };
const near = (a, b, d = 0.1) => assert.ok(Math.abs(a - b) <= d, `${a} ≈ ${b}`);

// 1. Şarj eğrisi: %50'ye kadar tam güç, sonra yavaşlıyor
ok(() => assert.equal(powerAt(0.2, 100), 100));
ok(() => near(powerAt(0.8, 100), 35, 0.01));
ok(() => near(powerAt(1, 100), 10, 0.01));
ok(() => assert.ok(powerAt(0.6, 100) < 100 && powerAt(0.6, 100) > 35));

// 2. Şarj süresi
ok(() => near(chargeMinutes(60, 0.1, 0.5, 120), 12, 0.01));       // 24 kWh / 120 kW = 12 dk
ok(() => assert.equal(chargeMinutes(60, 0.5, 0.5, 100), 0));
ok(() => assert.ok(chargeMinutes(60, 0.8, 1, 100) > chargeMinutes(60, 0.1, 0.3, 100))); // son %20 daha uzun
ok(() => near(chargeMinutes(83, 0.1, 0.8, 1000), 4.4, 0.05));     // megawatt: %10→%80 yaklaşık 4,4 dk

// 3. Örnek yolculuk: orta boy araç, 150 kW istasyon (araç en çok 130 kW alıyor)
const ev = planEV(SAMPLE);
ok(() => assert.equal(ev.kw, 130));
ok(() => assert.equal(ev.stops.length, 1));
ok(() => assert.equal(ev.stops[0].km, 300));
ok(() => assert.equal(ev.stops[0].from, 10));
ok(() => assert.ok(ev.stops[0].to < 80));                         // son durakta sadece yetecek kadar
ok(() => assert.ok(ev.varis >= 10));                              // rezervin altına inmeden varıyor
ok(() => near(ev.surusDk, 270, 0.01));

// 4. Benzinli: 650 km menzille 450 km'de durmuyor, 1.000 km'de 1 kez duruyor
ok(() => assert.equal(planGas(SAMPLE).stops.length, 0));
ok(() => assert.equal(planGas({ ...SAMPLE, mesafe: 1000 }).stops.length, 1));
ok(() => near(planGas(SAMPLE).maliyet, 1575, 0.01));

// 5. Güçlü şarj farkı kapatıyor
const slow = compare({ ...SAMPLE, istasyonKw: 50 });
const mw = compare({ ...SAMPLE, batarya: 83, tuketim: 17, maxKw: 1000, istasyonKw: 1000 });
ok(() => assert.ok(slow.farkDk > 30));
ok(() => assert.ok(mw.farkDk < 5));
ok(() => assert.equal(mw.kazanan, 'gaz'));
ok(() => assert.equal(compare({ ...SAMPLE, mesafe: 100 }).kazanan, 'berabere'));

// 6. Araç gücü istasyondan düşükse araç gücü geçerli
ok(() => assert.equal(planEV({ ...SAMPLE, maxKw: 100, istasyonKw: 1000 }).kw, 100));

// 7. Uzun yol: birden fazla durak, ara duraklar hedefe kadar dolar
const long = planEV({ ...SAMPLE, mesafe: 1000 });
ok(() => assert.ok(long.stops.length >= 3));
ok(() => assert.equal(long.stops[0].to, 80));

// 8. Hatalı ayar
ok(() => assert.throws(() => planEV({ ...SAMPLE, hedef: 20, rezerv: 20 }), /rezervden yüksek/));
ok(() => assert.equal(sanitize({ mesafe: -5 }).mesafe, 1));
ok(() => assert.equal(sanitize({ hiz: 'abc' }).hiz, 100));

// 9. Yardımcılar
ok(() => assert.equal(fmtDk(45), '45 dk'));
ok(() => assert.equal(fmtDk(275), '4 sa 35 dk'));
ok(() => assert.ok(kmPerMinute({ ...SAMPLE, batarya: 83, tuketim: 17, maxKw: 1000, istasyonKw: 1000 }) > 70));
ok(() => assert.equal(CHARGERS.length, 5));
ok(() => assert.equal(CARS.length, 3));

console.log(`${checks} kontrol geçti.`);

// index.html tek dosya ve kaynaklarla güncel mi (çift tıklayınca çalışsın diye)
{
  const { uret } = await import('./yap.mjs');
  const { readFileSync } = await import('node:fs');
  const h = readFileSync(new URL('index.html', import.meta.url), 'utf8');
  if (h !== await uret()) throw new Error('index.html eski: node yap.mjs çalıştır');
  if (/<script[^>]+src=/.test(h) || /href="style\.css"/.test(h)) throw new Error('index.html ayrı dosya yüklüyor');
  console.log('index.html tek dosya ve güncel.');
}
