# Render.com Deploy Guide

Bu rehber `chat-socket-api`'yi Render.com'un ücretsiz tier'ında iki ayrı Web Service olarak yayınlamayı anlatır.

```
Mobile UI
  │
  ├── REST  → https://chat-api.onrender.com  (Spring Boot Tomcat)
  └── WS    → https://chat-ws.onrender.com   (netty-socketio)
                       │
                       └── aynı .jar, app.mode=socket
```

---

## 0. Gereksinimler

- GitHub hesabı
- Render.com hesabı (https://render.com — GitHub ile giriş yapabilirsin, kredi kartı istemez)

---

## 1. Kodu GitHub'a Push Et

`chat-socket/` zaten bir git repo. Eğer henüz remote yoksa:

```bash
cd /Users/ercankaval/Desktop/projects/chat-socket

# GitHub'da yeni boş repo aç (örnek: chat-socket-app), URL'sini kopyala.
git remote add origin git@github.com:KULLANICI/chat-socket-app.git
git add .
git commit -m "Initial commit — chat-socket monorepo"
git push -u origin main
```

> Backend ve UI aynı repo'da. Render sadece `chat-socket-api/` alt-klasörüne bakacak (root directory ayarı ile).

---

## 2. Render'a Backend'in REST Service'ini Kur

1. https://dashboard.render.com → **New +** → **Web Service**
2. **Connect a repository** → GitHub'la giriş yap → repo'yu seç
3. Aşağıdaki ayarları gir:

| Alan | Değer |
|---|---|
| **Name** | `chat-api` (URL: `chat-api.onrender.com`) |
| **Region** | Frankfurt (Türkiye'ye en yakın) |
| **Branch** | `main` |
| **Root Directory** | `chat-socket-api` |
| **Runtime** | `Docker` |
| **Dockerfile Path** | `./Dockerfile` (Root Directory'ye göre) |
| **Plan** | **Free** |

4. **Environment Variables** bölümünde:

| Key | Value |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `rest` |
| `CHAT_JWT_SECRET` | rastgele 32+ karakter string (örn. `openssl rand -hex 32`) |
| `ALLOWED_ORIGINS` | `*` (UI domain'ini bildiğin zaman daralt) |

5. **Create Web Service** → ilk build ~5-8 dk. Loglarda şunları görmen lazım:
   - `Tomcat started on port XXXX (http)`
   - `Started ChatSocketApiApplication in N.N seconds`
   - `app.mode=rest — Socket.IO server NOT started on this instance`

6. Test et:
   ```bash
   curl https://chat-api.onrender.com/api/users/me
   # → 403 dönmeli (auth gerektiriyor, ama servis ayakta)
   ```

---

## 3. Render'a Socket.IO Service'ini Kur

Aynı repo, ikinci bir Web Service.

1. **New +** → **Web Service** → yine aynı GitHub repo'yu seç (Render zaten bağlı)
2. Ayarlar:

| Alan | Değer |
|---|---|
| **Name** | `chat-ws` (URL: `chat-ws.onrender.com`) |
| **Region** | **REST service ile aynı bölge** (Frankfurt) |
| **Branch** | `main` |
| **Root Directory** | `chat-socket-api` |
| **Runtime** | `Docker` |
| **Dockerfile Path** | `./Dockerfile` |
| **Plan** | **Free** |

3. **Environment Variables**:

| Key | Value |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `socket` |
| `CHAT_JWT_SECRET` | **REST service ile AYNI değer** (JWT'leri ortak doğrulayacaklar) |
| `ALLOWED_ORIGINS` | `*` |

4. **Health Check Path** (Advanced bölümü, varsa): `/socket.io/?EIO=4&transport=polling`
   Yoksa Render TCP ping yapacak, o da yeterli olabilir.

5. **Create Web Service**. Loglarda:
   - `SocketIO server started at port: XXXX` (Render'ın atadığı port)
   - Tomcat satırı **GÖRÜNMEYECEK** (`spring.main.web-application-type=none` sayesinde)

---

## 4. Veritabanı Notu

`application.properties` H2 file-based'de kalıyor (`./data/chat`). Render free tier'da disk **ephemeral** — her deploy/restart'ta veri silinir.

İki seçenek:

### A. Önemli değil (demo)
Hiçbir şey yapma. Restart'ta kullanıcılar/mesajlar gider.

### B. Kalıcı Postgres istiyorsan
- Render dashboard'da **New +** → **PostgreSQL** → Free plan (90 gün ücretsiz, sonra silinir)
- Veya **Neon** (neon.tech) — süresiz free
- Bağlantı için pom.xml'e `postgresql` driver ekle:
  ```xml
  <dependency>
      <groupId>org.postgresql</groupId>
      <artifactId>postgresql</artifactId>
      <scope>runtime</scope>
  </dependency>
  ```
- Render env vars:
  - `DB_URL` = `jdbc:postgresql://HOST:5432/DB`
  - `DB_USER`, `DB_PASSWORD`

İki service'in de DB env vars'ı **aynı** olmalı.

---

## 5. UI Tarafını Canlı URL'lere Bağla

`chat-socket-ui/.env`'i güncelle:

```env
EXPO_PUBLIC_API_URL=https://chat-api.onrender.com
EXPO_PUBLIC_SOCKET_URL=https://chat-ws.onrender.com
```

> `wss://` değil, `https://` yaz — `socket.io-client` `https`'i `wss`'ye otomatik upgrade eder.

Sonra Metro'yu yeniden başlat (`npx expo start --clear`).

---

## 6. CORS'u Daralt (Production İçin)

İlk deploy çalışınca, `ALLOWED_ORIGINS` env'ini sadece kendi UI domain'lerine kısıtla:

- Mobil cihazlar CORS uygulamaz, sorun değil
- Expo web build'i için: `https://chat-ui.onrender.com` gibi

Render dashboard → chat-api service → Environment → `ALLOWED_ORIGINS` değerini güncelle → otomatik redeploy.

---

## 7. Free Tier Notları

- **Cold start:** 15 dakika trafik gelmezse Render servisi uyutur. İlk istek 30-60 sn yavaş olur.
- **Bandwidth:** 100GB/ay ücretsiz.
- **Build dakikası:** 500 dk/ay — bizim ~6dk'lık build'imizle ayda 80+ deploy edebilirsin.
- **CPU/RAM:** 0.1 CPU / 512MB — bizim küçük chat backend için yeterli.

Servisi uyutmamak istersen [UptimeRobot](https://uptimerobot.com) gibi ücretsiz bir ping servisinden her 10dk `/api/users/me` (403 dönse de yeter) atabilirsin.

---

## 8. Yeniden Deploy

Her `git push origin main` otomatik tetikler. Manuel için: Render dashboard → service → **Manual Deploy** → **Deploy latest commit**.

---

## Sorun Giderme

**Build başarısız:** Render dashboard → service → **Logs** → Build sekmesi. `mvn` çıktısını kontrol et.

**Servis sürekli restart oluyor:** Logs → Runtime sekmesi. Genelde port problemi (`PORT` env'i okunmamış) veya OutOfMemory.

**UI bağlanamıyor:**
- Tarayıcıdan `https://chat-api.onrender.com/api/auth/login` → POST yap, 400 dönmeli (geçerli, body eksik)
- `https://chat-ws.onrender.com/socket.io/?EIO=4&transport=polling` → 200 + JSON dönmeli
- Cold start'taysa ilk istek 30sn alabilir

**WebSocket bağlanmıyor:** Render serverless değil, WebSocket'i destekler. Eğer "Transport upgrade failed" görüyorsan, client'ı yanlışlıkla `polling` only transport'a kısıtlamış olabilirsin.
