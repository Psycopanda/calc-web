<!-- maj 2026-12-19 02:10:00 -->
# AGENT.md — calc-web

## Objectif
Créer une calculatrice web très simple (HTML/CSS/JS, sans dépendance) et la pousser sur GitHub.

## État
- Phase : en cours (étape 40/60)
- Exécution OK : oui
- Git : poussé (modifs locales non commitées)
- Dernière action : edit_file

## Plan
- [x] 1. Étape 1 : dans le workspace, créer le dossier `calc-web` et initialiser un dépôt git (`git init -b main`).
- [x] 2. Étape 2 : écrire `index.html` — grille de boutons (0-9, +, -, ×, ÷, =, C, .) et un écran d'affichage unique.
- [x] 3. Étape 3 : écrire `style.css` — grille CSS 4 colonnes, boutons lisibles, thème sombre simple, responsive mobile.
- [x] 4. Étape 4 : écrire `app.js` — logique d'état `current`, `operator`, `previous`, gestion des chaînes d'opérations, division par zéro, `C` pour reset ; zéro eval, zéro dépendance.
- [x] 5. Étape 5 : écrire `README.md` avec description et lien GitHub Pages.
- [x] 6. Étape 6 : commit initial sur `main`.
- [x] 7. Étape 7 : créer le dépôt distant via `gh repo create calc-web --public --source=. --remote=origin --push` (si `gh` absent, afficher la commande manuelle et s'arrêter).
- [x] 8. Étape 8 : activer GitHub Pages sur la branche `main`/racine (ou indiquer la procédure) et vérifier l'URL publique. — Pages legacy build en erreur → bascule sur déploiement via GitHub Actions (workflow pages.yml), site en HTTP 200

## Fichiers modifiés
- calc-web/index.html
- calc-web/style.css
- calc-web/app.js
- calc-web/README.md
- calc-web/.github/workflows/pages.yml
- calc-web/tests/mini-dom.js
- calc-web/tests/app.test.js

## Derniers événements
- [02:09] Modifié : app.test.js
- [02:09] Exécution OK : cd /home/valou/desktop/projects/jarvis_w
- [02:09] Exécution OK : which nodejs node deno bun qjs d8 python
- [02:09] Exécution OK : cd /tmp && timeout 60 curl -ssil https:/
- [02:09] Exécution OK : mkdir -p /tmp/nodeportable && cd /tmp/no
- [02:09] Exécution OK : cd /home/valou/desktop/projects/jarvis_w
- [02:09] Modifié : README.md
- [02:09] Git push détecté

## Notes durables
- Tests : `node tests/app.test.js` (zéro dépendance, mini-DOM maison dans `tests/mini-dom.js`, construit depuis `index.html` pour détecter aussi les ruptures de câblage HTML↔JS).
- Pas de `node` système sur le Pi et pas de `sudo` : Node 20 portable ARM64 décompressé dans `/tmp/nodeportable/node-v20.18.1-linux-arm64/bin` (à ajouter au `PATH` pour lancer les tests).
- Ne pas ajouter de dépendance npm/CDN : la calculatrice reste 100 % vanilla, déployée par GitHub Actions (`pages.yml`), l'ancien build Pages « legacy » échouait.
