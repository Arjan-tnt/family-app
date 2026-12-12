# Leerspel

Webspel om schoolvakken te oefenen, voor laptop, iPad en iPhone (gewoon in de browser).
Eerste vak: Frans (woordjes, Nederlands → Frans en terug).

## Hoe het werkt

- Kies een vak, een woordenlijst, de richting en of je antwoordt met spreken of typen.
- Het spel leest het woord voor. Je zegt (of typt) het antwoord. Daarna zegt het spel het juiste antwoord in het Frans.
- Na 20 minuten spelen volgt 5 minuten pauze; het spel is dan geblokkeerd (ook na herladen).
- Tijd telt alleen als het spel open is en er de laatste minuut iets gebeurde.
- Op de startpagina staat een trendlijn met minuten per dag (laatste 14 dagen) en het dagdoel van 20 minuten.
- Woorden die je fout hebt komen vaker terug.

Spreken werkt in Safari (iPhone/iPad/Mac) en Chrome. In Firefox kan alleen typen.
De site moet via https draaien voor de microfoon.

## Supabase

- Gekoppeld aan het Supabase-project van de gezinsapp (gegevens in `js/config.js`).
  Leeg laten = oefenmodus, tijd wordt dan alleen op het apparaat bewaard.
- Speeltijd staat in de tabel `study_time` (migratie `supabase/migrations/0003_study_time.sql`).
- Een kind maakt een account op het inlogscherm (of gebruikt het account van de gezinsapp)
  en bevestigt het via de mail. Ouders in hetzelfde gezin mogen de speeltijd lezen.
- De Supabase-bibliotheek staat in `js/lib/`, de site heeft dus geen CDN nodig.

## Lokaal draaien

```bash
cd leerspel && python3 -m http.server 8000
```

Open http://localhost:8000.

## Online

Live op https://1b4huiswerkapp.netlify.app (Netlify, gratis). Nieuwe versie uploaden:

```bash
cd leerspel && zip -qr /tmp/site.zip . -x README.md
curl -X POST -H "Authorization: Bearer <netlify-token>" -H "Content-Type: application/zip" \
  --data-binary @/tmp/site.zip https://api.netlify.com/api/v1/sites/1b4huiswerkapp.netlify.app/deploys
```

## Woorden of vakken toevoegen

- Nieuwe woordenlijst Frans: voeg in `js/vakken/frans.js` een blok toe aan `lijsten`.
- Nieuw vak: kopieer `frans.js`, pas `id`, `naam`, `talen` en de lijsten aan,
  en zet het in `js/vakken/index.js`.
