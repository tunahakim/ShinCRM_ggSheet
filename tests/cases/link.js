/** Tầng liên kết của Sidebar: thăm dò chọn ô, kênh báo thay đổi, đồng bộ sheet quản trị. */
const NHOM = [
  require('./link/selectionPoll'),
  require('./link/freeSheetColumn'),
  require('./link/probeError'),
  require('./link/changeSignal'),
  require('./link/viewSync'),
  require('./link/followSelection'),
  require('./link/serverData'),
  require('./link/headerRow')
];

async function chay(so) {
  for (const nhom of NHOM) { await nhom.chay(so); }
}

module.exports = { chay };
