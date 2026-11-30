# Brend — Naplatko

> Verzija 1.0 · 30. 11. 2026. · Odluka o imenu (T13-1); zamjenjuje radno ime „Digitalni Asistent“.
> Prati: [`PLAY_RELEASE.md`](PLAY_RELEASE.md), [`PLAY_LISTING.bs.md`](PLAY_LISTING.bs.md),
> [`PLAY_LISTING.en.md`](PLAY_LISTING.en.md), `PLAN_DALJEG_RADA_v3.md` (T13-1/T13-2).

## 1. Odluka

| Stavka | Vrijednost |
|---|---|
| **Ime** | **Naplatko** |
| **Podnaslov (descriptor)** | Fakture, predračuni i naplata za majstore i male firme |
| **Slogan** | **Izdaj. Naplati. Kvit.** |
| **Play naslov (≤30)** | Naplatko — fakture i naplata (28) |
| **Kategorija** | Business |
| **Glas tona** | direktan, domaći, bez korporativnog „mi“; govori kao pomoćnik, ne kao institucija |

## 2. Zašto Naplatko

- Sadrži korijen **naplat-** → majstor u sekundi zna o čemu je riječ, bez objašnjavanja.
- Nastavak **-ko** je dokazan obrazac u niši ([Paušalko](https://epreduzetnik.rs/en/pausal-app/)) → zvuči
  kao pomoćnik, a ne kao državni portal.
- **Izmišljena riječ** → jedinstvena u pretrazi i može se zaštititi; „Faktura“ i „Naplata“ ne mogu.
- Deklinuje se prirodno (Naplatka, Naplatku) i ima 8 slova — staje u SMS pošiljaoca i u ikonu.
- „Faktura“ ostaje u **podnaslovu**, gdje radi pretragu (ASO), a ne u imenu, gdje bi se izgubila među
  Faktura/Fakturica/FakturaPro imenima.

## 3. Šta je otpalo (da se ne vraćamo)

| Kandidat | Razlog |
|---|---|
| Digitalni Asistent | kategorija, ne ime — 17 slova, ne kaže posao, topi se među „digitalnim asistentima“ |
| Fakturko | zauzeto: [fakturko.io](https://fakturko.io/) (srpska aplikacija, isti kupac) + brend u SK/PL/CZ/HR/EU; `.com/.net/.eu/.app` zauzeti |
| Tefter | postoji [aplikacija za fakture i KPO knjigu paušalaca u Srbiji](https://domainarrivals.com/issues/2026-10-20/domains/tefter-online/) |
| Faktum | postoji [Faktum Faktura](https://www.faktumfaktura.de/) (DE) |
| Kvita | nosi emociju, ali ne asocira na fakturu |
| Naplatio | glagolski pridjev — raspada se u rečenici; jedan glas od Naplatka (dvije varijante se stalno miješaju) |
| Naplati | običan glagol, slab znak; `naplati.ba/.rs/.com` zauzeti |

## 4. Domeni i identifikatori

| Stavka | Vrijednost | Status (30. 11. 2026.) |
|---|---|---|
| `naplatko.ba` | primarni domen | DNS: slobodan → registrovati |
| `naplatko.com` | odbrana (typosquatting) | slobodan |
| `naplatko.rs` | odbrana (tržište Srbije) | slobodan |
| `naplatko.io`, `naplatko.app` | samo ako se koriste | slobodni |
| `@naplatko` | Instagram / Facebook | provjeriti pri registraciji |
| Web | `https://naplatko.ba` | poslije registracije |
| API | `https://api.naplatko.ba` | poslije registracije |
| E-mail podrške | `podrska@naplatko.ba` | poslije registracije |
| SMS pošiljalac | `Naplatko` (8 znakova) | `SMS_SENDER_ID` |
| applicationId | `ba.naplatko.app` | **odluka prije prvog AAB-a** (poslije objave se ne mijenja) |

## 5. SMS šabloni (GSM-7, bez dijakritike)

**Zašto bez dijakritike:** č/ć/ž/š/đ nijesu u GSM-7 alfabetu — poruka tada prelazi u UCS-2 i segment
je **70 znakova umjesto 160**, tj. dupla cijena po poruci. Zato „racun“, „dospijeva“ bez č itd.

| Kada | Tekst | Znakova |
|---|---|---|
| 3 dana prije roka | `Postovani, racun {broj} u iznosu {iznos} dospijeva {rok}. Hvala, {firma}.` | ~74 |
| na dan roka | `Danas dospijeva racun {broj} u iznosu {iznos}. Molimo izmirenje. {firma}.` | ~78 |
| 7 dana poslije roka | `Racun {broj} u iznosu {iznos} je dospio {rok}. Molimo izmirenje. {firma}.` | ~78 |
| 15 dana poslije roka | `Racun {broj} ({iznos}) je 15 dana preko roka. Molimo javite se. {firma}.` | ~72 |

Obavezni placeholderi: `{broj}` i `{iznos}` (validacija u
[`reminder.ts`](../packages/shared/src/schemas/reminder.ts)); opcioni `{rok}`, `{firma}`.

- Brend se **ne** stavlja u tekst poruke — vidi se u pošiljaocu. U tekstu je `{firma}` majstora:
  kupca zanima ko ga zove, ne koja aplikacija.
- ⚠️ ~~Postojeći `DEFAULT_REMINDER_TEMPLATE` (`reminder.ts`, linija 9) je sa dijakritikom
  („Poštovani, račun …“) → UCS-2. Predlog: zamijeniti ASCII verzijom iz tabele (jedna linija;
  provjeriti testove u `apps/api/test`).~~ **Urađeno 30. 11. 2026:** `DEFAULT_REMINDER_TEMPLATE`
  i seed šablon su GSM-7 („Postovani, racun …“); shared testovi 51/51.

## 6. Rename — izvedeno (30. 11. 2026.)

### Faza A — dokumentacija (urađeno)

- [x] `docs/BRAND.md` (ovaj fajl)
- [x] `docs/PLAY_LISTING.bs.md` (default jezik listinga — do sada nije postojao)
- [x] `PLAY_RELEASE.md`, `PLAY_LISTING.en.md`, `INCIDENT_RUNBOOK.md`, `KEYSTORE.md`, `docs/pilot/*`

### Faza B — prikazno ime (urađeno)

| Fajl | Bilo | Sada |
|---|---|---|
| `apps/mobile/app.json` | `name`/`displayName: "DigitalniAsistent"` | `"Naplatko"` (oba polja) |
| `android/app/src/main/res/values/strings.xml` | `app_name` = Digitalni Asistent | `Naplatko` |
| `src/screens/LoginScreen.tsx`, `LockScreen.tsx` | naslov ekrana | `Naplatko` |
| `src/screens/SettingsScreen.tsx` | `Digitalni Asistent · MVP 1.0.0` | `Naplatko · MVP 1.0.0` |
| `src/storage/biometricSession.ts` | `subtitle` | `Naplatko` |
| `src/config.ts`, `src/app-config.json` | `https://digitalni-asistent.ba` | `https://naplatko.ba` |
| `apps/mobile/package.json` | `description` | `Naplatko — React Native (bare) Android aplikacija` |

### Faza C — applicationId (urađeno; nepovratno poslije prve objave)

| Fajl | Bilo | Sada |
|---|---|---|
| `android/app/build.gradle` | `com.digitalniasistent` | `ba.naplatko.app` (namespace + applicationId) |
| `android/app/src/main/java/ba/naplatko/app/*.kt` | `package com.digitalniasistent` | `package ba.naplatko.app` (folder preimenovan) |
| `MainActivity.kt` | `"DigitalniAsistent"` | `"Naplatko"` — usklađeno sa `app.json` `name` (`index.js` registruje po tom imenu) |
| `android/settings.gradle` | `rootProject.name = 'DigitalniAsistent'` | `'Naplatko'` |

**Ne mijenja se:** npm imena `@digitalni-asistent/*` i ime repoa — interna su, korisnik ih ne vidi,
a rename bi bio čist šum u diffu.

### Faza D — web i API (urađeno)

| Mjesto | Šta je promijenjeno |
|---|---|
| web: `app/login`, `forgot-password`, `reset-password`, `(app)/layout`, `(legal)/layout`, `components/legal-document` | brend u zaglavljima → Naplatko |
| web: `app/(legal)/terms`, `app/(legal)/privacy`, `lib/legal.ts` | naslovi, meta opisi i tekst politike/uslova → Naplatko |
| API: `main.ts` | Swagger naslov → „Naplatko API“ |
| API: `auth.service.ts` | OTP SMS, subject i tijelo e-maila za reset → Naplatko |
| API: `invoices.service.ts` | potpis u e-mailu i tekst SMS-a uz fakturu → Naplatko |
| API: `invoice-pdf.service.ts` | PDF `Creator` metadata → Naplatko |
| API: `config/env.ts` | default `MAIL_FROM` → `Naplatko <no-reply@naplatko.ba>` |

**Ostaje za kasnije (namjerno):** demo nalog `demo@digitalni-asistent.ba` (seed, e2e i test fixture) —
mijenja se zajedno sa seed podacima i zahtijeva reseed baze; nije korisnički brend.

**Provjere (30. 11. 2026.):** mobile `typecheck` ✅, `lint` ✅, `jest` 101/101 ✅ · web `typecheck` ✅,
`vitest` 27/27 ✅ · API `typecheck` ✅, unit specovi ✅ (68 testova); 19 e2e fajlova padaju jer
**Docker/Postgres/Redis nije pokrenut** na mašini — to je stanje okruženja, ne rename-a (e2e se
pokreću u CI-u). Android build nije pokrenut lokalno (nema JDK 17) — provjerava ga CI `android` job.

## 7. Checklist prije prvog AAB-a (T13-2)

- [ ] `naplatko.ba` + `naplatko.com` registrovani, DNS podešen
- [ ] `@naplatko` handle na Instagramu/Facebooku
- [ ] ikona 512×512, feature graphic 1024×500, 4–8 screenshotova (bez placeholdera)
- [x] aplikacija prikazuje „Naplatko“ (Faza B)
- [x] applicationId zaključan na `ba.naplatko.app` (Faza C) — poslije objave se ne mijenja
- [ ] listing bs/en unijet u Play Console
- [ ] pravne stranice žive na `naplatko.ba/privacy` i `naplatko.ba/terms`
