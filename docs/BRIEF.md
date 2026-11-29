# Wildlife America — Master Development Brief (v1.0)

> Brief pentru agentul de cod (Claude Code în VS Code).
> Proiectul se construiește **peste repo-ul Life Explorer** (life-explorer-main, deploy pe life-explorer.netlify.app), care devine Wildlife America.
> Proprietarul nu are background de programare: explică pe scurt ce faci la fiecare milestone, cere confirmare înainte de ștergeri mari.

---

## 1. Ce construim

O enciclopedie interactivă a faunei din SUA, cu două secțiuni legate între ele:

1. **Specii**: animale de la nevertebrate în sus.
2. **Parcuri**: parcuri naționale, de stat și alte zone protejate, pe state.

Primul stat: **Florida**. Restul statelor vin după ce Florida e completă.

Legătura specie ↔ parc este funcția centrală:
- pe pagina unei specii: „În ce parcuri o poți vedea”;
- pe pagina unui parc: „Ce animale trăiesc aici”.

Uz: deocamdată personal. Fără API-uri sau servicii plătite.

## 2. Scope v1 (decis)

**Inclus**
- Toate vertebratele: mamifere, păsări, reptile, amfibieni, pești (osoși și cartilaginoși: rechini, pisici de mare).
- Nevertebrate cunoscute (whitelist):
  - fluturi (Papilionoidea) și molii notabile;
  - libelule și domnișoare (Odonata);
  - crabi, homari, creveți, raci (Decapoda);
  - scoici și melci notabili (Bivalvia, Gastropoda);
  - corali (Anthozoa) și meduze notabile;
  - păianjeni importanți (ex. văduva neagră, păianjenul pustnic).
- O nevertebrată din whitelist intră doar dacă are articol Wikipedia **și** poză cu licență liberă **și** minim ~20 observații research-grade în Florida (pragul se poate ajusta).

**Exclus**
- Bacterii, arhee, protiste, ciuperci, virusuri, microorganisme.
- Plante (posibil modul viitor, nu acum).
- Specii dispărute (fosile). În Life Explorer apăreau amestecate cu cele vii, aici nu intră deloc.
- Restul insectelor și nevertebratelor: se adaugă treptat, după v1.

**Parcuri (Florida)**
- National Parks: Everglades, Biscayne, Dry Tortugas.
- Alte unități federale: National Preserves (ex. Big Cypress), National Seashores (ex. Canaveral, Gulf Islands), National Wildlife Refuges, National Forests.
- Florida State Parks (~175).
- Lista master vine din PAD-US (vezi secțiunea 4). Zonele mici, fără valoare de vizitare, se pot filtra ulterior.

## 3. Ce refolosim

**Din Life Explorer (repo-ul curent)**
- Întâi fă un audit al codului. Scrie în `docs/AUDIT.md` ce păstrăm, ce adaptăm și ce ștergem, apoi așteaptă confirmarea.
- **Păstrăm:**
  - structura aplicației și setup-ul de build/deploy Netlify;
  - navigarea pe arborele taxonomic, limitat la grupele din scope;
  - panoul „About this taxon” cu text Wikipedia, extins (vezi M4);
  - logica de poze cu licență.
- **Ștergem sau dezactivăm:** microviața, plantele, ciupercile, speciile dispărute, paginile fără conținut.
- **Reparăm:** speciile și genurile cunoscute fără poză (exemplu cunoscut: Acinonyx, „No licensed photo available yet”). Regula: nicio specie din v1 fără poză.

**Din America 360 (folderul `Desktop/America 360`)**
- Structura geografică stat → comitat, dacă există deja date sau componente reutilizabile.
- Componentele de hartă (Leaflet / OpenStreetMap), dacă există.
- Copiază doar ce e nevoie. Nu crea dependență între repo-uri.

## 4. Surse de date (toate gratuite)

| Ce | Sursă | Note |
|---|---|---|
| Lista zonelor protejate + granițe | **PAD-US** (USGS) | Fișier descărcabil. Filtrăm Florida și tipurile relevante. Simplificăm poligoanele pentru web. |
| Parcuri naționale (descrieri, activități, ore, poze) | **NPS API** (developer.nps.gov) | Cheie gratuită, ținută în `.env`, niciodată în repo. |
| Parcuri de stat Florida | PAD-US + Wikipedia/Wikidata + floridastateparks.org (doar pentru linkuri) | Nu copia texte de pe site-ul oficial. Scriem descrieri proprii sau folosim Wikipedia (CC BY-SA, cu atribuire). |
| Specii prezente în Florida / într-un parc | **iNaturalist API** (`observations/species_counts`, doar research grade) | Max ~1 request/s. Cache local obligatoriu. |
| Ocurențe suplimentare | **GBIF API** (căutare cu poligon WKT) | Fallback când un parc nu are „place” în iNaturalist. |
| Descrieri | Wikipedia / Wikidata | Atribuire CC BY-SA. |
| Poze | iNaturalist (doar CC0 / CC BY / CC BY-SA) + Wikimedia Commons | Salvăm autorul și licența pentru fiecare poză și le afișăm. |
| Statut de conservare | iNaturalist conservation_status + IUCN (din Wikidata) + listare federală ESA (USFWS ECOS) | Afișăm sursa. |

**Principiu:** datele se generează prin scripturi (`scripts/`) într-un snapshot JSON static în `data/`. Site-ul citește doar snapshot-ul, fără apeluri live la API-uri din browser. Scripturile se pot rula din nou oricând pentru actualizare.

## 5. Model de date

- **State**: id, nume, slug.
- **Park**: id, nume, slug, tip (national park / preserve / seashore / NWR / national forest / state park / altul), administrator, stat, comitat(e), coordonate centru, poligon simplificat, suprafață, descriere, activități, cel mai bun sezon, link oficial, poze, surse.
- **Species**:
  - identificare: id intern, id iNaturalist, id GBIF, nume științific, nume comun EN (RO dacă există), cale taxonomică, grupă (mamifer, pasăre etc.);
  - conținut: descriere, poze + licențe;
  - statut: conservare, ESA, nativă / invazivă / introdusă, periculoasă (da / nu + motiv);
  - aspect: dimensiuni, habitat;
  - surse.
- **SpeciesPark**: speciesId, parkId, nr. observații, luni în care e observată (sezonalitate), ultima observație, sursa (iNat / GBIF).

## 6. Pagini

1. **Home**: căutare globală (specii + parcuri), intrare pe stat (Florida activ, restul „în curând”), câteva specii și parcuri reprezentative.
2. **Florida**:
   - harta cu toate parcurile;
   - statistici: nr. specii pe grupe, nr. parcuri pe tipuri;
   - secțiunile „Specii invazive” (ex. pitonul birmanez, peștele-leu) și „Specii protejate” (ex. lamantinul, pantera de Florida).
3. **Lista de parcuri**: filtre pe tip, comitat, activități. Comutare listă / hartă.
4. **Pagina parcului**:
   - descriere, hartă, informații practice, cel mai bun sezon;
   - „Ce animale trăiesc aici”, grupat pe clase și sortat după frecvență, cu poză mică.
5. **Lista de specii**: filtre pe grupă, statut de conservare, nativă / invazivă, periculoasă, parc. Arborele taxonomic ca mod alternativ de navigare (din Life Explorer).
6. **Pagina speciei**:
   - poze, descriere, taxonomie, statut, dimensiuni, habitat;
   - harta observațiilor în Florida;
   - „În ce parcuri o poți vedea” + lunile cele mai bune;
   - surse și atribuiri.

Limba interfeței: engleză întâi. Româna se adaugă ulterior, deci textele interfeței vor fi pregătite pentru traducere (i18n) de la început.

## 7. Milestones

- **M0 – Audit**: `docs/AUDIT.md` cu ce păstrăm, adaptăm și ștergem din Life Explorer și ce luăm din America 360. Stop, aștepți confirmarea.
- **M1 – Curățenie și redenumire**:
  - eliminare taxoni din afara scope-ului și a speciilor dispărute;
  - rebranding ca Wildlife America;
  - build verde, deploy preview pe Netlify.
- **M2 – Parcurile din Florida**:
  - script PAD-US + NPS → `data/parks.json`;
  - lista de parcuri, harta și paginile de parc (fără specii încă).
- **M3 – Vertebratele din Florida**:
  - script iNaturalist → `data/species.json`;
  - lista și paginile de specii, cu Wikipedia și poze;
  - raport cu speciile fără poză sau descriere (țintă: 0 fără poză).
- **M4 – Legătura specie ↔ parc**:
  - `data/species_parks.json`, cu sezonalitatea pe luni;
  - secțiunile încrucișate pe paginile de parc și de specie;
  - panoul de descriere extins (Wikipedia + câmpuri structurate).
- **M5 – Nevertebratele din whitelist**, cu aceleași reguli de calitate.
- **M6 – Finisare**:
  - căutare globală, filtre, performanță pe mobil;
  - pagina de surse și atribuiri;
  - verificare manuală pe ~20 de specii și ~10 parcuri cunoscute.

**Criteriu general de calitate:** mai bine mai puține specii complete decât multe goale. O pagină fără poză și fără descriere nu se publică.

## 8. Reguli tehnice

- Fără servicii sau API-uri plătite. Cheile gratuite (NPS) stau în `.env`, iar `.env.example` intră în repo.
- Respectă limitele API, cache local pentru toate răspunsurile, scripturi reluabile (pot continua de unde au rămas).
- Atribuire vizibilă pentru fiecare poză și fiecare text preluat.
- Responsive, mobil întâi.
- Commit-uri mici, câte unul pe pas logic. Explică pe scurt, în română, ce s-a schimbat la fiecare milestone.

## 9. Mai târziu (nu în v1)

- Alte state (Georgia, Texas, California…).
- Plante.
- Restul nevertebratelor.
- Traducerea în română.
- Integrare cu Road Trip America / America 360 („ce parcuri și animale sunt lângă oprirea asta”).
