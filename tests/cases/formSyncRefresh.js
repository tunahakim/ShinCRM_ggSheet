/**
 * Thông tin đồng bộ của form sửa đang mở được đọc lại khi bản ghi đổi trên Sheet (đồng bộ FBM ghi vào chính nó). Chỗ hỏng âm thầm: người dùng sửa form khi cột `fbmHash`, `syncStatus` đã đổi mà màn vẫn hiện số lúc mở, kể cả khi màn đồng bộ vừa đè lên form rồi đóng lại.
 */

const { dungKhungForm } = require('../lib/khung-form');
const { section, check, ghiLoiNap } = require('../lib/assert');

const { choVong } = require('../lib/sidebar/hanh-trinh');

async function chay(so) {
  let hop;
  try {
    hop = dungKhungForm();
  } catch (err) {
    return ghiLoiNap(so, 'nạp form cùng thông tin đồng bộ', err);
  }
  section('formSyncInfo — bản ghi đổi trên Sheet thì thông tin đồng bộ đọc lại');
  let lan = 0;
  const lenh = [];
  hop.fbmSyncCommand = (ten, payload) => {
    // Nhãn của màn xem là lời đọc riêng, không thuộc việc đếm lần đọc thông tin đồng bộ của form.
    if (ten === 'record_sync_labels') { return Promise.resolve({ ok: true, customer: null, activities: {} }); }
    lan += 1; lenh.push([ten, payload.id]);
    return Promise.resolve({ ok: true, found: true, labels: { fbmId: 'FBM ID', fbmCustomerCode: 'Mã khách FBM', fbmHash: 'Dấu vân', syncStatus: 'Tình trạng', syncedAt: 'Đồng bộ lúc' }, types: { fbmId: 'TEXT', fbmCustomerCode: 'TEXT', fbmHash: 'TEXT', syncStatus: 'TEXT', syncedAt: 'DATE' }, values: { fbmId: 'F-' + lan, fbmCustomerCode: 'A', fbmHash: 'h', syncStatus: 'ok', syncedAt: '' } });
  };
  const khach = hop.Store.getCustomer('CUS-000001');
  hop.screenFormOpen('customerForm', khach);
  await choVong();
  check(so, 'mở form sửa đọc một lần', [lenh.length, hop.screenStateTop().ui.syncInfo.values.fbmId], [1, 'F-1']);

  hop.screenFormSyncStale(['CUS-999999']);
  await choVong();
  check(so, 'bản ghi khác đổi thì form không đọc lại', lenh.length, 1);

  hop.screenFormSyncStale(['CUS-000001']);
  await choVong();
  check(so, 'bản ghi của form đổi thì form ở đỉnh đọc lại ngay và nhận số mới', [lenh.length, hop.screenStateTop().ui.syncInfo.values.fbmId, !!hop.screenStateTop().ui.syncInfoStale], [2, 'F-2', false]);

  const khungSua = hop.screenStateTop();
  hop.screenStateOpenSync();
  hop.screenFormSyncStale(['CUS-000001']);
  await choVong();
  check(so, 'form bị màn đồng bộ đè thì chưa đọc lại mà chỉ đánh dấu cũ', [lenh.length, !!khungSua.ui.syncInfoStale], [2, true]);
  hop.screenStateCloseSync();
  hop.screenTopRender();
  await choVong();
  check(so, 'màn đồng bộ đóng, form về đỉnh thì đọc lại một lần rồi bỏ dấu',
    [lenh.length, khungSua.ui.syncInfo.values.fbmId, !!khungSua.ui.syncInfoStale], [3, 'F-3', false]);
  hop.screenTopRender();
  await choVong();
  check(so, 'vẽ lại lần nữa khi không còn dấu cũ thì không gọi GAS', lenh.length, 3);
}

module.exports = { chay };
