# CLAUDE.md — App di prestito libri a Torino (MVP)

> Istruzioni per Claude Code. Leggi tutto prima di scrivere codice.
> Il design document completo è su claude.ai (Design Document — App di prestito libri a Torino). In caso di dubbio vale questo file.

## Il progetto in breve

PWA in cui i lettori di Torino catalogano i propri libri, decidono chi li vede e li prestano **gratis** ad altri utenti, con stati di lettura e recensioni.
Progetto scolastico. **Scadenza MVP: 8 dicembre 2026.** Deve funzionare per un gruppo pilota di 10-20 persone vere.
Budget zero: solo piani gratuiti (Vercel Hobby, Supabase Free, GitHub).

- Nome dell'app: **Taurus Volat**. Usa sempre la costante `APP_NAME` in `src/lib/config.ts`. Non scrivere il nome a mano altrove.
- Lingua dell'interfaccia: **italiano**. Codice, nomi di variabili, tabelle e commit: **inglese**.
- Tono dei testi: caldo, semplice, un po' letterario, mai pesante.

## Stack (non cambiarlo senza chiedere)

| Livello | Scelta |
|---|---|
| Framework | Next.js 16 (ultima stabile), App Router, TypeScript `strict`. **Cache Components disattivati** (rendering dinamico classico) |
| UI | Tailwind CSS + shadcn/ui, icone `lucide-react` |
| Backend | Supabase: Postgres + Auth + Storage |
| Sessione | `@supabase/ssr` (cookie), client separati per browser e server |
| Form | `react-hook-form` + `zod` (stessi schemi su client e server) |
| Tema | `next-themes` (chiaro, scuro, sistema) |
| PWA | `src/app/manifest.ts` + service worker minimo; niente push |
| Test | Vitest (unità), Playwright (flusso principale) |
| Package manager | pnpm |

Non aggiungere altre dipendenze pesanti (state manager, ORM, librerie di animazione) senza chiedere.

## Comandi

```bash
pnpm dev            # sviluppo locale
pnpm build          # build di produzione (deve passare prima di ogni push)
pnpm lint           # ESLint
pnpm typecheck      # tsc --noEmit
pnpm test           # Vitest
pnpm test:e2e       # Playwright
pnpm db:types       # supabase gen types typescript --linked > src/lib/database.types.ts
pnpm seed:demo      # dati di esempio per la demo (scripts/seed-demo.ts)
pnpm isbn:coverage  # misura la copertura della cascata su tests/fixtures/isbn-italiani.json
```

Migrazioni: cartella `supabase/migrations/`, un file SQL per modifica, con timestamp nel nome. Mai modificare una migrazione già applicata: creane una nuova.

## Variabili d'ambiente

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      # SOLO server (eliminazione account). Mai in codice client, mai con prefisso NEXT_PUBLIC_
GOOGLE_BOOKS_API_KEY=           # facoltativa
NEXT_PUBLIC_SITE_URL=           # URL Vercel
ENABLE_OPAC_SBN=false           # true solo se la prova del 3 dicembre va bene
CRON_SECRET=                    # protegge /api/health (Vercel lo invia come header Authorization: Bearer)
```

Le credenziali SMTP (Gmail dedicata + password per le app) **non** stanno nel repo: si inseriscono solo nella dashboard Supabase (Auth → SMTP).

`.env.local` è in `.gitignore`. Fornisci un `.env.example` senza valori.

## Struttura delle cartelle

```
src/
  app/
    (public)/            # /, /accedi, /registrati, /verifica, /regolamento, /privacy
    (app)/               # pagine protette, con bottom nav
      esplora/
      opere/[id]/
      libri/  libri/nuovo/  libri/[id]/
      prestiti/  prestiti/[id]/
      profilo/[nickname]/
      impostazioni/
      admin/
    api/isbn/[isbn]/route.ts
    api/health/route.ts  # ping giornaliero contro la pausa di Supabase
    manifest.ts
  components/            # ui/ (shadcn), book/, loan/, layout/
  lib/
    supabase/            # client.ts, server.ts, proxy.ts
    isbn/                # normalize.ts, providers/{openlibrary,opacsbn,googlebooks}.ts, cascade.ts
    validation/          # schemi zod
    config.ts            # APP_NAME, QUARTIERI, PUNTI_SCAMBIO, LOAN_DAYS = 30
  proxy.ts               # protegge (app)/* (in Next.js 16 `middleware.ts` si chiama `proxy.ts`)
supabase/migrations/
scripts/                 # seed-demo.ts, confirm-user.ts, isbn-coverage.ts
tests/                   # unit/, e2e/, fixtures/isbn-italiani.json
vercel.json              # Cron Job giornaliero
```

## Ambito dell'MVP

**Dentro:**
1. Registrazione email + password, verifica con **codice di 6 cifre** inviato per email, controllo età ≥ 14 con data di nascita (mai salvata).
   **Password dimenticata** con lo stesso meccanismo: codice di 6 cifre via email (`resetPasswordForEmail` + `verifyOtp({ type: 'recovery' })`), poi nuova password. Pagina `/password-dimenticata`.
2. Profilo: nickname unico, quartiere (elenco chiuso), foto facoltativa, visibilità predefinita.
3. Catalogo: ISBN digitato con cascata Open Library → OPAC SBN → Google Books; inserimento manuale.
4. Per ogni copia: visibilità e scopo (`catalog` = solo elenco, `lend` = prestabile).
5. Prestiti con macchina a stati (sotto), scadenza 30 giorni, badge "in ritardo" calcolato.
6. Stati di lettura esclusivi: Da leggere, In corso, In pausa, Letto, Abbandonato.
7. Recensioni: 1-5 stelle a passi di 0,5, testo facoltativo, spoiler nascosto di default.
8. PWA installabile, tema chiaro e scuro, mobile first.
9. Pagine: Regolamento, Privacy, Impostazioni con eliminazione account, Admin con soli conteggi.

**Fuori (NON implementare, anche se sembra facile):** scansione con fotocamera, lista d'attesa, rinnovi, email automatiche di promemoria, notifiche push, segnalazioni e moderazione, mi piace e commenti, follow, amicizie, gruppi, chat, feed, mappa, statistiche di lettura, contatore impatto, pagamenti di qualsiasi tipo.
Se una funzione fuori ambito serve a qualcosa, lascia un `// TODO(fase-2): ...` e vai avanti.

### Semplificazioni decise
- **Esplora:** solo ricerca testuale per titolo/autore sulle copie pubbliche. Filtro per quartiere e ordinamento: `TODO(fase-2)`.
- **Stati di lettura privati:** li vede solo il proprietario (vedi RLS).
- **Visibilità:** il DB ha `private | followers | group | public`, ma l'interfaccia MVP mostra solo **Solo io** (`private`) e **Tutti** (`public`). "Tutti" = utenti autenticati e verificati, mai anonimi.
- **Accordo sul luogo:** niente chat. Chi chiede sceglie un punto pubblico da `PUNTI_SCAMBIO` (o "altro" con testo breve) e scrive un messaggio; il proprietario risponde con `response_message`.

## Modello dati

```sql
-- enum
create type visibility as enum ('private','followers','group','public');
create type copy_purpose as enum ('catalog','lend');
create type copy_availability as enum ('available','on_loan');
create type reading_state as enum ('to_read','reading','paused','read','abandoned');
create type loan_status as enum ('requested','accepted','rejected','cancelled','active','return_reported','returned');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  nickname text unique not null check (char_length(nickname) between 3 and 24),
  quartiere text not null,
  avatar_url text,
  default_visibility visibility not null default 'private',
  role text not null default 'user' check (role in ('user','admin')),
  age_confirmed_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table works (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  authors text[] not null default '{}',
  cover_url text,
  first_year int,
  language text,
  created_by uuid references profiles on delete set null,
  created_at timestamptz not null default now()
);

create table copies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete cascade,
  work_id uuid not null references works on delete restrict,
  isbn text,
  publisher text,
  edition_year int,
  cover_url text,
  tags text[] not null default '{}',
  shelf_location text,
  notes text,
  visibility visibility not null default 'private',
  purpose copy_purpose not null default 'catalog',
  availability copy_availability not null default 'available',
  created_at timestamptz not null default now()
);

create table isbn_cache (
  isbn text primary key,          -- sempre ISBN-13
  source text not null,           -- 'openlibrary' | 'opacsbn' | 'googlebooks' | 'community' | 'none'
  payload jsonb,
  fetched_at timestamptz not null default now()
);

create table reading_status (
  user_id uuid references profiles on delete cascade,
  work_id uuid references works on delete cascade,
  status reading_state not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, work_id)
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  work_id uuid not null references works on delete cascade,
  rating numeric(2,1) not null check (rating between 1 and 5 and rating * 2 = floor(rating * 2)),
  body text check (char_length(body) <= 4000),
  has_spoiler boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, work_id)
);

create table loans (
  id uuid primary key default gen_random_uuid(),
  copy_id uuid not null references copies on delete cascade,
  owner_id uuid not null references profiles on delete cascade,
  borrower_id uuid not null references profiles on delete cascade,
  status loan_status not null default 'requested',
  proposed_place text,
  request_message text check (char_length(request_message) <= 500),
  response_message text check (char_length(response_message) <= 500),
  requested_at timestamptz not null default now(),
  accepted_at timestamptz,
  handed_over_at timestamptz,
  due_at timestamptz,
  return_reported_at timestamptz,
  returned_at timestamptz,
  closed_at timestamptz,
  check (owner_id <> borrower_id)
);
create unique index one_open_loan_per_copy on loans (copy_id)
  where status in ('requested','accepted','active','return_reported');
```

Nota: l'indice unico consente **una sola richiesta aperta per copia**. È una scelta voluta per l'MVP (niente lista d'attesa): se un libro ha già una richiesta aperta, il pulsante "Chiedi in prestito" è disabilitato con il messaggio "Già richiesto".

Profilo creato da un trigger `on auth.users insert` che legge `raw_user_meta_data` (`nickname`, `quartiere`) e imposta `age_confirmed_at = now()`. La data di nascita **non** va mai salvata: si controlla nella Server Action di registrazione prima di chiamare `supabase.auth.signUp`.

## Verifica email con codice di 6 cifre

- Template "Confirm signup" in Supabase (Auth → Email Templates) in italiano, con il codice `{{ .Token }}` ben visibile e **nessun link** obbligatorio. Oggetto: "Il tuo codice per {APP_NAME}". Testo breve, nessun allegato. Salva una copia del template in `supabase/templates/confirm-signup.html`.
- Pagina `/verifica`: campo per 6 cifre (`inputMode="numeric"`, `autoComplete="one-time-code"`), verifica con `supabase.auth.verifyOtp({ email, token, type: 'signup' })`.
- Pulsante "Invia di nuovo il codice" con `supabase.auth.resend({ type: 'signup', email })`, disabilitato per 60 secondi con conto alla rovescia.
- Testo fisso sotto il campo: "Non trovi l'email? Controlla anche nella cartella spam."
- Motivo: da telefono il codice è più comodo del link, e alcuni filtri email (anche scolastici) aprono i link in automatico invalidandoli.

## Controllo giornaliero contro la pausa di Supabase

- `src/app/api/health/route.ts`: verifica l'header `Authorization: Bearer ${CRON_SECRET}`, esegue una query leggera (es. `select id from works limit 1`) e risponde `{ ok: true, at }`. Senza header valido → 401.
- `vercel.json`: `{ "crons": [{ "path": "/api/health", "schedule": "0 6 * * *" }] }` (una volta al giorno, compatibile con il piano Hobby).
- Piano B, solo se il Cron di Vercel non funziona: workflow GitHub Actions programmato che chiama lo stesso endpoint.

## Sicurezza (RLS) — regole non negoziabili

- RLS **attiva su tutte le tabelle**, nessuna eccezione. Ogni nuova tabella nasce con le sue policy nella stessa migrazione.
- `copies`: select se `owner_id = auth.uid()` OR `visibility = 'public'`; insert/update/delete solo se `owner_id = auth.uid()`. Il campo `availability` non si modifica dal client: lo cambiano solo le funzioni dei prestiti.
- `profiles`: select/update solo il proprio record. Per gli altri esiste la vista `public_profiles (id, nickname, quartiere, avatar_url)`. L'email non deve mai comparire in nessuna query verso altri utenti.
- `works`, `reviews`: select per `authenticated`; scrittura solo per l'autore (`created_by` / `user_id = auth.uid()`).
- `reading_status`: select **e** scrittura solo per il proprietario (`user_id = auth.uid()`). Gli stati di lettura non si mostrano mai ad altri utenti.
- `loans`: select solo se `auth.uid() in (owner_id, borrower_id)`. **Nessuna policy di insert/update diretta.** Tutto passa dalle funzioni RPC `security definer` qui sotto, che controllano attore e stato di partenza e fanno `set search_path = public`.
- `isbn_cache`: nessuna policy per `anon`/`authenticated`. Lettura e scrittura dei provider dal route handler; le righe `community` si scrivono solo tramite la funzione `security definer` `cache_community_isbn(isbn, payload)`, che valida l'ISBN e non sovrascrive righe di provider esterni già presenti.
- `admin_stats()`: `security definer`, verifica `role = 'admin'`, restituisce solo conteggi (libri totali, prestiti attivi, conclusi, utenti). L'admin **non** legge copie private.
- Nell'app la chiave `service_role` si usa in un solo punto: la Server Action di eliminazione account (`auth.admin.deleteUser`). Gli script in `scripts/` (`seed-demo`, `confirm-user`) la usano solo in locale, mai in produzione né nel bundle.

## Macchina a stati del prestito

| Funzione RPC | Chi | Da | A | Effetti |
|---|---|---|---|---|
| `request_loan(copy_id, place, message)` | lettore | — | `requested` | Solo se la copia è `public`, `lend`, `available` e non è sua |
| `accept_loan(loan_id, message)` | proprietario | `requested` | `accepted` | `accepted_at` |
| `reject_loan(loan_id, message)` | proprietario | `requested` | `rejected` | `closed_at` |
| `cancel_loan(loan_id)` | lettore (da requested/accepted) o proprietario (da accepted) | `requested`, `accepted` | `cancelled` | `closed_at` |
| `mark_handed_over(loan_id)` | proprietario | `accepted` | `active` | `handed_over_at`, `due_at = now() + 30 days`, copia → `on_loan` |
| `report_return(loan_id)` | lettore | `active` | `return_reported` | `return_reported_at` |
| `confirm_return(loan_id)` | proprietario | `active`, `return_reported` | `returned` | `returned_at`, `closed_at`, copia → `available` |

- "In ritardo" **non è uno stato**: è calcolato (`status = 'active' and now() > due_at`). Mostralo come badge e banner nella pagina Prestiti.
- Ogni transizione non ammessa solleva un'eccezione con messaggio chiaro, mostrato in italiano nell'interfaccia.
- Scrivi test per ogni transizione valida e per almeno una non valida per funzione.

## Cascata ISBN (`/api/isbn/[isbn]`)

1. `normalize.ts`: rimuove trattini e spazi, valida la cifra di controllo (ISBN-10 e ISBN-13), converte in ISBN-13. ISBN non valido → 400.
2. Cerca in `isbn_cache` (risultati validi per 30 giorni; i `none` per 1 giorno).
3. Prova i provider in ordine, timeout **4 s** ciascuno con `AbortController`, fermandoti al primo risultato con almeno il titolo:
   - Open Library (`https://openlibrary.org/api/books?bibkeys=ISBN:{isbn}&format=json&jscmd=data`)
   - OPAC SBN — **da verificare** che esista un endpoint pubblico JSON stabile. Prova a tempo: **un'ora al massimo** il 3 dicembre. Se non c'è o è instabile, il provider ritorna `null` e resta spento (`ENABLE_OPAC_SBN=false`). Non insistere oltre l'ora.
   - Google Books (`https://www.googleapis.com/books/v1/volumes?q=isbn:{isbn}`, chiave facoltativa)
4. Ogni provider restituisce lo stesso tipo `BookLookup { title, authors[], publisher?, year?, coverUrl?, language?, source }`.
5. Nessun risultato → `{ found: false }` e l'interfaccia apre il form manuale con l'ISBN precompilato.
6. Le chiamate esterne avvengono **solo lato server**.
7. **Catalogo che cresce dalla community:** quando un utente salva un libro inserito a mano con un ISBN valido, scrivi in `isbn_cache` una riga `source = 'community'` con i suoi dati (sovrascrive un eventuale `none`). Il prossimo utente con lo stesso ISBN trova la scheda precompilata. Le righe `community` non scadono.
8. **Copertina mancante:** nel form della copia l'utente può caricare una foto della copertina. Bucket Storage `covers`, percorso `{user_id}/{copy_id}.jpg`, policy: scrittura solo nella propria cartella, lettura per `authenticated`. Ridimensiona lato client a max 800 px prima dell'upload.
9. **Misura della copertura:** `tests/fixtures/isbn-italiani.json` con 20 ISBN di libri italiani (l'autrice li fornisce; esempi: Pavese, Levi, titoli Einaudi). `pnpm isbn:coverage` stampa una tabella ISBN × provider (trovato sì/no) e la percentuale totale.

Collegamento all'opera: se esiste una `work` con una copia dello stesso ISBN, oppure stesso titolo + primo autore (confronto normalizzato: minuscole, senza accenti e punteggiatura), riusala; altrimenti creane una nuova.

## Dati di configurazione (`src/lib/config.ts`)

- `QUARTIERI`: elenco chiuso dei **quartieri storici** di Torino (deciso) + "Fuori Torino". Elenco provvisorio `TODO(contenuto)`.
- `PUNTI_SCAMBIO`: punti pubblici suggeriti (biblioteche civiche, caffè storici, librerie, portici). Valori segnaposto finché l'autrice non conferma l'elenco.
- `LOAN_DAYS = 30`, `MIN_AGE = 14`.

## Design

- **Fino al 4 dicembre** usa i componenti shadcn così come sono: prima le funzioni, la personalizzazione grafica (palette, font, stati vuoti) arriva il 5 dicembre.
- Mobile first (riferimento 375 px), aree toccabili ≥ 44 px, contrasto WCAG AA in entrambi i temi.
- Bottom nav a 5 voci: Esplora · I miei libri · Aggiungi (+) · Prestiti · Profilo.
- Palette "caffè storici" come variabili CSS in `globals.css` (token shadcn):

| Token | Chiaro | Scuro |
|---|---|---|
| background | `#F6EEDF` | `#1C1714` |
| card | `#FFFAF2` | `#2A221D` |
| foreground | `#3B2A22` | `#F1E6D6` |
| primary (bordeaux) | `#7A2E3A` | `#C9737F` |
| secondary (verde portici) | `#2F4F43` | `#7FA894` |
| accent (ottone) | `#B8893B` | `#D9B26A` |

- Font via `next/font`: **Fraunces** per i titoli (deciso) e Inter per l'interfaccia.
- Stati vuoti con una frase breve e calda (es. "Nessun libro ancora: lo scaffale aspetta"). Citazioni letterarie solo lì, in piccole dosi.
- Stelle con mezze stelle: componente accessibile (tastiera + `aria-label` tipo "3,5 stelle su 5").
- Spoiler: testo sfocato/nascosto con pulsante "Mostra spoiler".

## Privacy

- Si raccolgono solo: nickname, email, quartiere, foto facoltativa. Mai indirizzo, telefono, GPS.
- Ai profili altrui si mostrano solo nickname, quartiere, avatar, libri pubblici e recensioni.
- Eliminazione account: avviso se ci sono prestiti aperti (come proprietario o lettore), poi cancellazione con `auth.admin.deleteUser` (cascade su tutto).
- Regolamento: prestito gratuito senza cauzioni, scambi in luoghi pubblici, avvertimento → sospensione → ban con richiesta di revisione, riacquisto/rimborso per libri non restituiti come accordo tra persone (l'app non gestisce pagamenti), email di contatto dell'admin.

## Modo di lavorare

- Lavora per piccoli passi verticali (DB → server → UI) e fai funzionare ogni passo prima del successivo.
- Prima di ogni commit: `pnpm lint && pnpm typecheck && pnpm build` devono passare.
- Commit piccoli in inglese, formato Conventional Commits (`feat:`, `fix:`, `chore:`…).
- Si lavora sul ramo di lavoro della sessione; a ogni tappa una pull request verso `main`: Vercel crea l'anteprima, si prova sul telefono, poi merge.
- Dati letti nei Server Components; mutazioni con Server Actions o RPC Supabase. Niente fetch a Supabase in `useEffect` se si può evitare.
- Ogni form: validazione zod, stato di caricamento, messaggio d'errore in italiano, nessun errore tecnico grezzo mostrato all'utente.
- Dopo ogni modifica allo schema: nuova migrazione + `pnpm db:types`.
- Se una richiesta contraddice questo file o l'ambito MVP, fermati e chiedi.

## Piano di lavoro

| Giorno | Obiettivo | Fatto quando |
|---|---|---|
| Mar 1 dic | Fondamenta: repo, Next.js, Supabase, SMTP con Gmail dedicata, Vercel, `/api/health` + Cron, tema, layout | Deploy della pagina Benvenuto online; email di prova arrivata a 3 indirizzi diversi; invito al pilota mandato |
| Mer 2 dic | Registrazione, verifica, accesso, età, profilo, middleware | Un utente nuovo arriva in Esplora dal telefono |
| Gio 3 dic | `works`, `copies`, `isbn_cache`, cascata ISBN (prova OPAC SBN di un'ora al massimo), Aggiungi libro, I miei libri | Libro aggiunto via ISBN e a mano; `pnpm isbn:coverage` eseguito |
| Ven 4 dic | `loans` + RPC, Esplora, Scheda opera, Prestiti | Prestito completo tra due account |
| Sab 5 dic | Stati di lettura, recensioni, PWA, stati vuoti | App installata sulla Home |
| Dom 6 dic | Gruppo pilota, Regolamento, Privacy, eliminazione account | ≥ 10 utenti registrati |
| Lun 7 dic | Bug del pilota, Admin, test e2e, README, `pnpm seed:demo`, video di riserva della demo | Tutti i criteri di accettazione verdi |
| Mar 8 dic | Solo correzioni. Consegna e demo | — |

**Se si è in ritardo, taglia in quest'ordine:** pagina Admin → foto profilo → OPAC SBN → filtro per quartiere. Prestiti e verifica email non si tagliano.

## Criteri di accettazione (test Playwright dove possibile)

- [ ] Registrazione + verifica email + profilo completati da telefono.
- [ ] Libro aggiunto con ISBN italiano e uno senza ISBN.
- [ ] Prestito completo: richiesta → accettazione → consegna → reso segnalato → conferma.
- [ ] Una copia `private` non è mai visibile a un altro utente, neanche chiamando direttamente l'API Supabase con la sua sessione.
- [ ] Recensione con 3,5 stelle e spoiler nascosto.
- [ ] PWA installabile; tema chiaro e scuro corretti.

## Infrastruttura decisa

- **Due progetti Supabase Free:** `taurus-volat` (produzione/pilota) e `taurus-volat-test` (test di RLS, RPC e Playwright). I test non toccano mai il database del pilota.
- **Regione:** Central EU (Frankfurt).
- **Migrazioni:** applicate da Claude Code tramite la Management API di Supabase con un token personale salvato come segreto dell'ambiente cloud (mai nel repo né in chat).
- **SMTP:** Gmail dedicata all'app, configurata dall'autrice in Supabase → Auth → SMTP.
- **Contenuti** (regolamento, privacy, punti di scambio, ISBN di prova, testi email): segnaposto scritti da Claude marcati `TODO(contenuto)`, sostituiti dall'autrice quando pronti.

## Rischi e soluzioni decise

I limiti dei piani gratuiti (email orarie, giorni prima della pausa) vanno verificati sulle dashboard: non darli per scontati.

| Rischio | Soluzione | Piano B |
|---|---|---|
| Limiti del mittente email predefinito di Supabase | Gmail dedicata all'app (verifica in due passaggi + password per le app) come SMTP in Supabase → Auth → SMTP; alzare il limite in Auth → Rate limits; prova con 3 indirizzi il 1° dicembre | Brevo come SMTP gratuito con la stessa Gmail come mittente. Emergenza: `scripts/confirm-user.ts <email>` conferma l'utente con `supabase.auth.admin.updateUserById(id, { email_confirm: true })` (usa la service role, solo in locale) |
| OPAC SBN senza API stabile | Prova di un'ora al massimo, poi provider spento; catalogo `community` in `isbn_cache` | Copertura misurata con `pnpm isbn:coverage`; foto della copertina caricabile |
| Pausa del progetto Supabase Free | Cron giornaliero Vercel su `/api/health` | GitHub Actions programmato; verifica manuale il giorno prima della valutazione |
| Tempi stretti | Componenti shadcn senza personalizzazione grafica fino al 4 dicembre; contenuti (regolamento, privacy, quartieri, punti di scambio, testi email) scritti dall'autrice in parallelo: usa segnaposto chiaramente marcati `TODO(contenuto)` | Ordine di taglio del piano; `pnpm seed:demo` + video del flusso come riserva per la demo |
| Email nello spam | Codice di 6 cifre invece del link, oggetto chiaro in italiano, testo breve | Reinvio con attesa di 60 secondi e avviso "controlla anche lo spam" |

### Dati di esempio per la demo (`scripts/seed-demo.ts`)

Crea con la service role, **solo in locale o su richiesta esplicita**: 2 account già confermati (`lettrice.demo`, `prestatore.demo`), 5 libri pubblici prestabili con copertina, 1 prestito `active` con scadenza tra 3 giorni, 1 prestito `returned`, 2 recensioni (una con spoiler). Lo script è idempotente (rieseguibile senza duplicati).

### Altre note

- **Redirect delle email di auth:** imposta in Supabase l'URL del sito e aggiungi gli URL di anteprima Vercel alla lista dei redirect consentiti.
- La pausa del progetto Supabase Free non è un bug del codice: se l'app non risponde, controlla prima la dashboard.
