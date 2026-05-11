# Drawing Stories — Sistem Raporu

## 1. Kullanılan Yapay Zeka Modelleri

### Modeller

| Özellik | Model | Amaç |
|---|---|---|
| Çizim Analizi (birincil) | `gemini-3.1-flash-lite` | Düşük gecikme, maliyet etkin, görüntü + yapılandırılmış çıktı |
| Çizim Analizi (yedek) | `gemini-3.1-flash` | Birincil model 503 verdiğinde devreye girer |
| Hikaye Üretimi | `gemini-3.1-flash-lite` | Hızlı metin üretimi |
| İllüstrasyon / Görsel | `gemini-2.5-flash-image` | Görüntü üretimi (multimodal) |

### Neden Bu Modeller?

**Gemini Flash Lite** tercih edildi çünkü:
- Flash serisi Google'ın en hızlı ve en ucuz modelleri.
- "Lite" varyantı token başına maliyeti daha da düşürür — çocuk çizimi analizi için gereken derinlik bu modelde yeterli.
- Yapılandırılmış JSON çıktısı (`responseSchema`) destekler; bu sayede analizin alanları (figürler, temalar, duygusal ton) doğrudan şemaya göre doğrulanabilir.
- Görüntü girdisini (vision) destekler; çizim dosyası base64 olarak modele gönderilir.

**Gemini 2.5 Flash Image** tercih edildi çünkü:
- Google'ın görüntü *üretim* yeteneğine sahip en güncel flash modeli.
- Metin açıklamasından gerçekçi illüstrasyon üretebiliyor.

### API Akışı — İstek Nasıl Gönderilir?

```
Kullanıcı (tarayıcı)
    │
    ▼ POST /api/analyze
Next.js API Route (server-only)
    │  1. Session doğrula (Auth.js)
    │  2. Rate limit kontrolü (IP bazlı, 5 istek/dakika)
    │  3. Kredi kontrolü (analyzeCredits > 0 mu?)
    │  4. Çizimi storage'dan oku, JPEG'e dönüştür (Sharp)
    │  5. Base64 + MIME type → Gemini SDK'ya gönder
    │  6. JSON yanıtını Zod şemasıyla doğrula
    │  7. Sonucu DB'ye kaydet (analyses tablosu)
    │  8. Krediyi düş
    ▼
Google Gemini API
    │  - İstek: sistem promptu + görüntü + responseSchema
    │  - Yanıt: JSON (figürler, temalar, duygusal ton, gelişim notları)
    ▼
Kullanıcıya JSON yanıtı döner
```

Hikaye ve illüstrasyon akışı da aynı yapıyı izler; yalnızca endpoint ve model değişir.

**Retry & Fallback Mekanizması:**
- Her model için üstel geri çekilme (exponential backoff) ile 3 deneme yapılır.
- Birincil model (`flash-lite`) 3 denemede de başarısız olursa yedek model (`flash`) devreye girer.
- Yedek model de başarısız olursa hata kullanıcıya döndürülür ve kredi iade edilir.

---

## 2. Maliyetler

### Gemini Flash Lite Fiyatlandırması

| Kaynak | Birim Fiyat |
|---|---|
| Giriş token (input) | $0.25 / 1.000.000 token |
| Çıkış token (output) | $1.50 / 1.000.000 token |

Tek bir çizim analizi için yaklaşık giriş değerleri:
- Görüntü: ~1.000–2.500 token (256×256 piksel JPEG)
- Sistem promptu: ~500–800 token
- Çıktı (JSON): ~400–600 token

Yaklaşık **tek analiz maliyeti: $0.001–$0.002 (0,03–0,06 TL)**

Sistem her API çağrısının token sayısını (`tokensIn`, `tokensOut`) veritabanına kaydeder. Admin paneli üzerinden kullanıcı bazında toplam token ve tahmini maliyet görülebilir.

---

## 3. Üç Temel AI Özelliği

### 3.1 Çizim Analizi (Drawing Analysis)

**Endpoint:** `POST /api/analyze`

Ebeveyn, yüklediği çocuk çizimini analiz ettirir. Model çizimi görüntü olarak alır ve şu alanlarda yapılandırılmış bir rapor üretir:

- **Figürler:** Çizimde tespit edilen varlıklar (insan, hayvan, nesne)
- **Temalar:** Ana konular ve duygusal içerik
- **Duygusal ton:** Genel ruh hali (neşeli, kaygılı, sakin vb.)
- **Renk kullanımı:** Baskın renkler ve bunların yorumu
- **Gelişim notları:** Yaşa özgü çizim becerilerine dair gözlemler

Analiz sonucu veritabanına kaydedilir; hikaye ve illüstrasyon özellikleri bu analizi temel alabilir.

**Kredi:** Her başarılı analiz 1 `analyzeCredit` düşer.

---

### 3.2 Hikaye Üretimi (Story Generation)

**Endpoint:** `POST /api/story`

Çocuğun çiziminden ilham alan kısa, kişiselleştirilmiş bir hikaye üretilir.

- Mevcut analiz varsa figürler ve temalar direkt kullanılır; yoksa çizim metadata'sından çıkarılır.
- Çocuğun adı ve notları (şifreli olarak depolanmış) hikayeye dahil edilir.
- Farklı hikaye türleri (macera, peri masalı, bilim kurgu vb.) seçilebilir.
- Üretilen hikaye `stories` tablosuna kaydedilir; daha sonra PDF olarak indirilebilir.

**Kredi:** Her başarılı hikaye 1 `storyCredit` düşer. Üretim başarısız olursa kredi iade edilir.

---

### 3.3 İllüstrasyon Üretimi (Illustration / Animation)

**Endpoint:** `POST /api/illustrations`

Çizimin analiz sonucunu kullanarak Gemini'nin görüntü üretim modeliyle profesyonel bir illüstrasyon oluşturulur.

- Analiz özeti metin promptuna dönüştürülür.
- `gemini-2.5-flash-image` modeline `responseModalities: ['IMAGE', 'TEXT']` parametresiyle gönderilir.
- Dönen görüntü base64'ten JPEG'e dönüştürülür, sunucuya kaydedilir.
- İllüstrasyon hikaye ile birlikte görüntülenebilir.

**Kredi:** Her başarılı illüstrasyon 1 `illustrationCredit` düşer.

---

## 4. Hesap Kısıtlamaları ve Admin Yetkileri

### Normal Kullanıcı Kısıtlamaları

| Kısıtlama | Değer |
|---|---|
| Maksimum çizim sayısı | 20 |
| Analiz hızı limiti | 5 istek / dakika |
| Hikaye hızı limiti | 5 istek / dakika |
| Upload hızı limiti | 10 istek / dakika |
| Analiz kredisi (varsayılan) | 0 (admin grant etmeli) |
| Hikaye kredisi (varsayılan) | 0 (admin grant etmeli) |
| İllüstrasyon kredisi (varsayılan) | 0 (admin grant etmeli) |

Yeni kayıt olan her kullanıcı 0 krediyle başlar. AI özelliklerini kullanabilmek için bir admin tarafından kredi verilmesi gerekir.

Kullanıcı hesabı **suspended** (askıya alınmış) veya **pending_deletion** (silme bekliyor) durumundaysa tüm API istekleri `403 Forbidden` döndürür ve oturum sonlandırılır.

### Admin Yetkileri

Admin paneli (`/admin`) yalnızca `role = 'admin'` olan kullanıcılara açıktır. Admin olmayan biri bu yollara erişmeye çalışırsa `login` sayfasına yönlendirilir.

Admin panelinde şunlar yapılabilir:

**Kullanıcı Yönetimi (`/admin/users`)**
- Tüm kullanıcıları listeleme ve arama
- Kullanıcıyı askıya alma / aktif etme
- Hesabı silme kuyruğuna alma
- Kullanıcıya kredi verme (grant):
  - `analyzeCredits` — çizim analizi kredisi
  - `storyCredits` — hikaye üretimi kredisi
  - `illustrationCredits` — illüstrasyon üretimi kredisi

**Kullanım İstatistikleri (`/admin/usage`)**
- Kullanıcı bazında toplam token kullanımı
- Hangi modelin kullanıldığı (`modelUsed`)
- Tahmini maliyet dökümü

**Rate Limit Takibi (`/admin/rate-limits`)**
- Rate limit ihlali kayıtları (IP adresi gizlenerek saklanır)

**Denetim Logları (`/admin/audit-logs`)**
- Admin işlemlerinin kayıtları

**İçerik İnceleme (`/admin/content-review`)**
- Yüklenen çizimler ve üretilen içeriklerin moderasyon görünümü

**Sistem Durumu (`/admin/system`)**
- Uygulama sağlığı, disk kullanımı, DB bağlantısı

---

## 5. Teknoloji Yığını

### Next.js 16 (App Router)

Uygulamanın tüm frontend ve backend'i tek bir Next.js projesinde çalışır. App Router kullanılır; bu sayede her sayfa için server component, client component ve API route aynı çatı altında yönetilir.

- **Standalone output:** Üretim derlemesi `output: 'standalone'` ile yapılır. Bu mod yalnızca gerekli dosyaları paketler — Docker imajları küçük ve taşınabilir kalır.
- **Server Actions yerine API Routes:** Tüm AI ve veri işlemleri `/api/**` altındaki route handler'lardan geçer; bu sayede rate limiting, auth ve hata yönetimi merkezi olarak uygulanır.
- **Middleware:** Her istek middleware'den geçer; oturum doğrulama ve yönlendirme burada yapılır.

### SQLite + Drizzle ORM

Veritabanı olarak **SQLite** tercih edildi çünkü uygulama tek sunucuda çalışmak üzere tasarlanmış, harici veritabanı servisine gerek duymaz. SQLite dosyası Docker volume'una bağlanır ve yeniden başlatmalarda veriler korunur.

- **WAL modu** aktif: Eş zamanlı okuma işlemlerini iyileştirir.
- **Foreign key zorunluluğu** açık: Veri bütünlüğü SQLite katmanında da korunur.
- **Drizzle ORM** kullanılır: TypeScript-first, şema dosyası (`lib/db/schema.ts`) hem tip kaynağı hem migration kaynağıdır. `drizzle-kit` ile migration dosyaları üretilir ve uygulanır.

**Başlıca tablolar:**

| Tablo | İçerik |
|---|---|
| `users` | Kullanıcı profilleri, roller, kredi sayaçları, şifreli alanlar |
| `children` | Şifreli çocuk profilleri (isim, doğum tarihi, notlar) |
| `drawings` | Yüklenen çizimler (dosya path, metadata) |
| `analyses` | Gemini analiz sonuçları (JSON + token sayıları) |
| `stories` | Üretilen hikayeler |
| `illustrations` | Üretilen illüstrasyonlar |
| `credit_grants` | Admin kredi verme geçmişi |
| `rate_limit_violations` | Rate limit ihlal kayıtları |

### Güvenlik

- **Argon2** ile şifre hashleme (bcrypt'e göre daha güçlü bellek-zor algoritma)
- **@47ng/cloak** ile simetrik şifreleme — çocuk isimleri, notlar ve hassas alanlar AES-GCM ile şifreli saklanır
- **CSRF koruması** tüm form gönderimlerinde aktif
- **IP bazlı rate limiting** bellek içi LRU cache ile uygulanır
- **E-posta doğrulaması** zorunlu; doğrulanmamış hesaplar kısıtlı erişime sahiptir
- **Güvenlik HTTP başlıkları** (`Content-Security-Policy`, `X-Frame-Options` vb.) Next.js headers API ile eklenir

### Deployment

Uygulama **Docker** ile paketlenir ve **Coolify** üzerinden deploy edilir.

- Çok aşamalı Dockerfile (deps → builder → runner): üretim imajı sadece çalışma zamanı için gereken dosyaları içerir.
- `better-sqlite3` ve `sharp` native modülleri derleme aşamasında Node.js + Alpine (musl) için yeniden derlenir.
- Container başlarken `migrate-prod.mjs` çalışır ve schema migration'ları idempotent biçimde uygulanır.
- İki kalıcı Docker volume:
  - `/app/data` → SQLite veritabanı dosyası
  - `/app/storage` → yüklenen çizimler ve üretilen görseller

### E-posta

**Resend** servisi üzerinden transactional e-postalar gönderilir:
- E-posta doğrulama linki
- Şifre sıfırlama linki

### Görüntü İşleme

**Sharp** kütüphanesi kullanılır:
- Yüklenen çizimler JPEG'e dönüştürülür ve yeniden boyutlandırılır
- MIME type gerçek dosya içeriğinden doğrulanır (extension'a güvenilmez)
- Boyut limiti: dosya başına maksimum yapılandırılmış üst sınır

### Loglama

**Pino** ile yapılandırılmış (structured) loglama yapılır. Üretimde JSON formatında log üretilir; kullanıcı ID'leri ve IP adresleri log kayıtlarında gizlenir (`[Redacted]`).