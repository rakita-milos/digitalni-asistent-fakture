# Naplatko — razjašnjenje naloga, cijena i best practice

> Verzija 1.0 · 30.11.2026. · za odluku do 4.12.2026.
> Odgovara na pet pitanja: (1) šta koja stavka znači, (2) šta se s čim može raditi, (3) koje su opcije prijave,
> (4) da li se plaća i koliko, (5) ima li free opcija, (6) je li to best practice za ovakvu aplikaciju.
> Cijene: javni cjenovnici na dan 30.11.2026, zaokružene; kurs 1 € ≈ 1,17 $, 1 € = 1,95583 KM.
> Prije plaćanja provjeri stranicu provajdera — cijene i uslovi se mijenjaju.

## 0. Kratak odgovor (ako čitaš samo ovo)

1. Lista je **u osnovi dobra** — to je standardni stack za malu SaaS aplikaciju u 2026: managed baza,
   managed Redis, container hosting, S3-kompatibilan storage, error monitoring, Play.
2. **Tri stvari treba promijeniti prije nego što potrošiš novac:**
   - **SMS:** Twilio za BiH je **0,511 $/SMS** (~0,44 €) — 5–9× iznad budžeta 0,05–0,10 €. Treba
     lokalni agregator ili Infobip, sa ugovorom i odobrenim sender ID-em.
   - **Upstash + BullMQ:** radi, ali se plaća po komandi; 24/7 worker potroši free kvotu (500K/mj)
     za 2–3 sedmice. Ili **Fixed 10 $/mj**, ili Redis na Railway-u.
   - **Vercel Hobby:** besplatan je samo za **nekomercijalne** projekte; Naplatko je komercijalan →
     **Pro 20 $/mj** od dana prve naplate (ili odmah, da ne kršiš uslove).
3. **Jedna stvar može blokirati cijeli plan:** **`.ba` domen traži lokalno prisustvo** (firma registrovana
   u BiH ili punoljetno fizičko lice s boravkom u BiH). Ako toga nema, `naplatko.ba` se ne može
   registrovati na tvoje ime — planiraj `.com` kao primarni, a `.ba` kad stekneš pravo.
4. **Sve ostalo je besplatno do prvog pravog saobraćaja:** Sentry (5K grešaka), R2 (10 GB), Neon
   (1 GB, 100 CU-h), Upstash (500K komandi), Vercel Hobby, Fly (5 $/mj kredita), keystore (0).
   Prvi realan mjesečni trošak je **~5–15 $** (Railway + eventualno Redis), plus **25 $ jednokratno**
   za Play i **~40–60 €/god** za domene.
5. **Za pilot (12–15 firmi) realno 30–70 €/mj** sve osim SMS-a; **SMS je jedini trošak koji raste
   linearno** s brojem firmi (vidi §5.4).
6. **Jedna rupa na listi:** nema **e-mail provajdera** u nalozima. Kod sada ima `http` adapter
   (dodat 30.11.2026.), ali bez naloga i DNS zapisa „pošalji fakturu e-mailom“ ne radi u produkciji.
   Vidi §3.8.

## 1. Kako čitati ovaj dokument

- ✅ = dobra odluka kakva jeste; ⚠️ = radi, ali uz uslov; ❌ = mijenjati.
- „Free“ = stvarno besplatan paket bez kartice; „free\*“ = besplatan do kvote ili uz karticu.
- Cijene su **za jedan mjesec** osim gdje piše „jednokratno“ ili „/god“.
- Env varijable su one koje kod već čita (`.env.example`) — ništa novo se ne izmišlja.

## 2. Sve na jednom mjestu

### 2.1 Šta je šta i gdje ulazi u kod

| Stavka | Šta je | Gdje ulazi (env / fajl) |
|---|---|---|
| Sentry | hvata greške i performanse; daje stack trace, `request-id`, release i alarm | `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, `SENTRY_TRACES_SAMPLE_RATE`, `APP_RELEASE` |
| Cloudflare R2 | S3-kompatibilan storage za PDF fakture; potpisani link važi 15 min | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_SIGNED_URL_TTL_SECONDS` |
| SMS provajder | OTP kod pri prijavi + podsjetnici kupcima | `SMS_PROVIDER=http`, `SMS_HTTP_URL`, `SMS_HTTP_TOKEN`, `SMS_SENDER_ID` |
| Neon | managed PostgreSQL (baza) | `DATABASE_URL` (pooled) + direktna za migracije |
| Upstash | managed Redis (queue za SMS/PDF/retry, rate limit) | `REDIS_URL` (`rediss://…`) |
| Railway / Fly | hosting za API i worker (Docker) | env panel platforme |
| Vercel | hosting za Next.js web | `NEXT_PUBLIC_API_URL`, `PUBLIC_API_URL` |
| Domen | `naplatko.ba` + `naplatko.com` | URL-ovi u app/web, `MAIL_FROM`, pravne stranice |
| Keystore | ključ kojim potpisuješ AAB | `DA_KEYSTORE_BASE64`, `DA_KEYSTORE_PASSWORD`, `DA_KEY_ALIAS`, `DA_KEY_PASSWORD` |
| Play Console | prodavnica i nalog za upload | `versionCode`, `versionName`, listing |

### 2.2 Novac — pregled

| Stavka | Besplatno? | Realna cijena | Verdikt |
|---|---|---|---|
| Sentry | ✅ 5K grešaka/mj, 1 korisnik | 0; Team ~26 $/mj tek poslije 5K | ✅ |
| R2 | ✅ 10 GB, 1M/10M operacija, egress 0 | 0; poslije 0,015 $/GB-mj | ✅ |
| Neon | ✅ 1 GB, 100 CU-h/mj, scale-to-zero | 0; Launch ~15 $/mj | ✅ |
| Upstash | ✅ 500K komandi/mj, 250 MB | 0; Fixed 250 MB = 10 $/mj | ⚠️ |
| Railway | ❌ trial | 5 $/mj (uključeno 5 $ potrošnje) | ✅ |
| Fly.io | ⚠️ 5 $/mj kredita, 3 mašine | 0–10 $/mj | ✅ |
| Vercel | ⚠️ Hobby 0 $, samo nekomercijalno | Pro 20 $/mj | ⚠️ |
| Play Console | ❌ | 25 $ jednokratno | ✅ |
| Domen `.ba` | ❌ | 40–80 KM/god (~20–40 €) | ⚠️ |
| Domen `.com` | ❌ | ~10–15 €/god | ✅ |
| Keystore | ✅ | 0 | ✅ |
| SMS | ❌ | 0,05–0,10 €/SMS lokalno; 0,44 € Twilio | ⚠️ |
| E-mail | ✅ 3K/mj (Resend) | 0; poslije ~20 $/mj | ❌ nije na listi |

## 3. Po stavkama

### 3.1 Sentry — ✅ free je dovoljan za MVP

**Šta je.** Servis koji prima greške iz API-ja, workera i weba i pokazuje gdje je puklo, koji
`request-id`, koji release i koliko korisnika je pogodilo. U kodu je već instrumentisan
(`@sentry/node`, `@sentry/nextjs`); bez DSN-a je no-op, pa ništa ne pada.

**Šta se s čim može.**
- Sentry ↔ NestJS / Next.js: ✅ zvanični SDK, već u kodu.
- Sentry ↔ Railway / Fly / Vercel: ✅ DSN ide u env panel; `APP_RELEASE` = commit SHA.
- Sentry ↔ R2 / SMS: nema veze — Sentry ne dira fajlove ni poruke, samo prima događaje.
- Sentry ↔ Play: ⚠️ mobilni crash reporting nije pokriven; `@sentry/react-native` je sljedeći korak
  (nije u ovom planu, ali je best practice za Play).

**Opcije prijave.** E-mail, GitHub ili Google; lični nalog ili organizacija. Free Developer: 1 korisnik,
5.000 grešaka/mj, 10 dashboarda, e-mail alarmi. Region **US ili EU** biraš pri kreiranju organizacije —
za BiH/EU uzmi **EU (Frankfurt)** zbog GDPR-a i DPA.

**Cijena.** 0 $; Team ~26 $/mj (50.000 grešaka) tek kad pređeš 5K. **Ne plaćaj unaprijed.**

**Rizik / šta paziti.** 5K grešaka se potroši brzo ako ista greška pada u petlji — uključi „Inbound
Filters“ i rate limit po projektu; ne šalji PII (ime kupca, telefon) u tagove; postavi PAYG budžet na
0 $ da te ne iznenadi račun.

### 3.2 Cloudflare R2 — ✅ najbolji izbor za PDF

**Šta je.** S3-kompatibilan storage. PDF se generiše jednom, čuva u bucketu, a aplikacija vraća **302
na potpisani URL** koji važi 900 s (`R2_SIGNED_URL_TTL_SECONDS`). Poslije isteka link vraća 403 — to je
ujedno dokaz za G12.

**Šta se s čim može.**
- R2 ↔ AWS SDK v3: ✅ isti API, samo `endpoint` = `https://<account>.r2.cloudflarestorage.com`;
  kod to već koristi (`@aws-sdk/client-s3`, `s3-request-presigner`).
- R2 ↔ Cloudflare CDN / custom domen: ✅ opciono; za PDF ti ne treba javni bucket.
- R2 ↔ Neon / Railway / Vercel: ✅ nezavisno; ključeve dobijaju samo API i worker.
- R2 ↔ backup: ✅ isti bucket može držati `backups/*.dump` (već predviđeno u `STAGING_DEPLOY.md`).

**Opcije prijave.** Cloudflare nalog (e-mail + 2FA). R2 obično traži **dodavanje kartice** pri
aktivaciji, i kad ostaješ u free tieru — provjeri pri registraciji. API token: **Object Read & Write**,
scope samo na jedan bucket (ne „svi bucketi“).

**Cijena.** Free: 10 GB-mj, 1M Class A, 10M Class B, **egress 0 $**. Preko: 0,015 $/GB-mj. Za Naplatko
1–3 GB PDF ≈ 0–0,05 $/mj.

**Alternativa.** Backblaze B2 (0,006 $/GB, egress preko Cloudflare besplatan) — jeftinije po GB, ali
dodatni dobavljač; AWS S3 — skuplji egress (0,09 $/GB) i rizik iznenađenja. **R2 je pravi izbor.**

### 3.3 SMS provajder — ⚠️ najslabija tačka plana

**Šta je.** Provajder koji šalje OTP kod pri prijavi i podsjetnike kupcima. Kod ima generički `http`
adapter: `POST {to, message, sender}` + `Authorization: Bearer <token>`. Ako provajder ne prima tačno
taj format, treba adapter od ~30 linija (jedan novi `SMS_PROVIDER`).

**Šta se s čim može.**
- Bilo koji provajder sa JSON POST API-jem: ✅ bez izmjena.
- Provajder sa XML / query-string API-jem: ⚠️ adapter.
- Alfa sender ID `Naplatko` (8 znakova): ✅ podržan u BiH (Twilio, Plivo); numerički sender ID
  **BH Telecom ne podržava** (zamjenjuje ga `*PLVSMS*`) — ne koristi broj kao pošiljaoca.
- SMS ↔ opt-out: ✅ kod vraća 409 za odjavljenog kupca; provjeri da provajder ne šalje dalje.
- SMS ↔ Viber: ⚠️ nije u kodu; Viber je u BiH znatno jeftiniji (~0,014 €) — kandidat za fazu 2.

**Opcije prijave.** Poslovni nalog (firma/obrt), ugovor ili avans, KYC dokumenti, registracija sender
ID-a. Neki domaći agregatori traže potvrdu da šalješ transakcione, a ne marketing poruke.

**Cijena (provjereno 30.11.2026).**
- **Twilio: 0,511 $/SMS** (~0,44 €) — 5–9× iznad plana. Ne.
- **Infobip: ~0,065 $/SMS** (~0,055 €) — u budžetu; ima kancelariju u Sarajevu, DPA, alfa sender.
- Domaći agregatori / mreže: 0,10–0,20 KM po SMS-u u prepaidu (0,05–0,10 €) — najjeftinije, ali
  provjeri dostavljivost po mrežama.
- **Realno: 0,05–0,08 €/SMS** uz ugovor; 0,10 € je gornja granica.

**Rizik / šta paziti.** Dostavljivost se razlikuje po mreži (BH Telecom, m:tel, HT Eronet) — testiraj
**2 broja na 2 mreže**; sender ID mora biti odobren prije produkcije; traži DPA (prosljeđuješ broj
kupca trećem licu); cijena je po segmentu (160 znakova) — duge poruke se dijele i duplo naplaćuju.
**Zato: 2–3 ponude, pa izbor** — to je već u planu, samo dodaj Infobip u poređenje.

### 3.4 Staging nalozi — ✅ uz dvije ispravke

**Šta je.** Odvojeno okruženje (baza, Redis, API, worker, web) gdje se testira prije produkcije:
migracije, smoke, restore drill, rollback. Bez staginga nema G12.

#### Neon (Postgres) — ✅

- **Šta se s čim može:** Prisma ✅ (pooled URL za app, direktan za `migrate deploy`); branch = kopija
  baze za minut (staging i restore drill) ✅; PITR 7 dana ✅; Vercel / Railway ✅ preko `DATABASE_URL`.
- **Prijava:** GitHub / Google / e-mail, bez kartice. Region **Frankfurt (EU)**.
- **Cijena:** Free — 1 GB, 100 CU-h/mj po projektu, scale-to-zero poslije 5 min; Launch — potrošnja,
  tipično **15 $/mj**.
- **Paziti:** prvi zahtjev poslije mirovanja ima hladan start (~1 s) — za mobilnu app prihvatljivo.

#### Upstash (Redis) — ⚠️

- **Šta se s čim može:** ioredis ✅; **BullMQ ⚠️** — radi, ali worker stalno „kuca“ u Redis (blocking
  komande), a Upstash naplaćuje **po komandi**. Free kvota 500K/mj se potroši za 2–3 sedmice rada 24/7.
  Upstash i sam preporučuje **Fixed plan** za BullMQ.
- **Prijava:** GitHub / Google, bez kartice. Region EU.
- **Cijena:** Free 500K komandi, 250 MB, 1 baza; **Fixed 250 MB = 10 $/mj**; PAYG 0,20 $/100K komandi
  (nepredvidivo za worker).
- **Odluka:** staging kratko na Free; pilot/produkcija **Fixed 10 $** ili **Redis na Railway-u**
  (uključen u 5 $, najjednostavnije). Ne ostavljaj worker na PAYG — račun raste sam.

#### Railway / Fly (API + worker) — ✅

- **Šta se s čim može:** Docker ✅ (repo ima `apps/api/Dockerfile`), dva servisa iz istog image-a
  (`start` i `worker`); GitHub auto-deploy ✅; custom domen ✅; `TRUST_PROXY=1` iza proxy-ja ✅.
- **Prijava:** GitHub. Railway Hobby traži karticu; Fly traži karticu za 5 $/mj kredita.
- **Cijena:** Railway **5 $/mj** (uključeno 5 $ potrošnje; API + worker realno 5–15 $); Fly — 5 $/mj
  kredita, 3 mašine, poslije PAYG.
- **Paziti:** worker i API moraju biti **odvojeni servisi** (worker ne smije skalirati s API-jem);
  healthcheck `/health`; migracije prije deploya (release command).

#### Vercel (web) — ⚠️

- **Šta se s čim može:** Next.js ✅ (App Router, server actions); custom domen ✅; preview deploy po
  PR-u ✅ (besplatan staging za web); Railway API preko `NEXT_PUBLIC_API_URL` ✅ (pazi na CORS).
- **Prijava:** GitHub / e-mail; Hobby bez kartice.
- **Cijena:** Hobby 0 $ — **samo nekomercijalno**; **Pro 20 $/mj** po korisniku za komercijalnu app.
- **Odluka:** dok je pilot bez naplate — Hobby je siva zona; **prije prve naplate pređi na Pro**
  (20 $) ili web prebaci na Railway / Cloudflare Pages (besplatno, ali više ops).

**Ukupno za staging + pilot:** 5–10 $ (Railway) + 0–15 $ (Neon) + 0–10 $ (Redis) + 0–20 $ (Vercel)
+ 0 $ (Sentry/R2) = **5–55 $/mj**, tipično **~25 $/mj**.

### 3.5 Domen — ⚠️ `.ba` nije „kupi i vozi“

**Šta je.** Adresa pod kojom žive web, pravne stranice (`/privacy`, `/terms`), `api.` i e-mail. Play
traži **stabilan URL politike privatnosti** — bez domena nema G13.

**Šta se s čim može.**
- `.com` — bilo ko, bilo gdje, karticom, za 5 minuta. ✅
- `.ba` — **samo uz lokalno prisustvo**: pravno lice registrovano u BiH **ili** punoljetno fizičko lice
  (državljanin BiH / stranac s odobrenim boravkom). Registracija ide preko ovlaštenih registrara
  (NIC.BA / UTIC), uz dokumente. ⚠️
- Domen ↔ Vercel / Railway: ✅ A/CNAME; `api.naplatko.ba` → API, `naplatko.ba` → web.
- Domen ↔ e-mail: ✅ `podrska@naplatko.ba` (Google Workspace / Zoho / Migadu — dodatni trošak, nije
  na listi).
- Domen ↔ Play: ✅ obavezan za privacy/terms URL.

**Cijena.** `.ba`: 40–80 KM/god registracija, obnova 30–55 KM (~15–28 €) — **ne 20 € za oba**. `.com`:
10–15 €/god. Realno **~40–60 €/god za oba**, plus eventualni lokalni zastupnik ako nemaš firmu u BiH.

**Rizik.** Ako nemaš registrovanu firmu ni boravak u BiH, `naplatko.ba` **ne možeš** registrovati na
svoje ime. Opcije: (a) registruj `.com` sada, `.ba` kad firma bude registrovana; (b) registrar koji
nudi lokalnog pravnog zastupnika (skuplje, domen je formalno na zastupniku); (c) pokreni registraciju
firme/obrta u BiH ako je ionako u planu. **Ne odlaži — `naplatko.ba` može neko drugi uzeti.**

### 3.6 Keystore — ✅ standard, 0 €

**Šta je.** Ključ kojim potpisuješ AAB prije uploada. Play ga zamjenjuje svojim „app signing“ ključem
(Play App Signing), ali **upload key** ostaje tvoj — bez njega nema update-a.

**Šta se s čim može.**
- `keytool` (JDK 17) ✅ — već u `docs/KEYSTORE.md`.
- GitHub Actions ✅ — base64 u `DA_KEYSTORE_BASE64` + 3 tajne; workflow već postoji.
- Play App Signing ✅ — obavezan; Google čuva app signing key, ti upload key.
- Password manager ✅ + 2 offline kopije (disk/USB, šifrovano) ✅.

**Cijena.** 0. **Rizik:** izgubljen upload key se može resetovati kod Googlea; izgubljen app signing
key (ako ne koristiš Play App Signing) = nova aplikacija. **Ne u repo, ne u chat, ne e-mailom.**

### 3.7 Play Console — ✅ 25 $, ali odluka lični/organizacija je važnija od cijene

**Šta je.** Nalog preko kojeg objavljuješ AAB, popunjavaš listing, Data Safety i content rating i
upravljaš testiranjem.

**Šta se s čim može.**
- Play ↔ AAB (ne APK) ✅; APK ostaje za internu matricu uređaja.
- Play ↔ keystore ✅ (upload key).
- Play ↔ domen ✅ (privacy/terms URL, kontakt e-mail).
- Play ↔ lični Google nalog ✅, ali: **novi lični nalozi (poslije 13.11.2023.) traže 12 testera /
  14 neprekidnih dana** zatvorenog testa prije produkcije.
- Play ↔ organizacija ✅: traži **D-U-N-S** broj (besplatan, ali 1–2 sedmice) + verifikaciju;
  **nije obavezan 12/14 test**, ali je preporučen.

**Cijena.** **25 $ jednokratno**, oba tipa. Nema mjesečne pretplate; Google uzima 15–30 % samo od
naplate unutar aplikacije (ako je bude).

**Odluka.**
- **Lični:** brže, ali pilot mora imati **12–15 ljudi** 14 dana (to je već plan), nalog je vezan za
  tebe i prenos na firmu je teži.
- **Organizacioni:** profesionalnije za fakturisanje (brend, više ljudi, prenos), ali D-U-N-S +
  verifikacija odlažu objavu 1–3 sedmice.
- **Preporuka:** ako firma postoji i pilot svakako traje 14+ dana — **organizacioni**; ako je firma u
  osnivanju — **lični sada**, migracija na org kad bude moguće.

### 3.8 E-mail provajder — ❌ nije na listi, a treba

**Šta je.** Servis koji šalje e-mailove: reset lozinke, fakturu sa PDF prilogom, pozivnice. Kod ima
`MAIL_PROVIDER` ali **samo `log` adapter** — u produkciji baca grešku, ne šalje. Dakle, bez ovoga
„pošalji fakturu e-mailom“ ne radi, a to je jedna od glavnih funkcija aplikacije.

**Šta se s čim može.**
- Resend: ✅ 3.000 e-mailova/mj free, jednostavan API, prilozi; dobar za start.
- Postmark: ✅ najbolja dostavljivost, plaća se (~15 $/mj za 10K); nema free tier za produkciju.
- Amazon SES: ✅ najjeftiniji na skali (0,10 $/1.000), ali traži sandbox izlaz i više podešavanja.
- SMTP provajder: ✅ bilo koji, uz `nodemailer` adapter.

**Prijava.** E-mail + verifikacija domena (SPF, DKIM, DMARC zapisi) — bez toga poruke idu u spam.
Za Naplatko: `no-reply@naplatko.ba` (ili `.com` dok domen nije riješen).

**Cijena.** 0 $ do 3K/mj (Resend); poslije ~20 $/mj. **Ući u DPU/DPA i u politiku privatnosti** kao
podprocesor.

**Posao u kodu:** ✅ urađeno 30. 11. 2026. — `EmailService` ima `http` adapter (POST JSON, Bearer,
base64 prilozi; 8 testova, `MAIL_PROVIDER=http`). Ostaje nalog provajdera + DNS zapisi. I dalje
`MAIL_PROVIDER=log` u produkciji **pada** (nema tihog ne-slanja).

## 4. Matrica: šta se s čim može

| A | B | Radi? | Napomena |
|---|---|---|---|
| API (NestJS) | R2 (AWS SDK v3) | ✅ | isti S3 API; potpisani URL 900 s |
| API | Neon (Prisma) | ✅ | pooled za app, direktan za migracije |
| Worker (BullMQ) | Upstash | ⚠️ | naplata po komandi; Fixed 10 $ ili Railway Redis |
| Worker | Railway Redis | ✅ | najjednostavnije za pilot |
| API + worker | Railway Docker | ✅ | 2 servisa, isti image |
| API + worker | Fly.io | ✅ | više ops, 3 mašine u free |
| Web (Next.js) | Vercel | ✅ | Hobby samo nekomercijalno |
| Web | Railway / Cloudflare Pages | ✅ | alternativa bez 20 $/mj |
| Sentry | NestJS / Next.js | ✅ | DSN u env, `APP_RELEASE` = SHA |
| Sentry | RN mobilna app | ⚠️ | nije uključeno; `@sentry/react-native` za crash |
| SMS | HTTP adapter | ✅ | ako API nije `{to,message,sender}` → adapter |
| SMS | alfa sender `Naplatko` | ✅ | numerički sender ne radi na BH Telecomu |
| E-mail | Resend / Postmark / SES | ✅ | adapter `http` postoji (30.11.); čeka nalog + DNS |
| Keystore | GitHub Actions | ✅ | base64 secret |
| Play | AAB iz CI | ✅ | `bundleRelease` |
| Domen | Vercel / Railway | ✅ | `api.` subdomen |
| Domen | privacy/terms za Play | ✅ | obavezan stabilan URL |

**Zaključak matrice:** sve iz liste je međusobno kompatibilno **osim** dvije stvari koje treba svjesno
odabrati: **Redis za BullMQ** i **Vercel paket**. Jedina prava rupa je **e-mail provajder**.

## 5. Koliko ukupno košta

### 5.1 Sada (novembar–decembar, samo prijave)

| Stavka | Mjesečno | Jednokratno / godišnje |
|---|---|---|
| Sentry Free | 0 | — |
| R2 Free | 0 | — |
| Neon Free | 0 | — |
| Upstash Free (test) | 0 | — |
| Railway Hobby | 5 $ | — |
| Vercel Hobby | 0 | — |
| Domen `.com` + `.ba` | — | ~40–60 €/god |
| Play Console | — | 25 $ |
| SMS test (20 poruka) | — | ~2 € |
| **Ukupno** | **~5 $/mj** | **~65–85 €** prvi mjesec |

### 5.2 Staging + pilot (decembar–januar, 12–15 firmi)

| Stavka | Mjesečno |
|---|---|
| Railway (API + worker, + Redis opciono) | 5–15 $ |
| Neon Free (ili Launch ako baza > 1 GB) | 0–15 $ |
| Upstash Fixed 250 MB **ili** Railway Redis | 0–10 $ |
| Vercel (Hobby tokom pilota, Pro prije naplate) | 0–20 $ |
| Sentry Free | 0 |
| R2 | 0–1 $ |
| **Sve osim SMS-a** | **5–61 $ (tipično ~25 $)** |
| SMS: 15 firmi × ~10 podsjetnika + OTP | 15–25 € |
| **Ukupno** | **~30–70 €/mj** |

### 5.3 Produkcija (50–200 firmi, prva godina)

| Stavka | Mjesečno |
|---|---|
| Neon Launch | 15–25 $ |
| Railway (API + worker + Redis) | 20–40 $ |
| Vercel Pro | 20 $ |
| Sentry Team (ako > 5K grešaka) | 0–26 $ |
| R2 | 1–3 $ |
| Domen (amortizovano) | ~4 € |
| **Sve osim SMS-a** | **~60–115 $** |
| SMS (1.000–3.000 poruka × 0,06–0,08 €) | 60–240 € |
| **Ukupno** | **~120–350 €/mj** |

**Napomena:** brojevi su procjena sa pretpostavkama (15 firmi × 10 podsjetnika; poruke do 160 znakova;
jedan region). Stvarni trošak SMS-a zavisi od broja dospjelih faktura — to je jedina stavka koja raste
linearno s brojem firmi.

### 5.4 Jedinična ekonomija SMS-a (zašto je bitno)

- 1 podsjetnik = 1 SMS ≈ **0,06–0,08 €**.
- Firma sa 20 dospjelih faktura/mj = **1,2–1,6 €/mj** samo na SMS.
- 100 firmi = **120–160 €/mj**; 500 firmi = **600–800 €/mj**.
- **Preporuka:** podrazumijevano šalji **e-mail** (besplatan), SMS kao „premium“ kanal ili paket
  podsjetnika u cijeni pretplate; u fazi 2 dodaj Viber (~0,014 €) kao prvi kanal, SMS kao fallback.
  Bez toga SMS pojede maržu na 500+ firmi.

## 6. Je li ovo best practice?

**Kratko: da, oko 80 %.** To je standardan „indie SaaS“ stack 2026. i odgovara aplikaciji koja ima PDF,
queue, bazu i mobilnu app. Ali pet stvari nije best practice **za tvoj slučaj**:

| Stavka | Verdikt | Šta bih promijenio |
|---|---|---|
| SMS preko Twilio | ❌ | 0,511 $/SMS za BiH — Infobip ili domaći agregator; 2–3 ponude i test dostavljivosti |
| Upstash za BullMQ | ⚠️ | Fixed 10 $ ili Redis na Railway-u; ne PAYG |
| Vercel Hobby za komercijalnu app | ⚠️ | Pro 20 $ prije prve naplate (ili web na Railway) |
| `.ba` bez lokalnog prisustva | ⚠️ | provjeri pravo na registraciju prije plaćanja; `.com` kao fallback |
| 6 dobavljača za pilot | ⚠️ | za 12–15 firmi dovoljno je **Railway (API + worker + Postgres + Redis) + Vercel + R2 + Sentry**; Neon/Upstash/Fly su za rast |

**Šta je definitivno dobro:** Sentry free; R2 (nema egress naplate — za PDF idealan); Neon (branch +
PITR = restore drill za 10 minuta); keystore kroz GitHub Secrets; Play App Signing; `FEATURE_*` flagovi;
`log` adapter koji **pada** u produkciji umjesto tihog ne-slanja.

**Šta bih dodao na listu:**
1. **E-mail provajder** (Resend free 3K/mj) — bez njega nema slanja faktura e-mailom.
2. **Uptime/status monitoring** — Sentry uptime monitor je dovoljan za pilot.
3. **2FA i billing alarmi** na svim nalozima — jeftinije od incidenta.
4. **DPA paket** (Neon, Vercel, R2, SMS, Sentry, e-mail) — treba za politiku privatnosti i Play
   Data Safety; dio je T13-4, ali dodaj i e-mail provajdera.

**Alternativa koja smanjuje broj dobavljača:** jedan VPS (Hetzner CX22 ~4,5 €/mj) +
`infra/docker-compose.prod.yml` (već postoji) → Postgres, Redis, API, worker i web na jednom mjestu;
jedan DPA, jedan račun, backup na R2. Mane: ti si ops, nema managed PITR/branch, restore drill je
ručni. **Za pilot je to najjeftinije (~5 €/mj), ali traži da neko održava server.** Ako to nije opcija,
managed varijanta iz §3.4 je ispravna.

## 7. Redoslijed prijava (7 dana, bez čekanja)

| Dan | Šta | Zašto tim redom | Blokira? |
|---|---|---|---|
| 1 | Sentry + R2 (30 min) | najbrže, odmah daje dokaz za G12 | ne |
| 1 | Domen `.com` (i `.ba` ako imaš pravo) | privacy/terms URL i e-mail | **da, za G13** |
| 2 | Neon + Railway + Vercel | staging se diže na njima | da, za G12 |
| 2–3 | SMS: pošalji 3 upita (Infobip + 2 domaća) | ugovor traje najduže | da, za T12-6 |
| 3 | Play Console (lični ili org) | 25 $ + verifikacija | da, za G13 |
| 4 | Keystore + 4 GitHub secrets | 20 min, ne čeka nikoga | ne |
| 5–7 | Staging deploy + smoke + restore | dokaz za G12 | da |

**Pravilo:** ništa se ne plaća prije nego što je prethodna stavka dokazana na stagingu — osim Play
naloga (25 $) i domena, koji su nepovratni troškovi i imaju rok.

## 8. Šta mi treba od tebe (jedan paket, ne u chat)

Kroz password manager (Bitwarden / 1Password), u jednom unosu:

```
SENTRY_DSN=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=
SMS_PROVIDER=http
SMS_HTTP_URL=
SMS_HTTP_TOKEN=
SMS_SENDER_ID=Naplatko
DATABASE_URL=            # staging, pooled
DIRECT_DATABASE_URL=     # staging, za migracije
REDIS_URL=               # staging
DA_KEYSTORE_BASE64=      # ili keystore fajl offline
DA_KEYSTORE_PASSWORD=
DA_KEY_ALIAS=
DA_KEY_PASSWORD=
```

Za staging trebaju mi i URL-ovi (web, API) i `SMOKE_EMAIL` / `SMOKE_PASSWORD` demo firme. **Nikad** u
chat, e-mail ili repo.

## 9. Odluke koje treba da doneseš

| # | Odluka | Opcije | Preporuka | Rok |
|---|---|---|---|---|
| 1 | Play nalog | lični / organizacija | organizacija ako firma postoji; inače lični + 12–15 testera | 3.12. |
| 2 | Domen | `.ba` / `.com` / oba | oba ako imaš pravo na `.ba`; `.com` odmah | 1.12. |
| 3 | SMS | Infobip / domaći agregator | 2–3 ponude, izbor po cijeni **i** dostavljivosti | 26.11. → |
| 4 | Redis | Upstash Fixed / Railway | Railway za pilot (jednostavnije) | 2.12. |
| 5 | Vercel | Hobby / Pro | Hobby do prve naplate, pa Pro | pri naplati |
| 6 | Hosting | Railway / Fly / VPS | Railway za pilot | 2.12. |
| 7 | E-mail | Resend / Postmark / SES | Resend za start (free 3K) | 5.12. |

## 10. Izvori (provjereno 30.11.2026)

- Sentry: [sentry.io/pricing](https://sentry.io/pricing/), [docs.sentry.io/pricing](https://docs.sentry.io/pricing/)
- Cloudflare R2: [developers.cloudflare.com/r2/pricing](https://developers.cloudflare.com/r2/pricing/)
- Neon: [neon.com/pricing](https://neon.com/pricing)
- Upstash: [upstash.com/docs/redis/overall/billing](https://upstash.com/docs/redis/overall/billing),
  [BullMQ integracija](https://upstash.com/docs/redis/integrations/bullmq)
- Railway: [railway.com/pricing](https://railway.com/pricing)
- Fly.io: [fly.io/docs/about/free-plan](https://fly.io/docs/about/free-plan/)
- Vercel Hobby: [vercel.com/docs/plans/hobby](https://vercel.com/docs/plans/hobby)
- Play Console: [support.google.com/.../answer/6112435](https://support.google.com/googleplay/android-developer/answer/6112435),
  [uslovi testiranja](https://support.google.com/googleplay/android-developer/answer/14151465)
- `.ba` domen: [NIC.BA pravilnik](https://www.nic.ba/doc/Pravilnik_o_opstim_uslovima.pdf),
  [cijene kod registrara](https://macido.ba/blog/registracija-ba-domene)
- SMS BiH: [Twilio](https://www.twilio.com/en-us/sms/pricing/ba),
  [Plivo](https://www.plivo.com/sms/coverage/ba/),
  [Infobip procjena](https://www.sent.dm/en/resources/sms-pricing/bosnia-and-herzegovina-sms-pricing)
