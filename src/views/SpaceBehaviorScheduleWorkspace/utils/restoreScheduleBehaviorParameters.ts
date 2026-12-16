import type { useBehaviorParameters } from "@/composables/behavior/useBehaviorParameters";
import type {
  ApplicationInputBindingRecord,
  ApplicationStorageGroupEntitySlot,
  BehaviorParameterSnapshot,
  BehaviorTestEntityRow,
  TestOntologyActionEntityBinding,
  TestOntologyActionLinkEntityPrimaryKeys,
  TestOntologyActionParams,
} from "@/types";

type PrimaryKey = TestOntologyActionEntityBinding["entityPrimaryKey"];

/** @description 校验 JSON 对象。 @param value 输入值。 @returns 是否为记录对象。 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** @description 校验保存的实例或数据行主键，保留原始类型。 @param value 输入值。 @returns 是否为可用主键。 */
function isPrimaryKey(value: unknown): value is PrimaryKey {
  return (typeof value === "string" && value !== "") || (typeof value === "number" && Number.isFinite(value)) || typeof value === "boolean" || isRecord(value);
}

/** @description 校验参数绑定。 @param value 输入值。 @returns 是否为实例及数据行绑定。 */
function isBinding(value: unknown): value is TestOntologyActionEntityBinding {
  return (
    isRecord(value) &&
    isPrimaryKey(value.entityPrimaryKey) &&
    (value.dataPrimaryKeys === undefined || (isRecord(value.dataPrimaryKeys) && Object.values(value.dataPrimaryKeys).every(isPrimaryKey)))
  );
}

/**
 * @description 校验入参绑定列表：兼容扁平一维与 GROUP 二维。
 * @param value 入参值。
 * @returns 是否为合法绑定数组。
 */
function isInputParamBindings(value: unknown): value is TestOntologyActionEntityBinding[] | TestOntologyActionEntityBinding[][] {
  if (!Array.isArray(value)) return false;
  if (value.length === 0) return true;
  if (Array.isArray(value[0])) return value.every((group) => Array.isArray(group) && group.every(isBinding));
  return value.every(isBinding);
}

/**
 * @description 将可能为 GROUP 二维的入参绑定展平为一维。
 * @param value 入参绑定。
 * @returns 扁平绑定列表。
 */
function flattenInputParamBindings(value: TestOntologyActionEntityBinding[] | TestOntologyActionEntityBinding[][]): TestOntologyActionEntityBinding[] {
  if (value.length > 0 && Array.isArray(value[0])) {
    return (value as TestOntologyActionEntityBinding[][]).flat();
  }
  return value as TestOntologyActionEntityBinding[];
}

/** @description 校验从接口解析的执行参数。 @param value 输入对象。 @returns 是否为完整且类型安全的执行参数。 */
function isExecutionRequest(value: unknown): value is TestOntologyActionParams {
  if (!isRecord(value) || typeof value.ontologySpaceId !== "string" || typeof value.actionApi !== "string") return false;
  if (value.params !== undefined) {
    if (Array.isArray(value.params)) {
      if (!value.params.every((item) => isRecord(item))) return false;
    } else if (!isRecord(value.params)) {
      return false;
    }
  }
  if (value.inputMode !== undefined && value.inputMode !== "GROUP" && value.inputMode !== "OBJECT" && value.inputMode !== "CARTESIAN") return false;
  if (value.inputParams !== undefined && (!isRecord(value.inputParams) || !Object.values(value.inputParams).every(isInputParamBindings))) return false;
  if (value.outputParams !== undefined && (!isRecord(value.outputParams) || !Object.values(value.outputParams).every(isBinding))) return false;
  if (
    value.entityPrimaryKeys !== undefined &&
    (!isRecord(value.entityPrimaryKeys) ||
      !Array.isArray(value.entityPrimaryKeys.from) ||
      !value.entityPrimaryKeys.from.every(isPrimaryKey) ||
      !Array.isArray(value.entityPrimaryKeys.to) ||
      !value.entityPrimaryKeys.to.every(isPrimaryKey))
  )
    return false;
  return [value.entityPrimaryKey, value.dataPrimaryKey, value.linkEntityPrimaryKey].every((key) => key === undefined || isPrimaryKey(key));
}

/** @description 从执行参数恢复实际参数组件，而非仅显示原始 JSON；失败不修改已加载配置。 @param controller 已完成参数定义加载的组件状态。 @param entityJson 保存的执行参数。 @param spaceId 当前空间。 @param actionApi 当前行为。 @returns 错误提示；成功为空。 */
export function restoreScheduleBehaviorParameters(
  controller: ReturnType<typeof useBehaviorParameters>,
  entityJson: string,
  spaceId: string,
  actionApi: string,
): string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(entityJson);
  } catch {
    return "已保存的行为参数 JSON 格式无效";
  }
  if (!isRecord(parsed)) return "已保存的行为参数必须为对象";
  const request = { ...parsed, ontologySpaceId: String(parsed.ontologySpaceId ?? spaceId), actionApi: parsed.actionApi ?? actionApi };
  if (!isExecutionRequest(request)) return "已保存的行为参数结构无效";
  if (request.actionApi !== actionApi || request.ontologySpaceId !== spaceId) return "已保存参数与当前行为或空间不匹配";
  if (controller.detailLoading.value || controller.detailError.value || controller.resolvedActionApi.value !== actionApi)
    return controller.detailError.value || "请等待行为参数定义加载完成";

  /** @description 从当前页解析实体名称，未加载的实例以保存主键回显并跨页保留。 @param key 保存主键。 @param rows 当前页记录。 @returns 可恢复的选中行。 */
  function resolveSavedEntity(key: PrimaryKey, rows: BehaviorTestEntityRow[]): BehaviorTestEntityRow {
    const label = controller.formatPrimaryKeyLabel(key);
    const matched = rows.find((row) => controller.formatPrimaryKeyLabel(row.primaryKey) === label);
    if (matched) return { ...matched, savedPrimaryKey: key };
    return {
      rowKey: label,
      displayName: `已保存实例（${label}）`,
      primaryKey: typeof key === "number" || typeof key === "string" ? key : label,
      savedPrimaryKey: key,
      primaryKeyLabel: label,
      ontologyName: "",
      propertySummary: "",
      raw: {},
    };
  }

  const snapshot: BehaviorParameterSnapshot = {
    actionApi,
    spaceId,
    request,
    values: {},
    inputBindings: {},
    ontologyPickers: [],
    storagePickers: [],
    fromEntities: [],
    toEntities: [],
  };
  const sharedParamsSource = Array.isArray(request.params) ? (request.params[0] ?? {}) : (request.params ?? {});
  for (const row of controller.paramRows.value) {
    const value = sharedParamsSource[row.paramName];
    snapshot.values[row.paramName] = value === undefined || value === null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  }
  const configuredInputs = new Set(
    controller.applicationOntologyPickers.value.filter((picker) => picker.selectionMode === "multiple").map((picker) => picker.paramName),
  );
  const configuredOutputs = new Set(
    controller.applicationOntologyPickers.value.filter((picker) => picker.selectionMode === "single").map((picker) => picker.paramName),
  );
  const outputParams = request.outputParams && !Array.isArray(request.outputParams) ? request.outputParams : undefined;
  if (
    Object.keys(request.inputParams ?? {}).some((name) => !configuredInputs.has(name)) ||
    Object.keys(outputParams ?? {}).some((name) => !configuredOutputs.has(name))
  )
    return "保存的实例绑定与当前行为参数定义不匹配";

  for (const picker of controller.applicationOntologyPickers.value) {
    const outputBinding = outputParams?.[picker.paramName];
    const rawInputBindings = request.inputParams?.[picker.paramName];
    const bindings =
      picker.selectionMode === "multiple"
        ? flattenInputParamBindings((rawInputBindings as TestOntologyActionEntityBinding[] | TestOntologyActionEntityBinding[][] | undefined) ?? [])
        : outputBinding
          ? [outputBinding]
          : [];
    const selectedRaw = bindings.map((binding) => resolveSavedEntity(binding.entityPrimaryKey, [...picker.rows, ...picker.selectedEntities]));
    const selected: BehaviorTestEntityRow[] = [];
    const seenEntityRowKeys = new Set<string>();
    for (const entity of selectedRaw) {
      if (seenEntityRowKeys.has(entity.rowKey)) continue;
      seenEntityRowKeys.add(entity.rowKey);
      selected.push(entity);
    }
    snapshot.ontologyPickers.push({ ...picker, selectedEntities: selected, selectedRowKeys: selected.map((row) => row.rowKey) });
    if (picker.selectionMode === "multiple") {
      const inputRow = controller.applicationInputRows.value.find((row) => row.paramName === picker.paramName);
      const records: ApplicationInputBindingRecord[] = bindings.map((binding) => {
        const dataPrimaryKey = binding.dataPrimaryKeys?.[inputRow?.storageGroup ?? ""];
        const matched =
          selected.find((item) => (item.savedPrimaryKey ?? item.primaryKey) === binding.entityPrimaryKey) ??
          selected.find(
            (item) => controller.formatPrimaryKeyLabel(item.savedPrimaryKey ?? item.primaryKey) === controller.formatPrimaryKeyLabel(binding.entityPrimaryKey),
          );
        return {
          recordKey: controller.buildApplicationInputBindingRecordKey(binding.entityPrimaryKey, dataPrimaryKey),
          entityPrimaryKey: binding.entityPrimaryKey,
          entityDisplayName: matched?.displayName || controller.formatPrimaryKeyLabel(binding.entityPrimaryKey),
          dataPrimaryKey,
          dataPrimaryKeyLabel: dataPrimaryKey === undefined ? "" : controller.formatPrimaryKeyLabel(dataPrimaryKey),
        };
      });
      snapshot.inputBindings[picker.paramName] = records;
    }
  }
  for (const picker of controller.applicationStorageGroupPickers.value) {
    const selected =
      snapshot.ontologyPickers.find(
        (item) => item.pickerKey === `input::${picker.paramName}` || (item.paramName === picker.paramName && item.selectionMode === "multiple"),
      )?.selectedEntities ?? [];
    const bindings = flattenInputParamBindings(
      (request.inputParams?.[picker.paramName] as TestOntologyActionEntityBinding[] | TestOntologyActionEntityBinding[][] | undefined) ?? [],
    );
    const slotsByEntityRowKey = new Map<string, ApplicationStorageGroupEntitySlot>();
    for (const binding of bindings) {
      const matched =
        selected.find((item) => (item.savedPrimaryKey ?? item.primaryKey) === binding.entityPrimaryKey) ??
        selected.find(
          (item) => controller.formatPrimaryKeyLabel(item.savedPrimaryKey ?? item.primaryKey) === controller.formatPrimaryKeyLabel(binding.entityPrimaryKey),
        );
      const entityRowKey = matched?.rowKey || controller.formatPrimaryKeyLabel(binding.entityPrimaryKey);
      let slot = slotsByEntityRowKey.get(entityRowKey);
      if (!slot) {
        slot = {
          entityRowKey,
          entityPrimaryKey: binding.entityPrimaryKey,
          entityDisplayName: matched?.displayName || "",
          loading: false,
          error: "",
          rows: [],
          total: 0,
          page: 1,
          pageSize: 10,
          selectedRowKeys: [],
          selectedDataRows: [],
          selectedRowKey: "",
          selectedDataRow: null,
        };
        slotsByEntityRowKey.set(entityRowKey, slot);
      }
      const dataKey = binding.dataPrimaryKeys?.[picker.storageGroup];
      if (dataKey === undefined) continue;
      const label = controller.formatPrimaryKeyLabel(dataKey);
      if (!label || slot.selectedRowKeys.includes(label)) continue;
      const dataRow = {
        rowKey: label,
        storageGroup: picker.storageGroup,
        dataPrimaryKey: dataKey,
        dataPrimaryKeyLabel: label,
        propertySummary: "",
      };
      slot.selectedRowKeys.push(label);
      slot.selectedDataRows.push(dataRow);
      if (!slot.selectedRowKey) {
        slot.selectedRowKey = label;
        slot.selectedDataRow = dataRow;
      }
    }
    snapshot.storagePickers.push({
      ...picker,
      entitySlots: Array.from(slotsByEntityRowKey.values()),
    });
  }
  const linkEntityPrimaryKeys =
    request.entityPrimaryKeys &&
    typeof request.entityPrimaryKeys === "object" &&
    Array.isArray((request.entityPrimaryKeys as TestOntologyActionLinkEntityPrimaryKeys).from)
      ? (request.entityPrimaryKeys as TestOntologyActionLinkEntityPrimaryKeys)
      : null;
  const fromKeys = linkEntityPrimaryKeys?.from ?? [];
  const toKeys = linkEntityPrimaryKeys?.to ?? [];
  snapshot.fromEntities = fromKeys.map((key) => resolveSavedEntity(key, controller.fromEntityRows.value));
  snapshot.toEntities = toKeys.map((key) => resolveSavedEntity(key, controller.toEntityRows.value));
  snapshot.inputMode = request.inputMode === "OBJECT" || request.inputMode === "CARTESIAN" ? request.inputMode : "GROUP";
  const groupCount = Math.max(1, fromKeys.length, toKeys.length);
  const rawGrouped = request.inputParams
    ? Object.values(request.inputParams).some((items) => Array.isArray(items) && items.length > 0 && Array.isArray(items[0]))
    : false;
  if (rawGrouped && request.inputParams) {
    const firstKey = Object.keys(request.inputParams)[0];
    const firstValue = firstKey ? request.inputParams[firstKey] : [];
    const detectedCount = Array.isArray(firstValue) && Array.isArray(firstValue[0]) ? firstValue.length : groupCount;
    snapshot.testGroups = Array.from({ length: Math.max(groupCount, detectedCount) }, (_, index) => {
      const inputBindingRecords: Record<string, ApplicationInputBindingRecord[]> = {};
      for (const [paramName, items] of Object.entries(request.inputParams ?? {})) {
        if (!Array.isArray(items) || !Array.isArray(items[0])) continue;
        const groupBindings = (items as TestOntologyActionEntityBinding[][])[index] ?? [];
        inputBindingRecords[paramName] = groupBindings.map((binding) => {
          const inputRow = controller.applicationInputRows.value.find((row) => row.paramName === paramName);
          const dataPrimaryKey = binding.dataPrimaryKeys?.[inputRow?.storageGroup ?? ""];
          return {
            recordKey: controller.buildApplicationInputBindingRecordKey(binding.entityPrimaryKey, dataPrimaryKey),
            entityPrimaryKey: binding.entityPrimaryKey,
            entityDisplayName: controller.formatPrimaryKeyLabel(binding.entityPrimaryKey),
            dataPrimaryKey,
            dataPrimaryKeyLabel: dataPrimaryKey === undefined ? "" : controller.formatPrimaryKeyLabel(dataPrimaryKey),
          };
        });
      }
      const paramsEntry = Array.isArray(request.params)
        ? (request.params[index] ?? {})
        : index === 0 && request.params && !Array.isArray(request.params)
          ? request.params
          : {};
      const externalValues: Record<string, string> = {};
      for (const [key, value] of Object.entries(paramsEntry)) {
        externalValues[key] = value === null || value === undefined ? "" : String(value);
      }
      return {
        groupKey: `restored-group-${index + 1}`,
        inputBindingRecords,
        externalValues,
        selectedFromRowKey: snapshot.fromEntities[index]?.rowKey ?? "",
        selectedToRowKey: snapshot.toEntities[index]?.rowKey ?? "",
      };
    });
  } else {
    const sharedParams = !Array.isArray(request.params) && request.params ? request.params : Array.isArray(request.params) ? (request.params[0] ?? {}) : {};
    const externalValues: Record<string, string> = {};
    for (const [key, value] of Object.entries(sharedParams)) {
      externalValues[key] = value === null || value === undefined ? "" : String(value);
    }
    snapshot.testGroups = [
      {
        groupKey: "restored-group-1",
        inputBindingRecords: { ...snapshot.inputBindings },
        externalValues,
        selectedFromRowKey: snapshot.fromEntities[0]?.rowKey ?? "",
        selectedToRowKey: snapshot.toEntities[0]?.rowKey ?? "",
      },
    ];
  }
  return controller.restoreParameterSnapshot(snapshot) ? "" : "已保存参数恢复失败，请重试";
}
