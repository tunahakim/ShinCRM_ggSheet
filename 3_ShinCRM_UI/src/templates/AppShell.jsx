import { useEffect, useRef } from 'preact/hooks';
import { ActionButton, MenuButton } from '../components/Buttons';
import { StatusStrip } from '../components/StatusStrip';
import { NoticeBar } from '../components/NoticeBar';
import { Combo } from '../components/Combo';

/**
 * Mẫu trang 1: Khung vỏ chuẩn 300px (AppShell).
 * Mọi màn hình trong Sidebar đều dùng chung một khung gồm Header, Dải tiến trình/trạng thái,
 * Ô tìm khách (khi bật), Thân cuộn độc lập, Thanh hành động đáy và Dòng báo đáy.
 */
export function AppShell({
  headerMode = 'subpage',
  title = 'ShinCRM',
  headerStartActions = [],
  headerEndActions = [],
  headerRight = null,
  onBack,
  searchOpen = false,
  searchCustomers = [],
  searchQuery = '',
  onSearchInput,
  onSearchSelect,
  tabsSlot = null,
  loading = false,
  busyLockText = '',
  undoDelete = null,
  backgroundText = '',
  onUndoDelete,
  footerActions = [],
  notices = [],
  onOpenNotices,
  onNoticeAction,
  overlay = null,
  children
}) {
  const isLocked = Boolean(busyLockText);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
      searchInputRef.current.select();
    }
  }, [searchOpen]);

  const renderToolbarItem = (item) => {
    if (item.menu) {
      return (
        <MenuButton
          key={item.id || item.tooltip}
          icon={item.icon}
          label={item.label}
          tooltip={item.tooltip}
          iconOnly={!item.label}
          items={item.menu}
          disabled={item.disabled}
          onSelect={item.onSelect}
        />
      );
    }
    return (
      <ActionButton
        key={item.id || item.tooltip}
        icon={item.icon}
        label={item.label}
        tooltip={item.tooltip}
        iconOnly={!item.label}
        active={item.active}
        disabled={item.disabled}
        onClick={item.onClick}
      />
    );
  };

  return (
    <div class="shin-shell">
      <header class="shin-header" inert={isLocked ? true : undefined}>
        {headerMode === 'main' ? (
          <>
            <div class="shin-header-group is-start">
              {headerStartActions.map(renderToolbarItem)}
            </div>
            <div class="shin-header-group is-end">
              {headerEndActions.map(renderToolbarItem)}
            </div>
          </>
        ) : (
          <>
            <div class="shin-header-group is-start">
              <ActionButton icon="back" iconOnly tooltip="Quay lại" onClick={onBack} />
              <h2 class="shin-header-title" title={title}>{title}</h2>
            </div>
            {headerRight && <div class="shin-header-group is-end">{headerRight}</div>}
          </>
        )}
      </header>

      <StatusStrip
        loading={loading}
        busyLockText={busyLockText}
        undoDelete={undoDelete}
        backgroundText={backgroundText}
        onUndoDelete={onUndoDelete}
      />

      {searchOpen && (
        <div style="padding:8px;border-bottom:1px solid var(--shin-border);background:var(--shin-surface)">
          <Combo
            id="shin-customer-search"
            inputRef={searchInputRef}
            value={searchQuery}
            items={searchCustomers}
            placeholder="Tên, mã, số điện thoại, MST…"
            allowFreeText
            widthMode="region"
            hideCaret
            onInputText={onSearchInput}
            onSelect={onSearchSelect}
          />
        </div>
      )}

      {tabsSlot}

      <div class="shin-body-wrap">
        <main class="shin-body" inert={isLocked ? true : undefined}>
          {children}
        </main>

        {footerActions.length > 0 && (
          <footer class="shin-footer-actions" inert={isLocked ? true : undefined}>
            {footerActions.map((act) => (
              <ActionButton
                key={act.id || act.label}
                label={act.label}
                icon={act.icon}
                variant={act.variant || 'default'}
                disabled={act.disabled}
                onClick={act.onClick}
              />
            ))}
          </footer>
        )}

        {isLocked && <div class="shin-busy-overlay" aria-hidden="true" />}
      </div>

      <NoticeBar notices={notices} onOpenNotices={onOpenNotices} onAction={onNoticeAction} />

      {overlay}
    </div>
  );
}
