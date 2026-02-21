# iksta

## Projectoverzicht

Persoonlijke webapp **iksta** — documentatie van de restauratie van een Opel Kadett B (1973) en overige persoonlijke content. Vervangt een Instagram-account. De site heeft een Instagram-achtige look (grid-feed + postdetail met carousel), werkt op zowel desktop als mobiel, en heeft een eenvoudig admin-panel voor het beheren van content.

Er is één beheerder. Bezoekers kunnen content bekijken en per categorie filteren. In een latere fase kunnen bezoekers ook reacties plaatsen via e-mailverificatie, zonder user-accounts.

> **CLAUDE.md onderhoud:** Wanneer het plan, concept of de architectuur van iksta wijzigt, wordt dit bestand direct bijgewerkt. Dit is een harde afspraak, niet een aanbeveling.

---

## Tech stack

| Laag           | Technologie                              |
|----------------|------------------------------------------|
| Frontend       | React (Vite), React Router, CSS Modules  |
| Backend        | Node.js, Express                         |
| Database       | MySQL 8                                  |
| Auth (admin)   | JWT (HS256), wachtwoord via `.env`       |
| Media-opslag   | Lokaal op de server (`server/uploads/`)  |
| Versiebeheer   | Git (monorepo)                           |

---

## Directory-structuur

```
iksta/
├── client/                  # React-frontend (Vite)
│   ├── public/
│   └── src/
│       ├── components/      # Gedeelde UI-componenten (Carousel, Grid, PostCard, ...)
│       ├── pages/           # Feed, PostDetail, AdminLogin, AdminDashboard, ...
│       ├── api/             # fetch-wrappers naar Express-API
│       └── main.jsx
├── server/                  # Express-backend
│   ├── routes/              # posts.js, media.js, auth.js, categories.js, (comments.js)
│   ├── middleware/          # requireAuth.js, upload.js (multer)
│   ├── db/                  # connection.js, migrations/
│   ├── scripts/             # import-instagram.js (zie §Import-script)
│   └── uploads/             # Lokaal opgeslagen media — staat in .gitignore
├── imports/                 # Instagram-exportbestanden (tijdelijk) — staat in .gitignore
├── .env                     # Lokale omgevingsvariabelen — staat in .gitignore
├── .env.example             # Sjabloon zonder waarden — wél in Git
├── .gitignore
└── CLAUDE.md
```

---

## Categorieën

| Slug | Naam | Beschrijving |
|------|------|----|
| `kadett` | Opel Kadett B | Alles over de restauratie: carrosserie, lassen, schilderen, remmen, ophanging, motor |
| `klimmen` | Klimmen & boulderen | Fontainebleau-boulderen, deep water solo (Mallorca), toprope klimmen |
| `maker` | Maker & creatieve tech | Interactieve installaties, Raspberry Pi, Node.js, creative coding, expo-projecten |
| `overig` | Overig | Familie, BBQ, fietsen, persoonlijke posts |

Categorieën worden opgeslagen in de `categories`-tabel en zijn beheersbaar via het admin-panel. Posts kunnen aan één categorie worden gekoppeld (`category_id`, nullable).

---

## Database-schema (MySQL 8)

### categories
```sql
id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
slug       VARCHAR(50)  NOT NULL UNIQUE,
name       VARCHAR(100) NOT NULL,
sort_order TINYINT UNSIGNED NOT NULL DEFAULT 0
```

### posts
```sql
id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
category_id   INT UNSIGNED DEFAULT NULL,  -- FK → categories.id, ON DELETE SET NULL
caption       TEXT NOT NULL,
is_published  TINYINT(1) NOT NULL DEFAULT 1,
created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
```

### media
```sql
id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
post_id         INT UNSIGNED NOT NULL,  -- FK → posts.id, ON DELETE CASCADE
type            ENUM('photo', 'video') NOT NULL,
filename        VARCHAR(255) NOT NULL,
poster_filename VARCHAR(255) DEFAULT NULL,  -- thumbnailframe voor video (ffmpeg)
sort_order      TINYINT UNSIGNED NOT NULL DEFAULT 0,
created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
```

### commenters *(toekomstige fase)*
```sql
id                      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
handle                  VARCHAR(50)  NOT NULL UNIQUE,           -- gekozen nickname
email_hash              CHAR(64)     NOT NULL UNIQUE,           -- SHA-256(trim+lowercase e-mail)
commenter_token         CHAR(64)     DEFAULT NULL,              -- gehasht token → localStorage
commenter_token_expires DATETIME     DEFAULT NULL               -- vervalt na 1 jaar
```

### comments *(toekomstige fase)*
```sql
id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
post_id      INT UNSIGNED NOT NULL,  -- FK → posts.id, ON DELETE CASCADE
commenter_id INT UNSIGNED NOT NULL,  -- FK → commenters.id, ON DELETE CASCADE
body         TEXT NOT NULL,
is_verified  TINYINT(1) NOT NULL DEFAULT 0,
verify_token CHAR(64) DEFAULT NULL,  -- eenmalige verificatielink; NULL na gebruik
created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
```

---

## Privacy

- E-mailadressen worden **nooit in leesbare vorm opgeslagen** in de database
- Bij indiening van een reactie stuurt de server direct de verificatiemail; daarna wordt alleen een `SHA-256`-hash van het genormaliseerde e-mailadres (`trim().toLowerCase()`) opgeslagen
- De plaintext wordt nergens gelogd of gecached
- Voor re-verificatie voert de gebruiker opnieuw hun e-mailadres in; de server hasht dit ter plekke en zoekt op in de DB

---

## API-routes

| Methode | Pad                          | Beschrijving                                      | Auth |
|---------|------------------------------|---------------------------------------------------|------|
| GET     | /api/categories              | Alle categorieën                                  | Nee  |
| GET     | /api/posts                   | Gepubliceerde posts (optioneel: `?category=slug`) | Nee  |
| GET     | /api/posts/:id               | Één post met media + goedgekeurde comments        | Nee  |
| POST    | /api/auth/login              | Admin-login → JWT                                 | Nee  |
| POST    | /api/comments                | Nieuwe reactie indienen                           | Nee  |
| GET     | /api/comments/verify/:token  | E-mailverificatielink afhandelen                  | Nee  |
| POST    | /api/comments/reverify       | Re-verificatie aanvragen (handle + email)         | Nee  |
| POST    | /api/admin/posts             | Post aanmaken                                     | Ja   |
| PUT     | /api/admin/posts/:id         | Post bijwerken                                    | Ja   |
| DELETE  | /api/admin/posts/:id         | Post verwijderen                                  | Ja   |
| POST    | /api/admin/media             | Media uploaden (multer)                           | Ja   |
| DELETE  | /api/admin/media/:id         | Media verwijderen                                 | Ja   |
| PATCH   | /api/admin/media/:id/order   | Volgorde aanpassen                                | Ja   |
| GET     | /api/admin/categories        | Categorieën (admin)                               | Ja   |
| POST    | /api/admin/categories        | Categorie aanmaken                                | Ja   |
| PUT     | /api/admin/categories/:id    | Categorie bijwerken                               | Ja   |

---

## Omgevingsvariabelen

Zie `.env.example` voor alle verwachte variabelen. Kopieer naar `.env` en vul in.

```
DB_HOST=localhost
DB_PORT=3306
DB_NAME=iksta
DB_USER=
DB_PASSWORD=
JWT_SECRET=
ADMIN_PASSWORD=
UPLOAD_DIR=./uploads
PORT=3001
```

---

## Sleutelcommando's

```bash
# Installatie
cd server && npm install
cd client && npm install

# Development
cd server && npm run dev     # Express op :3001
cd client && npm run dev     # Vite dev-server op :5173

# Database migraties
cd server && npm run migrate  # Voert SQL-scripts uit in db/migrations/

# Import vanuit Instagram-export
cd server && node scripts/import-instagram.js

# Productie build (frontend)
cd client && npm run build   # Output naar client/dist
```

---

## Media en carousel

- Een post bevat **1 of meer** media-items (foto's en/of video's), opgeslagen in de `media`-tabel met `sort_order`
- In de **postdetailweergave** verschijnt een carousel bij meerdere media-items:
  - Swipeable op mobiel, pijltjes op desktop
  - Paginaindicator (stippen) onderaan
- In het **feed-grid** wordt altijd alleen het **eerste media-item** getoond:
  - Foto → de afbeelding zelf
  - Video → een posterframe (server-side gegenereerd via ffmpeg, opgeslagen als `poster_filename`)
- Een grid-item met meerdere media krijgt een carrousel-icoon (rechtsboven, zoals Instagram)

---

## Reacties — verificatiemodel *(toekomstige fase)*

Bezoekers kunnen reageren zonder account. Drie stromen:

### Stroom 1 — Eerste reactie
1. Formulier: **handle** (nickname), **e-mailadres**, **reactietekst**
2. Server hasht e-mail → controleert of e-mail al bekend is
   - Al bekend → verwijst naar re-verificatiestroom
   - Nieuw → stuur verificatiemail (plain e-mail niet opgeslagen), maak `commenter` + `comment` aan
3. Klik op verificatielink → reactie gepubliceerd, nieuw `commenter_token` (1 jaar) opgeslagen in localStorage

### Stroom 2 — Terugkerende gebruiker, zelfde browser
1. Formulier: alleen **reactietekst** (handle ingevuld vanuit localStorage)
2. `commenter_token` meegestuurd in header → directe publicatie, geen e-mail

### Stroom 3 — Verlopen token of ander apparaat
- **Verlopen token:** server geeft 401 terug → UI: "Je sessie is verlopen, we sturen je een nieuwe verificatiemail" → bevestig met e-mailadres
- **Ander apparaat:** "Al eerder gereageerd?" → formulier: handle + e-mailadres → server verifieert combinatie → stuurt verificatiemail → nieuw token na klik

---

## Import-script

- Pad: `server/scripts/import-instagram.js`
- Doel: Instagram-exportdata (JSON + mediabestanden) omzetten naar posts en media in MySQL
- Vereiste: exportbestanden staan in `imports/` (staat in `.gitignore`)
- Uitvoeren: `node server/scripts/import-instagram.js`
- Leest Instagram JSON, maakt posts aan (incl. `category_id`), kopieert media naar `server/uploads/`

---

## Codeconventies

- **Taal**: Nederlandse comments waar zinvol, Engelse variabele- en functienamen
- **Modules**: ES modules (`import`/`export`) in zowel client als server
- **Async**: altijd `async`/`await`, geen callbacks
- **TypeScript**: niet in eerste fase
- **Git**: `server/uploads/`, `imports/` en `.env` worden nooit gecommit
