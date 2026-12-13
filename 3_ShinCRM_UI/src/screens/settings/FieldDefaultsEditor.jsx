import { useState } from 'preact/hooks';
import { ActionButton, MenuButton } from '../../components/Buttons';
import { Badge } from '../../components/Badge';
import { Combo } from '../../components/Combo';
import { DateInput, Field, NumberInput, TextInput } from '../../components/Field';
import { Tabs } from '../../components/Tabs';
import { labelOf } from '../../config/uiLabels';

/**
 * Bộ chỉnh "Ngầm định theo kênh nhập" (fieldDefaults) cho Sidebar và Kéo từ FBM.
 * Đọc danh sách trường bắt buộc trực tiếp từ GAS (`field.required`), Việt hóa mọi lựa chọn
 * và dùng đúng điều khiển theo `DATA_SCHEMA` (Combo danh mục, Số, Ngày/Ngày-giờ, Mốc ngày).
 */
export function FieldDefaultsEditor({
  field,
  value = {},
  schema = {},
  categories = {},
  changed = false,
  error = '',
  onChange,
  onActionLog
}) {
  const entities = field.entities || [{ value: 'customer', label: 'Customer' }, { value: 'activity', label: 'Activity' }];
  const defaultTab = entities.find((e) => value[e.value] && Object.keys(value[e.value]).length > 0)?.value || entities[0].value;
  const [activeEntity, setActiveEntity] = useState(defaultTab);

  const entitySchema = schema[activeEntity] || {};
  const entityMap = (value && value[activeEntity]) || {};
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
      return { id: name, label: spec.label || name, meta: spec.code || name };
    });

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
      return (
        <>
          <Field id={`def-tok-${activeEntity}-${fieldName}`} label="Mốc thời gian">
            <select
              id={`def-tok-${activeEntity}-${fieldName}`}
              class="shin-select"
              value={isToken ? val : ''}
              onChange={(e) => {
                const tok = e.currentTarget.value;
                setEntityItem(fieldName, { ...item, value: tok });
              }}
            >
              <option value="">--Ngày cố định--</option>
              {tokenChoices.map((tk) => (
                <option key={tk} value={tk}>{labelOf('dateToken', tk)}</option>
              ))}
            </select>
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
    <Field label={field.label} hint={field.hint} changed={changed} error={error}>
      <div style="border:1px solid var(--shin-border);border-radius:6px;overflow:hidden">
        <Tabs
          activeKey={activeEntity}
          onChange={(k) => {
            setActiveEntity(k);
            if (onActionLog) onActionLog('settingsTab', { value: k });
          }}
          tabs={entities.map((ent) => {
            const count = value[ent.value] ? Object.keys(value[ent.value]).length : 0;
            const miss = ((field.required && field.required[ent.value]) || []).filter((k) => !(value[ent.value] && value[ent.value][k])).length;
            return {
              key: ent.value,
              label: labelOf('entity', ent.value),
              badge: miss > 0 ? `!${miss}` : (count > 0 ? count : undefined),
              badgeTone: miss > 0 ? 'danger' : 'neutral'
            };
          })}
        />

        <div style="padding:8px;display:flex;flex-direction:column;gap:6px;background:var(--shin-bg)">
          {missingRequired.length > 0 && (
            <p class="shin-field-error">
              Cần thêm giá trị bắt buộc cho: {missingRequired.map((k) => (entitySchema[k] && entitySchema[k].label) || k).join(', ')}.
            </p>
          )}

          {configuredKeys.length === 0 ? (
            <p class="shin-field-note">Chưa đặt ngầm định nào cho {labelOf('entity', activeEntity)}.</p>
          ) : (
            <div class="shin-repeat-list">
              {configuredKeys.map((fieldName) => {
                const spec = entitySchema[fieldName] || {};
                const item = entityMap[fieldName] || { kind: allowedKinds[0] || 'fixed', value: '' };
                const isReq = requiredSet.has(fieldName);
                return (
                  <div key={fieldName} class="shin-repeat-item">
                    <div class="shin-row" style="justify-content:space-between">
                      <div style="display:flex;align-items:center;gap:4px;min-width:0;flex-wrap:wrap">
                        <strong style="font-size:12px">{spec.label || fieldName}</strong>
                        {isReq && <Badge label="Bắt buộc" tone="danger" />}
                      </div>
                      <ActionButton icon="trash" iconOnly compact tooltip="Bỏ ngầm định này" onClick={() => removeEntityItem(fieldName)} />
                    </div>
                    <Field id={`def-kind-${activeEntity}-${fieldName}`} label="Cách điền">
                      <select
                        id={`def-kind-${activeEntity}-${fieldName}`}
                        class="shin-select"
                        value={item.kind || allowedKinds[0]}
                        onChange={(e) => setEntityItem(fieldName, { ...item, kind: e.currentTarget.value })}
                      >
                        {allowedKinds.map((kd) => (
                          <option key={kd} value={kd}>{labelOf('defaultKind', kd)}</option>
                        ))}
                      </select>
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
                items={addableItems}
                onSelect={(it) => {
                  setEntityItem(it.id, { kind: allowedKinds[0] || 'fixed', value: '' });
                  if (onActionLog) onActionLog('settingsDefaultAdd', { value: `${activeEntity}.${it.id}` });
                }}
              />
            </div>
          )}
        </div>
      </div>
    </Field>
  );
}
