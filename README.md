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
