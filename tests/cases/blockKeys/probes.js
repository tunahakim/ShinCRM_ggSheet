/** Bảng đầu dò của `tests/cases/blockKeys.js`: dữ liệu, tách khỏi phần kiểm để thêm vai mới chỉ phải sửa ở đây. */

/**
 * Một đầu dò cho mỗi cặp (vai, khóa): `nen` là phần khai tối thiểu để node vẽ được, `khoa` và `gia` là thứ thêm vào.
 *
 * Giá trị đầu dò chọn theo hai luật: phải hợp lệ với `Block` và với engine, và phải khác hẳn mặc định để chuỗi HTML đổi thấy được.
 */
const DAU_DO = [
  // Sáu khóa chung. Kiểm trên vai `box` là đủ cho năm khóa đầu vì `renderNodeAttrs` xử lý chúng theo cùng một đường cho mọi vai;
  // ba ngoại lệ có thật của hàm đó thì kiểm riêng ngay dưới, vì mỗi ngoại lệ là một quyết định thiết kế chứ không phải một chỗ bỏ sót.
  { vai: 'box', khoa: 'id', nen: {}, gia: 'shin-thu' },
  { vai: 'box', khoa: 'className', nen: {}, gia: 'shin-thu-lop' },
  { vai: 'box', khoa: 'spatialConfig', nen: {}, gia: { maxHeight: 120 } },
  { vai: 'box', khoa: 'action', nen: {}, gia: 'reloadAll' },
  { vai: 'box', khoa: 'menu', nen: {}, gia: [{ label: 'Một mục', action: 'reloadAll' }] },
  { vai: 'box', khoa: 'pick', nen: {}, gia: 'KH-001' },
  { vai: 'box', khoa: 'data', nen: {}, gia: { 'test-key': 'value' } },
  { vai: 'box', khoa: 'ariaValueNow', nen: {}, gia: '50' },
  { vai: 'box', khoa: 'hidden', nen: {}, gia: true },

  // Ba ngoại lệ của `renderNodeAttrs`: khóa không lên thẻ ngoài, nhưng phải lên thẻ trong — bỏ hẳn thì mới là lỗi.
  { vai: 'card', khoa: 'spatialConfig', nen: {}, gia: { maxHeight: 120 } },
  { vai: 'field', khoa: 'action', nen: { field: 'customer.note' }, gia: 'openNoteForm' },

  // Khóa riêng của từng vai. Ba vai chứa con nhận `elements`, bốn vai có chữ nhận `label`.
  { vai: 'box', khoa: 'elements', nen: {}, gia: [{ role: 'text', text: 'con' }] },
  { vai: 'row', khoa: 'elements', nen: {}, gia: [{ role: 'text', text: 'con' }] },
  { vai: 'card', khoa: 'elements', nen: {}, gia: [{ role: 'text', text: 'con' }] },
  { vai: 'card', khoa: 'title', nen: {}, gia: 'GHI CHÚ' },
  { vai: 'card', khoa: 'titleActions', nen: {}, gia: [{ icon: 'pencil', label: 'Sửa', action: 'openNoteForm' }] },
  { vai: 'text', khoa: 'text', nen: {}, gia: 'một dòng chữ' },
  { vai: 'field', khoa: 'field', nen: { field: 'customer.note' }, gia: 'customer.phone' },
  { vai: 'field', khoa: 'width', nen: { field: 'customer.note' }, gia: '65%' },
  { vai: 'field', khoa: 'label', nen: { field: 'customer.note' }, gia: 'Ghi chú riêng' },
  { vai: 'icon', khoa: 'icon', nen: { icon: 'pencil' }, gia: 'trash' },
  { vai: 'icon', khoa: 'tooltip', nen: { icon: 'pencil' }, gia: 'Sửa khách' },
  { vai: 'icon', khoa: 'label', nen: { icon: 'pencil' }, gia: 'Sửa' },
  { vai: 'icon', khoa: 'toggle', nen: { icon: 'pencil' }, gia: 'followSelection' },
  { vai: 'button', khoa: 'label', nen: {}, gia: 'LƯU DỮ LIỆU' },
  { vai: 'button', khoa: 'disabled', nen: { label: 'LƯU' }, gia: true },
  { vai: 'icon', khoa: 'disabled', nen: { icon: 'pencil' }, gia: true },
  { vai: 'title', khoa: 'text', nen: {}, gia: 'Tiêu đề' },
  { vai: 'title', khoa: 'level', nen: {}, gia: '2' },
  { vai: 'badge', khoa: 'text', nen: {}, gia: 'Đã xóa' },
  { vai: 'badge', khoa: 'tone', nen: {}, gia: 'error' },
  { vai: 'progress', khoa: 'value', nen: {}, gia: 40 },
  { vai: 'card', khoa: 'tone', nen: {}, gia: 'warning' },
  { vai: 'text', khoa: 'tone', nen: { text: 'x' }, gia: 'muted' },
  { vai: 'button', khoa: 'variant', nen: { label: 'LƯU' }, gia: 'primary' },
  // Ba khóa của Field dạng ô dựng sẵn: giá trị là hàm vì `input` phải là node do `Input` dựng; `ve` gọi `Field` khi có `input`.
  { vai: 'field', khoa: 'input', nen: { field: 'customer.note' }, gia: (hop) => hop.Input({ id: 'probe-o', bind: 'probe.a' }) },
  { vai: 'field', khoa: 'hint', nen: { label: 'Nhãn', input: (hop) => hop.Input({ id: 'probe-o', bind: 'probe.a' }) }, gia: 'Lời giải thích' },
  { vai: 'field', khoa: 'horizontal', nen: { label: 'Nhãn', input: (hop) => hop.Input({ id: 'probe-o', bind: 'probe.a' }) }, gia: true }
  ,{ vai: 'standaloneControl', khoa: 'kind', nen: { id: 'probe-control', kind: 'input', inputType: 'text', value: 'x' }, gia: 'toggle' }
  ,{ vai: 'standaloneControl', khoa: 'label', nen: { id: 'probe-control', kind: 'toggle' }, gia: 'Nhãn' }
  ,{ vai: 'standaloneControl', khoa: 'inputType', nen: { id: 'probe-control', kind: 'input', inputType: 'text', value: 'x' }, gia: 'password' }
  ,{ vai: 'standaloneControl', khoa: 'value', nen: { id: 'probe-control', kind: 'input', inputType: 'text', value: 'x' }, gia: 'y' }
  ,{ vai: 'standaloneControl', khoa: 'bind', nen: { id: 'probe-control', kind: 'input', value: 'x', bind: 'probe.a' }, gia: 'probe.b' }
  ,{ vai: 'standaloneControl', khoa: 'placeholder', nen: { id: 'probe-control', kind: 'input', inputType: 'text', value: 'x' }, gia: 'gợi ý' }
  ,{ vai: 'standaloneControl', khoa: 'options', nen: { id: 'probe-control', kind: 'select', options: [{ value: 'a', label: 'A' }], value: 'a' }, gia: [{ value: 'b', label: 'B' }] }
  ,{ vai: 'standaloneControl', khoa: 'disabled', nen: { id: 'probe-control', kind: 'input', inputType: 'text', value: 'x' }, gia: true }
  ,{ vai: 'standaloneControl', khoa: 'pressed', nen: { id: 'probe-control', kind: 'toggle' }, gia: true }
  ,{ vai: 'standaloneControl', khoa: 'readonly', nen: { id: 'probe-control', kind: 'textarea', value: 'x' }, gia: true }
  ,{ vai: 'standaloneControl', khoa: 'group', nen: { id: 'probe-control', kind: 'radio', group: 'nhom-a', value: 'a' }, gia: 'nhom-b' }
  ,{ vai: 'standaloneControl', khoa: 'ariaLabel', nen: { id: 'probe-control', kind: 'input', inputType: 'text', value: 'x' }, gia: 'Ô thử' }
  ,{ vai: 'standaloneControl', khoa: 'hidden', nen: { id: 'probe-control', kind: 'input', inputType: 'text', value: 'x' }, gia: true }
  ,{ vai: 'input', khoa: 'bind', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'probe.b' }
  ,{ vai: 'input', khoa: 'value', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'x' }
  ,{ vai: 'input', khoa: 'inputType', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'password' }
  ,{ vai: 'input', khoa: 'placeholder', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'gợi ý' }
  ,{ vai: 'input', khoa: 'readonly', nen: { id: 'probe-o', bind: 'probe.a' }, gia: true }
  ,{ vai: 'input', khoa: 'disabled', nen: { id: 'probe-o', bind: 'probe.a' }, gia: true }
  ,{ vai: 'input', khoa: 'label', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'Ô thử' }
  ,{ vai: 'textarea', khoa: 'bind', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'probe.b' }
  ,{ vai: 'textarea', khoa: 'value', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'x' }
  ,{ vai: 'textarea', khoa: 'placeholder', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'gợi ý' }
  ,{ vai: 'textarea', khoa: 'readonly', nen: { id: 'probe-o', bind: 'probe.a' }, gia: true }
  ,{ vai: 'textarea', khoa: 'disabled', nen: { id: 'probe-o', bind: 'probe.a' }, gia: true }
  ,{ vai: 'textarea', khoa: 'label', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'Ô thử' }
  ,{ vai: 'field', khoa: 'required', nen: { label: 'Nhãn', input: (hop) => hop.Input({ id: 'probe-o', bind: 'probe.a' }) }, gia: true }
  ,{ vai: 'input', khoa: 'tone', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'carried' }
  ,{ vai: 'textarea', khoa: 'tone', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'carried' }
  ,{ vai: 'textarea', khoa: 'variant', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'tall' }
  ,{ vai: 'combo', khoa: 'bind', nen: { id: 'probe-o', bind: 'probe.a', kind: 'list' }, gia: 'probe.b' }
  ,{ vai: 'combo', khoa: 'value', nen: { id: 'probe-o', bind: 'probe.a', kind: 'list' }, gia: 'x' }
  ,{ vai: 'combo', khoa: 'kind', nen: { id: 'probe-o', bind: 'probe.a', kind: 'list', source: '@CAT_TINH_THANH' }, gia: 'customer' }
  ,{ vai: 'combo', khoa: 'source', nen: { id: 'probe-o', bind: 'probe.a', kind: 'list' }, gia: '@CAT_TINH_THANH' }
  ,{ vai: 'combo', khoa: 'placeholder', nen: { id: 'probe-o', bind: 'probe.a', kind: 'list' }, gia: 'gợi ý' }
  ,{ vai: 'combo', khoa: 'readonly', nen: { id: 'probe-o', bind: 'probe.a', kind: 'list' }, gia: true }
  ,{ vai: 'combo', khoa: 'disabled', nen: { id: 'probe-o', bind: 'probe.a', kind: 'list' }, gia: true }
  ,{ vai: 'combo', khoa: 'label', nen: { id: 'probe-o', bind: 'probe.a', kind: 'list' }, gia: 'Ô thử' }
  ,{ vai: 'combo', khoa: 'tone', nen: { id: 'probe-o', bind: 'probe.a', kind: 'list' }, gia: 'carried' }
  ,{ vai: 'choice', khoa: 'bind', nen: { id: 'probe-o', bind: 'probe.a', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], value: 'a' }, gia: 'probe.b' }
  ,{ vai: 'choice', khoa: 'value', nen: { id: 'probe-o', bind: 'probe.a', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], value: 'a' }, gia: 'b' }
  ,{ vai: 'choice', khoa: 'options', nen: { id: 'probe-o', bind: 'probe.a', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], value: 'a' }, gia: [{ value: 'z', label: 'Z' }] }
  ,{ vai: 'choice', khoa: 'placeholder', nen: { id: 'probe-o', bind: 'probe.a', options: [] }, gia: 'chọn đi' }
  ,{ vai: 'choice', khoa: 'disabled', nen: { id: 'probe-o', bind: 'probe.a', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], value: 'a' }, gia: true }
  ,{ vai: 'choice', khoa: 'label', nen: { id: 'probe-o', bind: 'probe.a', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], value: 'a' }, gia: 'Nhãn thử' }
  ,{ vai: 'toggle', khoa: 'bind', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'probe.b' }
  ,{ vai: 'toggle', khoa: 'pressed', nen: { id: 'probe-o', bind: 'probe.a' }, gia: true }
  ,{ vai: 'toggle', khoa: 'action', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'saveProbe' }
  ,{ vai: 'toggle', khoa: 'pick', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'p-1' }
  ,{ vai: 'toggle', khoa: 'disabled', nen: { id: 'probe-o', bind: 'probe.a' }, gia: true }
  ,{ vai: 'toggle', khoa: 'label', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'Ô thử' }
  ,{ vai: 'check', khoa: 'bind', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'probe.b' }
  ,{ vai: 'check', khoa: 'kind', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'radio' }
  ,{ vai: 'check', khoa: 'group', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'nhom-a' }
  ,{ vai: 'check', khoa: 'value', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'a' }
  ,{ vai: 'check', khoa: 'pressed', nen: { id: 'probe-o', bind: 'probe.a' }, gia: true }
  ,{ vai: 'check', khoa: 'label', nen: { id: 'probe-o', bind: 'probe.a' }, gia: 'Ô thử' }
  ,{ vai: 'check', khoa: 'disabled', nen: { id: 'probe-o', bind: 'probe.a' }, gia: true }
];

module.exports = DAU_DO;
