# Play listing — bosanski (default jezik)

> Verzija 1.0 · 30. 11. 2026. · Prati: `PLAY_RELEASE.md` §3–§5, [`BRAND.md`](BRAND.md).
> Default listing language is Bosnian; English variant: [`PLAY_LISTING.en.md`](PLAY_LISTING.en.md).
> Before publishing: replace `<...>` and confirm every claim is true for the current build
> (mock fiscalization, PRAČUN, no card payments).

## Naziv aplikacije (≤ 30)

Naplatko — fakture i naplata

## Kratki opis (≤ 80)

Fakture, predračuni i naplata za majstore i male firme — brzo, i bez interneta.

## Puni opis (≤ 4000)

> **Izdaj. Naplati. Kvit.**
>
> Naplatko je aplikacija za fakturisanje i naplatu napravljena za majstore, zanatlije i male firme
> u Bosni i Hercegovini.
>
> **Faktura za manje od 30 sekundi.** Izaberi kupca, dodaj stavke, količinu, cijenu, PDV i popust —
> sve se računa samo.
>
> **Predračun (PRAČUN) i faktura.** Napravi predračun i pretvori ga u fakturu jednim dodirom.
>
> **Naplata i dugovanja.** Upiši uplatu u cjelosti ili djelimično i vidi ko ti duguje i koliko, sa
> pregledom po rokovima dospijeća.
>
> **Podsjetnici.** Pošalji SMS podsjetnik za račun koji dospijeva; kupac može odjaviti primanje u
> svakom trenutku.
>
> **Izvještaji.** Potraživanja po roku dospijeća i mjesečni izvještaj za tvoju evidenciju.
>
> **Radi i bez interneta.** Napravi fakturu bez veze; nacrti se sinhronizuju kad se vratiš na mrežu.
>
> **Tvoji podaci.** Izvoz podataka i brisanje naloga dostupni su u aplikaciji i na webu; fiskalni
> dokumenti se čuvaju kako zakon nalaže.
>
> **Važno:** tokom pilota fiskalizacija radi u **testnom (mock) režimu** — dokumenti se izdaju kao
> **PRAČUN / predračun** i **nisu fiskalni računi**. Prava fiskalizacija (ESIR) se uključuje nakon
> certifikacije kod operatera.
>
> Aplikacija je namijenjena poslovnim korisnicima (18+).

## Kategorija i kontakt

- **Kategorija:** Business
- **Kontakt e-mail:** `podrska@naplatko.ba`
- **Web:** `https://naplatko.ba`
- **Politika privatnosti:** `https://naplatko.ba/privacy`
- **Uslovi korištenja:** `https://naplatko.ba/terms`

## Grafika

| Element | Zahtjev | Status |
|---|---|---|
| Ikona aplikacije | 512×512, 32-bit PNG | placeholder u `apps/mobile/assets/branding/` |
| Feature graphic | 1024×500, 24-bit PNG/JPEG | placeholder |
| Screenshotovi telefona | 4–8, 320–3840 px, ≤ 2:1 | 5 u `apps/mobile/assets/screenshots/` |
| Screenshotovi tableta | opciono | — |

Pokreni `pnpm check:play` prije uploada — pada na pogrešne dimenzije, ratio > 2:1 ili providnost u
screenshotovima/feature graphicu.

## Data Safety (sažetak)

| Kategorija | Prikuplja se | Dijeli se | Svrha |
|---|---|---|---|
| Lični podaci — ime, e-mail, telefon, adresa | da | ne | nalog, fakture, komunikacija |
| Finansijski podaci — fakture, uplate | da | ne | funkcionalnost; čuvanje po zakonu |
| Podaci o uređaju — push token, model/verzija | da | ne | notifikacije, dijagnostika |
| Dijagnostika — crash logovi | da (Sentry, kad se uključi) | ne | stabilnost; bez PII u tagovima |
| Lokacija | ne | — | — |
| Kontakti | ne | — | brojevi se unose ručno |
| Fotografije/kamera | ne | — | — |

- Podaci šifrovani u prijenosu: **da** (TLS).
- Brisanje podataka: dostupno u aplikaciji/webu; lični podaci se anonimizuju, fiskalni dokumenti se
  čuvaju kako zakon nalaže.
- Nema oglasa, nema praćenja.

## Content rating (odgovori)

- Poslovna aplikacija; nema javnog sadržaja korisnika; nema kockanja, alkohola, nasilja ni seksualnog sadržaja.
- Ciljna publika: 18+ (poslovni korisnici).
- Obavezni linkovi: politika privatnosti i uslovi moraju biti živi prije recenzije.

## Šta je novo (prvo izdanje)

> Prvo pilot izdanje: fakture i predračuni, obračun PDV-a, PDF sa QR kodom, uplate, podsjetnici,
> izvještaji, offline nacrti, biometrijsko otključavanje (zavisi od uređaja), podešavanja naloga.

## Checklist prije uploada (bosanski listing)

- [ ] Zamijeniti `<...>` i potvrditi da su sve tvrdnje tačne za trenutni build
- [ ] Potvrditi da ikona/feature graphic nijesu placeholderi
- [ ] Potvrditi da screenshotovi prikazuju trenutni build i bez stvarnih podataka kupaca
- [ ] Zadržati napomenu o mock fiskalizaciji — to je pravni/trust zahtjev, ne marketing
- [ ] Ponovo pokrenuti `pnpm check:play`
