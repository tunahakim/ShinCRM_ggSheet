/** Kiểm hợp đồng component: Sync phải dùng lõi UI chung, chỉ giữ lớp đặc thù cho pipeline. */
const { docTep } = require('../../lib/load-gas');
const { section, check } = require('../../lib/assert');
const { nguonDongBo } = require('../../lib/sidebar/tep-dong-bo');

const LEGACY_GENERIC_CLASSES = [
  'shin-sync-form-field',
  'shin-sync-form-label',
  'shin-sync-form-actions',
  'shin-sync-muted',
  'shin-sync-preview-row',
  'shin-sync-toggle',
  'shin-sync-switch',
  'shin-sync-pass-row',
  'shin-sync-warning',
  'shin-sync-error-message',
  'shin-sync-settings-label'
];

const REMOVED_DUPLICATE_LAYOUT_CLASSES = [
  'shin-sync-section',
  'shin-sync-content-disabled',
  'shin-sync-loading',
  'shin-sync-preview',
  'shin-sync-audit',
  'shin-sync-status-card',
  'shin-sync-issues-card',
  'shin-sync-results-body',
  'shin-sync-run-details',
  'shin-sync-conflict-screen'
];

const REMOVED_SYNC_SHELL_PATTERNS = [
  /id=["']fbm-sync-screen["']/,
  /id=["']fbm-sync-content["']/,
  /id=["']fbm-sync-shell-header-region["']/,
  /id=["']fbm-sync-shell-nav-region["']/,
  /\.shin-sync-screen(?:[ {,.]|$)/,
  /\.shin-sync-screen-content(?:[ {,.]|$)/
];

function chay(so) {
  section('FBM sync — component dùng chung');
  const { source, all } = nguonDongBo();
  const common = docTep('client/ui/uiBuilder.html') + docTep('client/ui/uiComponents.html');
  const engine = docTep('client/ui/renderEngine.html');
  const frame = docTep('client/style/frame.html');
  const styles = docTep('client/style/components.html');
  const cardActionsCss = styles.slice(styles.indexOf('.shin-card-actions {'), styles.indexOf('/* Nút trong hàng tiêu đề card'));
  const sidebar = docTep('client/Sidebar.html');
  const popup = docTep('client/ui/popupList.html');
  const combo = docTep('client/ui/combo.html');
  const search = docTep('client/ui/search.html');
  const menu = docTep('client/ui/menu.html');

  check(so, 'FBM dung shell bon vung chung, khong con overlay hoac vung cuon rieng',
    [REMOVED_SYNC_SHELL_PATTERNS.filter((pattern) => pattern.test(all + '\n' + sidebar)).map((pattern) => pattern.source),
      sidebar.indexOf('id="sidebar-header"') >= 0,
      sidebar.indexOf('id="sidebar-info"') >= 0,
      sidebar.indexOf('id="sidebar-body"') >= 0,
      sidebar.indexOf('id="sidebar-footer"') >= 0],
    [[], true, true, true, true]);
  check(so, 'menu FBM dung PopupList de neo va gioi han theo viewport',
    [source['client/sync/fbmSyncShell.html'].indexOf('PopupList.show(nav, navTrigger') >= 0,
      source['client/sync/fbmSyncShell.html'].indexOf('top:var(--shin-header-height)') === -1,
      source['client/sync/fbmSyncShell.html'].indexOf('max-height:min(66.666vh, calc(100vh - var(--shin-header-height) - var(--shin-gap-2)))') === -1],
    [true, true, true]);
  check(so, 'PopupList la component duy nhat quan ly vo popup, kich thuoc va click ra ngoai',
    [popup.indexOf('function closeAll(') >= 0,
      popup.indexOf('function place(') >= 0,
      popup.indexOf("document.addEventListener('click'") >= 0,
      styles.indexOf('.shin-popup-list { position: fixed;') >= 0],
    [true, true, true, true]);

  check(so, 'mọi popup dùng hợp đồng PopupList duy nhất, không còn style popup riêng',
    [styles.indexOf('font-family: inherit;') >= 0,
      styles.indexOf('font-size: var(--shin-text-md);') >= 0,
      styles.indexOf('font-weight: 400;') >= 0,
      styles.indexOf('line-height: var(--shin-line-height);') >= 0,
      styles.indexOf('padding: 6px 10px;') >= 0,
      styles.indexOf('border-bottom: 1px solid var(--shin-border-faint);') >= 0,
      styles.indexOf('.shin-popup-item:last-child { border-bottom: 0; }') >= 0,
      styles.indexOf('color: var(--shin-text);') >= 0,
      styles.indexOf('.shin-popup-item:hover { background: var(--shin-bg-hover); }') >= 0,
      styles.indexOf('.shin-popup-item.is-active') >= 0,
      styles.indexOf('background: var(--shin-primary-soft); color: var(--shin-primary-dark);') >= 0,
      styles.indexOf('background: var(--shin-primary-soft); color: var(--shin-primary-dark); font-weight: 700;') === -1,
      frame.indexOf('.shin-popup-list {') === -1,
      styles.indexOf('.shin-menu-item') === -1,
      styles.indexOf('.shin-choice-item.is-selected') === -1,
      source['client/sync/fbmSyncShell.html'].indexOf('shin-sync-nav') === -1,
      menu.indexOf('shin-menu-item') === -1,
      popup.indexOf("cl.add('shin-popup-item')") >= 0],
    [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true]);
  check(so, 'Combo, Menu và Choice mở popup và ghi giá trị qua đúng một công cụ của PopupList (open, commit), không tự đổ dòng, hiện, bật aria-expanded hay phát change',
    [combo.indexOf('PopupList.open(box, inp') >= 0 && combo.indexOf('PopupList.commit(inp') >= 0,
      menu.indexOf('PopupList.open(layer, trigger') >= 0 && menu.indexOf('PopupList.open(box, trigger') >= 0 && menu.indexOf('PopupList.commit(trigger') >= 0,
      /PopupList\.(?:fill|show)\(|aria-expanded', 'true'|new Event\('change'/.test(combo + menu) === false,
      search.indexOf('PopupList.') === -1,
      (combo + search + menu).indexOf('box.style.left =') === -1,
      (combo + search + menu).indexOf("createElement('button')") === -1],
    [true, true, true, true, true, true]);
  check(so, 'PopupList la noi duy nhat dong popup khi click ngoai',
    [source['client/sync/fbmSync.html'].indexOf('PopupList.closeAll(null)') === -1,
      menu.indexOf('PopupList.closeAll(null)') === -1],
    [true, true]);

  check(so, 'core khai đủ Block helper dùng chung cho Sync',
    ['Box', 'RowGroup', 'ActionStack', 'Card', 'Row', 'Text', 'Field', 'Button', 'Icon', 'Check', 'StandaloneControl', 'StandaloneField', 'Notice', 'Input', 'Toggle'].every((name) => common.indexOf('function ' + name + '(') >= 0),
    true);
  check(so, 'renderer StandaloneControl dùng lớp input/toggle chung, không có lớp Sync riêng',
    [engine.indexOf("'shin-input'") >= 0, engine.indexOf("'shin-toggle-control'") >= 0, engine.indexOf('shin-sync-') === -1],
    [true, true, true]);
  check(so, 'các lựa chọn cố định dùng menu trigger, không dùng nhầm combo input',
    [engine.indexOf("kind === 'menu'") >= 0,
      source['client/schema/sync/screens/run.html'].indexOf("id: 'fbm-sync-mode', label:") >= 0 && source['client/schema/sync/screens/run.html'].indexOf("kind: 'menu'") >= 0,
      source['client/schema/sync/screens/settings.html'].indexOf("directionId: 'fbm-sync-background-direction'") >= 0,
      source['client/sync/fbmSyncAuditScreen.html'].indexOf("schema.ids.bulk, bind: 'fbm.conflict.bulk', kind: 'menu'") >= 0],
    [true, true, true, true]);
  check(so, 'mọi màn Sync dùng field độc lập chung cho control ngoài DATA_SCHEMA',
    [source['client/sync/screens/account.html'].indexOf('StandaloneField(') >= 0,
      source['client/sync/screens/settings.html'].indexOf('StandaloneField(') >= 0,
      source['client/sync/screens/run.html'].indexOf('StandaloneField(') >= 0,
      source['client/sync/fbmSyncSettingsScreen.html'].indexOf('StandaloneField(') >= 0],
    [true, true, true, true]);
  check(so, 'các hàng thao tác dùng Row chung để tự chia đều',
    [source['client/sync/fbmSyncUiSchema.html'].indexOf('singleAction: function') >= 0,
      source['client/sync/fbmSyncUiSchema.html'].indexOf('FBM_SYNC_ACCOUNT_UI') >= 0,
      source['client/sync/fbmSyncAuditScreen.html'].indexOf('Row({ className: classes.singleAction') >= 0,
      source['client/sync/fbmSyncUiSchema.html'].indexOf('FBM_SYNC_RESULTS_UI') >= 0],
    [true, true, true, true]);
  check(so, 'card cấu hình dùng hàng action và style sửa chung, không tự đặt kích thước từng màn',
    [source['client/sync/fbmSyncConfigEditor.html'].indexOf('function fbmSyncConfigButtonRow(') >= 0,
      source['client/sync/screens/account.html'].indexOf("fbmSyncConfigTitleActions('connection')") >= 0,
      source['client/sync/fbmSyncSettingsScreen.html'].indexOf("fbmSyncConfigIsEditing('connection')") >= 0,
      engine.indexOf("Row({ className: 'shin-card-actions'") >= 0 && styles.indexOf('.shin-card-actions > * { flex: 0 0 auto; }') >= 0 && (cardActionsCss.match(/}/g) || []).length === 2,
      styles.indexOf('.shin-button.shin-config-edit') >= 0,
      styles.indexOf('.shin-button.shin-config-edit { border-color: var(--shin-bg-hover); background: var(--shin-bg-hover); color: var(--shin-text); }') >= 0,
      styles.indexOf('.shin-button.shin-config-edit:hover { border-color: var(--shin-bg-hover-strong); background: var(--shin-bg-hover-strong); }') >= 0,
      styles.indexOf('.shin-card-head .shin-icon.shin-config-save') >= 0,
      styles.indexOf('.shin-card-head .shin-icon.shin-config-cancel') >= 0],
    [true, true, true, true, true, true, true, true, true]);
  check(so, 'Sync không tạo DOM trực tiếp trong renderer component',
    [all.indexOf('document.createElement') === -1, all.indexOf('.innerHTML') === -1, all.indexOf('.appendChild') === -1],
    [true, true, true]);
  check(so, 'Sync không còn bản sao lớp generic của ShinCRM độc lập',
    LEGACY_GENERIC_CLASSES.filter((name) => all.indexOf(name) >= 0),
    []);
  check(so, 'Sync không còn lớp layout/trạng thái trùng với component dùng chung',
    REMOVED_DUPLICATE_LAYOUT_CLASSES.filter((name) => all.indexOf(name) >= 0),
    []);
  check(so, 'lớp generic notice/form/toggle/value/pagination nằm ở components chung',
    ['shin-form-field', 'shin-toggle-row', 'shin-toggle-control', 'shin-notice', 'shin-kv-label', 'shin-pagination', 'shin-section', 'shin-content-disabled', 'shin-loading'].every((name) => styles.indexOf(name) >= 0),
    true);
}

module.exports = { chay };
