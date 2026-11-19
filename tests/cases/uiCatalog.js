/**
 * Bảng đăng ký danh mục `UI_CATALOG` (`client/ui/uiCatalog.html`): bảng tự nhất quán, builder từ chối khóa ngoài bảng, bộ vẽ ra đúng lớp của bảng, và mọi lớp bố cục bảng sinh đều có phần hiện thực trong CSS.
 *
 * Đọc chính bảng chứ không chép lại danh sách component: thêm một dòng vào bảng thì các phép kiểm ở đây tự phủ dòng đó.
 */

const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { docTep } = require('../lib/load-gas');
const { dungHop } = require('../lib/dung-hop');
const { lopCoLuat } = require('../lib/quet/lop-css');
const { section, check, checkThrows, ghiLoiNap } = require('../lib/assert');

/** Dựng thử một component với một khóa; trả `true` nếu builder nhận. */
function nhan(hop, ten, khoa) {
  try { hop.uiBlock(ten, { [khoa]: 'x' }); return true; } catch (e) { return false; }
}

function chay(so) {
  section('Bảng đăng ký danh mục — một chỗ quyết tên, khóa, bố cục, lớp');

  let hop;
  try {
    hop = napTheoSidebar(['client/ram/screenState.html', 'client/ui/uiCatalog.html', 'client/ui/uiBuilder.html', 'client/ui/screenBuild.html', 'client/ui/icons.html',
      'client/util/valueText.html', 'client/schema/schemaAccess.html', 'client/ui/renderEngine.html']);
    hop.Schema = hop.buildSchema(dungHop().hop.DATA_SCHEMA);
  } catch (err) {
    return ghiLoiNap(so, 'nạp bảng đăng ký cùng builder và bộ vẽ', err);
  }
  const ten = Object.keys(hop.UI_CATALOG);
  const L = (t) => hop.uiCatalogLayoutClasses(t).join(' ');

  const hong = [];
  ten.forEach((t) => { try { hop.uiCatalogLayoutClasses(t); } catch (e) { hong.push(t + ': ' + e.message); } });
  check(so, 'mọi dòng của bảng có bố cục hợp lệ (giá trị lạ thì ném lỗi, không lặng lẽ về mặc định)', hong, []);
  checkThrows(so, 'tên component lạ bị chặn kèm danh sách tên', () => hop.uiBlock('Hop', {}), 'Danh mục không có component "Hop"');

  check(so, 'builder từ chối `style` và khóa lạ ở mọi component', ten.filter((t) => nhan(hop, t, 'style') || nhan(hop, t, 'khoaLa')), []);
  check(so, 'chỉ component còn khai tham số cũ mới nhận `className`',
    ten.filter((t) => nhan(hop, t, 'className')), ten.filter((t) => (hop.UI_CATALOG[t].legacyParams || []).indexOf('className') >= 0));
  check(so, 'mỗi vai có đúng một component gốc, và Block(spec, vai) dựng đúng nó',
    hop.BLOCK_ROLES.map((v) => hop.Block({}, v).component), hop.BLOCK_ROLES.map((v) => hop.BLOCK_ROLE_COMPONENTS[v]));

  // Mọi lớp bố cục bảng có thể sinh phải có luật CSS, nếu không component nhận lớp mà không đổi gì trên màn.
  const css = new Set(lopCoLuat(docTep('client/style/components.html')));
  check(so, 'mọi lớp bố cục của bảng có luật trong components.html', hop.uiCatalogAllLayoutClasses().filter((lop) => !css.has(lop)), []);

  check(so, 'ngầm định Block khai một lần: dọc, giãn ngang, khoảng cấp khối, không đệm',
    [L('Box'), L('CardBody')], ['shin-b shin-box shin-l-v shin-l-gap-block', 'shin-b shin-l-v shin-l-gap-block']);
  check(so, 'phần tử lá không mang lớp bố cục xếp con', [L('Text'), L('Button')], ['shin-b shin-text', 'shin-b shin-button']);

  check(so, 'độ rộng ô: bốn giá trị có tên ra lớp, giá trị cũ px/% không ra lớp (bộ vẽ cũ còn đặt style)',
    ['fill', 'fit', 'fixed', { ratio: 3 }, '65%', 120].map((w) => hop.uiCatalogCellClass(w)), ['', 'shin-w-fit', 'shin-w-fixed', 'shin-w-ratio-3', '', '']);
  checkThrows(so, 'tỉ lệ ngoài 1–6 bị chặn', () => hop.uiCatalogCellClass({ ratio: 9 }), 'n nguyên từ 1 tới 6');
  checkThrows(so, 'độ rộng gõ sai thì nổ, không lặng lẽ thành fill', () => hop.uiCatalogCellClass('fitt'), 'không hợp lệ');
  const o = hop.renderNode(hop.Row([hop.Text({ text: 'a', spatialConfig: { width: 'fit' } })]), null);
  check(so, 'ô khai độ rộng có tên ra lớp, không ra style nội tuyến', [o.indexOf('shin-w-fit') > 0, o.indexOf('style=') === -1], [true, true]);

  check(so, 'hàng bày đủ con theo đúng thứ tự khai, lớp lấy từ bảng',
    hop.renderNode(hop.Row([hop.Text('a'), hop.Text('b')]), null),
    '<div class="' + L('Row') + '"><div class="' + L('Text') + '">a</div><div class="' + L('Text') + '">b</div></div>');

  hop.SLOTS = { activityList: () => [hop.Text('x')] };
  const card = hop.renderNode(hop.Card({
    title: 'LỊCH SỬ LÀM VIỆC',
    titleActions: [{ icon: 'refresh', tooltip: 'Làm mới', action: 'refreshData' }],
    elements: 'activityList',
    spatialConfig: { maxHeight: '160px', overflow: 'collapse', collapsedLines: 3 }
  }), { entity: 'activity' });
  check(so, 'card: thân là khung chứa CardBody mang style không gian, nên hàng tiêu đề không bị cuộn mất',
    [card.indexOf('<section class="' + L('Card') + '">') === 0,
      card.indexOf('<div class="' + L('CardBody') + '" style="overflow: hidden; max-height: 160px" data-collapse="3">') > 0,
      card.indexOf('shin-card-title">LỊCH SỬ LÀM VIỆC') > 0,
      card.indexOf('<div class="' + L('Row') + ' shin-card-actions">') > 0],
    [true, true, true, true]);
}

module.exports = { chay };
