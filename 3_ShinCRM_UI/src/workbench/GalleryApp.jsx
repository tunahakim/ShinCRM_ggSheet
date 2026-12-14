import { useMemo, useRef, useState } from 'preact/hooks';
import { AppShell } from '../templates/AppShell';
import { DetailPage } from '../templates/DetailPage';
import { MenuListPage } from '../templates/MenuListPage';
import { EditorPage } from '../templates/EditorPage';
import { StatusPage } from '../templates/StatusPage';
import { OverlayLayer } from '../templates/OverlayLayer';
import { ActionButton, MenuButton } from '../components/Buttons';
import { Badge } from '../components/Badge';
import { Card } from '../components/Card';
import { Field, TextInput, TextArea, NumberInput, DateInput, ToggleSwitch } from '../components/Field';
import { PasswordField } from '../components/PasswordField';
import { CollapsibleText } from '../components/CollapsibleText';
import { ColumnCombo } from '../components/ColumnCombo';
import { Combo } from '../components/Combo';
import { HintIcon } from '../components/HintIcon';
import { Select } from '../components/Select';
import { Tabs } from '../components/Tabs';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { buildColumnOptions } from '../screens/settings/settingsHelpers';
import { MOCK_STATES } from '../fixtures/mockStates';
import { getGalleryData } from './galleryData';

const VIEW_MODES = [
  { key: 'settings', label: 'Màn Cài đặt (Chặng 2d)' },
  { key: 'detail', label: 'Mẫu 2: Xem chi tiết (Màn chính)' },
  { key: 'components', label: 'Tổng hợp Component' },
  { key: 'menu', label: 'Mẫu 3: Danh mục' },
  { key: 'editor', label: 'Mẫu 4: Biểu mẫu / Sửa' },
  { key: 'status', label: 'Mẫu 5: Trạng thái / Chặn' }
];

const VERY_LONG_SAMPLE = Array.from({ length: 14 }, (_, i) => (
  `Dòng chi tiết ${i + 1}: Khách hàng đã xác nhận quy cách thép hình H200 và lịch giao hàng dự kiến đầu tháng tới, cần nhắc kế toán đối chiếu công nợ kỳ trước trước khi xuất hóa đơn.`
)).join('\n');

/** Trang tổng hợp mọi Component và 6 Mẫu trang chuẩn trên khung 300px kèm bảng công tắc & log ACTIONS. */
export function GalleryApp() {
  const data = useMemo(() => getGalleryData(), []);
  const passwordCtrlRef = useRef(null);
  const settingsCtrlRef = useRef(null);

  const [mode, setMode] = useState('settings');
  const [settingsChrome, setSettingsChrome] = useState({ title: 'Cài đặt', showFooter: false, tabs: [], activeTab: 'customer' });
  const [demoSelectVal, setDemoSelectVal] = useState('asc');
  const [demoColCode, setDemoColCode] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(data.primaryCustomer.id);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [fbmTab, setFbmTab] = useState('run');
  const [followCell, setFollowCell] = useState(true);
  const [historyFilter, setHistoryFilter] = useState('active');
  const [parentEnabled, setParentEnabled] = useState(false);
  const [childCycle, setChildCycle] = useState('30');
  const [draftName, setDraftName] = useState(data.primaryCustomer.companyName || '');
  const [draftProduct, setDraftProduct] = useState(data.primaryCustomer.product || '');
  const [draftNote, setDraftNote] = useState(data.primaryCustomer.note || '');
  const [passwordDirty, setPasswordDirty] = useState(false);

  const [flags, setFlags] = useState({
    empty: false,
    loading: false,
    busyLock: false,
    undoDelete: false,
    fieldError: false,
    carried: true,
    changed: true,
    parentOff: true,
    showNotices: true,
    settingsReadError: false,
    settingsCorrupt: false
  });
  const [overlayMode, setOverlayMode] = useState('none');
  const [notices, setNotices] = useState(MOCK_STATES.notices);
  const [actionLog, setActionLog] = useState([]);

  const logAction = (actionName, payload = {}) => {
    const line = `ACTIONS.${actionName}(${JSON.stringify(payload)})`;
    setActionLog((prev) => [line].concat(prev).slice(0, 14));
  };

  const toggleFlag = (key) => setFlags((prev) => ({ ...prev, [key]: !prev[key] }));

  const effectiveSettingsColumns = useMemo(() => {
    const cols = data.settingsRaw.columns;
    if (!flags.empty) return cols;
    return {
      customer: (cols.customer || []).filter((c) => c.owner !== 'custom'),
      activity: (cols.activity || []).filter((c) => c.owner !== 'custom')
    };
  }, [data.settingsRaw.columns, flags.empty]);

  const effectiveSettingsCorrupt = useMemo(() => (
    flags.settingsCorrupt
      ? { core_ops: 'Khóa SETTINGS:core_ops chứa JSON không hợp lệ.' }
      : data.settingsRaw.corrupt
  ), [flags.settingsCorrupt, data.settingsRaw.corrupt]);

  const headerStart = [
    { id: 'search', icon: 'search', tooltip: 'Tìm khách', active: searchOpen, onClick: () => { setSearchOpen((p) => !p); logAction('toggleSearchPanel'); } },
    { id: 'refresh', icon: 'refresh', tooltip: 'Nạp lại', onClick: () => logAction('reloadAll') },
    { id: 'sync', icon: 'sync', tooltip: 'Đồng bộ FBM', onClick: () => logAction('toggleSyncPanel') },
    {
      id: 'more',
      icon: 'more',
      tooltip: 'Khác',
      menu: [
        { id: 'follow', label: 'Bám theo ô đang chọn', toggle: true, checked: followCell },
        { id: 'settings', label: 'Mở Cài đặt' }
      ],
      onSelect: (item) => {
        if (item.id === 'follow') {
          setFollowCell((p) => !p);
          logAction('toggleFollowSelection');
        } else {
          setMode('settings');
          logAction('openSettings');
        }
      }
    }
  ];

  const headerEnd = [
    { id: 'addCustomer', icon: 'addUser', tooltip: 'Thêm khách mới', onClick: () => { setMode('editor'); logAction('openCustomerFormBlank'); } }
  ];

  const renderContent = () => {
    if (mode === 'settings') {
      const sr = data.settingsRaw;
      return (
        <SettingsScreen
          serverSettings={sr.serverSettings}
          initialValues={sr.values}
          initialSummaries={sr.summaries}
          corruptSections={effectiveSettingsCorrupt}
          readError={flags.settingsReadError ? 'Không kết nối được tới máy chủ GAS khi đọc cài đặt.' : ''}
          schema={sr.schema}
          categories={sr.categories}
          columns={effectiveSettingsColumns}
          simulateFieldError={flags.fieldError}
          controllerRef={settingsCtrlRef}
          onChromeChange={setSettingsChrome}
          onResetCorrupt={() => setFlags((p) => ({ ...p, settingsCorrupt: false }))}
          onNavigateExit={() => setMode('detail')}
          onActionLog={logAction}
        />
      );
    }

    if (mode === 'status') {
      const blk = MOCK_STATES.cellBudgetBlocked;
      return (
        <StatusPage
          tone="warning"
          title={flags.empty ? 'Chưa chọn khách hàng nào' : blk.title}
          description={flags.empty ? 'Nhấp vào một dòng có mã khách trên Sheet hoặc dùng ô Tìm khách để bắt đầu.' : blk.description}
          table={flags.empty ? null : blk.table}
          hint={flags.empty ? '' : blk.hint}
          actions={[
            { label: 'Thử lại', icon: 'refresh', variant: 'primary', onClick: () => logAction('reloadAll') },
            { label: 'Mở Cài đặt', onClick: () => { setMode('menu'); logAction('openSettings'); } }
          ]}
        />
      );
    }

    if (mode === 'menu') {
      return (
        <MenuListPage
          intro="Mọi màn danh mục (Cài đặt lõi, Ngầm định, Cài đặt FBM) đều dùng chung khuôn này."
          items={flags.empty ? [] : data.settingsMenuItems.map((it) => ({
            ...it,
            onClick: () => { setMode('editor'); logAction('settingsPage', { value: it.id }); }
          }))}
        />
      );
    }

    if (mode === 'detail') {
      if (flags.empty) {
        return <StatusPage tone="soft" title="Chưa chọn khách hàng" description="Dùng ô Tìm khách ở trên hoặc chọn ô trên Sheet." />;
      }
      const c = data.customers.find((x) => x.id === selectedCustomerId) || data.primaryCustomer;
      const acts = data.activities.filter((a) => a.customerId === c.id);
      const line1 = [c.id, c.taxNumber].filter(Boolean).join(' · ');
      const line2 = [c.contactPerson, c.phone].filter(Boolean).join(' · ');
      return (
        <DetailPage
          customerBanner={{
            title: c.companyName || '(chưa có tên)',
            metaLines: [
              { text: line1, tooltip: 'Mã khách ShinCRM · Mã số thuế' },
              { text: line2, tooltip: 'Người liên hệ · Điện thoại' }
            ],
            badges: [
              ...(c.recordStatus === 'deleted' ? [{ label: 'Đã xóa', tone: 'danger' }] : []),
              ...(c.verifyStatus ? [{ label: c.verifyStatus, tone: 'info' }] : []),
              { label: 'Chờ đồng bộ', tone: 'neutral' }
            ],
            footerAction: (
              <ActionButton
                icon="pencil"
                iconOnly
                compact
                disabled={c.recordStatus === 'deleted'}
                tooltip={c.recordStatus === 'deleted' ? 'Khách đã xóa mềm nên không sửa được' : 'Sửa thông tin khách'}
                onClick={() => { setMode('editor'); logAction('openCustomerForm', { pick: c.id }); }}
              />
            )
          }}
          sections={[
            {
              id: 'note',
              title: 'GHI CHÚ',
              hint: 'Thông tin quan trọng cần nhớ (nợ cũ, cam kết). Bấm để sửa.',
              revealActionsOnHover: true,
              note: c.note || '',
              onNoteClick: () => logAction('openNoteForm', { pick: c.id }),
              actions: <ActionButton icon="pencil" iconOnly compact tooltip="Sửa ghi chú" onClick={() => logAction('openNoteForm', { pick: c.id })} />
            },
            {
              id: 'history',
              bare: true,
              title: 'LỊCH SỬ LÀM VIỆC',
              actions: (
                <>
                  <MenuButton
                    label={historyFilter === 'active' ? 'Chỉ còn dùng' : (historyFilter === 'all' ? 'Tất cả' : 'Chỉ đã xóa')}
                    compact
                    items={[
                      { id: 'active', label: 'Chỉ còn dùng', selected: historyFilter === 'active' },
                      { id: 'all', label: 'Tất cả', selected: historyFilter === 'all' },
                      { id: 'deleted', label: 'Chỉ đã xóa', selected: historyFilter === 'deleted' }
                    ]}
                    onSelect={(it) => { setHistoryFilter(it.id); logAction('setActivityView', { value: it.id }); }}
                  />
                  <ActionButton icon="plus" iconOnly compact tooltip="Thêm giao dịch" onClick={() => logAction('openActivityForm', { pick: c.id })} />
                </>
              ),
              content: acts.length === 0 ? (
                <Card tone="soft">
                  <p class="shin-field-note">Khách này chưa có giao dịch nào.</p>
                </Card>
              ) : (
                <div class="shin-activity-list">
                  {acts.slice(0, 5).map((a) => (
                    <article key={a.id} class="shin-activity-card">
                      <div class="shin-activity-head">
                        {a.workDate && <span class="shin-activity-date">{a.workDate}</span>}
                        {a.product && <span class="shin-activity-product">{a.product}</span>}
                        {a.taskType && <Badge label={a.taskType} tone="info" />}
                      </div>
                      <div class="shin-activity-actions shin-hover-actions">
                        <ActionButton icon="pencil" iconOnly compact tooltip="Sửa giao dịch" onClick={() => logAction('openActivityForm', { pick: a.id })} />
                        <ActionButton icon="trash" iconOnly compact tooltip="Xóa giao dịch" onClick={() => { setFlags((p) => ({ ...p, undoDelete: true })); logAction('deleteActivity', { pick: a.id }); }} />
                      </div>
                      <CollapsibleText text={a.content} collapsedLines={12} />
                      <div class="shin-activity-meta">
                        <Badge label="Chờ đồng bộ" tone="neutral" />
                        <span>Người nhập: {a.enteredBy || '—'}</span>
                      </div>
                    </article>
                  ))}
                </div>
              )
            }
          ]}
        />
      );
    }

    if (mode === 'editor') {
      return (
        <EditorPage
          errorSummary={flags.fieldError ? ['Tên công ty: Không được để trống.', 'Mã số thuế: Cần đủ 10 hoặc 13 chữ số.'] : []}
          groups={[
            {
              id: 'main',
              title: 'Thông tin chính',
              content: (
                <>
                  <Field
                    id="ed-company"
                    label="Tên công ty"
                    required
                    changed={flags.changed}
                    error={flags.fieldError ? 'Không được để trống.' : ''}
                  >
                    <TextInput id="ed-company" value={draftName} onInput={setDraftName} />
                  </Field>
                  <Field
                    id="ed-product"
                    label="Sản phẩm"
                    required
                    carried={flags.carried}
                    hint="Ô nền vàng báo hiệu giá trị điền sẵn theo giao dịch gần nhất."
                  >
                    <Combo
                      id="ed-product"
                      value={draftProduct}
                      items={data.productItems}
                      onSelect={(it) => { setDraftProduct(it.value); logAction('selectField', { value: it.value }); }}
                    />
                  </Field>
                  <Field id="ed-due" label="Hạn xử lý (Ngày & giờ)">
                    <DateInput id="ed-due" precision="minute" value="2026-12-20T14:30" onInput={(v) => logAction('dateTimeInput', { value: v })} />
                  </Field>
                  <Field id="ed-note" label="Ghi chú">
                    <TextArea id="ed-note" value={draftNote} onInput={setDraftNote} />
                  </Field>
                  <Field label="Ghi chú khách hàng (xem nhanh có Xem thêm)">
                    <CollapsibleText
                      text={draftNote || 'Khách quen ưu tiên giao hàng buổi sáng trước 9h. Nhớ gửi trước bảng báo giá thép tấm qua Zalo và đối chiếu công nợ kỳ trước trước khi chốt hợp đồng mới với bộ phận thu mua.'}
                      collapsedLines={3}
                    />
                  </Field>
                </>
              )
            },
            {
              id: 'extra',
              title: 'Nhóm thu gọn & Bảo mật',
              collapsible: true,
              defaultOpen: false,
              lockedOpen: flags.fieldError,
              content: (
                <>
                  <ToggleSwitch
                    id="ed-parent"
                    label="Đồng bộ nền tự động"
                    hint="Tắt công tắc cha nhưng ô con bên dưới vẫn chuẩn bị sẵn thông số được."
                    checked={parentEnabled}
                    onChange={(next) => { setParentEnabled(next); logAction('toggleParent', { value: next }); }}
                  />
                  <Field
                    id="ed-cycle"
                    label="Chu kỳ chạy nền (phút)"
                    parentOff={flags.parentOff && !parentEnabled}
                    error={flags.fieldError ? 'Ví dụ lỗi nằm trong nhóm thu gọn (tự mở).' : ''}
                  >
                    <NumberInput id="ed-cycle" value={childCycle} onInput={setChildCycle} />
                  </Field>
                  <PasswordField
                    id="ed-pass"
                    hasSaved={true}
                    controllerRef={passwordCtrlRef}
                    onDirtyChange={setPasswordDirty}
                  />
                </>
              )
            }
          ]}
        />
      );
    }

    return (
      <>
        <Card title="1. Nút bấm & Nhãn trạng thái" hint="Tách hẳn ActionButton (bấm thẳng) và MenuButton (luôn có mũi tên).">
          <div class="shin-row" style="flex-wrap:wrap">
            <ActionButton label="Lưu chính" icon="check" variant="primary" compact onClick={() => logAction('saveForm')} />
            <ActionButton label="Xóa" icon="trash" variant="danger" compact onClick={() => logAction('deleteActivity')} />
            <MenuButton
              label="Chọn nấc"
              compact
              items={[
                { id: 'asc', label: 'Tăng dần (A → Z)', selected: true },
                { id: 'desc', label: 'Giảm dần (Z → A)', selected: false }
              ]}
              onSelect={(it) => logAction('sortSelect', { value: it.id })}
            />
          </div>
          <div class="shin-row" style="flex-wrap:wrap">
            <Badge label="Đã đồng bộ" tone="success" />
            <Badge label="Đang chạy" tone="info" />
            <Badge label="Xung đột" tone="warning" />
            <Badge label="Đã xóa" tone="danger" />
          </div>
        </Card>

        <Card title="2. Các loại ô nhập chuẩn" hint="Mọi ô chọn và nút bấm đều căn chữ chính giữa dọc và dùng chung FloatingPopup.">
          <Field id="cp-select" label="Ô chọn một giá trị (Select)" hint="Popup 1 dòng với các lựa chọn rõ nghĩa.">
            <Select
              id="cp-select"
              value={demoSelectVal}
              options={[
                { value: 'asc', label: 'Tăng dần (A → Z)' },
                { value: 'desc', label: 'Giảm dần (Z → A)' }
              ]}
              onChange={(v) => { setDemoSelectVal(v); logAction('selectSort', { value: v }); }}
            />
          </Field>
          <ColumnCombo
            id="cp-col-combo"
            value={demoColCode}
            items={buildColumnOptions(data.settingsRaw.columns, 'customer', ['schema', 'custom']).slice(0, 10)}
            hint="Chưa chọn thì nhãn là Mã cột; chọn xong tự đổi thành tên cột ở hàng 2."
            onSelect={(it) => { setDemoColCode(it.value); logAction('pickColumn', { value: it.value }); }}
          />
          <Field id="cp-combo" label="Combo danh mục (Tỉnh thành)" required carried={flags.carried}>
            <Combo id="cp-combo" value={data.primaryCustomer.province || ''} items={data.provinceItems} onSelect={(it) => logAction('pickProvince', { value: it.value })} />
          </Field>
          <Field id="cp-date" label="Chọn ngày (precision: day)" changed={flags.changed}>
            <DateInput id="cp-date" precision="day" value="2026-12-20" onInput={(v) => logAction('dateInput', { value: v })} />
          </Field>
          <Field id="cp-datetime" label="Chọn ngày & giờ (precision: minute)">
            <DateInput id="cp-datetime" precision="minute" value="2026-12-20T14:30" onInput={(v) => logAction('dateTimeInput', { value: v })} />
          </Field>
          <PasswordField
            id="cp-pass"
            hasSaved={true}
            controllerRef={passwordCtrlRef}
            onDirtyChange={setPasswordDirty}
          />
          <ActionButton
            label="Đọc mật khẩu từ ref (không qua kho)"
            compact
            onClick={() => {
              const len = passwordCtrlRef.current ? passwordCtrlRef.current.takePassword().length : 0;
              logAction('fbmLoginTest', { value: `passwordLength=${len}` });
            }}
          />
        </Card>

        <Card title="3. Khối Xem thêm / Thu gọn">
          <CollapsibleText
            text={'Đoạn dài vừa (nhỏ hơn ngưỡng 360px): Khách quen từ 2023, thanh toán chậm trung bình 20 ngày nhưng chưa lần nào mất. Anh Dũng phụ trách mua hàng, chỉ nghe điện thoại sau 17h vì ban ngày ở công trình.'}
            collapsedLines={3}
          />
          <CollapsibleText
            text={VERY_LONG_SAMPLE}
            collapsedLines={3}
          />
          <CollapsibleText
            text="Đoạn ngắn 1 dòng không hiện nút."
            collapsedLines={3}
          />
        </Card>

        <Card
          title="4. Nhóm thu gọn (bấm cả dòng tiêu đề)"
          collapsible={true}
          defaultOpen={false}
        >
          <p class="shin-field-note">Bấm vào bất kỳ vị trí nào trên dòng tiêu đề phía trên để đóng/mở nhóm này.</p>
        </Card>
      </>
    );
  };

  const overlay = (
    <OverlayLayer
      mode={overlayMode === 'notices' ? 'notices' : (overlayMode === 'none' ? 'none' : 'dialog')}
      dialogProps={overlayMode === 'unsaved' ? { ...MOCK_STATES.dialogs.unsaved, onResolve: (v) => { setOverlayMode('none'); logAction('unsavedResolve', { value: v }); } } : (overlayMode === 'conflict' ? { ...MOCK_STATES.dialogs.conflict, onResolve: (v) => { setOverlayMode('none'); logAction('conflictResolve', { value: v }); } } : null)}
      notices={notices}
      onCloseNotices={() => setOverlayMode('none')}
      onDismissNotice={(n) => { setNotices((prev) => prev.filter((x) => x.key !== n.key)); logAction('noticeDismiss', { value: n.key }); }}
      onNoticeAction={(act) => logAction(act.action, { value: act.value })}
    />
  );

  return (
    <div class="wb-layout">
      <div class="wb-sidebar-stage">
        <div class="wb-stage-meta">
          <strong>Khung Sidebar chuẩn 300px</strong>
          <span>· {data.snapshotMeta.totalCustomers} khách · {data.snapshotMeta.totalActivities} giao dịch trên DEV</span>
        </div>
        <div class="wb-sidebar-frame">
          <AppShell
            headerMode={mode === 'components' || mode === 'detail' ? 'main' : 'subpage'}
            title={mode === 'settings' ? settingsChrome.title : (mode === 'menu' ? 'Cài đặt' : (mode === 'editor' ? 'Sửa Khách Hàng' : 'Trạng thái hệ thống'))}
            headerStartActions={headerStart}
            headerEndActions={headerEnd}
            onBack={() => {
              if (mode === 'settings' && settingsCtrlRef.current) {
                settingsCtrlRef.current.back();
              } else {
                setMode('detail');
                logAction('navigateBack');
              }
            }}
            searchOpen={searchOpen}
            searchCustomers={data.customerComboItems}
            searchQuery={searchQuery}
            onSearchInput={setSearchQuery}
            onSearchSelect={(it) => { setSelectedCustomerId(it.value); setSearchQuery(it.label); setSearchOpen(false); setMode('detail'); logAction('setCurrentCustomer', { pick: it.value }); }}
            tabsSlot={mode === 'components' ? (
              <Tabs
                activeKey={fbmTab}
                onChange={(k) => { setFbmTab(k); logAction('syncScreen', { value: k }); }}
                tabs={[
                  { key: 'run', label: 'Chạy' },
                  { key: 'results', label: 'Kết quả', badge: 2, badgeTone: 'danger' },
                  { key: 'account', label: 'Tài khoản' },
                  { key: 'settings', label: 'Cài đặt' }
                ]}
              />
            ) : (mode === 'settings' && settingsChrome.tabs && settingsChrome.tabs.length > 0 ? (
              <Tabs
                activeKey={settingsChrome.activeTab || 'customer'}
                onChange={(k) => settingsCtrlRef.current && settingsCtrlRef.current.setTab(k)}
                tabs={settingsChrome.tabs}
              />
            ) : null)}
            loading={flags.loading}
            busyLockText={flags.busyLock ? 'Đang lưu dữ liệu lên Sheet…' : ''}
            undoDelete={flags.undoDelete ? MOCK_STATES.undoDelete : null}
            onUndoDelete={() => { setFlags((p) => ({ ...p, undoDelete: false })); logAction('undoDelete'); }}
            footerActions={mode === 'editor'
              ? [
                  { id: 'cancel', label: 'Hủy', onClick: () => { setOverlayMode('unsaved'); logAction('cancelForm'); } },
                  { id: 'save', label: 'Lưu dữ liệu', variant: 'primary', onClick: () => logAction('saveForm') }
                ]
              : (mode === 'settings' && settingsChrome.showFooter
                  ? [
                      { id: 'cancel', label: 'Hủy', onClick: () => settingsCtrlRef.current && settingsCtrlRef.current.cancel() },
                      { id: 'save', label: 'Lưu cài đặt', variant: 'primary', onClick: () => settingsCtrlRef.current && settingsCtrlRef.current.save() }
                    ]
                  : [])}
            notices={flags.showNotices ? notices : []}
            onOpenNotices={() => { setOverlayMode('notices'); logAction('openNotices'); }}
            onNoticeAction={(act) => logAction(act.action, { value: act.value })}
            overlay={overlay}
          >
            {renderContent()}
          </AppShell>
        </div>
      </div>

      <aside class="wb-panel">
        <h2>Bảng điều khiển trang thử (Chặng 2b–2c)</h2>
        <h3>1. Chọn Mẫu trang hiển thị</h3>
        <div class="wb-btn-grid">
          {VIEW_MODES.map((m) => (
            <button key={m.key} type="button" class={`wb-chip-btn ${mode === m.key ? 'is-active' : ''}`} onClick={() => setMode(m.key)}>
              {m.label}
            </button>
          ))}
        </div>

        <h3>2. Bật / tắt trạng thái</h3>
        <div class="wb-toggle-grid">
          {[
            ['empty', 'Trạng thái trống'],
            ['loading', 'Đang tải (progress)'],
            ['busyLock', 'Bận khóa khung (inert)'],
            ['undoDelete', 'Hoàn tác xóa (4s)'],
            ['fieldError', 'Lỗi ô & nhóm tự mở'],
            ['carried', 'Ô tự điền (nền vàng)'],
            ['changed', 'Ô đã sửa (viền xanh)'],
            ['parentOff', 'Cha tắt (con vẫn sửa)'],
            ['showNotices', 'Hiện dòng báo đáy'],
            ['settingsReadError', 'Lỗi đọc Cài đặt'],
            ['settingsCorrupt', 'Phần Hệ thống hỏng (corrupt)']
          ].map(([k, lbl]) => (
            <label key={k} class="wb-toggle-item">
              <input type="checkbox" checked={flags[k]} onChange={() => toggleFlag(k)} />
              <span>{lbl}</span>
            </label>
          ))}
        </div>

        <h3>3. Lớp đè chuẩn (Mẫu 6)</h3>
        <div class="wb-btn-grid">
          {[
            ['none', 'Đóng lớp đè'],
            ['unsaved', 'Hỏi chưa lưu'],
            ['conflict', 'Hỏi xung đột ô'],
            ['notices', 'Hộp Thông báo']
          ].map(([k, lbl]) => (
            <button key={k} type="button" class={`wb-chip-btn ${overlayMode === k ? 'is-active' : ''}`} onClick={() => setOverlayMode(k)}>
              {lbl}
            </button>
          ))}
        </div>

        <h3>4. Kiểm chứng bảo mật & Nhật ký ACTIONS</h3>
        <p class="shin-field-note">
          Kho state chung hiện tại: <strong>không chứa mật khẩu</strong> (ô mật khẩu chỉ báo cờ đã gõ: {passwordDirty ? 'có' : 'chưa'}).
        </p>
        <div class="wb-log-box">
          {actionLog.length === 0 ? (
            <span class="wb-log-empty">Bấm nút bất kỳ bên khung 300px để xem lời gọi ACTIONS…</span>
          ) : actionLog.map((line, i) => <div key={i}>{line}</div>)}
        </div>
      </aside>
    </div>
  );
}
