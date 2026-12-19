'use strict';
/**
 * Tests fonctionnels de la calculatrice : exécute réellement app.js
 * dans un contexte VM avec le mini-DOM construit depuis index.html.
 *
 *   node tests/app.test.js
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { buildDocument, parseButtons } = require('./mini-dom');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const appSource = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

// --- Vérifications de cohérence HTML / câblage -----------------------------

const buttons = parseButtons(html);
const failures = [];
let passed = 0;

function check(label, condition, detail) {
  if (condition) {
    passed += 1;
  } else {
    failures.push(label + (detail ? ' → ' + detail : ''));
  }
}

check('index.html expose 20 boutons', buttons.length === 20, 'trouvé: ' + buttons.length);
check(
  'chaque bouton porte data-digit, data-operator ou data-action',
  buttons.every((b) => b['data-digit'] !== undefined || b['data-operator'] !== undefined || b['data-action'] !== undefined),
  JSON.stringify(buttons.filter((b) => !b['data-digit'] && !b['data-operator'] && !b['data-action']))
);
check('le display #display existe dans le HTML', /id="display"/.test(html));
check('le conteneur .keys existe dans le HTML', /class="keys"/.test(html));
check('app.js est chargé par index.html', /<script src="app\.js"><\/script>/.test(html));
check('style.css est lié par index.html', /<link rel="stylesheet" href="style\.css">/.test(html));

// --- Harnais d'exécution ---------------------------------------------------

function createApp() {
  const dom = buildDocument(html);
  const { document, keys, display, history } = dom;

  vm.runInNewContext(appSource, { document, console }, { filename: 'app.js' });

  function click(predicate) {
    const button = keys.children.find(predicate);
    if (!button) throw new Error('Bouton introuvable');
    keys.dispatch('click', { target: button });
    return display.textContent;
  }

  const api = {
    document,
    keys,
    display,
    history,
    screen: () => display.textContent,
    hist: () => history.textContent,
    isError: () => display.classList.contains('is-error'),
    digit: (d) => click((b) => b.dataset.digit === String(d)),
    op: (o) => click((b) => b.dataset.operator === o),
    action: (a) => click((b) => b.dataset.action === a),
    key: (k) => {
      document.dispatch('keydown', { key: k });
      return display.textContent;
    },
    sequence: (...tokens) => {
      for (const token of tokens) {
        if (token.startsWith('key:')) api.key(token.slice(4));
        else if (token.startsWith('op:')) api.op(token.slice(3));
        else if (token.startsWith('act:')) api.action(token.slice(4));
        else for (const ch of token) api.digit(ch);
      }
      return display.textContent;
    }
  };
  return api;
}

// --- Cas de test -----------------------------------------------------------

// 1. État initial
let app = createApp();
check('état initial : affichage "0"', app.screen() === '0', app.screen());
check('état initial : historique vide', app.hist() === '\u00a0', JSON.stringify(app.hist()));
check('état initial : pas de classe erreur', app.isError() === false);

// 2. Saisie simple
check('saisie 1 2 3', app.sequence('123') === '123', app.screen());
check('backspace → 12', app.action('backspace') === '12', app.screen());
check('clear → 0', app.action('clear') === '0', app.screen());

// 3. 7 × 8 = 56
app = createApp();
check('7 × 8 =', app.sequence('7', 'op:×', '8', 'act:equals') === '56', app.screen());
check('historique remis à zéro après =', app.hist() === '\u00a0', JSON.stringify(app.hist()));

// 4. Artefact flottant masqué
app = createApp();
check('0.1 + 0.2 = 0.3', app.sequence('0.1', 'op:+', '0.2', 'act:equals') === '0.3', app.screen());

// 5. Chaîne d'opérations 2 + 3 + 4 = 9
app = createApp();
app.sequence('2', 'op:+', '3');
check('2 + 3 puis + → 5 affiché', app.op('+') === '5', app.screen());
check('puis 4 = → 9', app.sequence('4', 'act:equals') === '9', app.screen());

// 6. Changement d'avis sur l'opérateur : 8 + × 2 = 16
app = createApp();
app.sequence('8', 'op:+');
check('opérateur remplacé, affichage inchangé', app.op('×') === '8', app.screen());
check('8 + × 2 = → 16', app.sequence('2', 'act:equals') === '16', app.screen());

// 7. Division par zéro
app = createApp();
check('5 ÷ 0 = → message d\'erreur', app.sequence('5', 'op:÷', '0', 'act:equals') === 'Division par 0', app.screen());
check('classe is-error activée', app.isError() === true);
check('saisie après erreur réinitialise', app.digit('4') === '4', app.screen());
check('classe is-error retirée', app.isError() === false);

// 8. Division par zéro en cours de chaîne (5 ÷ 0 +)
app = createApp();
check('5 ÷ 0 + → erreur immédiate', app.sequence('5', 'op:÷', '0', 'op:+') === 'Division par 0', app.screen());

// 9. Décimales
app = createApp();
check('"." en premier → "0."', app.sequence('.') === '0.', app.screen());
check('puis 5 → "0.5"', app.digit('5') === '0.5', app.screen());
check('second "." ignoré', app.digit('.') === '0.5', app.screen());
app = createApp();
check('1 . . 5 → "1.5"', app.sequence('1..5') === '1.5', app.screen());

// 10. Négation
app = createApp();
check('5 ± → -5', app.sequence('5', 'act:negate') === '-5', app.screen());
check('± → 5', app.action('negate') === '5', app.screen());
app = createApp();
check('0 ± reste 0', app.sequence('0', 'act:negate') === '0', app.screen());
check('backspace sur -5 → 0', (() => {
  app = createApp();
  app.sequence('5', 'act:negate');
  return app.action('backspace') === '0';
})(), app.screen());

// 11. Pourcentage relatif : 200 + 10 % = 220
app = createApp();
app.sequence('200', 'op:+', '10');
check('200 + 10 % → 20', app.action('percent') === '20', app.screen());
check('200 + 10 % = → 220', app.action('equals') === '220', app.screen());

// 12. Pourcentage simple : 50 % = 0.5
app = createApp();
check('50 % → 0.5', app.sequence('50', 'act:percent') === '0.5', app.screen());

// 13. Clavier physique
app = createApp();
check('clavier 9 * 9 Enter → 81', app.sequence('key:9', 'key:*', 'key:9', 'key:Enter') === '81', app.screen());
check('clavier Escape → reset', app.key('Escape') === '0', app.screen());
check('clavier "-" mappe sur −', app.sequence('5', 'key:-', 'key:3', 'key:Enter') === '2', app.screen());
check('clavier "/" mappe sur ÷', app.sequence('8', 'key:/', 'key:2', 'key:Enter') === '4', app.screen());
check('clavier Backspace', app.sequence('key:7', 'key:8', 'key:Backspace') === '7', app.screen());

// 14. Limite de 12 chiffres
app = createApp();
check('13 chiffres saisis → 12 retenus', app.sequence('1234567890123') === '123456789012', app.screen());

// 15. 1 ÷ 3 : 12 chiffres significatifs
app = createApp();
check('1 ÷ 3 = 0.333333333333', app.sequence('1', 'op:÷', '3', 'act:equals') === '0.333333333333', app.screen());

// 16. Grands nombres → notation exponentielle
app = createApp();
const big = app.sequence('999999999999', 'op:+', '1', 'act:equals');
check('999999999999 + 1 → notation exponentielle', /e\+\d+$/.test(big), big);

// 17. Historique en cours d'opération
app = createApp();
app.sequence('7', 'op:×');
check('historique "7 ×" pendant l\'opération', app.hist() === '7 ×', JSON.stringify(app.hist()));

// 18. Bouton opérateur actif (classe is-active)
app = createApp();
app.sequence('7', 'op:×');
const activeOps = app.keys.querySelectorAll('[data-operator]').filter((b) => b.classList.contains('is-active'));
check('un seul opérateur actif', activeOps.length === 1 && activeOps[0].dataset.operator === '×',
  activeOps.map((b) => b.dataset.operator).join(','));

// 19. Enchaînement : résultat réutilisé comme opérande
app = createApp();
check('(2 + 2) × 3 = 12', app.sequence('2', 'op:+', '2', 'act:equals', 'op:×', '3', 'act:equals') === '12', app.screen());

// 20. Soustraction vers négatif
app = createApp();
check('3 − 8 = -5', app.sequence('3', 'op:−', '8', 'act:equals') === '-5', app.screen());

// --- Rapport --------------------------------------------------------------

const total = passed + failures.length;
console.log('Tests exécutés : ' + total + ' | réussis : ' + passed + ' | échecs : ' + failures.length);
if (failures.length) {
  console.error('\nÉCHECS :');
  for (const f of failures) console.error(' - ' + f);
  process.exit(1);
}
console.log('OK — calculatrice validée (app.js exécuté dans Node via mini-DOM).');
