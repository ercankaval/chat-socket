# Supabase Kurulum

## 1. Proje oluştur

1. https://supabase.com → Sign in → **New project**
2. Ayarlar:
   - **Name:** `chat-socket`
   - **Database password:** güçlü bir şifre üret, kaydet
   - **Region:** `Frankfurt (eu-central-1)` (Türkiye'ye en yakın free region)
   - **Plan:** Free
3. Proje hazır olana kadar ~2 dk bekle.

## 2. API anahtarlarını al

Sol menü → **Settings** → **API**

Şu iki değeri kaydet (Expo'da `.env`'e koyacağız):
- **Project URL** → `EXPO_PUBLIC_SUPABASE_URL`
- **anon / public key** → `EXPO_PUBLIC_SUPABASE_ANON_KEY`

> `service_role` key'i ASLA mobil uygulamaya koyma — RLS'i bypass eder.

## 3. Auth ayarları

Sol menü → **Authentication** → **Providers** → **Email**

- **Confirm email:** OFF (development için kolaylık; production'da ON yap)
- **Secure email change:** ON kalsın

## 4. Migration'ları çalıştır

Sol menü → **SQL Editor** → **New query**

Sırayla şu iki dosyanın içeriğini yapıştır ve **Run** bas:

1. `migrations/001_init.sql` — tablolar, RLS, realtime publication
2. `migrations/002_functions.sql` — trigger'lar ve RPC'ler

Her ikisi de `Success. No rows returned` döndürmeli.

## 5. Realtime'ı kontrol et

Sol menü → **Database** → **Replication**

`supabase_realtime` publication altında şu tablolar listelenmiş olmalı:
- `messages`
- `conversations`
- `conversation_members`

## 6. Test

**Authentication → Users → Add user** ile iki test kullanıcısı oluştur:
- `alice@test.com` / `password123`
- `bob@test.com` / `password123`

`SQL Editor`'da kontrol et:

```sql
-- Profiles otomatik oluşmuş olmalı (trigger sayesinde)
select id, display_name from public.profiles;

-- alice olarak login simüle et ve bob ile direct conversation aç
-- (bu kısmı uygulamadan test edeceğiz, SQL Editor service_role kullanır)
```

Her şey çalışıyorsa Expo projesine geçebiliriz.

---

## Şema özeti

```
auth.users  ─┬─→ profiles (1-1, trigger ile otomatik)
             ├─→ conversations (created_by)
             ├─→ conversation_members (user_id)
             └─→ messages (sender_id)

conversations ─┬─→ conversation_members (conversation_id)
               └─→ messages (conversation_id)
```

**RLS özet:** Bir kullanıcı sadece üyesi olduğu konuşmaları ve onların mesajlarını görür/yazar. Profili herkes okur, kendininkini yazar.
