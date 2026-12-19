# Calculatrice web

Calculatrice très simple, 100 % front-end : HTML + CSS + JavaScript vanilla, **zéro dépendance**, **zéro `eval`**.

## Fonctionnalités

- Addition, soustraction, multiplication, division
- Chaînes d'opérations (`2 + 3 × 4` évalué de gauche à droite, comme sur une calculette physique)
- `C` (reset), `⌫` (effacer un chiffre), `±` (signe), `%` (pourcentage)
- Gestion de la division par zéro (message `Division par 0`)
- Support du clavier : `0-9`, `+ - * /`, `Entrée`/`=`, `Retour arrière`, `Échap`/`C`, `.` ou `,`
- Responsive (mobile d'abord), thème sombre

## Utilisation

Ouvrir `index.html` dans un navigateur, ou servir le dossier :

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

## Démo en ligne

GitHub Pages : https://psycopanda.github.io/calc-web/

## Structure

| Fichier | Rôle |
|---|---|
| `index.html` | Structure : écran, historique, grille de touches |
| `style.css` | Thème sombre, grille 4 colonnes, responsive |
| `app.js` | Machine à états (`current`, `previous`, `operator`, `overwrite`, `error`) |
| `tests/mini-dom.js` | Stub DOM minimal (aucune dépendance) pour exécuter `app.js` hors navigateur |
| `tests/app.test.js` | 47 vérifications fonctionnelles (clics, clavier, erreurs, formats) |

## Tests

Aucune dépendance à installer : les tests tournent avec Node seul et exécutent réellement `app.js`
via un mini-DOM construit à partir de `index.html`.

```bash
node tests/app.test.js
# Tests exécutés : 47 | réussis : 47 | échecs : 0
```

Sur un Raspberry Pi sans `node` système : `apt install nodejs` (Debian 13 fournit Node 20)
ou télécharger l'archive `node-v20.*-linux-arm64.tar.xz` et l'ajouter au `PATH`.
