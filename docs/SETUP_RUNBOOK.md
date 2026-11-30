# Naplatko — finalni spisak i koraci za podešavanje

> Verzija 1.0 · 30.11.2026. · Runbook za 11 naloga iz `RAZJASNJENJE_NALOGA_I_TROSKOVA.md`.
> Pravilo: **jedan korak = jedna provjera**. Ne ide se dalje dok prethodni korak nema dokaz.
> Aktivnog rada ~4 h (bez čekanja na SMS ugovor, D-U-N-S i Play 12/14).
> Ako `.ba` nije dostupan, u svim koracima zamijeni `naplatko.ba` → `naplatko.com`.

## 0. Tri kapije

| Kapija | Kad je ispunjena | Dokaz |
|---|---|---|
| A. Lokalno | `pnpm dev` radi, testovi zeleni | terminal |
| B. Staging | API i web na javnim URL-ovima, smoke 8/8 | `smoke:staging --json` |
| C. Play | AAB na internal tracku, instaliran sa Play-a | Play link |

## 1. Finalni spisak

| Stavka | Šta konkretno | Trošak | Vrijeme | Blokira |
|---|---|---|---|---|
| Domen | `naplatko.ba` + `naplatko.com`, DNS na Cloudflare | 40–60 €/god | 30 min | Play, e-mail |
| Cloudflare R2 | bucket `naplatko-pdf` + API token | 0 | 20 min | PDF dokaz |
| Sentry | 2 projekta (api, web) + DSN | 0 | 15 min | G12 |
| Neon | projekat `naplatko` + branch `staging` | 0 (poslije ~15 $) | 20 min | staging |
| Redis | Railway Redis (ili Upstash Fixed) | 0–10 $/mj | 10 min | worker |
| Railway | servisi `api` i `worker` | 5 $/mj | 45 min | staging |
| Vercel | projekat `naplatko-web` | 0 (poslije 20 $) | 30 min | staging |
| SMS | provajder + sender ID `Naplatko` | 0,05–0,08 €/SMS | 1 h + ugovor | G12 |
| E-mail | Resend + DNS | 0 | 30 min + kod | slanje faktura |
| Keystore | `naplatko-release.keystore` + 2 kopije | 0 | 20 min | Play |
| Play Console | nalog + app + internal track | 25 $ | 1 h + 14 dana | G13 |

Uz to, bez novih naloga: **GitHub secrets** (4) i **3 telefona** — §14 i §15.

## 2. Prije prvog klika

☐ Password manager (Bitwarden / 1Password) i 2FA na svim nalozima.
☐ Kartica koja prolazi međunarodno (R2, Railway, Play).
☐ Admin pristup repou `rakita-milos/digitalni-asistent-fakture` (Secrets i Variables).
☐ Google nalog za Play (po mogućnosti nov, samo za firmu).
☐ Odluka: lični ili organizacioni Play nalog (vidi §13).

### 2.1 Gdje ide koja tajna

| Tajna | Lokalno | Railway (API + worker) | Vercel | GitHub |
|---|---|---|---|---|
| `DATABASE_URL` | `apps/api/.env` | ✅ | — | — |
| `REDIS_URL` | `apps/api/.env` | ✅ | — | — |
| `JWT_*`, `PDF_LINK_SECRET` | `apps/api/.env` | ✅ | — | — |
| `SENTRY_DSN` | `apps/api/.env` | ✅ | ✅ | — |
| `R2_*` (4) | `apps/api/.env` | ✅ | — | — |
| `SMS_*` (4) | `apps/api/.env` | ✅ | — | — |
| `API_URL`, `NEXT_PUBLIC_API_URL` | — | — | ✅ | — |
| `DA_KEYSTORE_BASE64` + 3 lozinke | `keystore.properties` | — | — | ✅ Secrets |
| `DA_API_URL`, `DA_WEB_URL` | — | — | — | ✅ Variables |

Tri pravila: tajna nikad u repo ni chat; poslije promjene env-a **restart** servisa; `APP_RELEASE` = `git rev-parse --short HEAD`.

## 3. Korak 1 — Domen (30 min + čekanje)

### 3.1 Provjeri pravo na `.ba`

☐ Otvori `nic.ba` → Pravilnik (član o registrantima): `.ba` može registrovati **pravno lice registrovano u BiH** ili **punoljetno fizičko lice** (državljanin BiH / stranac s odobrenim boravkom).
☐ Ako nemaš ni jedno — preskoči `.ba`, radi `.com`; `.ba` ide u parking, ne blokira pilot.
☐ Provjeri da je `naplatko.ba` slobodan kod ovlaštenog registrara.

### 3.2 Registruj domen

☐ Registrar: Cloudflare Registrar (bez marže), Porkbun ili Namecheap.
☐ Uzmi `naplatko.com` odmah, `naplatko.ba` ako imaš pravo (odbrana brenda).
☐ Uključi auto-renew i 2FA na registrara.

### 3.3 DNS

☐ Prebaci nameservere na Cloudflare (dodaj zonu, kopiraj NS kod registrara).
☐ `A @` → Vercel (poslije §9), `CNAME api` → Railway (poslije §8).
☐ `MX` + `TXT` (SPF) za e-mail (poslije §11).

**Provjera:** `Resolve-DnsName naplatko.com` vraća Cloudflare NS; poslije §9 `https://naplatko.com` otvara login.

## 4. Korak 2 — Cloudflare R2 (20 min)

☐ Cloudflare → R2 → **Create bucket** `naplatko-pdf`, jurisdiction **EU** ako je dostupno.
☐ Lifecycle rule: prefix `pdf/`, brisanje poslije **90 dana** (PDF je content-addressed i regeneriše se).
☐ **Manage R2 API Tokens** → Create token → **Object Read & Write** → scope samo `naplatko-pdf` → istek 1 godina.
☐ Kopiraj `Access Key ID`, `Secret Access Key` i `Account ID` (R2 overview).
☐ U `apps/api/.env` (i Railway env) upiši:
```dotenv
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=naplatko-pdf
R2_SIGNED_URL_TTL_SECONDS=900
```
☐ Restart API i worker.

**Provjera (poslije staginga):** `GET /invoices/:id/pdf` vraća **302** sa `X-Amz-Expires=900`; poslije TTL-a link vraća **403**.

**Ako zapne:** 403 odmah → pogrešan bucket ili scope tokena; 200 bez redirecta → ključevi nisu učitani (radi stream fallback, ali G12 traži 302).

**Rollback:** obriši `R2_ACCESS_KEY_ID` i `R2_SECRET_ACCESS_KEY`, restart → PDF se streamuje.

## 5. Korak 3 — Sentry (15 min)

☐ `sentry.io` → signup (GitHub ili e-mail) → organizacija `naplatko`, region **EU**.
☐ Projects → Create → **Node.js** `naplatko-api`; ponovi → **Next.js** `naplatko-web`.
☐ Kopiraj DSN svakog projekta.
☐ Env za API, worker i web:
```dotenv
SENTRY_DSN=https://...@...ingest.sentry.io/...
SENTRY_ENVIRONMENT=staging
SENTRY_TRACES_SAMPLE_RATE=0.05
APP_RELEASE=<commit-sha>
```
☐ Alerts: 5xx > 1 % (5 min), p95 > 2 s, `FISCAL_ALARM`, queue backlog > 100, SMS greške.
☐ Pošalji testnu grešku iz `apps/api` i otvori event — mora imati `request_id`.

**Rollback:** obriši `SENTRY_DSN` i restart — sve je no-op.

## 6. Korak 4 — Neon (20 min)

☐ `neon.tech` → signup (bez kartice) → project `naplatko`, region **Frankfurt (EU)**, Postgres 17.
☐ Kreiraj branch `staging` (ili drugi projekat `naplatko-staging`).
☐ Kopiraj dvije veze: **pooled** (host sadrži `-pooler`) za API/worker uz `?sslmode=require&pgbouncer=true`, i **direct** (bez `-pooler`) samo za migracije.
☐ Migracije:
```powershell
$env:DATABASE_URL="postgresql://...direct...?sslmode=require"
pnpm --filter api exec prisma migrate deploy
pnpm --filter api exec prisma migrate status
```
☐ Uključi **Instant restore / PITR** i zapiši koliki je window na tvom planu (Free je kraći od Launch).
☐ Dnevni backup na R2:
```powershell
pnpm backup:db -- "--url=$env:DATABASE_URL" --upload --keep=30
```

**Provjera:** `curl.exe -fsS https://api.naplatko.ba/health` → `db` je ok; `migrate status` → „up to date“.

**Ako zapne:** `P1001` → pogrešan host ili nema `sslmode`; „too many connections“ → koristiš direct umjesto pooled URL-a.

## 7. Korak 5 — Redis (10 min)

### Opcija A (preporuka za pilot): Railway Redis

☐ Railway → New → Database → **Redis** → kopiraj `REDIS_URL` (internal).
☐ Stavi u env API-ja i workera. Za lokalni pristup koristi TCP proxy URL.

### Opcija B: Upstash

☐ `upstash.com` → Redis → region **EU** → TLS → kopiraj `rediss://default:...`.
☐ Ako worker radi 24/7 → **Fixed 250 MB = 10 $/mj** (PAYG se nepredvidivo troši).

**⚠️ Ograničenje u kodu (riješeno 30. 11.):** `bullConnection()` sada čita `username` i uključuje
`tls: {}` za `rediss://` (`apps/api/src/redis/bull-connection.ts`, 5 testova) — Upstash radi. Ako i dalje
puca, provjeri `REDIS_URL` (mora počinjati `rediss://` i imati korisnika `default`).

**Provjera:** worker log „Worker pokrenut: podsjetnici (60 s) + fiskalni retry (5 min)“.

## 8. Korak 6 — Railway API + worker (45 min)

☐ `railway.com` → New Project → Deploy from GitHub → repo, branch `main`.
☐ Servis `api`: Settings → Build → Dockerfile `apps/api/Dockerfile`; Start command prazan (image ima `CMD`); Port `3001`; Healthcheck `/health`.
☐ Servis `worker`: isti image, Start command `node apps/api/dist/worker.js`.
☐ Project → **Shared Variables** (ili po servisu):
```dotenv
NODE_ENV=production
DATABASE_URL=...pooled...
REDIS_URL=...
JWT_ACCESS_SECRET=<48+ znakova>
JWT_REFRESH_SECRET=<48+ znakova>
PDF_LINK_SECRET=<48+ znakova>
CORS_ORIGIN=https://naplatko.ba
WEB_APP_URL=https://naplatko.ba
PUBLIC_API_URL=https://api.naplatko.ba
API_PORT=3001
TRUST_PROXY=1
ESIR_MODE=mock
SENTRY_DSN=...
SENTRY_ENVIRONMENT=staging
APP_RELEASE=<sha>
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=naplatko-pdf
SMS_PROVIDER=http
SMS_HTTP_URL=...
SMS_HTTP_TOKEN=...
SMS_SENDER_ID=Naplatko
```
☐ `api` → Settings → **Pre-deploy command**: `pnpm --filter api exec prisma migrate deploy`.
☐ Networking → Generate domain, pa **Custom domain** `api.naplatko.ba` (CNAME na Railway).
☐ Deploy i provjeri `curl.exe -fsS https://api.naplatko.ba/health`.

**Ako zapne:** 502 → app ne sluša na `API_PORT` ili healthcheck path nije `/health`; restart loop → loš `DATABASE_URL` (vidi log); CORS → tačan `https://` domen bez `/` na kraju.

**Rollback:** Deployments → prethodni deployment → Redeploy.

## 9. Korak 7 — Vercel (30 min)

☐ `vercel.com` → Add New Project → import repo.
☐ Root Directory `apps/web`; uključi **Include files outside the root directory**; Framework Next.js.
☐ Install `pnpm install` (iz korijena), Build `pnpm --filter web build`.
☐ Environment Variables (Production **i** Preview):
```dotenv
API_URL=https://api.naplatko.ba
NEXT_PUBLIC_API_URL=https://api.naplatko.ba
SENTRY_DSN=...
SENTRY_ENVIRONMENT=staging
```
☐ Domains: `naplatko.ba` + `www` (i `.com` kao redirect).
☐ Deploy, pa otvori `https://naplatko.ba/login` i `https://naplatko.ba/privacy`.

**Provjera:** prijava prolazi (server action → API), `/privacy` i `/terms` vraćaju 200 bez kolačića, cookie je `Secure`.

**Ako zapne:** build pada → pogrešan Root Directory ili install komanda; stranice zovu `localhost:3001` → `API_URL` nije postavljen; login petlja → API nije na HTTPS-u ili `CORS_ORIGIN` ne odgovara.

**Rollback:** Deployments → Instant Rollback.

## 10. Korak 8 — SMS (1 h rada + ugovor)

☐ Pošalji upit na **3 adrese**: Infobip (Sarajevo) i 2 domaća agregatora.
☐ U upitu traži: cijena po SMS-u za BiH po mreži, **alfa sender ID `Naplatko`**, API format (JSON `{to,message,sender}`), DLR webhook, opt-out, DPA, minimalni avans.
☐ Izaberi po **cijeni i dostavljivosti**, ne samo cijeni; potpiši ugovor i prođi KYC.
☐ Dobij `SMS_HTTP_URL`, token i odobren sender ID.
☐ Env:
```dotenv
SMS_PROVIDER=http
SMS_HTTP_URL=https://api.provajder.ba/v1/sms
SMS_HTTP_TOKEN=...
SMS_SENDER_ID=Naplatko
SMS_HTTP_TIMEOUT_MS=5000
```
☐ Test: OTP na **2 broja, 2 mreže**; ručni podsjetnik; opt-out kupac → 409; pogledaj panel potrošnje.

**Ako zapne:** provajder traži drugi format → adapter ~30 linija (`SMS_PROVIDER`); poruka ne stiže na BH Telecom → sender ID nije odobren; dupla naplata → poruka je duža od 160 znakova.

**Rollback:** `SMS_PROVIDER=log` (staging) ili `FEATURE_SMS_ENABLED=false` (rute vraćaju 503).

## 11. Korak 9 — E-mail (30 min + kod)

☐ `resend.com` → signup → Domains → Add `naplatko.ba`.
☐ Dodaj SPF, DKIM i DMARC zapise u Cloudflare DNS (Resend daje tačne vrijednosti).
☐ Za dolaznu poštu: Cloudflare **Email Routing** → `podrska@naplatko.ba` → tvoj Gmail (besplatno).
☐ Env:
```dotenv
MAIL_PROVIDER=http
MAIL_API_KEY=re_...
MAIL_FROM=Naplatko <no-reply@naplatko.ba>
```
**⚠️ Kod:** `EmailService` od 30. 11. 2026. ima i `http` adapter (POST JSON `{from,to,subject,text,html?,attachments?}`,
Bearer token, prilozi base64 — Resend format); 8 unit testova. Ostaje nalog provajdera, DNS (SPF/DKIM/DMARC)
i `MAIL_HTTP_URL`/`MAIL_HTTP_TOKEN`. I dalje u produkciji `MAIL_PROVIDER=log` **pada** (nema tihog ne-slanja).

**Provjera:** reset lozinke stiže; faktura stiže sa PDF prilogom; SPF/DKIM prolaze u Resend panelu.

## 12. Korak 10 — Keystore (20 min)

☐ Provjeri JDK 17: `keytool -help`.
☐ Generiši u folderu **van repoa** (npr. `C:\keys`):
```powershell
keytool -genkeypair -v -keystore naplatko-release.keystore -alias naplatko `
  -keyalg RSA -keysize 4096 -validity 10000 `
  -dname "CN=Naplatko, O=<firma>, C=BA"
```
☐ Lozinke ≥ 20 znakova, različite za store i ključ → password manager.
☐ Kopija 1: šifrovan disk ili USB; kopija 2: drugi medij na drugoj lokaciji.
☐ Zapiši hash:
```powershell
Get-FileHash .\naplatko-release.keystore -Algorithm SHA256
```
☐ Lokalno: `keystore.properties` iz `keystore.properties.example` (u `.gitignore`).
☐ GitHub → Settings → Secrets → 4 tajne (base64 u clipboard):
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\keys\naplatko-release.keystore")) | Set-Clipboard
```
`DA_KEYSTORE_BASE64`, `DA_KEYSTORE_PASSWORD`, `DA_KEY_ALIAS=naplatko`, `DA_KEY_PASSWORD`.
☐ `pnpm release:check-signing` → „potpisivanje je kompletno“.

**Ako zapne:** `keytool` nije na PATH → JDK 17 `bin`; base64 sa novim redovima → zalijepi **jednu liniju**.

## 13. Korak 11 — Play Console (1 h + 14 dana)

### 13.1 Nalog

☐ `play.google.com/console` → sign up → tip naloga.
- **Lični:** brže; traži **12 testera / 14 dana** prije produkcije; vezan za osobu.
- **Organizacija:** D-U-N-S (besplatan, 1–3 sedmice) + verifikacija; **bez** 12/14 testa.
☐ Plati **25 $** (jednokratno) i prođi verifikaciju identiteta i adrese.

### 13.2 Aplikacija

☐ Create app: ime **Naplatko**, jezik **bosanski**, App, Free.
☐ Package name se **ne unosi** — dolazi iz AAB-a (`ba.naplatko.app`); prvi upload ga zaključava.
☐ Play App Signing: uključen po defaultu pri uploadu AAB-a (Google čuva app signing key).

### 13.3 Testiranje

☐ Testing → **Internal testing** → Create release → upload AAB iz CI-ja (§14).
☐ Dodaj svoj nalog i 2 uređaja; instaliraj **sa Play-a** (ne APK).
☐ Ako je lični nalog: **Closed testing** → 12 testera / 14 neprekidnih dana → pa Production access.

### 13.4 Listing i obrasci

☐ Store listing: naslov, kratki i puni opis (`docs/PLAY_LISTING.bs.md`), ikona 512×512, feature graphic 1024×500, 5 snimaka, kategorija Business, `podrska@naplatko.ba`.
☐ **Privacy policy** `https://naplatko.ba/privacy` i Terms `https://naplatko.ba/terms` (moraju biti živi).
☐ Data safety (odgovori u `docs/PLAY_RELEASE.md` §4), content rating, ciljna grupa 18+, bez reklama.
☐ Države, cijena (free), pa Production → review.

**Ako zapne:** „package name already exists“ → neko je zauzeo `ba.naplatko.app`; „privacy policy URL invalid“ → stranica nije javna ili vraća 404.

## 14. Korak 12 — GitHub secrets/vars + release (15 min)

☐ Secrets (4) iz §12.
☐ Variables: `DA_API_URL=https://api.naplatko.ba` i `DA_WEB_URL=https://naplatko.ba`.
☐ Actions → CI → Run workflow → `allow_debug_signing=false` (pravi release AAB).
☐ Ili tag: `git tag v1.0.0` pa `git push origin v1.0.0`.
☐ Skini artifact `digitalni-asistent-aab` i u logu provjeri „Release keystore je postavljen.“

**Ako zapne:** job pada „DA_API_URL nije postavljen“ → dodaj repository variable; AAB potpisan debug ključem → secrets nisu postavljeni.

## 15. Korak 13 — 3 telefona (1 h)

☐ Uključi USB debugging (Android 10–12, srednji, 15/16).
☐ `adb devices` → 3 uređaja.
☐ Instaliraj APK iz CI-ja (`digitalni-asistent-release-apk`) i prođi matricu iz `docs/G12_EVIDENCE_PACK.md` §4: prijava, faktura (2 stavke + PDV), izdavanje, PDF/QR, naplata, offline + sync, biometrija.
☐ `pnpm release:preflight --devices` → uređaji ✅.

## 16. Završna provjera (30 min)

| Provjera | Komanda | Očekivano |
|---|---|---|
| Staging env | `pnpm staging:check --file .env.staging --strict` | 0 grešaka |
| Migracije | `prisma migrate status` | up to date |
| Smoke | `pnpm smoke:staging --json` | 8/8 |
| PDF | `GET /invoices/:id/pdf` | 302, pa 403 poslije TTL |
| Sentry | testna greška | event sa `request_id` |
| Restore | `pnpm backup:restore-drill` | < 30 min, brojevi isti |
| Preflight | `pnpm release:preflight --devices` | sve osim play/rollback |

**Napomena:** `play` i `rollback` su u preflightu namjerno `false` dok se ne urade ručno. Cilj je **10/12 bez uređaja** i **11/13 sa uređajima**, ne 13/13.

## 17. Ako zapne — najčešće

| Simptom | Uzrok | Rješenje |
|---|---|---|
| `P1001` na startu | pogrešan host ili SSL | pooled URL + `sslmode=require` |
| Worker se restartuje | Redis TLS ili username | Railway Redis ili popravi `bullConnection()` |
| CORS greška u browseru | `CORS_ORIGIN` | tačan `https://` domen, bez `/` |
| 502 na API-ju | port ili healthcheck | `API_PORT=3001`, healthcheck `/health` |
| Vercel build pada | monorepo root | Root `apps/web` + include outside root |
| R2 403 odmah | bucket ili scope | token scope na bucket, tačan `R2_BUCKET` |
| SMS ne stiže | sender ID | odobren alfa sender, test na 2 mreže |
| Play odbija AAB | debug potpis | `DA_KEYSTORE_BASE64` + 3 tajne |
| Login petlja na webu | HTTPS ili cookie | API na HTTPS, `NODE_ENV=production` |

## 18. Ako imaš samo jedan dan

1. Domen `.com` (30 min) — bez njega nema privacy URL-a.
2. Sentry + R2 (35 min) — odmah daju dokaz.
3. Neon + Railway + Vercel (1,5 h) — staging radi.
4. Play nalog (30 min) — verifikacija traje, pokreni je.
5. Keystore + secrets (30 min).
6. SMS upiti (20 min) — čekanje je najduže, pošalji prvo.

## 19. Trošak po koraku

| Korak | Sada | Kad poraste |
|---|---|---|
| Domen | ~45 €/god | isto |
| R2 | 0 | ~1 $/mj |
| Sentry | 0 | 26 $/mj |
| Neon | 0 | ~15 $/mj |
| Redis | 0 | 10 $/mj |
| Railway | 5 $/mj | 20–40 $/mj |
| Vercel | 0 | 20 $/mj |
| SMS | po poruci | linearno |
| E-mail | 0 | ~20 $/mj |
| Keystore | 0 | 0 |
| Play | 25 $ jednokratno | 0 |

Detaljna analiza i obrazloženja: `RAZJASNJENJE_NALOGA_I_TROSKOVA.md`.
