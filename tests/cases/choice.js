/** `Choice` (dạng của `Menu` ghi giá trị): nút mở danh sách dùng chung, không phải ô combo. */
const { taoHopCat } = require('../lib/load-gas');
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { domGia } = require('../lib/dom-gia');
const { section, check, ghiLoiNap } = require('../lib/assert');

function chay(so) {
  section('UI — menu chọn dùng trigger button');
  const dom = domGia();
  const body = dom.document.createElement('div');
  body.id = 'sidebar-body';
  body.rect = { top: 0, bottom: 700, left: 0, right: 300 };
  dom.root.appendChild(body);
  const hop = napTheoSidebar(['client/ui/uiCatalog.html', 'client/ui/uiBuilder.html', 'client/ui/renderEngine.html', 'client/ui/uiComponents.html', 'client/ui/renderControls.html', 'client/ui/popupList.html', 'client/ui/popupKeys.html', 'client/ui/popupSource.html', 'client/ui/menu.html'], taoHopCat({ document: dom.document, window: dom.window }));
  hop.RENDER_REGIONS = { body: 'sidebar-body' };

  const html = hop.renderNode(hop.Choice({
    id: 'choice-mode',
    bind: 'fbm.run.mode',
    options: [{ value: 'read', label: 'Lấy từ FBM → ShinCRM' }, { value: 'push', label: 'Đẩy từ ShinCRM → FBM' }],
    value: 'read',
    label: 'Loại đồng bộ'
  }), null);
  check(so, 'menu chọn render thành button, không phải input combo',
    [html.indexOf('data-standalone-menu="1"') > 0, html.indexOf('class="shin-choice-trigger"') > 0, html.indexOf('<input') === -1, html.indexOf('class="shin-popup-list"') > 0],
    [true, true, true, true]);

  body.innerHTML = html;
  const trigger = dom.document.getElementById('choice-mode');
  const list = dom.root.querySelector('.shin-popup-list');
  list.hidden = true;
  hop.DISPATCH_ROOT_ID = 'sidebar-root';
  hop.menuInstall();
  hop.root = dom.root;
  dom.root.listeners.click({ target: trigger, preventDefault() {} });
  check(so, 'click trigger mở popup và không bôi đen/chọn text input',
    [list.hidden, trigger.getAttribute('aria-expanded'), list.children.length, trigger.tagName],
    [false, 'true', 2, 'BUTTON']);

  const second = list.children[1];
  const doi = [];
  trigger.addEventListener('change', (e) => doi.push(e.target.getAttribute('data-value')));
  dom.root.listeners.click({ target: second, preventDefault() {} });
  check(so, 'click một dòng cập nhật data-value và nhãn trigger, phát đúng một change mang giá trị mới',
    [trigger.getAttribute('data-value'), trigger.querySelector('.shin-choice-label').textContent, list.hidden, trigger.getAttribute('aria-expanded'), doi],
    ['push', 'Đẩy từ ShinCRM → FBM', true, 'false', ['push']]);

  dom.root.listeners.keydown({ target: trigger, key: 'ArrowDown', keyCode: 40, preventDefault() {} });
  check(so, 'mũi tên bàn phím mở lại menu dùng chung',
    [list.hidden, trigger.getAttribute('aria-expanded')],
    [false, 'true']);
  dom.root.listeners.keydown({ target: trigger, key: 'Escape', keyCode: 27, preventDefault() {} });
  check(so, 'Escape đóng menu mà không làm đổi lựa chọn',
    [list.hidden, trigger.getAttribute('data-value')],
    [true, 'push']);
  dom.root.listeners.click({ target: trigger, preventDefault() {} });
  const outside = dom.document.createElement('div');
  dom.document.listeners.click({ target: outside });
  check(so, 'PopupList tự đóng popup khi bấm ra ngoài',
    [list.hidden, trigger.getAttribute('aria-expanded')],
    [true, 'false']);
}

module.exports = { chay };
