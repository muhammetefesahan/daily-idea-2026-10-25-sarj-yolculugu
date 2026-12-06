# Şarj Yolculuğu

![Benim çalışan Şarj Yolculuğu ekranım: ayarlar ve elektrikli–benzinli yarışı](ekran.png)

![Benim Şarj Yolculuğu ekranım telefonda: yarış, şarj durağı ve maliyet](ekran-telefon.png)

Aklıma bu geldi: Bugün bir araba şirketinin "benzin doldurmak kadar hızlı" şarj tanıttığını okudum. Ben hep "elektrikli araba uzun yolda çok bekletir" diye duyuyordum. Gerçekten ne kadar bekletiyor? Şarj gücü artınca fark kapanıyor mu? Ben bu aracı bunun için yaptım. Bir yol seçiyorum, elektrikli ve benzinli arabayı yarıştırıyorum. Kaç kere duracağımı, şarjın kaç dakika süreceğini, toplam süreyi ve maliyeti görüyorum. Bu iki resim, benim çalıştırdığım uygulamanın gerçek ekranları.

## Ben nasıl kullanıyorum?

1. Ben `index.html` dosyasına çift tıklıyorum; sayfa tarayıcıda açılıyor, sunucu gerekmiyor.
2. Ben mesafeyi ve ortalama hızı yazıyorum. Hazır düğmelerle **İstanbul–Ankara (~450 km)**, **İstanbul–İzmir (~560 km)** ya da **1.000 km** seçebiliyorum.
3. Ben hazır bir elektrikli araç seçiyorum ya da kendi değerlerimi yazıyorum: batarya, tüketim, aracın en çok kaç kW şarj alabildiği, yola kaç % ile çıktığım, durakta kaça kadar dolduracağım ve hiç inmek istemediğim seviye.
4. Ben şarj istasyonunu seçiyorum: **11 kW**, **50 kW**, **150 kW**, **350 kW** ya da **1.000 kW**.
5. Ben benzinli arabanın dolu depo menzilini, benzin alma süresini ve tüketimini yazıyorum.
6. Ben kendi şarj ve benzin fiyatlarımı yazıyorum.
7. Ben sağda kimin kaç dakika önde vardığını görüyorum. İki çubukta sürüş gri, şarj mavi, benzin turuncu. **Yarışı oynat** deyince iki araba çubuk üzerinde ilerliyor.
8. Altında şarj duraklarımı (kaçıncı km, yüzde kaçtan kaça, kaç dakika) ve iki arabanın maliyetini görüyorum.

Ayarlarım bu tarayıcıda kalıyor. **Örnekteki fiyatlar ve araç değerleri uydurma.** Örnekte 450 km'de orta boy elektrikli araba 300. km'de bir kez duruyor ve **12 dakika** şarj ediyor. Benzinli **15 dakika** önde varıyor. Ama şarj **1.000 kW** olunca fark **4 dakikaya** iniyor.

## Ben içeride ne yaptım?

- **Tek dosya:** `index.html` her şeyin içine gömülü olduğu tek bir dosya, çift tıklayınca açılsın diye (tarayıcılar dosyadan açılan sayfada ayrı JavaScript modül dosyasını yüklemiyor). Sayfanın iskeleti `sayfa.html`'de, stiller `style.css`'te, kod `core.mjs` ve `app.mjs`'te; `node yap.mjs` bunları birleştirip `index.html`'i üretiyor. Kaynaklardan birini değiştirirsem `node yap.mjs`'i yeniden çalıştırıyorum.
Ben şarjı basit bir eğriyle hesapladım. Batarya %50'ye kadar tam güçle doluyor. Sonra yavaşlıyor: %80'de gücün %35'i, %100'de %10'u kalıyor. Gerçek arabalar da doldukça yavaş şarj oluyor; benim eğrim onların aynısı değil ama fikri gösteriyor. Şarj süresini binde bir adımlarla toplayarak buldum. Aracın alabildiği güç istasyondan düşükse aracın gücünü kullandım.

Elektrikli yolculukta ben şöyle yaptım: Araba rezerv seviyesine inene kadar gidiyor. Orada duruyor. Yolun kalanına yetecekse sadece yetecek kadar (biraz da pay bırakarak) şarj ediyor; yetmiyorsa hedef yüzdeye kadar dolduruyor. Böylece son durakta boşuna beklemiyor. Her durağa park ve ödeme için birkaç dakika ekledim.

Benzinli arabada depo dolu çıkıyor ve menzilin %90'ını gidince duruyor. Her durak birkaç dakika.

Ben bir de "dakikada kaç km" hesapladım: %10'dan %80'e şarj ederken bir dakikada ortalama kaç kilometrelik menzil kazanıldığını gösteriyor.

Ben `core.mjs` içinde bu hesapları, `app.mjs` içinde ekranı tuttum. Hiçbir şey sunucuya gitmiyor. Ben hesap ya da API anahtarı kullanmıyorum.

## Ben neyi sınadım?

Ben `node test.mjs` komutunu çalıştırdım. **33 kontrol** geçti. 60 kWh batarya %10'dan %50'ye 120 kW ile tam **12 dakikada** doldu. Son %20'nin ilk %20'den uzun sürdüğünü gördüm. 83 kWh batarya 1.000 kW ile %10'dan %80'e yaklaşık **4,4 dakikada** doldu. Örnek yolculukta tek durak 300. km'de oldu ve araba rezervin altına inmeden vardı. Benzinli 450 km'de hiç durmadı, 1.000 km'de bir kez durdu. 50 kW istasyonda fark 30 dakikayı geçti; 1.000 kW'ta 5 dakikanın altına indi. 100 km'lik yolda ikisi berabere çıktı. Rezerv şarj hedefinden yüksekse hata mesajı çıktı.

Ben uygulamayı tarayıcıda da açtım. Örnekte "Benzinli 15 dk önde varıyor" yazıyordu. Hazır araçtan "Megawatt destekli"yi ve 1.000 kW istasyonu seçince yazı **"Benzinli 4 dk önde varıyor"** oldu, tek durak 391. km'de %10'dan %24'e **1 dakika** sürdü, dakikada **77,6 km** menzil kazanıldı. Telefon boyutunda (375 piksel) hiçbir şey yana taşmadı.

Benim sınırlarım var. Araç ve şarj değerleri benim seçtiğim örnekler; gerçek bir arabanın verisi değil. Hava sıcaklığı, yokuş, klima, rüzgâr ve batarya ısısı tüketimi ve şarj hızını değiştirir. İstasyonda sıra beklemeyi hesaplamıyorum. Benzinli arabanın da durunca çay molası verebileceğini düşünmüyorum. İleride gerçek bir yol haritasında istasyon yerlerini göstermek isterim.

## Ben bu fikri nereden aldım?

Ben BYD'nin Mart 2025'te tanıttığı 1.000 kW'lık "Megawatt Flash Charging" sistemini okudum. Şirket bunun 5 dakikada yaklaşık 400 km menzil kazandırdığını söylüyor. Bunlar şirketin verdiği en iyi durum sayıları; gerçek kullanımda araç, istasyon ve hava koşullarına göre değişir. Ben bunları [BYD'nin duyurusunda](https://www.byd.com/mea/news-list) ve [CnEVPost'un haberinde](https://cnevpost.com/2025/03/26/byd-1st-1000-kw-charging-stations-ready-apr/) okudum. Benim "Megawatt destekli" aracım bir BYD modeli değil, sadece bu fikri denemek için yaptığım örnek.

## Ben bugünün kaynaklarına nasıl baktım?

Ben 25 Ekim 2026 saat 18.44 Türkiye vaktinde [GitHub Trending günlük listesine](https://github.com/trending?since=daily) baktım. Gördüğüm 11 repo arasında ilk sırada [makecindy/cindy](https://github.com/makecindy/cindy) vardı ve "bugün 677 yıldız" yazıyordu. Listede küçük, iki ayaklı bir ördek robotu olan [pollen-robotics/microduck](https://github.com/pollen-robotics/microduck) yine vardı. Bu, bütün GitHub'ın kesin birincisi olduğu anlamına gelmez. Ben onların kodunu kopyalamadım.

Ben aynı anda [Trends24 dünya listesinde](https://trends24.in/) `#VIVANT` etiketini ilk sırada gördüm. Bu liste üçüncü taraf bir anlık görünümdür; bütün günün kesin en çok konuşulan konusu demem.

Ben [Reddit r/popular Top/Today listesinde](https://www.reddit.com/r/popular/top/?t=day) ilk sırada r/interestingasfuck'taki [2012'de beş gün hücrede unutulan öğrenci](https://www.reddit.com/r/interestingasfuck/comments/1xel9t8/in_2012_a_uc_san_diego_student_was_left/) gönderisini gördüm. Altıncı sırada r/interesting'de [benzin doldurmak kadar hızlı şarj](https://www.reddit.com/r/interesting/comments/1xehpr9/chinese_car_company_byd_has_introduced_a_charging/) gönderisi vardı. Benim fikrim buradan çıktı. Bu tek görünüm, bütün Reddit'in en çok konuşulan konusunu kanıtlamaz.

Ben bu projeyi MIT lisansı ile paylaşıyorum.
