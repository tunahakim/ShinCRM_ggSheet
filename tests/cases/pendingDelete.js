/**
 * Kiểm bộ chờ xóa (`client/save/pendingDelete.html`): hai lô xóa liên tiếp. Tập `dangGui` giữ mã theo từng lô đang đi đường; nếu lô sau làm mất mặt nạ của lô trước thì dòng đang xóa hiện lại vài giây rồi biến mất lần nữa.
 */
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { taoHopCat } = require('../lib/load-gas');
const { section, check, ghiLoiNap } = require('../lib/assert');

async function chay(so) {
  section('Bộ chờ xóa — hai lô xóa liên tiếp giữ mặt nạ riêng từng lô');
  let hop;
  try { hop = napTheoSidebar(['client/save/pendingDelete.html'], taoHopCat()); } catch (err) { return ghiLoiNap(so, 'nạp pendingDelete', err); }
  const tra = [];
  Object.assign(hop, {
    statusStripPaint: () => null,
    Store: { removeRecord: () => null, upsertRecord: () => null },
    sidebarBusyRun: (label, fn) => Promise.resolve().then(fn),
    pendingDeleteRedraw: () => 'vẽ',
    pendingDeleteShowSoft: () => null,
    pendingDeleteShowBusy: () => null,
    callServer: () => new Promise((resolve) => tra.push(resolve))
  });
  const lo = (ids) => { hop.PENDING_DELETE.entity = 'activity'; hop.PENDING_DELETE.ids = ids; return hop.pendingDeleteFire(); };
  const lo1 = lo(['GD1']);
  const lo2 = lo(['GD2']);
  await Promise.resolve();
  const khiHaiLo = [hop.pendingDeleteHas('GD1'), hop.pendingDeleteHas('GD2')];
  tra[0]({ ok: true, hard: ['GD1'] });
  await lo1;
  const saulo1 = [hop.pendingDeleteHas('GD1'), hop.pendingDeleteHas('GD2')];
  tra[1]({ ok: true, hard: ['GD2'] });
  await lo2;
  check(so, 'hai lô xóa liên tiếp: cả hai mã bị che khi đang đi đường, xong lô nào bỏ mặt nạ lô đó, xong cả hai thì sạch',
    [khiHaiLo, saulo1, hop.PENDING_DELETE.dangGui], [[true, true], [false, true], []]);
}

module.exports = { chay };
