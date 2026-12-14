import devSnapshot from '../fixtures/devSnapshot.json';
import { MOCK_STATES } from '../fixtures/mockStates';

/** Chuyển bảng `{ fields, rows }` của GAS thành mảng object để hiển thị trên trang thử. */
export function unpackPack(pack) {
  if (!pack || !Array.isArray(pack.fields) || !Array.isArray(pack.rows)) return [];
  return pack.rows.map((row) => {
    const item = {};
    pack.fields.forEach((field, idx) => {
      item[field] = row[idx];
    });
    return item;
  });
}

/** Chuẩn bị dữ liệu mẫu thật từ Sheet DEV (có dự phòng tối thiểu nếu Sheet DEV trống). */
export function getGalleryData() {
  const rawCustomers = unpackPack(devSnapshot.customers);
  const rawActivities = unpackPack(devSnapshot.activities);
  const customers = rawCustomers.length ? rawCustomers : [MOCK_STATES.deletedCustomerFallback];
  const primaryCustomer = customers.find((c) => c.recordStatus !== 'deleted' && rawActivities.some((a) => a.customerId === c.id))
    || customers.find((c) => c.recordStatus !== 'deleted')
    || customers[0];
  const primaryActivities = rawActivities.filter((a) => a.customerId === primaryCustomer.id);

  const customerComboItems = customers.map((c) => ({
    value: c.id,
    label: c.companyName || '(chưa có tên)',
    meta: [c.id, c.phone, c.province].filter(Boolean).join(' · '),
    deleted: c.recordStatus === 'deleted'
  }));

  const categories = devSnapshot.categories || {};
  const toCombo = (catCode) => (categories[catCode] || []).map((val) => ({ value: val, label: val }));

  const settingsSpec = devSnapshot.serverData && devSnapshot.serverData.settings;
  const pageMap = {};
  (settingsSpec && Array.isArray(settingsSpec.pages) ? settingsSpec.pages : []).forEach((p) => {
    pageMap[p.name] = p;
  });
  const homeNode = pageMap[(settingsSpec && settingsSpec.root) || 'home'];
  const summaries = (devSnapshot.settings && devSnapshot.settings.summaries) || {};
  const corrupt = (devSnapshot.settings && devSnapshot.settings.corrupt) || {};

  const settingsMenuItems = (homeNode && Array.isArray(homeNode.children) ? homeNode.children : []).map((pageKey) => {
    const page = pageMap[pageKey] || { label: pageKey };
    const sectionName = (page.sections && page.sections[0]) || '';
    const isCorrupt = Boolean(sectionName && corrupt[sectionName]);
    return {
      id: pageKey,
      title: page.label || pageKey,
      summary: isCorrupt ? corrupt[sectionName] : (summaries[sectionName] || page.hint || 'Chưa đặt'),
      badge: isCorrupt ? 'Hỏng' : undefined,
      badgeTone: isCorrupt ? 'danger' : undefined
    };
  });

  const rawColumns = devSnapshot.columns || {};
  const customerCols = Array.isArray(rawColumns.customer) ? rawColumns.customer.slice() : [];
  const activityCols = Array.isArray(rawColumns.activity) ? rawColumns.activity.slice() : [];
  if (!customerCols.some((c) => c.owner === 'custom')) {
    customerCols.push(
      { code: '@CUS_THEM_COT', label: 'Cột tự thêm mẫu', owner: 'custom' },
      { code: '@CUS_HAN_MUC', label: 'Hạn mức công nợ', owner: 'custom' }
    );
  }
  if (!activityCols.some((c) => c.owner === 'custom')) {
    activityCols.push(
      { code: '@ACT_KHO_XUAT', label: 'Kho xuất hàng', owner: 'custom' }
    );
  }

  return {
    snapshotMeta: {
      exportedAt: devSnapshot.exportedAt || '',
      totalCustomers: devSnapshot.customers ? devSnapshot.customers.totalRows : customers.length,
      totalActivities: devSnapshot.activities ? devSnapshot.activities.totalRows : rawActivities.length,
      templateChars: devSnapshot.sidebarTemplateChars || 0
    },
    customers,
    activities: rawActivities,
    primaryCustomer,
    primaryActivities,
    customerComboItems,
    productItems: toCombo('@CAT_SAN_PHAM'),
    provinceItems: toCombo('@CAT_TINH_THANH'),
    settingsMenuItems,
    settingsRaw: {
      serverSettings: settingsSpec,
      values: (devSnapshot.settings && devSnapshot.settings.values) || {},
      summaries,
      corrupt,
      schema: devSnapshot.schema || {},
      categories,
      columns: { customer: customerCols, activity: activityCols }
    }
  };
}
