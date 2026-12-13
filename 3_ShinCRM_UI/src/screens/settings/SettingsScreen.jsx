import { useEffect, useImperativeHandle, useMemo, useState } from 'preact/hooks';
import { ActionButton } from '../../components/Buttons';
import { Field, NumberInput, TextInput } from '../../components/Field';
import { MenuListPage } from '../../templates/MenuListPage';
import { EditorPage } from '../../templates/EditorPage';
import { StatusPage } from '../../templates/StatusPage';
import { OverlayLayer } from '../../templates/OverlayLayer';
import { labelOf } from '../../config/uiLabels';
import { SortLevelsEditor } from './SortLevelsEditor';
import { ColumnTypesEditor } from './ColumnTypesEditor';
import { FieldDefaultsEditor } from './FieldDefaultsEditor';
import { buildSettingsIndex, cloneJson, diffPageDraft, summarizeSection } from './settingsHelpers';

/**
 * Màn Cài đặt lõi (Chặng 2d): dựng cây trang và biểu mẫu từ `SIDEBAR_SERVER_DATA.settings`.
 * Dùng chung các Mẫu trang chuẩn, Việt hóa toàn bộ mã thô, giữ cổng thay đổi chưa lưu
 * và đồng bộ tiêu đề/nút đáy với AppShell qua controllerRef + useEffect.
 */
export function SettingsScreen({
  serverSettings,
  initialValues = {},
  initialSummaries = {},
  corruptSections = {},
  readError = '',
  schema = {},
  categories = {},
  columns = {},
  simulateFieldError = false,
  controllerRef,
  onChromeChange,
  onResetCorrupt,
  onNavigateExit,
  onActionLog
}) {
  const index = useMemo(() => buildSettingsIndex(serverSettings), [serverSettings]);
  const [pageKey, setPageKey] = useState(index.root);
  const [stored, setStored] = useState(() => cloneJson(initialValues));
  const [draft, setDraft] = useState(() => cloneJson(initialValues));
  const [summaries, setSummaries] = useState(() => ({ ...initialSummaries }));
  const [localCorrupt, setLocalCorrupt] = useState(() => ({ ...corruptSections }));
  const [pendingNav, setPendingNav] = useState(null);
  const [confirmResetSec, setConfirmResetSec] = useState('');

  const effectiveCorrupt = { ...localCorrupt, ...corruptSections };
  const currentPage = index.pages[pageKey] || index.pages[index.root];
  const isRoot = !currentPage || !currentPage.parent;
  const isCategoryPage = Boolean(currentPage && currentPage.children && currentPage.children.length > 0);
  const hasActiveSection = Boolean(currentPage && (currentPage.sections || []).some((s) => !effectiveCorrupt[s]));
  const showEditorFooter = !readError && !isCategoryPage && hasActiveSection;

  const diff = useMemo(
    () => (isCategoryPage ? { isDirty: false, changedSections: [], changedFields: {} } : diffPageDraft(currentPage, index, stored, draft)),
    [currentPage, index, stored, draft, isCategoryPage]
  );

  const navigateTo = (nextKey) => {
    if (nextKey === '__exit__') {
      if (onNavigateExit) onNavigateExit();
      return;
    }
    setPageKey(nextKey);
    if (onActionLog) onActionLog('settingsPage', { value: nextKey });
  };

  const requestLeave = (targetKey) => {
    if (diff.isDirty) {
      setPendingNav(targetKey);
      return;
    }
    navigateTo(targetKey);
  };

  const handleSave = (nextTarget) => {
    const nextStored = cloneJson(stored);
    const nextSummaries = { ...summaries };
    diff.changedSections.forEach((secName) => {
      nextStored[secName] = cloneJson(draft[secName]);
      nextSummaries[secName] = summarizeSection(index.sections[secName], draft[secName]);
    });
    setStored(nextStored);
    setSummaries(nextSummaries);
    if (onActionLog) onActionLog('saveForm', { value: diff.changedSections.join(',') || currentPage.name });
    navigateTo(nextTarget || (currentPage.parent || index.root));
  };

  useImperativeHandle(controllerRef, () => ({
    back: () => requestLeave(isRoot ? '__exit__' : currentPage.parent),
    cancel: () => requestLeave(currentPage.parent || index.root),
    save: () => handleSave(currentPage.parent || index.root)
  }));

  useEffect(() => {
    if (onChromeChange) {
      onChromeChange({
        title: currentPage ? currentPage.label : 'Cài đặt',
        showFooter: showEditorFooter
      });
    }
  }, [pageKey, showEditorFooter, currentPage, onChromeChange]);

  const setFieldValue = (secName, fieldName, value) => {
    setDraft((prev) => ({ ...prev, [secName]: { ...(prev[secName] || {}), [fieldName]: value } }));
  };

  if (readError) {
    return (
      <StatusPage
        tone="danger"
        title="Không đọc được cài đặt"
        description={readError}
        actions={[{ label: 'Nạp lại', icon: 'refresh', variant: 'primary', onClick: () => onActionLog && onActionLog('settingsReload') }]}
      />
    );
  }

  const renderOverlay = () => {
    if (pendingNav) {
      return (
        <OverlayLayer
          mode="dialog"
          dialogProps={{
            title: 'Có thay đổi chưa lưu',
            message: 'Phát hiện thay đổi chưa lưu. Bạn muốn làm gì trước khi tiếp tục?',
            actions: [
              { label: 'Lưu thay đổi', value: 'save', variant: 'primary' },
              { label: 'Hủy bỏ thay đổi', value: 'discard', variant: 'danger' },
              { label: 'Tiếp tục sửa', value: 'cancel', variant: 'default' }
            ],
            onResolve: (choice) => {
              const target = pendingNav;
              setPendingNav(null);
              if (choice === 'save') handleSave(target);
              if (choice === 'discard') {
                setDraft(cloneJson(stored));
                navigateTo(target);
              }
            }
          }}
        />
      );
    }
    if (confirmResetSec) {
      return (
        <OverlayLayer
          mode="dialog"
          dialogProps={{
            title: 'Đặt phần cài đặt về mặc định?',
            message: 'Dữ liệu cũ của phần đang hỏng sẽ bị xóa để khôi phục về mặc định an toàn.',
            actions: [
              { label: 'Đặt về mặc định', value: 'confirm', variant: 'danger' },
              { label: 'Quay lại', value: 'cancel', variant: 'default' }
            ],
            onResolve: (choice) => {
              const sec = confirmResetSec;
              setConfirmResetSec('');
              if (choice === 'confirm') {
                const nextLocal = { ...localCorrupt };
                delete nextLocal[sec];
                setLocalCorrupt(nextLocal);
                if (onResetCorrupt) onResetCorrupt(sec);
                if (onActionLog) onActionLog('settingsReset', { value: sec });
              }
            }
          }}
        />
      );
    }
    return null;
  };

  if (isCategoryPage) {
    const items = (currentPage.children || []).map((childKey) => {
      const child = index.pages[childKey] || { name: childKey, label: childKey };
      const childSections = child.sections || [];
      const badSec = childSections.find((s) => effectiveCorrupt[s]);
      const summaryText = badSec
        ? effectiveCorrupt[badSec]
        : (childSections.length > 0
            ? (childSections.map((s) => summaries[s]).filter(Boolean).join(' · ') || child.hint || 'Chưa đặt')
            : (child.hint || ''));
      return {
        id: childKey,
        title: child.label,
        summary: summaryText,
        badge: badSec ? 'Hỏng' : undefined,
        badgeTone: badSec ? 'danger' : undefined,
        onClick: () => (child.opens ? (onActionLog && onActionLog(child.opens, { value: childKey })) : navigateTo(childKey))
      };
    });

    return (
      <>
        <MenuListPage intro={currentPage.hint || ''} items={items} />
        {renderOverlay()}
      </>
    );
  }

  const renderField = (secName, field) => {
    const val = (draft[secName] && draft[secName][field.name]) ?? '';
    const isChanged = Boolean(diff.changedFields[`${secName}.${field.name}`]);
    const simulatedErr = simulateFieldError && (field.name === 'USER_NAME' || field.name === 'CELL_BUDGET')
      ? `${field.label}: Giá trị mẫu không hợp lệ để kiểm tra tô lỗi.`
      : '';

    if (field.kind === 'sortLevels') {
      return <SortLevelsEditor key={field.name} field={field} value={val} columnsPack={columns} changed={isChanged} error={simulatedErr} onChange={(v) => setFieldValue(secName, field.name, v)} onActionLog={onActionLog} />;
    }
    if (field.kind === 'columnTypes') {
      return <ColumnTypesEditor key={field.name} field={field} value={val} columnsPack={columns} changed={isChanged} error={simulatedErr} onChange={(v) => setFieldValue(secName, field.name, v)} onActionLog={onActionLog} />;
    }
    if (field.kind === 'fieldDefaults') {
      return <FieldDefaultsEditor key={field.name} field={field} value={val} schema={schema} categories={categories} changed={isChanged} error={simulatedErr} onChange={(v) => setFieldValue(secName, field.name, v)} onActionLog={onActionLog} />;
    }
    if (field.kind === 'select') {
      return (
        <Field key={field.name} id={`set-${secName}-${field.name}`} label={field.label} hint={field.hint} changed={isChanged} error={simulatedErr}>
          <select id={`set-${secName}-${field.name}`} class="shin-select" value={String(val)} onChange={(e) => setFieldValue(secName, field.name, e.currentTarget.value)}>
            {(field.options || []).map((opt) => (
              <option key={opt.value} value={opt.value}>{labelOf('logTrace', opt.value)}</option>
            ))}
          </select>
        </Field>
      );
    }
    if (field.kind === 'number') {
      return (
        <Field key={field.name} id={`set-${secName}-${field.name}`} label={field.label} hint={field.hint} changed={isChanged} error={simulatedErr}>
          <NumberInput id={`set-${secName}-${field.name}`} value={String(val)} placeholder={field.placeholder || ''} onInput={(v) => setFieldValue(secName, field.name, v)} />
        </Field>
      );
    }
    return (
      <Field key={field.name} id={`set-${secName}-${field.name}`} label={field.label} hint={field.hint} changed={isChanged} error={simulatedErr}>
        <TextInput id={`set-${secName}-${field.name}`} value={String(val)} placeholder={field.placeholder || ''} onInput={(v) => setFieldValue(secName, field.name, v)} />
      </Field>
    );
  };

  const groups = [];
  (currentPage.sections || []).forEach((secName) => {
    const sec = index.sections[secName];
    if (!sec) return;
    if (effectiveCorrupt[secName]) {
      groups.push({
        id: `${secName}-corrupt`,
        title: `${sec.label}: Phần cài đặt bị hỏng`,
        tone: 'danger',
        content: (
          <>
            <p class="shin-status-desc">{effectiveCorrupt[secName]}</p>
            <div><ActionButton label="Đặt về mặc định" icon="rotateCcw" variant="danger" compact onClick={() => setConfirmResetSec(secName)} /></div>
          </>
        )
      });
      return;
    }

    const basicFields = (sec.fields || []).filter((f) => !f.advanced);
    const advFields = (sec.fields || []).filter((f) => f.advanced);
    if (basicFields.length > 0) {
      groups.push({
        id: `${secName}-basic`,
        title: (currentPage.sections || []).length > 1 ? sec.label : undefined,
        content: <>{basicFields.map((f) => renderField(secName, f))}</>
      });
    }
    if (advFields.length > 0) {
      groups.push({
        id: `${secName}-adv`,
        title: 'Nâng cao',
        collapsible: true,
        defaultOpen: false,
        lockedOpen: simulateFieldError,
        content: <>{advFields.map((f) => renderField(secName, f))}</>
      });
    }
  });

  return (
    <>
      <EditorPage
        errorSummary={simulateFieldError ? ['Tên người dùng: Giá trị mẫu không hợp lệ.', 'Trần số ô của tệp: Giá trị mẫu không hợp lệ.'] : []}
        groups={groups}
      />
      {renderOverlay()}
    </>
  );
}
