/**
 * DOM giả cho các tệp client chạm `document`, đủ giống trình duyệt để thư viện so khớp `idiomorph` của bộ vẽ chạy được trong Node.
 *
 * Giống trình duyệt ở những chỗ bộ vẽ dựa vào: cây nút thật (nút chữ nằm trong `childNodes`), thuộc tính giữ thứ tự, `value`/`checked` là giá trị sống tách khỏi thuộc tính (gõ vào ô rồi thì `setAttribute('value')` không đổi chữ trong ô), vùng bôi đen của ô chữ, `innerHTML` đọc ra là chuỗi in lại từ cây. Bộ chọn không hiểu thì ném lỗi thay vì trả "không khớp" im lặng, để test không xanh giả.
 *
 * Giữ API cũ mà các ca đang dùng: `listeners` (hàm gộp theo tên sự kiện), `rect`, `focused`, `addRoot`, `parseHtml`.
 */

const { phanTichBoChon, khopNhom } = require('./dom-gia-bo-chon');

const NS_HTML = 'http://www.w3.org/1999/xhtml';
const THE_RONG = new Set(['input', 'br', 'hr', 'img', 'meta', 'link', 'area', 'base', 'col', 'embed', 'source', 'track', 'wbr']);
const O_CHU = new Set(['text', 'search', 'password', 'number', 'email', 'tel', 'url', 'date', 'datetime-local', 'time', 'month', 'week']);
const THUC_THE = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', '#39': "'" };

function giaiMa(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (all, ma) => {
    if (ma[0] === '#') { return String.fromCodePoint(ma[1] === 'x' || ma[1] === 'X' ? parseInt(ma.slice(2), 16) : parseInt(ma.slice(1), 10)); }
    return Object.prototype.hasOwnProperty.call(THUC_THE, ma) ? THUC_THE[ma] : all;
  });
}
const thoatChu = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const thoatThuocTinh = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/** Gộp nhiều hàm nghe cùng tên thành một hàm, như bản cũ: ca test gọi thẳng `el.listeners.click(evt)`. */
function themNghe(bang, ten, fn) {
  const truoc = bang[ten];
  if (!truoc) { bang[ten] = fn; return; }
  const ds = truoc._callbacks ? truoc._callbacks.slice() : [truoc];
  ds.push(fn);
  const gop = (...args) => ds.forEach((cb) => cb(...args));
  gop._callbacks = ds;
  bang[ten] = gop;
}

class GiaNode {
  constructor(type, owner) {
    this.nodeType = type;
    this.ownerDocument = owner;
    this.parentNode = null;
    this._con = [];
  }
  get childNodes() { return this._con.slice(); }
  get firstChild() { return this._con[0] || null; }
  get lastChild() { return this._con[this._con.length - 1] || null; }
  get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
  get nextSibling() { const p = this.parentNode; return p ? p._con[p._con.indexOf(this) + 1] || null : null; }
  get previousSibling() { const p = this.parentNode; if (!p) { return null; } const i = p._con.indexOf(this); return i > 0 ? p._con[i - 1] : null; }
  get isConnected() { let n = this; while (n.parentNode) { n = n.parentNode; } return n === this.ownerDocument || n.nodeType === 9; }
  hasChildNodes() { return this._con.length > 0; }
  get textContent() { return this._con.map((n) => n.textContent).join(''); }
  set textContent(v) {
    this._con.slice().forEach((n) => this.removeChild(n));
    const s = String(v == null ? '' : v);
    if (s) { this.appendChild(this.ownerDocument.createTextNode(s)); }
  }
  /** Con dạng mảng nút: mảnh (`nodeType` 11) thì là các con của nó. */
  _tach(node) {
    if (node.nodeType === 11) { return node._con.slice(); }
    return [node];
  }
  insertBefore(node, truoc) {
    if (truoc && truoc.parentNode !== this) { throw new Error('insertBefore: nút mốc không phải con của nút này'); }
    this._tach(node).forEach((n) => {
      if (n.parentNode) { n.parentNode.removeChild(n); }
      n.parentNode = this;
      const i = truoc ? this._con.indexOf(truoc) : -1;
      if (i < 0) { this._con.push(n); } else { this._con.splice(i, 0, n); }
    });
    return node;
  }
  appendChild(node) { return this.insertBefore(node, null); }
  append(...nodes) { nodes.forEach((n) => this.appendChild(typeof n === 'string' ? this.ownerDocument.createTextNode(n) : n)); }
  removeChild(node) {
    const i = this._con.indexOf(node);
    if (i < 0) { throw new Error('removeChild: nút không phải con của nút này'); }
    this._con.splice(i, 1);
    node.parentNode = null;
    if (this.ownerDocument && this.ownerDocument.activeElement && node.contains(this.ownerDocument.activeElement)) { this.ownerDocument.activeElement = null; }
    return node;
  }
  replaceChild(moi, cu) { this.insertBefore(moi, cu); this.removeChild(cu); return cu; }
  remove() { if (this.parentNode) { this.parentNode.removeChild(this); } }
  contains(node) {
    if (!node) { return false; }
    for (let n = node; n; n = n.parentNode) { if (n === this) { return true; } }
    return false;
  }
  get children() { return this._con.filter((n) => n.nodeType === 1); }
  get firstElementChild() { return this.children[0] || null; }
  get lastElementChild() { const c = this.children; return c[c.length - 1] || null; }
  get childElementCount() { return this.children.length; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    const nhom = phanTichBoChon(sel);
    const ra = [];
    const di = (node) => node._con.forEach((c) => { if (c.nodeType === 1) { if (khopNhom(c, nhom, this)) { ra.push(c); } di(c); } });
    di(this);
    return ra;
  }
  get innerHTML() { return this._con.map(inNut).join(''); }
  set innerHTML(v) {
    this._con.slice().forEach((n) => this.removeChild(n));
    this.appendChild(this.ownerDocument.parseHtml(String(v == null ? '' : v)));
  }
}
GiaNode.ELEMENT_NODE = 1; GiaNode.TEXT_NODE = 3; GiaNode.COMMENT_NODE = 8; GiaNode.DOCUMENT_NODE = 9; GiaNode.DOCUMENT_FRAGMENT_NODE = 11;

class GiaText extends GiaNode {
  constructor(text, owner, type) { super(type || 3, owner); this.nodeValue = String(text); }
  get nodeName() { return this.nodeType === 8 ? '#comment' : '#text'; }
  get data() { return this.nodeValue; }
  set data(v) { this.nodeValue = String(v); }
  get textContent() { return this.nodeType === 8 ? '' : this.nodeValue; }
  set textContent(v) { this.nodeValue = String(v == null ? '' : v); }
  cloneNode() { return new GiaText(this.nodeValue, this.ownerDocument, this.nodeType); }
}

class GiaFragment extends GiaNode {
  constructor(owner) { super(11, owner); }
  get nodeName() { return '#document-fragment'; }
  cloneNode(sau) { const f = new GiaFragment(this.ownerDocument); if (sau) { this._con.forEach((c) => f.appendChild(c.cloneNode(true))); } return f; }
}

class GiaElement extends GiaNode {
  constructor(tag, owner) {
    super(1, owner);
    this.localName = String(tag || 'div').toLowerCase();
    this.tagName = this.localName.toUpperCase();
    this.namespaceURI = NS_HTML;
    this._attrs = [];
    this.listeners = {};
    this.style = {};
    this.clientHeight = 0; this.scrollHeight = 0; this.offsetWidth = 0; this.offsetHeight = 0;
    this.selectionStart = 0; this.selectionEnd = 0;
    const self = this;
    const lop = () => self.className.split(/\s+/).filter(Boolean);
    this.classList = {
      add: (...ten) => { const v = lop(); ten.forEach((t) => { if (v.indexOf(t) < 0) { v.push(t); } }); self.className = v.join(' '); },
      remove: (...ten) => { self.className = lop().filter((t) => ten.indexOf(t) < 0).join(' '); },
      toggle: (ten, ep) => { const bat = ep === undefined ? lop().indexOf(ten) < 0 : !!ep; if (bat) { self.classList.add(ten); } else { self.classList.remove(ten); } return bat; },
      contains: (ten) => lop().indexOf(ten) >= 0
    };
  }
  get nodeName() { return this.tagName; }
  get attributes() {
    return this._attrs.map((a) => ({ name: a.name, value: a.value, cloneNode() { return { name: a.name, value: a.value }; } }));
  }
  getAttribute(ten) { const a = this._attrs.find((x) => x.name === ten); return a ? a.value : null; }
  hasAttribute(ten) { return this._attrs.some((x) => x.name === ten); }
  setAttribute(ten, giaTri) {
    const v = String(giaTri);
    const a = this._attrs.find((x) => x.name === ten);
    if (a) { a.value = v; } else { this._attrs.push({ name: ten, value: v }); }
    if (ten === 'style') { this.style = {}; docStyle(this.style, v); }
  }
  setAttributeNode(attr) { this.setAttribute(attr.name, attr.value); }
  removeAttribute(ten) { this._attrs = this._attrs.filter((x) => x.name !== ten); if (ten === 'style') { this.style = {}; } }
  get id() { return this.getAttribute('id') || ''; }
  set id(v) { this.setAttribute('id', v); }
  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', v); }
  get title() { return this.getAttribute('title') || ''; }
  set title(v) { this.setAttribute('title', v); }
  get placeholder() { return this.getAttribute('placeholder') || ''; }
  set placeholder(v) { this.setAttribute('placeholder', v); }
  get type() { return this.localName === 'input' ? String(this.getAttribute('type') || 'text').toLowerCase() : (this.localName === 'button' ? String(this.getAttribute('type') || 'submit') : this.getAttribute('type') || ''); }
  set type(v) { this.setAttribute('type', v); }
  _co(ten, bat) { if (bat) { if (!this.hasAttribute(ten)) { this.setAttribute(ten, ''); } } else { this.removeAttribute(ten); } }
  get hidden() { return this.hasAttribute('hidden'); }
  set hidden(v) { this._co('hidden', !!v); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this._co('disabled', !!v); }
  get readOnly() { return this.hasAttribute('readonly'); }
  set readOnly(v) { this._co('readonly', !!v); }
  /** `checked`/`selected` sống: chưa ai đặt thì theo thuộc tính, đặt rồi thì tách khỏi thuộc tính như trình duyệt. */
  get checked() { return this._checked === undefined ? this.hasAttribute('checked') : this._checked; }
  set checked(v) { this._checked = !!v; }
  get selected() { return this._selected === undefined ? this.hasAttribute('selected') : this._selected; }
  set selected(v) { this._selected = !!v; }
  get value() {
    if (this._value !== undefined) { return this._value; }
    if (this.localName === 'textarea') { return this.textContent; }
    if (this.localName === 'select') { const o = this.querySelectorAll('option'); const c = o.find((x) => x.selected) || o[0]; return c ? c.value : ''; }
    if (this.localName === 'option') { return this.hasAttribute('value') ? this.getAttribute('value') : this.textContent; }
    return this.getAttribute('value') || '';
  }
  set value(v) {
    this._value = String(v == null ? '' : v);
    this.selectionStart = this.selectionEnd = this._value.length;
  }
  setSelectionRange(dau, cuoi) {
    if (!(this.localName === 'textarea' || (this.localName === 'input' && O_CHU.has(this.type)))) { throw new Error('setSelectionRange trên ô không phải ô chữ'); }
    const n = this.value.length;
    this.selectionStart = Math.min(dau, n); this.selectionEnd = Math.min(Math.max(cuoi, dau), n);
  }
  get nextElementSibling() { let n = this.nextSibling; while (n && n.nodeType !== 1) { n = n.nextSibling; } return n; }
  get previousElementSibling() { let n = this.previousSibling; while (n && n.nodeType !== 1) { n = n.previousSibling; } return n; }
  get outerHTML() { return inNut(this); }
  cloneNode(sau) {
    const e = new GiaElement(this.localName, this.ownerDocument);
    this._attrs.forEach((a) => e.setAttribute(a.name, a.value));
    if (sau) { this._con.forEach((c) => e.appendChild(c.cloneNode(true))); }
    return e;
  }
  matches(sel) { return khopNhom(this, phanTichBoChon(sel), null); }
  closest(sel) {
    const nhom = phanTichBoChon(sel);
    for (let n = this; n && n.nodeType === 1; n = n.parentNode) { if (khopNhom(n, nhom, null)) { return n; } }
    return null;
  }
  addEventListener(ten, fn) { themNghe(this.listeners, ten, fn); }
  removeEventListener() {}
  /** Bắn sự kiện nổi bọt từ nút này lên tới `document`, như trình duyệt; ca test dùng để thử bộ nghe chung gắn ở gốc. */
  dispatchEvent(evt) {
    const e = Object.assign({ bubbles: true, defaultPrevented: false }, evt);
    e.target = e.target || this;
    e.preventDefault = () => { e.defaultPrevented = true; };
    e.stopPropagation = () => { e._dung = true; };
    for (let n = this; n && !e._dung; n = n.parentNode) {
      e.currentTarget = n;
      const fn = n.listeners && n.listeners[e.type];
      if (fn) { fn(e); }
      if (!e.bubbles) { break; }
    }
    return !e.defaultPrevented;
  }
  focus() { this.focused = true; this.ownerDocument.activeElement = this; }
  blur() { if (this.ownerDocument.activeElement === this) { this.ownerDocument.activeElement = null; } }
  getBoundingClientRect() { return this.rect || { left: 10, top: 20, bottom: 40, right: 110 }; }
  scrollIntoView() {}
}

function docStyle(dich, chuoi) {
  String(chuoi).split(';').forEach((phan) => {
    const cap = phan.split(':');
    if (cap.length < 2) { return; }
    const ten = cap[0].trim();
    const giaTri = cap.slice(1).join(':').trim();
    dich[ten] = giaTri;
    if (ten === 'max-width' && dich.width === undefined) { dich.width = giaTri; }
  });
}

function inNut(n) {
  if (n.nodeType === 3) { return thoatChu(n.nodeValue); }
  if (n.nodeType === 8) { return '<!--' + n.nodeValue + '-->'; }
  if (n.nodeType === 11) { return n.innerHTML; }
  const mo = '<' + n.localName + n._attrs.map((a) => ' ' + a.name + '="' + thoatThuocTinh(a.value) + '"').join('') + '>';
  return THE_RONG.has(n.localName) ? mo : mo + n.innerHTML + '</' + n.localName + '>';
}

class GiaDocument extends GiaNode {
  constructor() {
    super(9, null);
    this.ownerDocument = null;
    this.listeners = {};
    this.activeElement = null;
    this.documentElement = new GiaElement('html', this);
    this.appendChild(this.documentElement);
    this.body = new GiaElement('body', this);
    this.documentElement.appendChild(this.body);
  }
  get nodeName() { return '#document'; }
  createElement(tag) { return new GiaElement(tag, this); }
  createElementNS(ns, tag) { const e = new GiaElement(tag, this); e.namespaceURI = ns; return e; }
  createTextNode(text) { return new GiaText(text, this); }
  createDocumentFragment() { return new GiaFragment(this); }
  importNode(node, sau) { return node.cloneNode(sau); }
  createRange() { return { createContextualFragment: (html) => this.parseHtml(html) }; }
  /** Phân tích HTML thành mảnh: thẻ, thuộc tính có nháy, thẻ rỗng, `/>`, chú thích, chữ đã giải mã thực thể; ruột `textarea` là chữ thô. */
  parseHtml(html) {
    const manh = new GiaFragment(this);
    const ngan = [manh];
    const s = String(html || '');
    const mo = /<!--([\s\S]*?)-->|<\/([a-z][-\w]*)\s*>|<([a-z][-\w]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+|<)/gi;
    let m;
    while ((m = mo.exec(s)) !== null) {
      const dinh = ngan[ngan.length - 1];
      if (m[1] !== undefined) { dinh.appendChild(new GiaText(m[1], this, 8)); continue; }
      if (m[2] !== undefined) {
        const ten = m[2].toLowerCase();
        for (let k = ngan.length - 1; k > 0; k -= 1) { if (ngan[k].localName === ten) { ngan.length = k; break; } }
        continue;
      }
      if (m[3] !== undefined) {
        const el = new GiaElement(m[3], this);
        (m[4] || '').replace(/([^\s=>\/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g, (all, ten, tho) => {
          if (el.hasAttribute(ten)) { return all; }
          el.setAttribute(ten, tho === undefined ? '' : giaiMa(String(tho).replace(/^(["'])([\s\S]*)\1$/, '$2')));
          return all;
        });
        dinh.appendChild(el);
        if (el.localName === 'textarea') {
          const het = s.toLowerCase().indexOf('</textarea>', mo.lastIndex);
          const ruot = s.slice(mo.lastIndex, het < 0 ? s.length : het);
          if (ruot) { el.appendChild(new GiaText(giaiMa(ruot.replace(/^\n/, '')), this)); }
          mo.lastIndex = het < 0 ? s.length : het + '</textarea>'.length;
          continue;
        }
        if (!THE_RONG.has(el.localName) && !m[5]) { ngan.push(el); }
        continue;
      }
      dinh.appendChild(new GiaText(giaiMa(m[6]), this));
    }
    return manh;
  }
  getElementById(id) {
    const tim = (n) => { for (const c of n._con) { if (c.nodeType === 1) { if (c.getAttribute('id') === String(id)) { return c; } const r = tim(c); if (r) { return r; } } } return null; };
    return tim(this);
  }
  addEventListener(ten, fn) { themNghe(this.listeners, ten, fn); }
  removeEventListener() {}
  addRoot(id) { const goc = this.createElement('div'); goc.id = id; this.body.appendChild(goc); return goc; }
}

/** `CSS.escape` tối thiểu mà idiomorph cần để dựng bộ chọn `[id="…"]`. */
const CSS = { escape: (s) => String(s).replace(/["\\]/g, '\\$&') };

/** Các tên toàn cục mà trình duyệt luôn có và thư viện so khớp dùng (`instanceof Element`, `Node.ELEMENT_NODE`, `CSS.escape`). */
/** Sự kiện tạo bằng `new Event(...)` như mã client phát (ví dụ `inputsFill` báo bộ nghe chung). */
class GiaEvent {
  constructor(type, init) { this.type = type; this.bubbles = !!(init && init.bubbles); }
}

const TOAN_CUC_DOM = { Node: GiaNode, Element: GiaElement, Document: GiaDocument, CSS: CSS, Event: GiaEvent };

function domGia() {
  const document = new GiaDocument();
  const root = document.addRoot('sidebar-root');
  return { document, root, window: { innerWidth: 300, innerHeight: 800 } };
}

module.exports = { GiaNode, GiaElement, GiaDocument, GiaText, GiaFragment, TOAN_CUC_DOM, domGia };
