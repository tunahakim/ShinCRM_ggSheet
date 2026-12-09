/**
 * Quyết định nạp lại từ một thay đổi tầng gọi đã xác nhận. Hàm thuần, không đọc Sheet, Properties, UserPrefs: trigger/cửa ghi truyền phân loại, Sidebar truyền `localDraft` để bảo vệ bản nháp.
 * Sheet quản trị chỉ vẽ khi có người xem. Kho hay cài đặt đổi chỉ làm mọi view cũ (`signal.allViews`); sửa ô điều khiển một sheet `!` gắn cờ đúng sheet đó (`signal.viewSheets`), vẽ cả khi tắt tự làm mới vì là lệnh trực tiếp.
 */

function reloadDecisionBlank(reason) {
  return {
    kind: 'none',
    ram: { action: 'none', mode: 'none', recordIds: [], deferredRecordIds: [], reason: reason || '' },
    signal: { records: [], recordEntity: '', labels: {}, entities: [], category: false, config: false, schema: false, allCore: false, allViews: false, viewSheets: [] },
    notifySidebar: false,
    reason: reason || ''
  };
}

function reloadDecisionIds(values) {
  var input = Array.isArray(values) ? values : values === undefined || values === null ? [] : [values];
  var out = [];
  var seen = {};
  input.forEach(function (value) {
    var id = String(value === null || value === undefined ? '' : value).trim();
    if (!id || seen[id]) { return; }
    seen[id] = true;
    out.push(id);
  });
  return out;
}

function reloadDecisionDraftIds(localDraft) {
  if (!localDraft) { return []; }
  if (Array.isArray(localDraft)) { return reloadDecisionIds(localDraft); }
  return reloadDecisionIds(localDraft.recordIds || localDraft.ids || localDraft.id);
}

/** `replacesWholeSheet`: kế hoạch nạp có phần thay cả một sheet, nên bản nháp chặn như nạp trọn. `deferKind` nói lý do hoãn cho Sidebar báo đúng: `records` là mã đang sửa vừa đổi, `whole` là nạp trọn chờ đóng form. */
function reloadDecisionWithRam(decision, mode, ids, input, reason, replacesWholeSheet) {
  var normalized = reloadDecisionIds(ids);
  var draftIds = reloadDecisionDraftIds(input && input.localDraft);
  var draft = {};
  draftIds.forEach(function (id) { draft[id] = true; });
  var deferred = normalized.filter(function (id) { return draft[id]; });
  // Nạp trọn thực thể thay mọi bản ghi của nó như full core, nên bản nháp chặn cả hai.
  var fullCoreBlocked = (mode === 'fullCore' || mode === 'entity' || replacesWholeSheet === true) && draftIds.length > 0;
  var action = deferred.length || fullCoreBlocked ? 'defer' : 'reload';
  decision.ram = {
    action: action,
    mode: mode,
    recordIds: normalized,
    deferredRecordIds: fullCoreBlocked ? draftIds : deferred,
    deferKind: action !== 'defer' ? '' : (fullCoreBlocked ? 'whole' : 'records'),
    reason: fullCoreBlocked ? 'Bảo vệ bản nháp Sidebar trước khi nạp trọn dữ liệu.' : (deferred.length ? 'Bảo vệ bản nháp Sidebar của mã đang sửa.' : reason)
  };
}

function reloadDecisionEntities(values) {
  return reloadDecisionIds(values).filter(function (entity) { return entity === 'customer' || entity === 'activity'; });
}

function reloadDecisionForChange(input) {
  var change = input || {};
  if (change.writeSucceeded === false || change.accepted === false) {
    return reloadDecisionBlank('Ghi thay đổi không thành công nên không phát tín hiệu reload.');
  }

  var surface = String(change.surface || change.kind || '').trim();
  var entity = String(change.entity || '').trim().toLowerCase();
  var decision = reloadDecisionBlank('Không có thay đổi thuộc phạm vi reload.');
  var ids = reloadDecisionIds(change.recordIds || change.ids);
  var source = String(change.source || '').trim().toLowerCase();
  var isViewControl = surface === 'view-control' || change.viewControl === true;

  if (isViewControl) {
    var sheetName = String(change.sheetName || '').trim();
    decision.kind = 'view-control';
    if (sheetName) { decision.signal.viewSheets = [sheetName]; }
    decision.reason = 'Thay đổi điều khiển view.';
    return decision;
  }

  if (surface === 'view-source') {
    decision.kind = 'view-source';
    decision.signal.allViews = true;
    decision.reason = 'Cột @ ngoài DATA_SCHEMA trên sheet kho đổi: RAM không giữ cột đó nên chỉ làm view cũ.';
    return decision;
  }

  if (surface === 'labels' && (entity === 'customer' || entity === 'activity')) {
    decision.kind = 'labels';
    decision.signal.labels[entity] = reloadDecisionIds(change.codes);
    decision.notifySidebar = true;
    decision.reason = 'Nhãn cột hàng 2 đổi.';
    return decision;
  }

  if (surface === 'view-data' || change.viewData === true) {
    return reloadDecisionBlank('Dữ liệu sinh ở sheet quản trị không phải nguồn sự thật.');
  }

  if (change.allCore === true || change.structure === true) {
    decision.kind = 'structure';
    decision.signal.allCore = true;
    decision.signal.allViews = true;
    reloadDecisionWithRam(decision, 'fullCore', [], change, 'Thay đổi cấu trúc cần nạp lại full core.');
    decision.notifySidebar = true;
    decision.reason = 'Thay đổi cấu trúc.';
    return decision;
  }

  var entities = reloadDecisionEntities(change.entities);
  if (surface === 'entity' && entities.length) {
    decision.kind = 'entity';
    decision.signal.entities = entities;
    decision.signal.allViews = true;
    reloadDecisionWithRam(decision, entities.length === 1 ? 'entity' : 'fullCore', [], change, 'Sheet kho có thể đổi vị trí hoặc số hàng nên nạp trọn thực thể đó.');
    if (entities.length === 1) { decision.ram.entity = entities[0]; }
    decision.notifySidebar = true;
    decision.reason = 'Thực thể đổi trọn.';
    return decision;
  }

  if (surface === 'schema' || change.schema === true) {
    decision.kind = 'schema';
    decision.signal.schema = true;
    decision.signal.allCore = true;
    decision.signal.allViews = true;
    reloadDecisionWithRam(decision, 'fullCore', [], change, 'Schema đổi nên phải nạp lại full core.');
    decision.notifySidebar = true;
    decision.reason = 'Schema đổi.';
    return decision;
  }

  if (surface === 'category' || entity === 'category') {
    decision.kind = 'category';
    decision.signal.category = true;
    // Ngầm định gõ tay kiểm với Category mỗi lần nạp gói cài đặt, nên Category đổi thì gói cài đặt cũng phải nạp lại.
    decision.signal.config = true;
    decision.signal.allViews = true;
    reloadDecisionWithRam(decision, 'category', [], change, 'Category đổi.');
    decision.notifySidebar = true;
    decision.reason = 'Category đổi.';
    return decision;
  }

  if (surface === 'config' || entity === 'config') {
    decision.kind = 'config';
    decision.signal.config = true;
    decision.signal.allViews = true;
    var configNeedsFullCore = change.configAffectsSchema === true || change.forceFullCore === true;
    if (configNeedsFullCore) { decision.signal.allCore = true; }
    reloadDecisionWithRam(decision, configNeedsFullCore ? 'fullCore' : 'config', [], change, configNeedsFullCore
      ? 'Cài đặt ảnh hưởng Schema nên phải nạp lại full core.'
      : 'Cài đặt đổi, nạp riêng gói cài đặt.');
    decision.notifySidebar = true;
    decision.reason = 'Cài đặt đổi.';
    return decision;
  }

  var isRecordSurface = surface === 'record' || surface === 'default-data' || entity === 'customer' || entity === 'activity';
  if (isRecordSurface && (entity === 'customer' || entity === 'activity') && ids.length) {
    decision.kind = 'records';
    decision.signal.records = ids;
    decision.signal.recordEntity = entity;
    decision.signal.allViews = true;
    reloadDecisionWithRam(decision, 'records', ids, change, 'Customer/Activity đổi.');
    if (source !== 'edit' && change.appliedByCaller === true && !decision.ram.deferredRecordIds.length) {
      decision.ram.action = 'none';
      decision.ram.reason = 'Bên gọi đã áp dụng bản ghi đọc lại vào RAM.';
    }
    decision.notifySidebar = true;
    decision.reason = 'Customer/Activity đổi.';
    return decision;
  }

  return decision;
}

/**
 * Kế hoạch nạp từ sổ nhật ký (07A mục 4): gộp các dòng mới hơn revision Sidebar đã thấy, mỗi phần lấy mức cao nhất; tụt dưới `floor` thì nạp lõi vì không còn biết thay đổi nào đã bị cắt. Hai phần cùng đổi không nâng lên nạp lõi: mỗi phần nạp riêng trong cùng lời gọi.
 */
function reloadPlanFromJournal(journal, lastSeenRevision) {
  var lastSeen = Number(lastSeenRevision || 0);
  var plan = { revision: journal.rev, core: false, customer: null, activity: null, customerLabels: null, activityLabels: null, category: false, config: false };
  if (lastSeen >= journal.rev) { return plan; }
  if (lastSeen < journal.floor) { plan.core = true; return plan; }
  journal.entries.forEach(function (entry) {
    if (Number(entry.r) <= lastSeen) { return; }
    RELOAD_RECORD_PARTS.concat(RELOAD_LABEL_PARTS).forEach(function (part) { plan[part] = reloadJournalMergePart(plan[part], entry[part]); });
    RELOAD_FLAG_PARTS.forEach(function (part) { if (entry[part] === true) { plan[part] = true; } });
  });
  return plan;
}

/** Kế hoạch không có phần nào cần nạp (revision tăng chỉ vì view cũ). */
function reloadPlanEmpty(plan) {
  return !plan.core && !plan.customer && !plan.activity && !plan.customerLabels && !plan.activityLabels && !plan.category && !plan.config;
}

/**
 * Quyết định dành cho Sidebar từ sổ nhật ký. Hàm thuần: không ghi signal, không đọc kho; bên gọi truyền sổ đã đọc và `lastSeenRevision` của chính Sidebar đó.
 * `ram.mode`: `fullCore` khi phải nạp lõi, `parts` khi nạp từng phần theo `ram.plan`.
 */
function reloadDecisionForState(input) {
  var change = input || {};
  var decision = reloadDecisionBlank('Không có signal mới cho Sidebar.');
  if (!change.journal) { return decision; }
  var plan = reloadPlanFromJournal(change.journal, change.lastSeenRevision);
  if (reloadPlanEmpty(plan)) { return decision; }
  var common = { source: 'sidebar', localDraft: change.localDraft };
  var ids = plan.core ? [] : [].concat(Array.isArray(plan.customer) ? plan.customer : [], Array.isArray(plan.activity) ? plan.activity : []);
  var reason = plan.core ? 'Sổ nhật ký yêu cầu nạp lõi.' : 'Sổ nhật ký có phần dữ liệu cần nạp.';
  reloadDecisionWithRam(decision, plan.core ? 'fullCore' : 'parts', ids, common, reason, plan.customer === true || plan.activity === true);
  decision.ram.plan = plan;
  decision.kind = plan.core ? 'state-full-core' : 'state-parts';
  decision.notifySidebar = true;
  decision.reason = decision.ram.reason;
  return decision;
}

/**
 * Quyết định cho sheet `!` người dùng đang xem, theo sổ trạng thái (`entry`): cũ và cần thử thì Sidebar gọi vẽ nếu công tắc bật, tắt thì chỉ báo; cờ ô điều khiển thì luôn vẽ.
 * Cũ mà lượt hỏng ở đúng dữ liệu này chưa đến hạn thử lại thì chỉ báo: thử lại lúc này cho ra đúng lỗi cũ và tự đánh thức lần nữa.
 * `problems`: các khối lỗi của lượt hỏng gần nhất (rỗng khi lượt gần nhất thành công), để Sidebar hiện màn thông báo mà không phải gọi thêm.
 */
function reloadDecisionForView(input) {
  var view = input || {};
  var sheetName = String(view.sheetName || '').trim();
  if (!sheetIsView(sheetName)) { return { sheetName: sheetName, stale: false, action: 'none', problems: [] }; }
  var entry = view.entry || null;
  var stale = viewLedgerStale(entry, view.viewsStaleRevision);
  var attempt = stale && viewLedgerNeedsAttempt(entry, view.viewsStaleRevision, Number(view.now) || 0);
  var forced = !!entry && entry.controls === true;
  var problems = entry && entry.ok !== true && Array.isArray(entry.problems) ? entry.problems : [];
  return { sheetName: sheetName, stale: stale, action: !stale ? 'none' : forced ? 'render' : !attempt || view.autoRenderView === false ? 'notify' : 'render', problems: problems };
}
