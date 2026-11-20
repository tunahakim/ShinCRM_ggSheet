const { taoHopCat } = require('../load-gas');
const { napTheoSidebar } = require('./nap-sidebar');
const { domGia } = require('../dom-gia');

/** Sidebar với GAS giả: `calls` ghi lời gọi máy chủ; `ghiLog` là kết quả máy chủ trả cho lời ghi Log. */
function taoCanh(ghiLog) {
  const dom = domGia();
  const hop = napTheoSidebar(['client/ram/screenState.html', 'client/util/serverCall.html', 'client/ui/dialog.html', 'client/ui/notices.html', 'client/ui/statusStrip.html', 'client/ui/actionError.html'], taoHopCat({ document: dom.document, window: dom.window, ACTIONS: {} }));
  const calls = [], alerts = [];
  hop.callServer = (name, args) => { calls.push([name, args]); return name === 'logClientError' ? (ghiLog instanceof Error ? Promise.reject(ghiLog) : Promise.resolve(ghiLog)) : Promise.resolve({ notices: [] }); };
  hop.alert = (text) => alerts.push(text);
  hop.dialogOpen = () => new Promise(() => {});
  hop.console = { error: () => {} };
  return { hop, calls, alerts };
}

module.exports = { taoCanh };
