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

## Instellen

1. Voer de migratie uit in Supabase (zelfde project als de gezinsapp):
   `supabase/migrations/0003_study_time.sql` (via `npx supabase db push` of de SQL-editor).
2. Vul in `js/config.js` de `SUPABASE_URL` en `SUPABASE_ANON_KEY` in.
   Leeg laten = oefenmodus, tijd wordt dan alleen op het apparaat bewaard.
3. Kinderen loggen in met hun account van de gezinsapp. Ouders in hetzelfde gezin mogen
   de speeltijd lezen (RLS-policy), handig voor een latere ouderweergave.

## Lokaal draaien

```bash
cd leerspel && python3 -m http.server 8000
```

Open http://localhost:8000. Hosten kan op elke statische host (GitHub Pages, Netlify, Vercel).

## Woorden of vakken toevoegen

- Nieuwe woordenlijst Frans: voeg in `js/vakken/frans.js` een blok toe aan `lijsten`.
- Nieuw vak: kopieer `frans.js`, pas `id`, `naam`, `talen` en de lijsten aan,
  en zet het in `js/vakken/index.js`.
