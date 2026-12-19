/* Calculatrice web — logique sans dépendance, sans eval. */
(function () {
  "use strict";

  var MAX_DIGITS = 12;

  var displayEl = document.getElementById("display");
  var historyEl = document.getElementById("history");
  var keysEl = document.querySelector(".keys");

  var state = {
    current: "0",      // saisie en cours (chaîne)
    previous: null,    // opérande de gauche (nombre)
    operator: null,    // "+", "−", "×", "÷"
    overwrite: true,   // la prochaine saisie remplace l'affichage
    error: false
  };

  var SYMBOL_TO_OP = { "+": "add", "−": "sub", "×": "mul", "÷": "div" };

  function compute(a, operator, b) {
    switch (SYMBOL_TO_OP[operator]) {
      case "add":
        return a + b;
      case "sub":
        return a - b;
      case "mul":
        return a * b;
      case "div":
        if (b === 0) {
          return null; // division par zéro
        }
        return a / b;
      default:
        return b;
    }
  }

  function formatNumber(value) {
    if (!isFinite(value)) {
      return null;
    }
    // Arrondi pour masquer les artefacts flottants (0.1 + 0.2)
    var rounded = parseFloat(value.toPrecision(12));
    if (Math.abs(rounded) >= 1e12 || (rounded !== 0 && Math.abs(rounded) < 1e-9)) {
      return rounded.toExponential(6).replace("e", "e");
    }
    return String(rounded);
  }

  function render() {
    displayEl.textContent = state.current;
    displayEl.classList.toggle("is-error", state.error);

    if (state.operator !== null && state.previous !== null) {
      historyEl.textContent = formatNumber(state.previous) + " " + state.operator;
    } else {
      historyEl.textContent = "\u00a0";
    }

    var activeOp = state.operator !== null && state.overwrite ? state.operator : null;
    var opKeys = keysEl.querySelectorAll("[data-operator]");
    for (var i = 0; i < opKeys.length; i++) {
      opKeys[i].classList.toggle("is-active", opKeys[i].dataset.operator === activeOp);
    }
  }

  function resetAll() {
    state.current = "0";
    state.previous = null;
    state.operator = null;
    state.overwrite = true;
    state.error = false;
  }

  function raiseError(message) {
    state.current = message;
    state.previous = null;
    state.operator = null;
    state.overwrite = true;
    state.error = true;
  }

  function inputDigit(digit) {
    if (state.error) {
      resetAll();
    }
    if (state.overwrite) {
      state.current = digit === "." ? "0." : digit;
      state.overwrite = false;
      return;
    }
    if (digit === ".") {
      if (state.current.indexOf(".") === -1) {
        state.current += ".";
      }
      return;
    }
    if (state.current === "0") {
      state.current = digit;
      return;
    }
    if (state.current.replace(/[-.]/g, "").length >= MAX_DIGITS) {
      return;
    }
    state.current += digit;
  }

  function inputOperator(operator) {
    if (state.error) {
      return;
    }
    var value = parseFloat(state.current);

    // Enchaînement d'opérateurs : on remplace simplement l'opérateur en attente.
    if (state.operator !== null && !state.overwrite) {
      var result = compute(state.previous, state.operator, value);
      if (result === null) {
        raiseError("Division par 0");
        return;
      }
      value = result;
      state.current = formatNumber(result);
    } else if (state.previous !== null && state.overwrite) {
      // L'utilisateur change d'avis sur l'opérateur sans saisir de nombre.
      state.operator = operator;
      return;
    }

    state.previous = value;
    state.operator = operator;
    state.overwrite = true;
  }

  function inputEquals() {
    if (state.error || state.operator === null || state.previous === null) {
      return;
    }
    var value = parseFloat(state.current);
    var result = compute(state.previous, state.operator, value);
    if (result === null) {
      raiseError("Division par 0");
      return;
    }
    var formatted = formatNumber(result);
    if (formatted === null) {
      raiseError("Erreur");
      return;
    }
    state.current = formatted;
    state.previous = null;
    state.operator = null;
    state.overwrite = true;
  }

  function backspace() {
    if (state.error) {
      resetAll();
      return;
    }
    if (state.overwrite) {
      state.current = "0";
      return;
    }
    state.current = state.current.slice(0, -1);
    if (state.current === "" || state.current === "-") {
      state.current = "0";
      state.overwrite = true;
    }
  }

  function negate() {
    if (state.error) {
      return;
    }
    if (state.current === "0") {
      return;
    }
    state.current = state.current.charAt(0) === "-"
      ? state.current.slice(1)
      : "-" + state.current;
  }

  function percent() {
    if (state.error) {
      return;
    }
    var value = parseFloat(state.current);
    if (state.operator === "+" || state.operator === "−") {
      // Pourcentage relatif à l'opérande de gauche : 200 + 10 % => 200 + 20
      value = state.previous !== null ? (state.previous * value) / 100 : value / 100;
    } else {
      value = value / 100;
    }
    state.current = formatNumber(value);
    state.overwrite = false;
  }

  function handleAction(action) {
    switch (action) {
      case "clear":
        resetAll();
        break;
      case "equals":
        inputEquals();
        break;
      case "backspace":
        backspace();
        break;
      case "negate":
        negate();
        break;
      case "percent":
        percent();
        break;
      default:
        return;
    }
    render();
  }

  keysEl.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button) {
      return;
    }

    if (button.dataset.digit !== undefined) {
      inputDigit(button.dataset.digit);
      render();
    } else if (button.dataset.operator !== undefined) {
      inputOperator(button.dataset.operator);
      render();
    } else if (button.dataset.action !== undefined) {
      handleAction(button.dataset.action);
    }
  });

  // Support clavier
  var KEY_MAP = {
    "+": "+",
    "-": "−",
    "*": "×",
    "x": "×",
    "/": "÷",
    "=": "=",
    "Enter": "=",
    ",": ".",
    ".": "."
  };

  document.addEventListener("keydown", function (event) {
    var key = event.key;

    if (key >= "0" && key <= "9") {
      inputDigit(key);
      render();
      return;
    }
    if (key === "Backspace") {
      backspace();
      render();
      return;
    }
    if (key === "Escape" || key === "c" || key === "C") {
      resetAll();
      render();
      return;
    }
    if (key === "%") {
      percent();
      render();
      return;
    }

    var mapped = KEY_MAP[key];
    if (mapped === undefined) {
      return;
    }
    if (mapped === "=") {
      inputEquals();
    } else if (mapped === ".") {
      inputDigit(".");
    } else {
      inputOperator(mapped);
    }
    render();
  });

  render();
})();
