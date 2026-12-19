'use strict';
/**
 * Mini-DOM : stub volontairement minimal permettant d'exécuter `app.js`
 * hors navigateur (Node) et de simuler clics + clavier.
 * Ne couvre que l'API réellement utilisée par app.js :
 *   getElementById, querySelector/querySelectorAll, textContent,
 *   classList.toggle/contains, dataset, addEventListener, closest, click.
 */

class ClassList {
  constructor() {
    this._set = new Set();
  }

  add(name) {
    this._set.add(name);
    return this;
  }

  remove(name) {
    this._set.delete(name);
    return this;
  }

  contains(name) {
    return this._set.has(name);
  }

  toggle(name, force) {
    const on = force === undefined ? !this._set.has(name) : Boolean(force);
    if (on) {
      this._set.add(name);
    } else {
      this._set.delete(name);
    }
    return on;
  }

  toString() {
    return Array.from(this._set).join(' ');
  }
}

/** "data-operator" -> "operator" (camelCase simplifié, suffisant ici). */
function toDatasetKey(attrName) {
  return attrName
    .replace(/^data-/, '')
    .replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

class Element {
  constructor(tagName, attributes = {}) {
    this.tagName = String(tagName).toUpperCase();
    this.attributes = Object.assign({}, attributes);
    this.dataset = {};
    this.classList = new ClassList();
    this.children = [];
    this.parentNode = null;
    this._textContent = '';
    this._listeners = {};

    for (const [name, value] of Object.entries(this.attributes)) {
      if (name.startsWith('data-')) {
        this.dataset[toDatasetKey(name)] = value;
      }
    }
    if (typeof this.attributes.class === 'string') {
      this.attributes.class
        .split(/\s+/)
        .filter(Boolean)
        .forEach((cls) => this.classList.add(cls));
    }
  }

  get id() {
    return this.attributes.id;
  }

  get textContent() {
    return this._textContent;
  }

  set textContent(value) {
    this._textContent = String(value);
  }

  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  /**
   * Sous-ensemble de sélecteurs : ".classe", "tag", "[data-x]", "tag[data-x]".
   */
  matches(selector) {
    const match = /^([a-zA-Z][\w-]*)?(\.[\w-]+)?(\[([\w-]+)\])?$/.exec(selector.trim());
    if (!match) {
      throw new Error('Sélecteur non supporté par mini-dom : ' + selector);
    }
    const [, tag, cls, , attr] = match;
    if (tag && this.tagName !== tag.toUpperCase()) return false;
    if (cls && !this.classList.contains(cls.slice(1))) return false;
    if (attr) {
      const key = attr.startsWith('data-') ? 'dataset' : 'attributes';
      if (key === 'dataset') {
        if (this.dataset[toDatasetKey(attr)] === undefined) return false;
      } else if (this.attributes[attr] === undefined) {
        return false;
      }
    }
    return true;
  }

  querySelectorAll(selector) {
    const out = [];
    const walk = (node) => {
      for (const child of node.children) {
        if (child.matches(selector)) out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }

  closest(selector) {
    let node = this;
    while (node) {
      if (node.matches(selector)) return node;
      node = node.parentNode;
    }
    return null;
  }

  addEventListener(type, handler) {
    (this._listeners[type] = this._listeners[type] || []).push(handler);
  }

  dispatch(type, event = {}) {
    const payload = Object.assign({ type, target: this }, event);
    for (const handler of this._listeners[type] || []) {
      handler.call(this, payload);
    }
    return payload;
  }
}

class Document {
  constructor() {
    this.root = new Element('body');
    this._listeners = {};
  }

  createElement(tagName, attributes) {
    return new Element(tagName, attributes);
  }

  getElementById(id) {
    const stack = [this.root];
    while (stack.length) {
      const node = stack.pop();
      if (node.attributes && node.attributes.id === id) return node;
      for (const child of node.children) stack.push(child);
    }
    return null;
  }

  querySelector(selector) {
    if (this.root.matches(selector)) return this.root;
    return this.root.querySelector(selector);
  }

  querySelectorAll(selector) {
    return this.root.querySelectorAll(selector);
  }

  addEventListener(type, handler) {
    (this._listeners[type] = this._listeners[type] || []).push(handler);
  }

  dispatch(type, event = {}) {
    const payload = Object.assign({ type, target: null }, event);
    for (const handler of this._listeners[type] || []) {
      handler.call(this, payload);
    }
    return payload;
  }
}

/** Extrait les attributs de chaque <button ...> du index.html. */
function parseButtons(html) {
  const buttons = [];
  const re = /<button\b([^>]*)>/g;
  let match;
  while ((match = re.exec(html)) !== null) {
    const attrs = {};
    const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*"([^"]*)")?/g;
    let attr;
    while ((attr = attrRe.exec(match[1])) !== null) {
      attrs[attr[1]] = attr[2] === undefined ? '' : attr[2];
    }
    buttons.push(attrs);
  }
  return buttons;
}

/**
 * Construit un DOM minimal calqué sur index.html :
 *   main > output#display, div#history, div.keys > buttons (issus du HTML).
 */
function buildDocument(html) {
  const doc = new Document();

  const main = doc.createElement('main', { class: 'calculator' });
  const display = doc.createElement('output', { id: 'display', class: 'display' });
  const history = doc.createElement('div', { id: 'history', class: 'history' });
  const keys = doc.createElement('div', { id: 'keys', class: 'keys' });

  display.textContent = '0';
  history.textContent = '\u00a0';

  main.appendChild(display);
  main.appendChild(history);
  main.appendChild(keys);
  doc.root.appendChild(main);

  for (const attrs of parseButtons(html)) {
    keys.appendChild(doc.createElement('button', attrs));
  }

  return { document: doc, main, display, history, keys };
}

module.exports = { Element, Document, buildDocument, parseButtons };
