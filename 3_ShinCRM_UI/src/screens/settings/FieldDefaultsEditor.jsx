import { ActionButton, MenuButton } from '../../components/Buttons';
import { Badge } from '../../components/Badge';
import { Card } from '../../components/Card';
import { Combo } from '../../components/Combo';
import { DateInput, Field, NumberInput, TextInput } from '../../components/Field';
import { HintIcon } from '../../components/HintIcon';
import { Select } from '../../components/Select';
import { labelOf } from '../../config/uiLabels';

/**
 * Bộ chỉnh "Ngầm định theo kênh nhập" (fieldDefaults) cho Sidebar và Kéo từ FBM.
 * Tab Khách hàng / Giao dịch được đặt cố định trên đầu trang (đồng bộ với Kiểu cột tự thêm);
 * từng trường là thẻ trắng rời trên nền thân để không bị khối lồng trong khối.
 */
export function FieldDefaultsEditor({
  activeEntity = 'customer',
  field,
  value = {},
  storedValue = {},
  schema = {},
  categories = {},
  changed = false,
  error = '',
  onChange,
  onActionLog
}) {
  const entitySchema = schema[activeEntity] || {};
  const entityMap = (value && value[activeEntity]) || {};
  const storedEntityMap = (storedValue && storedValue[activeEntity]) || {};
  const allowedList = (field.allowed && field.allowed[activeEntity]) || [];
  const allowedKinds = (field.kinds && field.kinds[activeEntity]) || ['fixed'];
  const requiredSet = new Set((field.required && field.required[activeEntity]) || []);
  const dateTokens = field.dateTokens || { today: 'day', now: 'minute' };

  const configuredKeys = Object.keys(entityMap);
  const missingRequired = [...requiredSet].filter((k) => !entityMap[k]);
  const addableItems = allowedList
    .filter((name) => !entityMap[name])
    .map((name) => {
      const spec = entitySchema[name] || {};
      const code = spec.code || name;
      const desc = spec.label && spec.label !== code ? spec.label : '';
      return { id: name, label: code, meta: desc };
    });

  const kindOptions = allowedKinds.map((kd) => ({
    value: kd,
    label: labelOf('defaultKind', kd)
  }));

  const setEntityItem = (fieldName, itemValue) => {
    const nextEntity = { ...entityMap, [fieldName]: itemValue };
    onChange({ ...value, [activeEntity]: nextEntity });
  };

  const removeEntityItem = (fieldName) => {
    const nextEntity = { ...entityMap };
    delete nextEntity[fieldName];
    onChange({ ...value, [activeEntity]: nextEntity });
    if (onActionLog) onActionLog('settingsItemRemove', { value: `${activeEntity}.${fieldName}` });
  };

  const renderValueControl = (fieldName, item) => {
    const spec = entitySchema[fieldName] || {};
    const val = item.value === undefined || item.value === null ? '' : String(item.value);
    const valueLabel = item.kind === 'recent' ? 'Giá trị dự phòng' : 'Giá trị mặc định';

    if (spec.type === 'SELECT') {
      const opts = spec.source
        ? (categories[spec.source] || []).map((v) => ({ value: v, label: v }))
        : (spec.options || []).map((v) => ({ value: v, label: v }));
      return (
        <Field id={`def-val-${activeEntity}-${fieldName}`} label={valueLabel}>
          <Combo
            id={`def-val-${activeEntity}-${fieldName}`}
            value={val}
            items={opts}
            placeholder="--Chọn giá trị--"
            onSelect={(it) => setEntityItem(fieldName, { ...item, value: it.value })}
          />
        </Field>
      );
    }

    if (spec.type === 'NUMBER') {
      return (
        <Field id={`def-val-${activeEntity}-${fieldName}`} label={valueLabel}>
          <NumberInput
            id={`def-val-${activeEntity}-${fieldName}`}
            value={val}
            placeholder="Nhập số..."
            onInput={(v) => setEntityItem(fieldName, { ...item, value: v })}
          />
        </Field>
      );
    }

    if (spec.type === 'DATE') {
      const precision = spec.precision || 'day';
      const isToken = Object.prototype.hasOwnProperty.call(dateTokens, val);
      const tokenChoices = Object.keys(dateTokens).filter((tk) => dateTokens[tk] === 'day' || precision === 'minute');
      const tokenOptions = [{ value: '', label: '--Ngày cố định--' }].concat(
        tokenChoices.map((tk) => ({ value: tk, label: labelOf('dateToken', tk) }))
      );
      return (
        <>
          <Field id={`def-tok-${activeEntity}-${fieldName}`} label="Mốc thời gian">
            <Select
              id={`def-tok-${activeEntity}-${fieldName}`}
              value={isToken ? val : ''}
              options={tokenOptions}
              onChange={(tok) => setEntityItem(fieldName, { ...item, value: tok })}
            />
          </Field>
          {!isToken && (
            <Field id={`def-val-${activeEntity}-${fieldName}`} label={valueLabel}>
              <DateInput
                id={`def-val-${activeEntity}-${fieldName}`}
                precision={precision}
                value={val}
                onInput={(v) => setEntityItem(fieldName, { ...item, value: v })}
              />
            </Field>
          )}
        </>
      );
    }

    return (
      <Field id={`def-val-${activeEntity}-${fieldName}`} label={valueLabel}>
        <TextInput
          id={`def-val-${activeEntity}-${fieldName}`}
          value={val}
          placeholder="Nhập giá trị..."
          onInput={(v) => setEntityItem(fieldName, { ...item, value: v })}
        />
      </Field>
    );
  };

  return (
    <div class="shin-section-bare">
      <div class="shin-section-head">
        <div class="shin-card-title-row">
          <h3 class="shin-card-title">{field.label}</h3>
          <HintIcon text={field.hint} />
          {changed && <Badge label="Đã sửa" tone="info" />}
        </div>
      </div>

      {error && <p class="shin-field-error" role="alert">{error}</p>}

      {missingRequired.length > 0 && (
        <p class="shin-field-error" role="alert">
          Cần thêm giá trị bắt buộc cho: {missingRequired.map((k) => {
            const sp = entitySchema[k] || {};
            if (sp.code && sp.label && sp.label !== sp.code) return `${sp.code} (${sp.label})`;
            return sp.code || sp.label || k;
          }).join(', ')}.
        </p>
      )}

      {configuredKeys.length === 0 ? (
        <Card tone="soft">
          <p class="shin-field-note">Chưa đặt ngầm định nào cho {labelOf('entity', activeEntity)}.</p>
        </Card>
      ) : (
        <div class="shin-item-list">
          {configuredKeys.map((fieldName) => {
            const spec = entitySchema[fieldName] || {};
            const item = entityMap[fieldName] || { kind: allowedKinds[0] || 'fixed', value: '' };
            const isReq = requiredSet.has(fieldName);
            const itemChanged = JSON.stringify(storedEntityMap[fieldName] || null) !== JSON.stringify(item);
            const code = spec.code || fieldName;
            const hasDistinctLabel = spec.label && spec.label !== code;
            return (
              <div key={fieldName} class={`shin-item-card ${itemChanged ? 'is-changed' : ''}`.trim()}>
                <div class="shin-row" style="justify-content:space-between;align-items:flex-start">
                  <div style="min-width:0;flex:1 1 auto">
                    <div style="display:flex;align-items:center;gap:4px;min-width:0;flex-wrap:wrap">
                      <strong style="font-size:12px;word-break:break-word">{code}</strong>
                      {isReq && <Badge label="Bắt buộc" tone="danger" />}
                    </div>
                    {hasDistinctLabel && <div class="shin-field-note">{spec.label}</div>}
                  </div>
                  <ActionButton icon="trash" iconOnly compact tooltip="Bỏ ngầm định này" onClick={() => removeEntityItem(fieldName)} />
                </div>
                <Field id={`def-kind-${activeEntity}-${fieldName}`} label="Cách điền">
                  <Select
                    id={`def-kind-${activeEntity}-${fieldName}`}
                    value={item.kind || allowedKinds[0]}
                    options={kindOptions}
                    onChange={(nextKind) => setEntityItem(fieldName, { ...item, kind: nextKind })}
                  />
                </Field>
                {renderValueControl(fieldName, item)}
              </div>
            );
          })}
        </div>
      )}

      {addableItems.length > 0 && (
        <div>
          <MenuButton
            label="Thêm trường"
            icon="plus"
            compact
            placement="bottom-start"
            items={addableItems}
            onSelect={(it) => {
              setEntityItem(it.id, { kind: allowedKinds[0] || 'fixed', value: '' });
              if (onActionLog) onActionLog('settingsDefaultAdd', { value: `${activeEntity}.${it.id}` });
            }}
          />
        </div>
      )}
    </div>
  );
}
