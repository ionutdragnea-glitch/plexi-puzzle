# Plexi puzzle

Joc de puzzle pentru telefon, cu logica seriei „IQ Puzzle Brain Fitness”: piese din plexiglas care se rotesc,
se întorc și trebuie să umple complet o formă. 100 de niveluri: 20 de forme x 5 dificultăți.

## Pe telefon

- **Android / Chrome:** deschizi pagina jocului și apeși „Instalează” (sau meniul `⋮` → *Instalează aplicația*).
- **iPhone / Safari:** butonul *Partajează* → *Adaugă la ecranul principal*.

După prima deschidere merge și fără internet. Progresul se salvează pe telefon.

## Fișiere

- `index.html` – jocul întreg, într-un singur fișier (merge și fără internet).
- `tools/gen-levels.mjs` – taie formele în piese și verifică prin rezolvare câte soluții are fiecare nivel; scrie `levels.json`.
- `tools/embed-levels.mjs` – pune `levels.json` în `index.html`.

- `manifest.webmanifest`, `sw.js`, `icon-*.png` – instalarea pe telefon și mersul fără internet. La o schimbare a listei de fișiere, crește numărul din `CACHE` (`sw.js`).
- `tools/make-icons.py` – desenează iconițele (Pillow).

## Forme noi

Se adaugă în lista `SHAPES` din `gen-levels.mjs`, apoi:

    node tools/gen-levels.mjs
    node tools/embed-levels.mjs

Regenerarea schimbă tăieturile, deci pozițiile începute pe telefon nu se mai potrivesc cu nivelurile noi.
