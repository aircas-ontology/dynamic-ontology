import { toRaw } from "vue";
import type {
  ApplicationCartesianAxisCandidate,
  ApplicationInputBindingRecord,
  ApplicationListReadRuleDraft,
  ApplicationTestGroupDraft,
  BehaviorParameterSnapshot,
  BehaviorTestEntityRow,
  TestOntologyActionEntityBinding,
  TestOntologyActionLinkEntityPrimaryKeys,
} from "@/types";

/** @description 递归复制接口 JSON 值，移除嵌套响应式代理。 @param value 接口值。 @returns 独立值。 */
function cloneParameterValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cloneParameterValue);
  if (value !== null && typeof value === "object") return cloneParameterRecord(value);
  return value;
}

/** @description 复制接口对象的所有字段。 @param value 接口对象。 @returns 独立对象。 */
function cloneParameterRecord(value: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cloneParameterValue(item)]));
}

/** @description 复制简单或复合主键。 @param value 主键。 @returns 独立主键。 */
function clonePrimaryKey(value: TestOntologyActionEntityBinding["entityPrimaryKey"]): TestOntologyActionEntityBinding["entityPrimaryKey"] {
  return typeof value === "object" ? cloneParameterRecord(value) : value;
}

/** @description 复制单个参数的实体及数据行绑定。 @param binding 实例绑定。 @returns 独立绑定。 */
function cloneEntityBinding(binding: TestOntologyActionEntityBinding): TestOntologyActionEntityBinding {
  return {
    entityPrimaryKey: clonePrimaryKey(binding.entityPrimaryKey),
    ...(binding.dataPrimaryKeys
      ? { dataPrimaryKeys: Object.fromEntries(Object.entries(binding.dataPrimaryKeys).map(([key, value]) => [key, clonePrimaryKey(value)])) }
      : {}),
  };
}

/**
 * @description 复制入参绑定：兼容扁平一维与 GROUP 二维数组。
 * @param bindings 一维或二维绑定。
 * @returns 独立绑定。
 */
function cloneInputParamBindings(
  bindings: TestOntologyActionEntityBinding[] | TestOntologyActionEntityBinding[][],
): TestOntologyActionEntityBinding[] | TestOntologyActionEntityBinding[][] {
  if (bindings.length > 0 && Array.isArray(bindings[0])) {
    return (bindings as TestOntologyActionEntityBinding[][]).map((group) => group.map(cloneEntityBinding));
  }
  return (bindings as TestOntologyActionEntityBinding[]).map(cloneEntityBinding);
}

/**
 * @description 复制入参绑定记录列表。
 * @param records 绑定记录。
 * @returns 独立记录。
 */
function cloneInputBindingRecords(records: ApplicationInputBindingRecord[]): ApplicationInputBindingRecord[] {
  return records.map((record) => ({
    ...record,
    entityPrimaryKey: structuredClone(toRaw(record.entityPrimaryKey)),
    dataPrimaryKey: structuredClone(toRaw(record.dataPrimaryKey)),
  }));
}

/**
 * @description 复制 GROUP 测试组草稿。
 * @param group 组草稿。
 * @returns 独立草稿。
 */
function cloneApplicationTestGroupDraft(group: ApplicationTestGroupDraft): ApplicationTestGroupDraft {
  return {
    groupKey: group.groupKey,
    selectedFromRowKey: group.selectedFromRowKey,
    selectedToRowKey: group.selectedToRowKey,
    externalValues: { ...(group.externalValues ?? {}) },
    inputBindingRecords: Object.fromEntries(Object.entries(group.inputBindingRecords).map(([key, records]) => [key, cloneInputBindingRecords(records)])),
  };
}

/**
 * @description 复制 CARTESIAN 轴候选。
 * @param candidate 候选。
 * @returns 独立候选。
 */
function cloneCartesianAxisCandidate(candidate: ApplicationCartesianAxisCandidate): ApplicationCartesianAxisCandidate {
  return {
    candidateKey: candidate.candidateKey,
    inputBindingRecords: Object.fromEntries(Object.entries(candidate.inputBindingRecords).map(([key, records]) => [key, cloneInputBindingRecords(records)])),
  };
}

/**
 * @description 复制子表读取规则草稿。
 * @param draft 草稿。
 * @returns 独立草稿。
 */
function cloneListReadRuleDraft(draft: ApplicationListReadRuleDraft): ApplicationListReadRuleDraft {
  return {
    rowCount: draft.rowCount,
    orderByProperty: draft.orderByProperty,
    sort: draft.sort === "DESC" ? "DESC" : "ASC",
  };
}

/** @description 复制实体展示行及原始数据，避免草稿和选项共享引用。 @param row 实体行。 @returns 独立实体行。 */
function cloneEntityRow(row: BehaviorTestEntityRow): BehaviorTestEntityRow {
  return {
    ...row,
    ...(row.savedPrimaryKey !== undefined ? { savedPrimaryKey: clonePrimaryKey(row.savedPrimaryKey) } : {}),
    raw: structuredClone(toRaw(row.raw)),
  };
}

/** @description 深拷贝参数配置数据，并清除不会持久化的请求状态。 @param snapshot 参数配置。 @returns 独立配置。 */
export function cloneBehaviorParameterSnapshot(snapshot: BehaviorParameterSnapshot): BehaviorParameterSnapshot {
  return {
    ...snapshot,
    request: {
      ...snapshot.request,
      ...(snapshot.request.params
        ? {
            params: Array.isArray(snapshot.request.params)
              ? snapshot.request.params.map((item) => cloneParameterRecord(item))
              : cloneParameterRecord(snapshot.request.params),
          }
        : {}),
      ...(snapshot.request.inputParams
        ? {
            inputParams: Object.fromEntries(Object.entries(snapshot.request.inputParams).map(([key, bindings]) => [key, cloneInputParamBindings(bindings)])),
          }
        : {}),
      ...(snapshot.request.outputParams
        ? {
            outputParams: Array.isArray(snapshot.request.outputParams)
              ? snapshot.request.outputParams.map((group) =>
                  Object.fromEntries(Object.entries(group).map(([key, binding]) => [key, cloneEntityBinding(binding)])),
                )
              : Object.fromEntries(Object.entries(snapshot.request.outputParams).map(([key, binding]) => [key, cloneEntityBinding(binding)])),
          }
        : {}),
      ...(snapshot.request.entityPrimaryKeys
        ? {
            entityPrimaryKeys: (() => {
              const keys = snapshot.request.entityPrimaryKeys;
              if (keys && typeof keys === "object" && Array.isArray((keys as TestOntologyActionLinkEntityPrimaryKeys).from)) {
                const linkKeys = keys as TestOntologyActionLinkEntityPrimaryKeys;
                return {
                  from: linkKeys.from.map(clonePrimaryKey),
                  to: linkKeys.to.map(clonePrimaryKey),
                };
              }
              return cloneParameterRecord(keys as object) as typeof keys;
            })(),
          }
        : {}),
    },
    values: { ...snapshot.values },
    inputBindings: Object.fromEntries(Object.entries(snapshot.inputBindings).map(([key, records]) => [key, cloneInputBindingRecords(records)])),
    ...(snapshot.inputMode ? { inputMode: snapshot.inputMode } : {}),
    ...(snapshot.testGroups ? { testGroups: snapshot.testGroups.map(cloneApplicationTestGroupDraft) } : {}),
    ...(snapshot.cartesianAxes
      ? {
          cartesianAxes: Object.fromEntries(
            Object.entries(snapshot.cartesianAxes).map(([key, candidates]) => [key, candidates.map(cloneCartesianAxisCandidate)]),
          ),
        }
      : {}),
    ...(snapshot.listReadRules
      ? {
          listReadRules: Object.fromEntries(Object.entries(snapshot.listReadRules).map(([key, draft]) => [key, cloneListReadRuleDraft(draft)])),
        }
      : {}),
    ontologyPickers: snapshot.ontologyPickers.map((picker) => ({
      ...picker,
      loading: false,
      error: "",
      rows: picker.rows.map(cloneEntityRow),
      selectedRowKeys: [...picker.selectedRowKeys],
      selectedEntities: picker.selectedEntities.map(cloneEntityRow),
    })),
    storagePickers: snapshot.storagePickers.map((picker) => ({
      ...picker,
      entitySlots: picker.entitySlots.map((slot) => {
        const selectedDataRows = (
          Array.isArray(slot.selectedDataRows) && slot.selectedDataRows.length > 0 ? slot.selectedDataRows : slot.selectedDataRow ? [slot.selectedDataRow] : []
        ).map((row) => ({ ...row, dataPrimaryKey: structuredClone(toRaw(row.dataPrimaryKey)) }));
        const selectedRowKeys =
          Array.isArray(slot.selectedRowKeys) && slot.selectedRowKeys.length > 0 ? [...slot.selectedRowKeys] : selectedDataRows.map((row) => row.rowKey);
        return {
          ...slot,
          loading: false,
          error: "",
          entityPrimaryKey: structuredClone(toRaw(slot.entityPrimaryKey)),
          rows: slot.rows.map((row) => ({ ...row, dataPrimaryKey: structuredClone(toRaw(row.dataPrimaryKey)) })),
          selectedRowKeys,
          selectedDataRows,
          selectedRowKey: selectedRowKeys[0] ?? "",
          selectedDataRow: selectedDataRows[0] ? { ...selectedDataRows[0] } : null,
        };
      }),
    })),
    fromEntities: snapshot.fromEntities.map(cloneEntityRow),
    toEntities: snapshot.toEntities.map(cloneEntityRow),
  };
}
