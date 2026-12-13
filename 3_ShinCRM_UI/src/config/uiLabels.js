/**
 * Bảng ánh xạ nhãn tiếng Việt cho các mã thô do GAS khai báo.
 * Giao diện luôn hiển thị nhãn tiếng Việt có dấu và giữ nguyên mã gốc khi lưu về GAS.
 */
export const UI_LABELS = {
  logTrace: {
    off: 'Tắt',
    all: 'Tất cả',
    core: 'Chỉ lõi GAS',
    sidebar: 'Chỉ Sidebar',
    fbm_sync: 'Chỉ đồng bộ FBM',
    'core,sidebar': 'Lõi GAS & Sidebar'
  },
  sortLevel: {
    asc: 'Tăng dần (A → Z)',
    desc: 'Giảm dần (Z → A)'
  },
  entity: {
    customer: 'Khách hàng',
    activity: 'Giao dịch'
  },
  columnType: {
    TEXT: 'Văn bản (TEXT)',
    NUMBER: 'Số (NUMBER)',
    DATE: 'Ngày (DATE)',
    SELECT: 'Danh mục (SELECT)'
  },
  defaultKind: {
    fixed: 'Giá trị cố định',
    recent: 'Theo giao dịch gần nhất'
  },
  dateToken: {
    today: 'Hôm nay (ngày tạo)',
    now: 'Bây giờ (ngày & giờ tạo)'
  }
};

/** Tra nhãn tiếng Việt từ bảng ánh xạ; không có thì trả về giá trị gốc. */
export function labelOf(group, code) {
  const map = UI_LABELS[group];
  if (!map) return String(code || '');
  return Object.prototype.hasOwnProperty.call(map, code) ? map[code] : String(code || '');
}
