# M0 – Audit: Life Explorer → Wildlife America

Data: 2026-11-28 · Branch: `m0-audit` · Brief: `WILDLIFE_AMERICA_BRIEF.md` (v1.0)

> **Stare:** propunere. Nu s-a șters și nu s-a mutat nimic. Aștept confirmarea ta
> înainte de M1.

---

## 1. Rezumat pe scurt

- **Life Explorer funcționează acum „live”.** Fiecare căutare și fiecare pagină
  cere datele pe loc de la GBIF, iNaturalist, Wikidata și Wikipedia, direct din
  browser.
- **Wildlife America funcționează invers.** Scripturile adună datele o singură
  dată, le salvează ca fișiere JSON, iar site-ul citește doar aceste fișiere.
- **Ce păstrăm:** designul, logica bună de poze, descrieri și statut, setup-ul
  Netlify și testele.
- **Ce se schimbă:** codul care aduce date se mută din site în scripturi. Site-ul
  primește pagini reale (adrese proprii pentru stat, parc și specie) în locul
  unui singur ecran.
- **Toată America, nu doar Florida.** Totul se proiectează de la început pentru
  oricâte state. Florida e doar primul set de date. Nicio regulă din cod nu are
  „Florida” scris în ea; statul e un parametru.

Starea de pornire, verificată azi: 67/67 teste trec, build-ul reușește, iar
copia ta locală e identică cu `main` din GitHub.

---

## 2. Life Explorer: fișier cu fișier

| Fișier | Ce face acum | Decizie | Detalii |
|---|---|---|---|
| `src/main.jsx` (1105 linii) | Toată aplicația într-un fișier: căutare, profil, arbore, random | **Adaptăm** | Se împarte în pagini și componente. Păstrăm aspectul cardurilor: poza cu atribuire, cardul Wikipedia, clasificarea și insignele. |
| `src/styles.css` | Designul (culori, fonturi, carduri) | **Păstrăm** | Îl adaptăm la paginile noi (hartă, liste, filtre). |
| `src/photos.js` | Alege poza: Wikipedia/Commons, apoi iNaturalist | **Păstrăm, mutat în scripturi** | ⚠️ **De reparat:** acceptă și licențe NC/ND la iNaturalist. Brief-ul permite doar CC0 / CC BY / CC BY-SA. Commons e deja corect. |
| `src/wikipedia.js` | Găsește articolul Wikipedia corect prin Wikidata | **Păstrăm, mutat în scripturi** | Potrivirea e strictă (nu ghicește). Exact ce vrem. |
| `src/articleSections.js` | Extrage secțiuni din articol | **Păstrăm, mutat în scripturi** | Baza pentru panoul de descriere extins (M4). |
| `src/quickFacts.js` | Fapte din Wikidata (IUCN, hrană, habitat) | **Păstrăm, mutat în scripturi** | Se extinde cu dimensiuni etc. (M4). |
| `src/extinction.js` | Clasifică taxonii în vii, dispăruți sau necunoscuți | **Păstrăm, mutat în scripturi** | Servește ca filtru: speciile dispărute nu intră deloc în date. |
| `src/gbif.js` | Cereri GBIF cu cache în memorie | **Adaptăm** | Trece în scripturi, cu cache pe disc. Folosit pentru taxonomie și ca rezervă pentru observații. |
| `src/species.js` | Căutare live, copiii unui taxon, specie random | **Ștergem din site** | Căutarea devine locală (index din snapshot). Arborele se construiește din speciile din snapshot, deci conține automat doar grupele din scope. Butonul „Random” poate rămâne ca „specie aleatoare din Florida”, din date locale. |
| `src/speciesDetail.js` | Adună datele unui profil, live | **Adaptăm** | Aceeași logică, dar rulată de scripturi la generare, nu în browser. |
| `src/sources.js` | Lista surselor | **Adaptăm** | Se adaugă PAD-US, NPS, USFWS ECOS și GBIF occurrences. Devine pagina „Surse și atribuiri”. |
| `src/*.test.js` | 67 de teste | **Păstrăm** | Se mută împreună cu modulele. Testele pentru căutarea live se șterg odată cu ea. |
| `scripts/coverage.js` | Raport de acoperire (poze, descrieri) pe eșantioane | **Adaptăm** | Devine raportul de calitate din M3: specii fără poză sau descriere. Are deja un „fetch politicos” (limită de viteză) pe care îl refolosim. |
| `index.html` | Titlu și descriere „Life Explorer” | **Adaptăm** | Rebranding. |
| `netlify.toml` | Build `npm run build` → `dist` | **Păstrăm** | Adăugăm o regulă de redirect pentru adrese de tip `/florida/parks/everglades` (aplicație cu pagini). |
| `README.md`, `DEVELOPMENT_PLAN.md` | Documentația Life Explorer | **Rescriem** | Planul nou = milestone-urile din brief. |
| `.github/copilot-instructions.md` | Reguli pentru agentul de cod | **Rescriem** | Două reguli contrazic brief-ul: „nu descărca seturi de date” și „cere date la nevoie”. Restul regulilor bune (nu ghici, atribuire, „necunoscut” rămâne necunoscut) se păstrează. |
| `.gitignore` | | **Adaptăm** | Adăugăm `.cache/` (răspunsurile API salvate local, nu intră în repo). |

**Ce dispare din site, cum cere brief-ul:** microviața, plantele, ciupercile,
speciile dispărute și filtrele/selectoarele pentru ele (meniul „Bacteria /
Archaea / …”, filtrul „Extinct”). Nu trebuie șterse manual: snapshot-ul conține
doar animalele din scope, deci site-ul nici nu le mai vede.

**Problema cu Acinonyx (fără poză):** cauza e că genurile și familiile caută
poza după nume, iar uneori poza Wikipedia e respinsă (hartă, schelet) și
iNaturalist nu dă nimic la nivel de gen. În noul model, regula „nicio specie fără
poză” se aplică la generare: o specie fără poză validă nu intră în date și apare
în raport. Un grup (gen sau familie) primește poza unei specii din el, cu
mențiunea „Arată specia X”. (Ghepardul nu trăiește în SUA, deci nu va apărea
oricum.)

---

## 3. America 360: ce luăm (doar copiat, fără legătură între repo-uri)

America 360 e construit cu Next.js + PostgreSQL. Componentele lui nu merg direct
în Vite, așa că luăm **idei, tipare și date publice**, nu cod legat de Next.

| Ce | De unde | Folosit pentru |
|---|---|---|
| Limitele statelor și comitatelor SUA (Census, domeniu public) | `data/raw/census/cb_2024_us_state_20m.zip`, `cb_2024_us_county_20m.zip` | Harta fiecărui stat. Stabilirea comitatelor unui parc. Fișierele acoperă **toate** statele, deci sunt bune pentru extindere. Scriptul le descarcă din nou de la Census (sursa oficială), nu din America 360. |
| Tiparul „descarcă o dată, păstrează local, notează sha256 și data” | `scripts/ingest/lib.ts` (`acquire`) | Scripturile noastre: cache pe disc, reluabile. |
| Hărți MapLibre + OpenFreeMap (gratuit, fără cheie) | `src/features/road-trip/ui/trip-map.tsx` | Hărțile de stat, parc și specie. În Vite e mai simplu: nu e nevoie de `copy-vendor`. |
| Citire shapefile (pachetul `shapefile`) | `scripts/ingest/florida-geography.ts` | Citirea PAD-US. |
| Texte de interfață pe chei (en/ro) | `src/lib/i18n.ts` | Interfața pregătită de la început pentru traducere. |
| Reguli de licență Commons (doar CC0 / CC BY / CC BY-SA / domeniu public) | `docs/DATA_SOURCES.md` | Aceeași regulă și la noi. |

**Nu luăm:** Next.js, baza de date, Tailwind, simulatorul de viață, road trip-ul
(integrarea vine după v1, cf. brief §9).

---

## 4. Arhitectura propusă

### Tehnologie
- **Rămânem pe Vite + React** (ce există deja). Adăugăm doar ce e strict
  necesar:
  - `react-router`: pagini cu adrese proprii;
  - `maplibre-gl`: hărți (tiles OpenFreeMap, gratuit, fără cheie);
  - pentru scripturi: `shapefile` (citire PAD-US) și `mapshaper` (simplificarea
    granițelor parcurilor).
- **Scripturile sunt Node.js, în JavaScript simplu**, la fel ca restul
  proiectului. Fără TypeScript și fără bază de date.

### Adrese (URL-uri), gândite pentru toate statele
```
/                                    Home
/states/florida                      Statul (hartă, statistici, invazive, protejate)
/states/florida/parks                Lista de parcuri (filtre, listă/hartă)
/parks/everglades-national-park      Pagina parcului
/species                             Lista de specii (filtru pe stat, grupă, statut…)
/species/american-alligator          Pagina speciei (parcuri din toate statele)
/sources                             Surse și atribuiri
```
O specie are o singură pagină, oricâte state ar acoperi. Același aligator apare
în Florida, Georgia, Texas etc.

### Date, împărțite ca să rămână rapide la scara întregii Americi
(Notă M1: folderul e `public/data/`, ca Vite să publice fișierele împreună cu
site-ul.)
```
public/data/
  states.json                      lista statelor (Florida activ, restul „în curând”)
  states/fl/parks.json             parcurile statului (rezumat, fără granițe)
  states/fl/species.json           speciile statului (rezumat: nume, grupă, poză mică, statut)
  states/fl/stats.json             statistici pentru pagina statului
  parks/<slug>.json                detaliu parc + graniță simplificată + specii (cu luni)
  species/<slug>.json              detaliu specie + parcuri în care apare (toate statele)
  search-index.json                index mic pentru căutare globală
```
Site-ul încarcă doar fișierul paginii deschise, nu toată America.

### Scripturi (`scripts/`), fiecare cu statul ca parametru
```
npm run data:parks   -- --state=fl    PAD-US + NPS + Wikipedia → parcuri
npm run data:species -- --state=fl    iNaturalist → specii + poze + descrieri + statut
npm run data:links   -- --state=fl    specii ↔ parcuri, cu luni (iNaturalist, GBIF rezervă)
npm run data:report  -- --state=fl    raport calitate (fără poză / descriere)
```
- Cache pe disc în `.cache/` (nu intră în repo). Dacă un script se oprește,
  continuă de unde a rămas.
- Respectă limitele API: iNaturalist ~1 cerere/s și un User-Agent generic, fără
  date personale.
- Fișierele `data/` generate **intră în repo**. Netlify doar construiește site-ul
  și nu cheamă niciun API.

---

## 5. Riscuri și lucruri de știut

1. **Timpul de generare.** Florida are ~200+ zone. La 1 cerere/s, primul rulaj
   pentru legăturile specie ↔ parc poate dura câteva ore. Rulajele următoare
   sunt rapide, datorită cache-ului.
2. **Scara SUA.** Doar parcurile de stat sunt ~6.600 în toată țara, plus sute de
   zone federale. Pentru toate statele, interogarea pe fiecare parc la
   iNaturalist devine prea lentă. Soluția, decisă când ajungem acolo: un export
   GBIF în bloc (gratuit, cu cont) pe stat, procesat local. Structura de date de
   mai sus rămâne aceeași.
3. **Pești marini.** Multe observații din Florida sunt pe mare. Regula propusă:
   o specie intră în statul X dacă iNaturalist o are în „place” X, care include
   apele de coastă. La parcuri contează granița parcului (Biscayne și Dry
   Tortugas sunt aproape numai apă).
4. **Mărimea repo-ului.** Granițele parcurilor trebuie simplificate puternic.
   Țintă: sub ~50 KB per parc.
5. **Cheia NPS** ți-o faci gratuit pe developer.nps.gov. Stă doar în `.env`, pe
   calculatorul tău. Ți-o cer la M2.
6. **Build-ul local:** prima rulare a dat o eroare de încărcare a esbuild
   (`ERR_DLOPEN_FAILED`), a doua a mers. Nu afectează Netlify. Urmăresc dacă
   reapare.

---

## 6. Design și nume (direcția ta)

**Nume propus: American Wildlife Atlas.** În cod și în date folosim un
identificator neutru (`wildlife-atlas`), ca numele să poată fi schimbat dintr-un
singur loc.

**Inspirație:** reviste de natură, ghiduri naturaliste americane de teren și
afișele parcurilor naționale. Doar ca stil: fără logo-uri, rama galbenă,
săgeata NPS sau alte mărci ale lor. Site-ul nu trebuie să pară oficial.

| Element | Propunere |
|---|---|
| Culori | Verde forestier (principal), crem (fundal, ca hârtia), albastru oceanic (apă, linkuri, parcuri marine), plus un accent cald de pământ/ocru pentru insigne. Toate verificate pentru contrast, inclusiv pe mod întunecat. |
| Fotografii | Poze reale ale animalelor, mari și fără filtre, cu autorul și licența mereu vizibile sub poză. |
| Hărți | Stil topografic: relief discret, ape în albastru, parcuri în verde. MapLibre permite un stil propriu peste OpenFreeMap. |
| Tipografie | Un font serif elegant pentru titluri (aer de revistă sau ghid) și un sans-serif curat pentru text și interfață. Fonturi gratuite (Google Fonts). |
| Interfață | Modernă și aerisită: carduri, filtre ca „pastile”, gândită întâi pentru mobil. |
| Detalii de ghid | Fișă tip „field guide” pe pagina speciei (dimensiuni, habitat, când o vezi) și calendar cu lunile cele mai bune. |

Styles.css din Life Explorer are deja o bază potrivită (crem + verde, carduri),
deci îl reorientăm, nu îl refacem de la zero. Design-ul complet se face la M1
(culori, fonturi, antet) și se rafinează la fiecare pagină nouă.

---

## 7. Planul pentru M1 (după confirmarea ta)

1. Etichetă git `life-explorer-final` pe `main`-ul actual, ca vechiul site să
   rămână recuperabil oricând.
2. Rebranding: nume, titlu, logo text, texte home, footer.
3. Scoatem din site căutarea live, meniul de regnuri și filtrul „Extinct”.
   Mutăm modulele de date în `scripts/lib/` (cu testele lor).
4. Reparăm filtrul de licențe (fără NC/ND).
5. Rutare + schelet de pagini goale (Home, Florida, Parcuri, Specii, Surse), cu
   texte pe chei i18n.
6. Instrucțiunile noi pentru agent, README și planul de dezvoltare.
7. Build verde → pull request → deploy preview pe Netlify (fără a atinge site-ul
   live până nu aprobi).

---

## 8. Decizii pentru tine

1. **Site-ul live.** La final, noul site înlocuiește Life Explorer pe
   aceeași adresă (`life-explorer.netlify.app`)? Vechiul site rămâne salvat în
   git prin etichetă. *Recomandare: da.*
2. **Numele repo-ului și al site-ului.** Le redenumim (ex. `american-wildlife-atlas`)
   (GitHub păstrează redirect de la numele vechi; adresa Netlify s-ar schimba)?
   *Recomandare: mai târziu, după M1. Nu blochează nimic.*
3. **Hărți:** MapLibre + OpenFreeMap (ca în America 360) în loc de Leaflet.
   *Recomandare: MapLibre.* Arată mai bine, e gratuit și e deja testat la tine.
