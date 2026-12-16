import type {
  ApplicationInputBindingRecord,
  ApplicationListReadRuleDraft,
  ApplicationOntologyEntityPicker,
  ApplicationStorageGroupEntitySlot,
  ApplicationStorageGroupPicker,
  ApplicationCartesianAxisCandidate,
  ApplicationTestGroupDraft,
  BehaviorParameterSnapshot,
  BehaviorTestEntityDataRow,
  BehaviorTestEntityRow,
  BehaviorTestParamRow,
  GetOntologyActionInfoData,
  OntologyEntityInfo,
  RelationMountSide,
  SpaceBehaviorActionInfoViewParamRow,
  SpaceBehaviorItem,
  TestOntologyActionInputMode,
  TestOntologyActionListReadRule,
} from "@/types";

import { computed, reactive, ref, onScopeDispose } from "vue";
import { mergeBehaviorTestEntityRows } from "@/utils/behaviorParameters/createBehaviorTestInitialEntity";
import type * as BehaviorApis from "@/apis";
import type { BuildApplicationTestRequestParamsResult } from "@/utils/behaviorParameters/buildApplicationTestRequestParams";
import { cloneBehaviorParameterSnapshot } from "@/utils/behaviorParameters/cloneBehaviorParameterSnapshot";
import { formatActionInfoLinkSummary, joinActionInfoLinkIdentifiers, listActionInfoLinkMappings } from "@/utils/behaviorParameters/listActionInfoLinkMappings";
import { buildApplicationTestRequestParams, type ApplicationTestParamBindingSelection } from "@/utils/behaviorParameters/buildApplicationTestRequestParams";
import { coerceBehaviorTestParamValue } from "@/utils/behaviorParameters/coerceBehaviorTestParamValue";
import {
  buildApplicationOntologyPickerKey,
  buildApplicationStorageGroupPickerKey,
  collectApplicationPropertyOntologyPickers,
  collectApplicationStorageGroupPickers,
  formatApplicationInputSourceTypeLabel,
  formatApplicationOutputModeLabel,
  type ApplicationOntologyPickerSide,
} from "@/utils/behaviorParameters/collectApplicationPropertyOntologyPickers";
import {
  formatOntologyEntityRowDetailPageRecordLabel,
  mapOntologyEntityRowDetailPageToDataRows,
} from "@/utils/behaviorParameters/mapOntologyEntityRowDetailToDataRows";
import { mapOntologyActionInfoToViewState, type SpaceBehaviorActionInfoViewState } from "@/utils/behaviorParameters/mapOntologyActionInfoToViewState";
import { isMainStorageGroup, normalizeStorageGroup } from "@/utils/behaviorParameters/resolveAttributeValueSelection";
import { isOntologyFunctionScriptTestListType } from "@/utils/mapOntologyFunctionTest";
/**
 * @description 创建独立的行为参数配置状态，销毁时使未完成请求失效。
 * @param props 当前空间和行为。
 * @param apis 调用方提供的数据查询接口，不包含测试执行接口。
 * @param controllerOptions.allowEmptyDataRow 是否允许已选实例在未选数据行时添加绑定；默认 false。
 * @returns 参数状态、选择方法及快照校验能力。
 */
export function useBehaviorParameters(
  props: {
    spaceId: string;
    behavior: Pick<SpaceBehaviorItem, "id" | "kind" | "valueType" | "basicAction" | "ontologyUniqIdentifier" | "behaviorApiName"> | null;
  },
  apis: {
    getOntologyActionInfoInterface: typeof BehaviorApis.getOntologyActionInfoInterface;
    getOntologyEntitiesInterface: typeof BehaviorApis.getOntologyEntitiesInterface;
    getOntologyLinkByUniqueIdentifierInterface: typeof BehaviorApis.getOntologyLinkByUniqueIdentifierInterface;
    postGetOntologyEntityRowDetailPageInterface: typeof BehaviorApis.postGetOntologyEntityRowDetailPageInterface;
    getOntologyPropertyByOntologyIdInterface: typeof BehaviorApis.getOntologyPropertyByOntologyIdInterface;
  },
  controllerOptions?: { allowEmptyDataRow?: boolean },
) {
  const allowEmptyDataRow = controllerOptions?.allowEmptyDataRow === true;
  const {
    getOntologyActionInfoInterface,
    getOntologyEntitiesInterface,
    getOntologyLinkByUniqueIdentifierInterface,
    postGetOntologyEntityRowDetailPageInterface,
    getOntologyPropertyByOntologyIdInterface,
  } = apis;
  let pendingActionKey = "";

  const detailLoading = ref(false);

  const detailError = ref("");

  /** 行为详情摘要，供测试弹窗左侧展示；由各加载路径写入，避免重复请求。 */
  const actionInfoViewState = ref<SpaceBehaviorActionInfoViewState | null>(null);

  const paramRows = ref<BehaviorTestParamRow[]>([]);

  const paramValues = reactive<Record<string, string>>({});

  const resolvedActionApi = ref("");

  const resolvedStorageGroup = ref("");

  /** 行为详情顶层对象标识；应用测试组装 entityPrimaryKey 时使用。 */
  const resolvedOntologyUniqIdentifier = ref("");

  const detailLoadToken = ref(0);

  /** 应用行为测试 INPUT 行。 */
  const applicationInputRows = ref<SpaceBehaviorActionInfoViewParamRow[]>([]);

  /** 应用行为测试 WRITE_PROPERTY 出参行。 */
  const applicationWritePropertyOutputRows = ref<SpaceBehaviorActionInfoViewParamRow[]>([]);

  /** 应用行为入参层级树（functionParams.fields）。 */
  const applicationInputParamTree = computed(() => actionInfoViewState.value?.inputParamTree ?? []);

  /** 应用行为出参层级树（functionParams.fields）。 */
  const applicationOutputParamTree = computed(() => actionInfoViewState.value?.outputParamTree ?? []);
  /** 出参分组序号。没有 mapping 行时仍保留第 0 组，避免树被藏起。 */
  const applicationOutputGroupIndexes = computed(() => {
    const rows = actionInfoViewState.value?.outputRows ?? [];
    const indexes = new Set<number>();
    for (const row of rows) {
      const groupIndex = row.groupIndex;
      indexes.add(typeof groupIndex === "number" && Number.isInteger(groupIndex) && groupIndex >= 0 ? groupIndex : 0);
    }
    if (indexes.size === 0) return [0];
    return [...indexes].sort((left, right) => left - right);
  });

  /** 应用行为 PROPERTY / WRITE_PROPERTY 对象实例选择器。 */
  const applicationOntologyPickers = ref<ApplicationOntologyEntityPicker[]>([]);

  const applicationOntologyLoadTokens: Record<string, number> = {};

  /** 应用行为非 main 存储分组数据行选择器。 */
  const applicationStorageGroupPickers = ref<ApplicationStorageGroupPicker[]>([]);

  const applicationStorageGroupLoadTokens: Record<string, number> = {};

  /** 入参 PROPERTY 多选已添加绑定记录（按参数名）；与第一组同步，供旧快照兼容。 */
  const applicationInputBindingRecords = ref<Record<string, ApplicationInputBindingRecord[]>>({});

  /** 应用行为测试入参模式；默认 GROUP。 */
  const applicationInputMode = ref<TestOntologyActionInputMode>("GROUP");

  let applicationTestGroupSeq = 0;

  /**
   * @description 创建空的 GROUP 测试组草稿。
   * @returns 新组草稿。
   */
  function createEmptyApplicationTestGroup(): ApplicationTestGroupDraft {
    applicationTestGroupSeq += 1;
    const externalValues: Record<string, string> = {};
    for (const row of paramRows.value) {
      const key = row.paramName.trim();
      if (key) externalValues[key] = "";
    }
    return {
      groupKey: `group-${applicationTestGroupSeq}`,
      inputBindingRecords: {},
      externalValues,
      selectedFromRowKey: "",
      selectedToRowKey: "",
    };
  }

  /** 应用行为 GROUP 多组草稿；至少保留一组。 */
  const applicationTestGroups = ref<ApplicationTestGroupDraft[]>([createEmptyApplicationTestGroup()]);

  let applicationCartesianCandidateSeq = 0;

  /**
   * @description 创建 CARTESIAN 入参轴空候选。
   * @returns 新候选。
   */
  function createEmptyCartesianAxisCandidate(): ApplicationCartesianAxisCandidate {
    applicationCartesianCandidateSeq += 1;
    return {
      candidateKey: `cartesian-candidate-${applicationCartesianCandidateSeq}`,
      inputBindingRecords: {},
    };
  }

  /** CARTESIAN：顶层入参轴 → 候选列表。 */
  const applicationCartesianAxes = ref<Record<string, ApplicationCartesianAxisCandidate[]>>({});

  /** 子表读取规则草稿；键为 requestParamKey。 */
  const applicationListReadRules = ref<Record<string, ApplicationListReadRuleDraft>>({});

  /** 排序属性下拉缓存：ontologyId::storageGroup → 选项。 */
  const applicationListReadRulePropertyOptions = ref<Record<string, Array<{ label: string; value: string }>>>({});

  const applicationListReadRulePropertyLoadTokens: Record<string, number> = {};

  /** 入参绑定作用域：GROUP 组键或 CARTESIAN 轴候选。 */
  type ApplicationInputBindingScope = string | { groupKey?: string; axisParamName?: string; candidateKey?: string };

  /** 应用行为详情是否配置了关系 linkMapping。 */
  const applicationHasLinkMapping = ref(false);
  /** 应用行为详情中的关系回显文案。 */
  const applicationLinkSummaries = ref<string[]>([]);

  const relationContextLoading = ref(false);

  const relationContextError = ref("");

  const ontologyLinkUniqIdentifier = ref("");

  const ontologyNameFrom = ref("");

  const ontologyNameTo = ref("");

  const ontologyUniqueIdentifierFrom = ref("");

  const ontologyUniqueIdentifierTo = ref("");

  const relationMountSide = ref<RelationMountSide>("");

  const relationContextLoadToken = ref(0);

  const fromEntityLoading = ref(false);

  const fromEntityError = ref("");

  const fromEntityRows = ref<BehaviorTestEntityRow[]>([]);

  const fromEntityTotal = ref(0);

  const fromEntityPage = ref(1);

  const fromEntityPageSize = ref(10);

  const fromEntityKeyword = ref("");

  const selectedFromEntityRowKeys = ref<string[]>([]);

  const selectedFromEntities = ref<BehaviorTestEntityRow[]>([]);

  const fromEntityLoadToken = ref(0);

  const toEntityLoading = ref(false);

  const toEntityError = ref("");

  const toEntityRows = ref<BehaviorTestEntityRow[]>([]);

  const toEntityTotal = ref(0);

  const toEntityPage = ref(1);

  const toEntityPageSize = ref(10);

  const toEntityKeyword = ref("");

  const selectedToEntityRowKeys = ref<string[]>([]);

  const selectedToEntities = ref<BehaviorTestEntityRow[]>([]);

  const toEntityLoadToken = ref(0);

  const isApplicationTest = computed(() => props.behavior?.kind === "application");

  const isRelationInstanceTest = computed(() => !isApplicationTest.value && props.behavior?.valueType === "relationInstance");

  /** 关系实例测试，或应用行为配置了 linkMapping 时展示关系两端表单。 */
  const showRelationLinkForm = computed(() => isRelationInstanceTest.value || (isApplicationTest.value && applicationHasLinkMapping.value));

  const behaviorOntologyUniqueIdentifier = computed(() => (props.behavior?.ontologyUniqIdentifier?.trim() || resolvedOntologyUniqIdentifier.value).trim());

  const selectedFromEntityRows = computed(() => {
    const byKey = new Map(selectedFromEntities.value.map((item) => [item.rowKey, item]));
    for (const row of fromEntityRows.value) {
      if (selectedFromEntityRowKeys.value.includes(row.rowKey)) byKey.set(row.rowKey, { ...row, savedPrimaryKey: byKey.get(row.rowKey)?.savedPrimaryKey });
    }
    return selectedFromEntityRowKeys.value.map((key) => byKey.get(key)).filter((item): item is BehaviorTestEntityRow => Boolean(item));
  });

  const selectedToEntityRows = computed(() => {
    const byKey = new Map(selectedToEntities.value.map((item) => [item.rowKey, item]));
    for (const row of toEntityRows.value) {
      if (selectedToEntityRowKeys.value.includes(row.rowKey)) byKey.set(row.rowKey, { ...row, savedPrimaryKey: byKey.get(row.rowKey)?.savedPrimaryKey });
    }
    return selectedToEntityRowKeys.value.map((key) => byKey.get(key)).filter((item): item is BehaviorTestEntityRow => Boolean(item));
  });

  /**
   * @description 将未知主键值格式化为表格文案。
   * @param value 主键值。
   * @returns 展示文案。
   */
  function formatPrimaryKeyLabel(value: unknown): string {
    if (value === null || value === undefined) return "—";
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  /**
   * @description 从实体记录读取显示名称。
   * @param record 实体记录。
   * @returns 显示名称。
   */
  function readEntityDisplayName(record: OntologyEntityInfo): string {
    const direct = typeof record.displayName === "string" ? record.displayName.trim() : "";
    if (direct) return direct;
    const properties = record.properties;
    if (properties && typeof properties === "object" && !Array.isArray(properties)) {
      const name = properties.name;
      if (typeof name === "string" && name.trim()) return name.trim();
    }
    return "—";
  }

  /**
   * @description 从实体记录读取对象名称。
   * @param record 实体记录。
   * @returns 对象名称。
   */
  function readEntityOntologyName(record: OntologyEntityInfo): string {
    const direct = typeof record.ontologyName === "string" ? record.ontologyName.trim() : "";
    return direct || "—";
  }

  /**
   * @description 从实体记录读取主键。
   * @param record 实体记录。
   * @returns 主键值。
   */
  function readEntityPrimaryKey(record: OntologyEntityInfo): string | number {
    if (record.entityPrimaryKey !== undefined && record.entityPrimaryKey !== null && record.entityPrimaryKey !== "") {
      return record.entityPrimaryKey;
    }
    if (record.primaryKey !== undefined && record.primaryKey !== null && record.primaryKey !== "") {
      const primaryKey = record.primaryKey;
      if (typeof primaryKey === "string" || typeof primaryKey === "number") return primaryKey;
      return formatPrimaryKeyLabel(primaryKey);
    }
    if (record.id !== undefined && record.id !== null && record.id !== "") return record.id;
    return "";
  }

  /**
   * @description 汇总实体主属性为短文案。
   * @param record 实体记录。
   * @returns 摘要。
   */
  function buildEntityPropertySummary(record: OntologyEntityInfo): string {
    const properties = record.properties;
    if (!properties || typeof properties !== "object") return "—";
    if (Array.isArray(properties)) {
      return properties.length ? `${properties.length} 项属性` : "—";
    }
    const entries = Object.entries(properties)
      .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== "")
      .slice(0, 3)
      .map(([key, value]) => `${key}=${formatPrimaryKeyLabel(value)}`);
    return entries.length ? entries.join("；") : "—";
  }

  /**
   * @description 将接口实体记录映射为表格行。
   * @param record 实体记录。
   * @param index 行序号。
   * @returns 表格行。
   */
  function mapEntityRecordToRow(record: OntologyEntityInfo, index: number): BehaviorTestEntityRow {
    const primaryKey = readEntityPrimaryKey(record);
    const rowKey = String(primaryKey || record.id || `entity-${index}`);
    return {
      rowKey,
      displayName: readEntityDisplayName(record),
      primaryKeyLabel: formatPrimaryKeyLabel(primaryKey) || "—",
      ontologyName: readEntityOntologyName(record),
      propertySummary: buildEntityPropertySummary(record),
      primaryKey,
      raw: record,
    };
  }

  /**
   * @description 将查看态入参行映射为测试参数行；仅保留外部输入。
   * @param rows 查看态入参行。
   * @returns 外部输入参数行。
   */
  function mapExternalParamRows(rows: SpaceBehaviorActionInfoViewParamRow[]): BehaviorTestParamRow[] {
    return rows
      .filter((item) => item.sourceType === "EXTERNAL")
      .map((item) => {
        const paramName = (item.requestParamKey || item.paramName).trim() || item.paramName.trim();
        const propertyDisplayName = item.propertyDisplayName.trim() || item.paramName.trim() || paramName;
        const propertyType = item.propertyType.trim() || item.paramType || "—";
        return {
          rowKey: item.rowKey,
          paramName,
          propertyDisplayName,
          propertyType,
        };
      })
      .filter((item) => item.paramName && item.paramName !== "—");
  }

  /**
   * @description 重置参数输入值。
   * @param rows 外部输入参数行。
   */
  function resetParamValues(rows: BehaviorTestParamRow[]): void {
    Object.keys(paramValues).forEach((key) => {
      delete paramValues[key];
    });
    rows.forEach((row) => {
      paramValues[row.paramName] = "";
    });
  }

  /**
   * @description 清空关系实例测试上下文与双端实体列表。
   */
  function clearRelationTestState(): void {
    relationContextLoading.value = false;
    relationContextError.value = "";
    ontologyLinkUniqIdentifier.value = "";
    ontologyNameFrom.value = "";
    ontologyNameTo.value = "";
    ontologyUniqueIdentifierFrom.value = "";
    ontologyUniqueIdentifierTo.value = "";
    relationMountSide.value = "";
    fromEntityRows.value = [];
    fromEntityTotal.value = 0;
    fromEntityError.value = "";
    fromEntityLoading.value = false;
    fromEntityPage.value = 1;
    fromEntityPageSize.value = 10;
    fromEntityKeyword.value = "";
    selectedFromEntityRowKeys.value = [];
    selectedFromEntities.value = [];
    toEntityRows.value = [];
    toEntityTotal.value = 0;
    toEntityError.value = "";
    toEntityLoading.value = false;
    toEntityPage.value = 1;
    toEntityPageSize.value = 10;
    toEntityKeyword.value = "";
    selectedToEntityRowKeys.value = [];
    selectedToEntities.value = [];
  }

  /**
   * @description 将行为详情接口 data 映射为摘要状态并写入共享字段。
   * @param data 行为详情。
   * @param fallbackActionApi 详情缺 api 时的回退值。
   * @returns 映射后的查看状态。
   */
  function applyActionInfoViewState(data: GetOntologyActionInfoData, fallbackActionApi = ""): SpaceBehaviorActionInfoViewState {
    const viewState = mapOntologyActionInfoToViewState(data);
    actionInfoViewState.value = viewState;
    resolvedActionApi.value = viewState.actionApi || fallbackActionApi;
    resolvedStorageGroup.value = viewState.storageGroup.trim();
    resolvedOntologyUniqIdentifier.value = viewState.ontologyUniqIdentifier.trim();
    return viewState;
  }

  /** @description 清空参数详情状态。 */
  function clearDetailParamState(): void {
    paramRows.value = [];
    resetParamValues([]);
    detailError.value = "";
    detailLoading.value = false;
    actionInfoViewState.value = null;
    resolvedActionApi.value = "";
    resolvedStorageGroup.value = "";
    resolvedOntologyUniqIdentifier.value = "";
    clearApplicationTestFormState();
  }

  /**
   * @description 清空应用行为测试入参、写回出参与对象实例选择器。
   */
  function clearApplicationTestFormState(): void {
    applicationInputRows.value = [];
    applicationWritePropertyOutputRows.value = [];
    applicationOntologyPickers.value = [];
    applicationStorageGroupPickers.value = [];
    applicationInputBindingRecords.value = {};
    applicationInputMode.value = "GROUP";
    applicationTestGroups.value = [createEmptyApplicationTestGroup()];
    applicationCartesianAxes.value = {};
    applicationListReadRules.value = {};
    applicationListReadRulePropertyOptions.value = {};
    applicationHasLinkMapping.value = false;
    applicationLinkSummaries.value = [];
    configurationError.value = "";
    for (const key of Object.keys(applicationOntologyLoadTokens)) applicationOntologyLoadTokens[key] = (applicationOntologyLoadTokens[key] ?? 0) + 1;
    for (const key of Object.keys(applicationStorageGroupLoadTokens))
      applicationStorageGroupLoadTokens[key] = (applicationStorageGroupLoadTokens[key] ?? 0) + 1;
    for (const key of Object.keys(applicationListReadRulePropertyLoadTokens))
      applicationListReadRulePropertyLoadTokens[key] = (applicationListReadRulePropertyLoadTokens[key] ?? 0) + 1;
  }

  /**
   * @description 将第一组绑定记录同步到兼容字段 applicationInputBindingRecords。
   */
  function syncApplicationInputBindingRecordsFromFirstGroup(): void {
    applicationInputBindingRecords.value = { ...(applicationTestGroups.value[0]?.inputBindingRecords ?? {}) };
  }

  /**
   * @description 按组键解析 GROUP 草稿；缺省取第一组。
   * @param groupKey 组键。
   * @returns 组草稿；无组时为 null。
   */
  function findApplicationTestGroup(groupKey?: string): ApplicationTestGroupDraft | null {
    if (groupKey) {
      return applicationTestGroups.value.find((item) => item.groupKey === groupKey) ?? null;
    }
    return applicationTestGroups.value[0] ?? null;
  }

  /**
   * @description 更新指定组草稿并同步兼容绑定字段。
   * @param groupKey 组键。
   * @param patch 局部补丁。
   */
  function patchApplicationTestGroup(groupKey: string, patch: Partial<ApplicationTestGroupDraft>): void {
    applicationTestGroups.value = applicationTestGroups.value.map((group) => (group.groupKey === groupKey ? { ...group, ...patch } : group));
    syncApplicationInputBindingRecordsFromFirstGroup();
  }

  /**
   * @description 添加一组 GROUP 测试草稿；外部输入默认复制第一组当前值，可再独立修改。
   */
  function addApplicationTestGroup(): void {
    const next = createEmptyApplicationTestGroup();
    const firstGroup = applicationTestGroups.value[0];
    if (firstGroup?.externalValues) {
      next.externalValues = { ...next.externalValues, ...firstGroup.externalValues };
    }
    applicationTestGroups.value = [...applicationTestGroups.value, next];
  }

  /**
   * @description 删除一组 GROUP 测试草稿；至少保留一组。
   * @param groupKey 组键。
   */
  function removeApplicationTestGroup(groupKey: string): void {
    if (applicationTestGroups.value.length <= 1) {
      reportParameterError("至少保留一组测试参数");
      return;
    }
    applicationTestGroups.value = applicationTestGroups.value.filter((group) => group.groupKey !== groupKey);
    syncApplicationInputBindingRecordsFromFirstGroup();
  }

  /**
   * @description 解析 CARTESIAN 入参轴名称（仅含 PROPERTY 的顶层 List / 标量）。
   * @returns 轴名称列表。
   */
  function listApplicationCartesianAxisNames(): string[] {
    const names = new Set<string>();
    for (const row of applicationInputRows.value) {
      if (normalizeApplicationSourceType(row.sourceType) !== "PROPERTY") continue;
      const requestKey = (row.requestParamKey || row.paramName).trim();
      if (!requestKey) continue;
      const axisName = requestKey.includes(".") ? requestKey.slice(0, requestKey.indexOf(".")) : requestKey;
      if (axisName) names.add(axisName);
    }
    return [...names];
  }

  /**
   * @description 确保每个 CARTESIAN 入参轴至少有一个候选。
   */
  function ensureApplicationCartesianAxesInitialized(): void {
    const next: Record<string, ApplicationCartesianAxisCandidate[]> = { ...applicationCartesianAxes.value };
    for (const axisName of listApplicationCartesianAxisNames()) {
      const existing = next[axisName];
      if (!existing || existing.length === 0) {
        next[axisName] = [createEmptyCartesianAxisCandidate()];
      }
    }
    applicationCartesianAxes.value = next;
  }

  /**
   * @description 更新应用测试入参模式。
   * @param mode 入参模式。
   */
  function updateApplicationInputMode(mode: TestOntologyActionInputMode): void {
    configurationError.value = "";
    applicationInputMode.value = mode;
    if (mode === "CARTESIAN") {
      ensureApplicationCartesianAxesInitialized();
    }
  }

  /**
   * @description 创建空的子表读取规则草稿。
   * @returns 草稿。
   */
  function createEmptyListReadRuleDraft(): ApplicationListReadRuleDraft {
    return { rowCount: "", orderByProperty: "", sort: "ASC" };
  }

  /**
   * @description 解析入参行的请求参数键。
   * @param row 入参行。
   * @returns 请求键。
   */
  function resolveApplicationRequestParamKey(row: SpaceBehaviorActionInfoViewParamRow): string {
    return (row.requestParamKey || row.paramName).trim();
  }

  /**
   * @description 按请求键查找应用行为 PROPERTY 入参行。
   * @param requestParamKey 完整参数路径。
   * @returns 入参行；未找到为 null。
   */
  function findApplicationInputRowByRequestParamKey(requestParamKey: string): SpaceBehaviorActionInfoViewParamRow | null {
    const key = requestParamKey.trim();
    if (!key) return null;
    return applicationInputRows.value.find((item) => resolveApplicationRequestParamKey(item) === key) ?? null;
  }

  /**
   * @description 组装同对象共享表单分组键：functionParamId + ontologyUniqueIdentifier + storageGroup。
   * @param row 入参行。
   * @returns 分组键；缺少对象标识时为空串。
   */
  function buildApplicationSharedPropertyFormGroupKey(row: SpaceBehaviorActionInfoViewParamRow): string {
    const ontologyId = (row.ontologyUniqueIdentifier ?? "").trim();
    if (!ontologyId) return "";
    const ownerId = row.functionParamId == null ? "null" : String(row.functionParamId);
    const storageGroup = normalizeStorageGroup(row.storageGroup);
    return `${ownerId}::${ontologyId}::${storageGroup}`;
  }

  /**
   * @description 列出与当前行同属一对象共享表单的 PROPERTY 入参兄弟行（保持 applicationInputRows 顺序）。
   * @param row 入参行。
   * @returns 兄弟行列表；非 PROPERTY 或缺分组键时仅含自身。
   */
  function listApplicationSharedPropertyFormSiblingRows(row: SpaceBehaviorActionInfoViewParamRow): SpaceBehaviorActionInfoViewParamRow[] {
    if (normalizeApplicationSourceType(row.sourceType) !== "PROPERTY") return [row];
    const groupKey = buildApplicationSharedPropertyFormGroupKey(row);
    if (!groupKey) return [row];
    return applicationInputRows.value.filter(
      (item) => normalizeApplicationSourceType(item.sourceType) === "PROPERTY" && buildApplicationSharedPropertyFormGroupKey(item) === groupKey,
    );
  }

  /**
   * @description 判断当前入参行是否为同对象共享表单的展示首叶。
   * @param row 入参行。
   * @returns 首叶为 true。
   */
  function isApplicationSharedPropertyFormLeader(row: SpaceBehaviorActionInfoViewParamRow): boolean {
    const siblings = listApplicationSharedPropertyFormSiblingRows(row);
    const leader = siblings[0];
    if (!leader) return true;
    return resolveApplicationRequestParamKey(leader) === resolveApplicationRequestParamKey(row);
  }

  /**
   * @description 格式化同对象共享表单提示（如「共用：经度、纬度」）；单属性时为空。
   * @param row 入参行。
   * @returns 提示文案。
   */
  function formatApplicationSharedPropertyFormHint(row: SpaceBehaviorActionInfoViewParamRow): string {
    const siblings = listApplicationSharedPropertyFormSiblingRows(row);
    if (siblings.length <= 1) return "";
    const labels = siblings.map((item) => (item.propertyDisplayName || item.paramName || "").trim()).filter(Boolean);
    return labels.length ? `共用：${labels.join("、")}` : "";
  }

  /**
   * @description 格式化非首叶跟随提示，说明与首叶共用实例与子表规则。
   * @param row 入参行。
   * @returns 提示文案。
   */
  function formatApplicationSharedPropertyFollowerHint(row: SpaceBehaviorActionInfoViewParamRow): string {
    const siblings = listApplicationSharedPropertyFormSiblingRows(row);
    const leader = siblings[0];
    if (!leader || siblings.length <= 1) return "";
    const leaderLabel = (leader.propertyDisplayName || leader.paramName || "").trim() || "首个属性";
    return `与「${leaderLabel}」共用实例与子表读取规则`;
  }

  /**
   * @description 将同对象共享表单的实例选择、子表槽位与绑定记录同步到组内全部参数键；不改变请求字段格式。
   * @param sourceRequestParamKey 当前已写入的参数路径。
   * @param bindingScope GROUP 组键或 CARTESIAN 轴候选作用域。
   */
  function syncApplicationSharedPropertyFormState(sourceRequestParamKey: string, bindingScope?: ApplicationInputBindingScope): void {
    const sourceKey = sourceRequestParamKey.trim();
    const sourceRow = findApplicationInputRowByRequestParamKey(sourceKey);
    if (!sourceRow || normalizeApplicationSourceType(sourceRow.sourceType) !== "PROPERTY") return;
    const siblings = listApplicationSharedPropertyFormSiblingRows(sourceRow);
    if (siblings.length <= 1) return;

    const sourceOntologyPicker = findApplicationOntologyPicker(sourceKey, "input");
    const storageGroup = normalizeStorageGroup(sourceRow.storageGroup);
    const needsDataRow = Boolean(storageGroup) && !isMainStorageGroup(storageGroup);
    const sourceStoragePicker = needsDataRow ? findApplicationStorageGroupPicker(buildApplicationStorageGroupPickerKey(sourceKey, storageGroup)) : null;

    for (const sibling of siblings) {
      const siblingKey = resolveApplicationRequestParamKey(sibling);
      if (!siblingKey || siblingKey === sourceKey) continue;
      if (sourceOntologyPicker) {
        patchApplicationOntologyPicker(
          siblingKey,
          {
            selectedRowKeys: [...sourceOntologyPicker.selectedRowKeys],
            selectedEntities: sourceOntologyPicker.selectedEntities.map((entity) => ({ ...entity })),
          },
          "input",
        );
        syncApplicationStorageGroupSlotsForParam(siblingKey);
        if (sourceStoragePicker) {
          const siblingStoragePicker = findApplicationStorageGroupPicker(buildApplicationStorageGroupPickerKey(siblingKey, storageGroup));
          if (siblingStoragePicker) {
            for (const sourceSlot of sourceStoragePicker.entitySlots) {
              const selectedRows = listApplicationStorageGroupSlotSelectedRows(sourceSlot);
              patchApplicationStorageGroupEntitySlot(siblingStoragePicker.pickerKey, sourceSlot.entityRowKey, {
                ...buildApplicationStorageGroupSlotSelectionPatch(selectedRows),
                rows: sourceSlot.rows.map((item) => ({ ...item, props: item.props })),
                total: sourceSlot.total,
                page: sourceSlot.page,
                pageSize: sourceSlot.pageSize,
                loading: sourceSlot.loading,
                error: sourceSlot.error,
                entityPrimaryKey: sourceSlot.entityPrimaryKey,
                entityDisplayName: sourceSlot.entityDisplayName,
              });
            }
          }
        }
      } else {
        clearApplicationInputParamDraft(siblingKey);
      }
    }

    const recordsMap = readApplicationInputBindingRecordsMap(bindingScope);
    if (recordsMap) {
      const sourceRecords = listApplicationInputBindingRecords(sourceKey, bindingScope).map((record) => ({ ...record }));
      const nextRecords: Record<string, ApplicationInputBindingRecord[]> = { ...recordsMap };
      for (const sibling of siblings) {
        const siblingKey = resolveApplicationRequestParamKey(sibling);
        if (!siblingKey) continue;
        nextRecords[siblingKey] = sourceRecords.map((record) => ({ ...record }));
      }
      writeApplicationInputBindingRecordsMap(bindingScope, nextRecords);
    }
  }

  /**
   * @description 将子表读取规则草稿同步到同对象共享表单组内全部参数键。
   * @param sourceRequestParamKey 当前已写入的参数路径。
   */
  function syncApplicationSharedPropertyFormListReadRules(sourceRequestParamKey: string): void {
    const sourceKey = sourceRequestParamKey.trim();
    const sourceRow = findApplicationInputRowByRequestParamKey(sourceKey);
    if (!sourceRow || normalizeApplicationSourceType(sourceRow.sourceType) !== "PROPERTY") return;
    const siblings = listApplicationSharedPropertyFormSiblingRows(sourceRow);
    if (siblings.length <= 1) return;
    const sourceDraft = applicationListReadRules.value[sourceKey] ?? createEmptyListReadRuleDraft();
    const nextRules: Record<string, ApplicationListReadRuleDraft> = { ...applicationListReadRules.value };
    for (const sibling of siblings) {
      const siblingKey = resolveApplicationRequestParamKey(sibling);
      if (!siblingKey) continue;
      nextRules[siblingKey] = { ...sourceDraft };
    }
    applicationListReadRules.value = nextRules;
  }

  /**
   * @description 解析 WRITE_PROPERTY 出参行的分组序号。
   * @param row 出参行。
   * @returns 非负整数分组序号。
   */
  function resolveApplicationWritePropertyGroupIndex(row: SpaceBehaviorActionInfoViewParamRow): number {
    return typeof row.groupIndex === "number" && Number.isInteger(row.groupIndex) && row.groupIndex >= 0 ? row.groupIndex : 0;
  }

  /**
   * @description 组装出参实例选择器查找键：`requestParamKey::groupIndex`。
   * @param row 出参行。
   * @param groupIndex 可选；缺省取行上 groupIndex。
   * @returns 查找键。
   */
  function resolveApplicationOutputPickerLookupKey(row: SpaceBehaviorActionInfoViewParamRow, groupIndex?: number): string {
    const requestParamKey = resolveApplicationRequestParamKey(row);
    const resolvedGroupIndex = typeof groupIndex === "number" ? groupIndex : resolveApplicationWritePropertyGroupIndex(row);
    return `${requestParamKey}::${resolvedGroupIndex}`;
  }

  /**
   * @description 组装同对象 WRITE_PROPERTY 共享表单分组键：groupIndex + functionParamId + ontologyUniqueIdentifier。
   * @param row 出参行。
   * @returns 分组键；缺少对象标识时为空串。
   */
  function buildApplicationSharedWritePropertyFormGroupKey(row: SpaceBehaviorActionInfoViewParamRow): string {
    const ontologyId = (row.ontologyUniqueIdentifier ?? "").trim();
    if (!ontologyId) return "";
    const ownerId = row.functionParamId == null ? "null" : String(row.functionParamId);
    const groupIndex = resolveApplicationWritePropertyGroupIndex(row);
    return `${groupIndex}::${ownerId}::${ontologyId}`;
  }

  /**
   * @description 列出与当前行同属一对象共享表单的 WRITE_PROPERTY 出参兄弟行。
   * @param row 出参行。
   * @returns 兄弟行列表；非 WRITE_PROPERTY 或缺分组键时仅含自身。
   */
  function listApplicationSharedWritePropertyFormSiblingRows(row: SpaceBehaviorActionInfoViewParamRow): SpaceBehaviorActionInfoViewParamRow[] {
    if ((row.outputMode ?? "").trim().toUpperCase() !== "WRITE_PROPERTY") return [row];
    const groupKey = buildApplicationSharedWritePropertyFormGroupKey(row);
    if (!groupKey) return [row];
    return applicationWritePropertyOutputRows.value.filter(
      (item) => (item.outputMode ?? "").trim().toUpperCase() === "WRITE_PROPERTY" && buildApplicationSharedWritePropertyFormGroupKey(item) === groupKey,
    );
  }

  /**
   * @description 判断当前出参行是否为同对象共享表单的展示首叶。
   * @param row 出参行。
   * @returns 首叶为 true。
   */
  function isApplicationSharedWritePropertyFormLeader(row: SpaceBehaviorActionInfoViewParamRow): boolean {
    const siblings = listApplicationSharedWritePropertyFormSiblingRows(row);
    const leader = siblings[0];
    if (!leader) return true;
    return resolveApplicationOutputPickerLookupKey(leader) === resolveApplicationOutputPickerLookupKey(row);
  }

  /**
   * @description 格式化同对象出参共享表单提示（如「共用：预测经度、预测纬度」）；单属性时为空。
   * @param row 出参行。
   * @returns 提示文案。
   */
  function formatApplicationSharedWritePropertyFormHint(row: SpaceBehaviorActionInfoViewParamRow): string {
    const siblings = listApplicationSharedWritePropertyFormSiblingRows(row);
    if (siblings.length <= 1) return "";
    const labels = siblings.map((item) => (item.propertyDisplayName || item.paramName || "").trim()).filter(Boolean);
    return labels.length ? `共用：${labels.join("、")}` : "";
  }

  /**
   * @description 格式化非首叶跟随提示，说明与首叶共用出参实例。
   * @param row 出参行。
   * @returns 提示文案。
   */
  function formatApplicationSharedWritePropertyFollowerHint(row: SpaceBehaviorActionInfoViewParamRow): string {
    const siblings = listApplicationSharedWritePropertyFormSiblingRows(row);
    const leader = siblings[0];
    if (!leader || siblings.length <= 1) return "";
    const leaderLabel = (leader.propertyDisplayName || leader.paramName || "").trim() || "首个属性";
    return `与「${leaderLabel}」共用写回实例`;
  }

  /**
   * @description 将同对象 WRITE_PROPERTY 共享表单的实例选择同步到组内全部出参 picker；不改变请求字段格式。
   * @param sourcePickerLookupKey 当前已写入的出参查找键（`requestParamKey::groupIndex` 或完整 pickerKey）。
   */
  function syncApplicationSharedWritePropertyFormState(sourcePickerLookupKey: string): void {
    const rawLookup = sourcePickerLookupKey.trim();
    if (!rawLookup) return;
    const sourceLookup = rawLookup.startsWith("output::") ? rawLookup.slice("output::".length) : rawLookup;
    const sourcePicker = findApplicationOntologyPicker(sourceLookup, "output");
    if (!sourcePicker) return;
    const sourceRow =
      applicationWritePropertyOutputRows.value.find((item) => resolveApplicationOutputPickerLookupKey(item) === sourceLookup) ??
      applicationWritePropertyOutputRows.value.find((item) => resolveApplicationOutputPickerLookupKey(item) === sourcePicker.requestParamKey) ??
      null;
    if (!sourceRow) return;
    const siblings = listApplicationSharedWritePropertyFormSiblingRows(sourceRow);
    if (siblings.length <= 1) return;

    for (const sibling of siblings) {
      const siblingLookup = resolveApplicationOutputPickerLookupKey(sibling);
      if (!siblingLookup || siblingLookup === sourceLookup) continue;
      patchApplicationOntologyPicker(
        siblingLookup,
        {
          selectedRowKeys: [...sourcePicker.selectedRowKeys],
          selectedEntities: sourcePicker.selectedEntities.map((entity) => ({ ...entity })),
        },
        "output",
      );
    }
  }

  /**
   * @description 解析请求键对应的一级参数名（`.` 前段）。
   * @param requestParamKey 完整参数路径。
   * @returns 一级参数名。
   */
  function resolveApplicationTopLevelParamName(requestParamKey: string): string {
    const key = requestParamKey.trim();
    const dotIndex = key.indexOf(".");
    return dotIndex === -1 ? key : key.slice(0, dotIndex);
  }

  /**
   * @description 判断请求键所属一级入参是否为 List 类型。
   * @param requestParamKey 完整参数路径。
   * @returns 一级为 List 时 true；无法判定时 false。
   */
  function isApplicationTopLevelListParam(requestParamKey: string): boolean {
    const topName = resolveApplicationTopLevelParamName(requestParamKey);
    if (!topName) return false;
    const node = applicationInputParamTree.value.find((item) => item.paramName.trim() === topName);
    if (!node) return false;
    return isOntologyFunctionScriptTestListType(node.paramType);
  }

  /**
   * @description 是否允许入参多绑定「添加」：CARTESIAN 始终允许；GROUP 仅一级 List 允许。
   * @param row 入参行。
   * @returns 是否允许多绑定。
   */
  function shouldAllowApplicationInputMultiBinding(row: SpaceBehaviorActionInfoViewParamRow): boolean {
    if (applicationInputMode.value === "CARTESIAN") return true;
    if (applicationInputMode.value !== "GROUP") return true;
    return isApplicationTopLevelListParam(resolveApplicationRequestParamKey(row));
  }

  /**
   * @description 收集 GROUP 下一维提交的参数键（一级非 List 的 PROPERTY 入参）。
   * @returns 参数键列表。
   */
  function collectApplicationOneDimensionalParamKeys(): string[] {
    const keys = new Set<string>();
    for (const row of applicationInputRows.value) {
      if (normalizeApplicationSourceType(row.sourceType) !== "PROPERTY") continue;
      const requestKey = resolveApplicationRequestParamKey(row);
      if (!requestKey || isApplicationTopLevelListParam(requestKey)) continue;
      keys.add(requestKey);
    }
    return [...keys];
  }

  /**
   * @description 判断入参行是否需要子表数据行（非 main）。
   * @param row 入参行。
   * @returns 是否需要。
   */
  function needsApplicationDataRowSelection(row: SpaceBehaviorActionInfoViewParamRow): boolean {
    if (normalizeApplicationSourceType(row.sourceType) !== "PROPERTY") return false;
    const storageGroup = normalizeStorageGroup(row.storageGroup);
    return Boolean(storageGroup) && !isMainStorageGroup(storageGroup);
  }

  /**
   * @description 判断作用域内该参数是否已选手表数据行（绑定或草稿槽）。
   * @param row 入参行。
   * @param scope 绑定作用域。
   * @returns 是否已选。
   */
  function hasApplicationSelectedDataRow(row: SpaceBehaviorActionInfoViewParamRow, scope?: ApplicationInputBindingScope): boolean {
    const requestParamKey = resolveApplicationRequestParamKey(row);
    if (!requestParamKey) return false;
    const records = listApplicationInputBindingRecords(requestParamKey, scope);
    if (records.some((record) => record.dataPrimaryKey !== undefined && record.dataPrimaryKey !== null && record.dataPrimaryKey !== "")) {
      return true;
    }
    const storagePicker = findApplicationStorageGroupPickerForRow(row);
    if (!storagePicker) return false;
    return storagePicker.entitySlots.some((slot) => listApplicationStorageGroupSlotSelectedRows(slot).length > 0);
  }

  /**
   * @description 是否展示 listReadRules 表单：非 main 且未选手表数据行（OBJECT 恒未选）。
   * @param row 入参行。
   * @param scope GROUP/CARTESIAN 作用域。
   * @returns 是否展示。
   */
  function shouldShowApplicationListReadRuleForm(row: SpaceBehaviorActionInfoViewParamRow | null, scope?: ApplicationInputBindingScope): boolean {
    if (!row) return false;
    if (!needsApplicationDataRowSelection(row)) return false;
    if (applicationInputMode.value === "OBJECT") return true;
    return !hasApplicationSelectedDataRow(row, scope);
  }

  /**
   * @description 读取或初始化子表读取规则草稿。
   * @param requestParamKey 完整参数路径。
   * @returns 草稿。
   */
  function findApplicationListReadRuleDraft(requestParamKey: string): ApplicationListReadRuleDraft {
    const key = requestParamKey.trim();
    const existing = applicationListReadRules.value[key];
    if (existing) return existing;
    const created = createEmptyListReadRuleDraft();
    applicationListReadRules.value = { ...applicationListReadRules.value, [key]: created };
    return created;
  }

  /**
   * @description 更新子表读取规则草稿字段。
   * @param requestParamKey 完整参数路径。
   * @param patch 局部补丁。
   */
  function updateApplicationListReadRuleDraft(requestParamKey: string, patch: Partial<ApplicationListReadRuleDraft>): void {
    const key = requestParamKey.trim();
    if (!key) return;
    const current = findApplicationListReadRuleDraft(key);
    const nextSort = patch.sort === "ASC" || patch.sort === "DESC" ? patch.sort : current.sort === "DESC" ? "DESC" : "ASC";
    applicationListReadRules.value = {
      ...applicationListReadRules.value,
      [key]: {
        ...current,
        ...patch,
        sort: nextSort,
      },
    };
    syncApplicationSharedPropertyFormListReadRules(key);
  }

  /**
   * @description 组装排序属性选项缓存键。
   * @param ontologyUniqueIdentifier 对象标识。
   * @param storageGroup 存储分组。
   * @returns 缓存键。
   */
  function buildListReadRulePropertyOptionsKey(ontologyUniqueIdentifier: string, storageGroup: string): string {
    return `${ontologyUniqueIdentifier.trim()}::${normalizeStorageGroup(storageGroup)}`;
  }

  /**
   * @description 列出子表排序属性下拉选项。
   * @param row 入参行。
   * @returns 选项。
   */
  function listApplicationListReadRulePropertyOptions(row: SpaceBehaviorActionInfoViewParamRow): Array<{ label: string; value: string }> {
    const ontologyId = (row.ontologyUniqueIdentifier ?? "").trim();
    const storageGroup = normalizeStorageGroup(row.storageGroup);
    if (!ontologyId || !storageGroup) return [];
    return applicationListReadRulePropertyOptions.value[buildListReadRulePropertyOptionsKey(ontologyId, storageGroup)] ?? [];
  }

  /**
   * @description 确保加载子表排序属性选项。
   * @param row 入参行。
   */
  async function ensureApplicationListReadRulePropertyOptions(row: SpaceBehaviorActionInfoViewParamRow): Promise<void> {
    const ontologyId = (row.ontologyUniqueIdentifier ?? "").trim();
    const storageGroup = normalizeStorageGroup(row.storageGroup);
    if (!ontologyId || !storageGroup) return;
    const cacheKey = buildListReadRulePropertyOptionsKey(ontologyId, storageGroup);
    if (applicationListReadRulePropertyOptions.value[cacheKey]) return;
    const token = (applicationListReadRulePropertyLoadTokens[cacheKey] ?? 0) + 1;
    applicationListReadRulePropertyLoadTokens[cacheKey] = token;
    try {
      const response = await getOntologyPropertyByOntologyIdInterface({ ontologyUniqueIdentifier: ontologyId });
      if (applicationListReadRulePropertyLoadTokens[cacheKey] !== token) return;
      if (response.code !== 200 || !Array.isArray(response.data)) {
        applicationListReadRulePropertyOptions.value = { ...applicationListReadRulePropertyOptions.value, [cacheKey]: [] };
        return;
      }
      const options = response.data
        .filter((item) => normalizeStorageGroup(item.storageGroup ?? "") === storageGroup)
        .map((item) => {
          const value = (item.apiName ?? "").trim();
          const label = (item.displayName ?? "").trim() || value;
          return value ? { label: label === value ? value : `${label}（${value}）`, value } : null;
        })
        .filter((item): item is { label: string; value: string } => Boolean(item));
      applicationListReadRulePropertyOptions.value = { ...applicationListReadRulePropertyOptions.value, [cacheKey]: options };
    } catch {
      if (applicationListReadRulePropertyLoadTokens[cacheKey] !== token) return;
      applicationListReadRulePropertyOptions.value = { ...applicationListReadRulePropertyOptions.value, [cacheKey]: [] };
    }
  }

  /**
   * @description 判断任一作用域是否已为该参数选手表数据行。
   * @param row 入参行。
   * @returns 是否已有数据行选择。
   */
  function hasAnyApplicationSelectedDataRow(row: SpaceBehaviorActionInfoViewParamRow): boolean {
    if (applicationInputMode.value === "OBJECT") return false;
    if (applicationInputMode.value === "GROUP") {
      return applicationTestGroups.value.some((group) => hasApplicationSelectedDataRow(row, group.groupKey));
    }
    if (applicationInputMode.value === "CARTESIAN") {
      const requestKey = resolveApplicationRequestParamKey(row);
      const axisName = requestKey.includes(".") ? requestKey.slice(0, requestKey.indexOf(".")) : requestKey;
      const candidates = listCartesianAxisCandidates(axisName);
      if (candidates.some((candidate) => hasApplicationSelectedDataRow(row, { axisParamName: axisName, candidateKey: candidate.candidateKey }))) {
        return true;
      }
    }
    return hasApplicationSelectedDataRow(row);
  }

  /**
   * @description 收集当前可提交的 listReadRules（非 main 且全局未选手表行）。
   * @returns 规则字典；无有效项时为 undefined。
   */
  function collectApplicationListReadRulesForRequest(): Record<string, TestOntologyActionListReadRule> | undefined {
    const next: Record<string, TestOntologyActionListReadRule> = {};
    for (const row of applicationInputRows.value) {
      if (!needsApplicationDataRowSelection(row)) continue;
      if (hasAnyApplicationSelectedDataRow(row)) continue;
      const requestKey = resolveApplicationRequestParamKey(row);
      if (!requestKey) continue;
      const draft = applicationListReadRules.value[requestKey];
      if (!draft) continue;
      const rowCount = Number(draft.rowCount);
      const orderByProperty = draft.orderByProperty.trim();
      const sort = draft.sort === "DESC" ? "DESC" : "ASC";
      if (!Number.isFinite(rowCount) || rowCount <= 0 || !orderByProperty) continue;
      next[requestKey] = { rowCount: Math.floor(rowCount), orderByProperty, sort };
    }
    return Object.keys(next).length > 0 ? next : undefined;
  }

  /**
   * @description 为 CARTESIAN 入参轴添加一个候选。
   * @param axisParamName 顶层参数名。
   */
  function addCartesianAxisCandidate(axisParamName: string): void {
    const key = axisParamName.trim();
    if (!key) return;
    const current = applicationCartesianAxes.value[key] ?? [];
    applicationCartesianAxes.value = {
      ...applicationCartesianAxes.value,
      [key]: [...current, createEmptyCartesianAxisCandidate()],
    };
  }

  /**
   * @description 删除 CARTESIAN 入参轴候选；至少保留一个。
   * @param axisParamName 顶层参数名。
   * @param candidateKey 候选键。
   */
  function removeCartesianAxisCandidate(axisParamName: string, candidateKey: string): void {
    const key = axisParamName.trim();
    const current = applicationCartesianAxes.value[key] ?? [];
    if (current.length <= 1) {
      reportParameterError("每个入参轴至少保留一个候选");
      return;
    }
    applicationCartesianAxes.value = {
      ...applicationCartesianAxes.value,
      [key]: current.filter((item) => item.candidateKey !== candidateKey),
    };
  }

  /**
   * @description 列出 CARTESIAN 入参轴候选。
   * @param axisParamName 顶层参数名。
   * @returns 候选列表。
   */
  function listCartesianAxisCandidates(axisParamName: string): ApplicationCartesianAxisCandidate[] {
    return applicationCartesianAxes.value[axisParamName.trim()] ?? [];
  }

  /**
   * @description 判断 PROPERTY 行是否属于指定 CARTESIAN 入参轴。
   * @param row 入参行。
   * @param axisParamName 轴名。
   * @returns 是否属于该轴。
   */
  function isApplicationRowOnCartesianAxis(row: SpaceBehaviorActionInfoViewParamRow, axisParamName: string): boolean {
    const axis = axisParamName.trim();
    const requestKey = (row.requestParamKey || row.paramName).trim();
    if (!axis || !requestKey) return false;
    return requestKey === axis || requestKey.startsWith(`${axis}.`);
  }

  /**
   * @description 定位 CARTESIAN 轴候选。
   * @param axisParamName 轴名。
   * @param candidateKey 候选键。
   * @returns 候选；未找到为 null。
   */
  function findCartesianAxisCandidate(axisParamName: string, candidateKey: string): ApplicationCartesianAxisCandidate | null {
    return listCartesianAxisCandidates(axisParamName).find((item) => item.candidateKey === candidateKey) ?? null;
  }

  /**
   * @description 更新 CARTESIAN 轴候选并写回字典。
   * @param axisParamName 轴名。
   * @param candidateKey 候选键。
   * @param patch 局部补丁。
   */
  function patchCartesianAxisCandidate(axisParamName: string, candidateKey: string, patch: Partial<ApplicationCartesianAxisCandidate>): void {
    const key = axisParamName.trim();
    applicationCartesianAxes.value = {
      ...applicationCartesianAxes.value,
      [key]: listCartesianAxisCandidates(key).map((item) => (item.candidateKey === candidateKey ? { ...item, ...patch } : item)),
    };
  }

  /**
   * @description 设置 GROUP 单组关系 From 选中行（单选）。
   * @param groupKey 组键。
   * @param rowKey 实体行键；空表示清空。
   */
  function updateApplicationTestGroupFromSelection(groupKey: string, rowKey: string): void {
    patchApplicationTestGroup(groupKey, { selectedFromRowKey: rowKey.trim() });
  }

  /**
   * @description 设置 GROUP 单组关系 To 选中行（单选）。
   * @param groupKey 组键。
   * @param rowKey 实体行键；空表示清空。
   */
  function updateApplicationTestGroupToSelection(groupKey: string, rowKey: string): void {
    patchApplicationTestGroup(groupKey, { selectedToRowKey: rowKey.trim() });
  }

  /**
   * @description 按行键同步关系 From 多选（CARTESIAN）。
   * @param rowKeys 选中行键列表。
   */
  function updateApplicationCartesianFromSelection(rowKeys: string[]): void {
    const keys = rowKeys.map((item) => item.trim()).filter(Boolean);
    const byKey = new Map<string, BehaviorTestEntityRow>();
    for (const row of selectedFromEntities.value) byKey.set(row.rowKey, row);
    for (const row of fromEntityRows.value) byKey.set(row.rowKey, row);
    selectedFromEntityRowKeys.value = keys;
    selectedFromEntities.value = keys.map((key) => byKey.get(key)).filter((item): item is BehaviorTestEntityRow => Boolean(item));
  }

  /**
   * @description 按行键同步关系 To 多选（CARTESIAN）。
   * @param rowKeys 选中行键列表。
   */
  function updateApplicationCartesianToSelection(rowKeys: string[]): void {
    const keys = rowKeys.map((item) => item.trim()).filter(Boolean);
    const byKey = new Map<string, BehaviorTestEntityRow>();
    for (const row of selectedToEntities.value) byKey.set(row.rowKey, row);
    for (const row of toEntityRows.value) byKey.set(row.rowKey, row);
    selectedToEntityRowKeys.value = keys;
    selectedToEntities.value = keys.map((key) => byKey.get(key)).filter((item): item is BehaviorTestEntityRow => Boolean(item));
  }

  /**
   * @description 按行键解析实体主键。
   * @param rows 实体行列表。
   * @param rowKey 行键。
   * @returns 主键；未找到时为 null。
   */
  function resolveEntityPrimaryKeyByRowKey(rows: BehaviorTestEntityRow[], rowKey: string): string | number | boolean | Record<string, unknown> | null {
    const key = rowKey.trim();
    if (!key) return null;
    const matched = rows.find((row) => row.rowKey === key);
    if (!matched) return null;
    return matched.savedPrimaryKey ?? matched.primaryKey;
  }

  /**
   * @description 从出参行过滤 WRITE_PROPERTY 写回属性行。
   * @param outputRows 行为详情出参行。
   * @returns WRITE_PROPERTY 行列表。
   */
  function filterWritePropertyOutputRows(outputRows: SpaceBehaviorActionInfoViewParamRow[]): SpaceBehaviorActionInfoViewParamRow[] {
    return outputRows.filter((row) => (row.outputMode ?? "").trim().toUpperCase() === "WRITE_PROPERTY");
  }

  /**
   * @description 规范化应用入参 sourceType。
   * @param sourceType 原始来源。
   * @returns 大写来源；空为 "".
   */
  function normalizeApplicationSourceType(sourceType: string): string {
    return sourceType.trim().toUpperCase();
  }

  /**
   * @description 将表格行收窄为应用行为 INPUT 行。
   * @param row 表格行。
   * @returns INPUT 行。
   */
  function asApplicationInputRow(row: unknown): SpaceBehaviorActionInfoViewParamRow {
    return row as SpaceBehaviorActionInfoViewParamRow;
  }

  /**
   * @description 按所属 functionParamId 与参数名匹配 mapping 扁平行。
   * @param rows 候选行。
   * @param ownerParamId 所属顶层 paramId。
   * @param paramName 参数名。
   * @param groupIndex 出参分组序号；传入时只匹配该组。
   * @returns 匹配行；未找到为 null。
   */
  function findApplicationParamLeafRow(
    rows: SpaceBehaviorActionInfoViewParamRow[],
    ownerParamId: number | null,
    paramName: string,
    groupIndex?: number,
  ): SpaceBehaviorActionInfoViewParamRow | null {
    const name = paramName.trim();
    if (!name) return null;
    const scopedRows = typeof groupIndex === "number" ? rows.filter((row) => (row.groupIndex ?? 0) === groupIndex) : rows;
    const exact = scopedRows.find((row) => row.paramName === name && row.functionParamId === ownerParamId);
    if (exact) return exact;
    if (ownerParamId === null) {
      return scopedRows.find((row) => row.paramName === name && row.functionParamId === null) ?? null;
    }
    return scopedRows.find((row) => row.paramName === name) ?? null;
  }

  /**
   * @description 按 requestParamKey（或完整 pickerKey）与侧别查找应用行为实例选择器。
   * @param requestParamKeyOrPickerKey 完整参数路径或 pickerKey。
   * @param side 侧别；省略时仅在唯一匹配或完整 pickerKey 时返回。
   * @returns 选择器；未找到或同名多侧歧义时为 null。
   */
  function findApplicationOntologyPicker(requestParamKeyOrPickerKey: string, side?: ApplicationOntologyPickerSide): ApplicationOntologyEntityPicker | null {
    const key = requestParamKeyOrPickerKey.trim();
    if (!key) return null;
    if (side) {
      const pickerKey = buildApplicationOntologyPickerKey(side, key);
      return applicationOntologyPickers.value.find((item) => item.pickerKey === pickerKey) ?? null;
    }
    const byPickerKey = applicationOntologyPickers.value.find((item) => item.pickerKey === key);
    if (byPickerKey) return byPickerKey;
    const byRequestParamKey = applicationOntologyPickers.value.filter((item) => item.requestParamKey === key);
    if (byRequestParamKey.length === 1) return byRequestParamKey[0] ?? null;
    const byParamName = applicationOntologyPickers.value.filter((item) => item.paramName === key);
    return byParamName.length === 1 ? (byParamName[0] ?? null) : null;
  }

  /**
   * @description 按选择器键查找非 main 存储分组数据行选择器。
   * @param pickerKey requestParamKey::storageGroup。
   * @returns 选择器；未找到为 null。
   */
  function findApplicationStorageGroupPicker(pickerKey: string): ApplicationStorageGroupPicker | null {
    const key = pickerKey.trim();
    if (!key) return null;
    return applicationStorageGroupPickers.value.find((item) => item.pickerKey === key) ?? null;
  }

  /**
   * @description 按参数行查找对应的非 main 存储分组数据行选择器。
   * @param row 入参或写回出参行。
   * @returns 选择器；main/空或不存在时为 null。
   */
  function findApplicationStorageGroupPickerForRow(row: SpaceBehaviorActionInfoViewParamRow): ApplicationStorageGroupPicker | null {
    const requestParamKey = resolveApplicationRequestParamKey(row);
    const storageGroup = normalizeStorageGroup(row.storageGroup);
    if (!requestParamKey || !storageGroup || isMainStorageGroup(storageGroup)) return null;
    return findApplicationStorageGroupPicker(buildApplicationStorageGroupPickerKey(requestParamKey, storageGroup));
  }

  /**
   * @description 更新指定存储分组数据行选择器的部分字段。
   * @param pickerKey 选择器键。
   * @param patch 部分字段。
   */
  function patchApplicationStorageGroupPicker(pickerKey: string, patch: Partial<ApplicationStorageGroupPicker>): void {
    const key = pickerKey.trim();
    applicationStorageGroupPickers.value = applicationStorageGroupPickers.value.map((item) => (item.pickerKey === key ? { ...item, ...patch } : item));
  }

  /**
   * @description 格式化存储分组数据行下拉选项文案；按当前入参展示对应属性值。
   * @param row 数据行。
   * @param param 可选；当前入参行，用于匹配 propertyDisplayName / paramName。
   * @returns 选项文案。
   */
  function formatApplicationStorageGroupOptionLabel(
    row: BehaviorTestEntityDataRow,
    param?: Pick<SpaceBehaviorActionInfoViewParamRow, "propertyDisplayName" | "paramName"> | null,
  ): string {
    const label = formatOntologyEntityRowDetailPageRecordLabel(
      { dataPrimaryKey: row.dataPrimaryKey, props: row.props },
      param
        ? {
            propertyDisplayName: param.propertyDisplayName,
            propertyApiName: param.paramName,
          }
        : null,
    );
    return label || row.dataPrimaryKeyLabel.trim() || "—";
  }

  /**
   * @description 组装存储分组数据行下拉选项；已选行不在当前页时前置保留以便回显。
   * @param picker 存储分组选择器。
   * @returns 选项列表。
   */
  /**
   * @description 按实体行键定位存储分组槽位。
   * @param picker 存储分组选择器。
   * @param entityRowKey 实体行键。
   * @returns 槽位或 null。
   */
  function findApplicationStorageGroupEntitySlot(
    picker: ApplicationStorageGroupPicker | null | undefined,
    entityRowKey: string,
  ): ApplicationStorageGroupEntitySlot | null {
    if (!picker) return null;
    return picker.entitySlots.find((item) => item.entityRowKey === entityRowKey) ?? null;
  }

  /**
   * @description 由已选数据行生成槽位选择字段（多选为主，兼容单选镜像字段）。
   * @param selectedRows 已选数据行。
   * @returns 槽位选择补丁。
   */
  function buildApplicationStorageGroupSlotSelectionPatch(
    selectedRows: BehaviorTestEntityDataRow[],
  ): Pick<ApplicationStorageGroupEntitySlot, "selectedRowKeys" | "selectedDataRows" | "selectedRowKey" | "selectedDataRow"> {
    const rows = selectedRows.filter((item) => Boolean(item.rowKey?.trim()));
    return {
      selectedRowKeys: rows.map((item) => item.rowKey),
      selectedDataRows: rows.map((item) => ({ ...item })),
      selectedRowKey: rows[0]?.rowKey ?? "",
      selectedDataRow: rows[0] ? { ...rows[0] } : null,
    };
  }

  /**
   * @description 读取槽位已选数据行（兼容仅填充单选镜像字段的旧状态）。
   * @param slot 数据行槽位。
   * @returns 已选数据行列表。
   */
  function listApplicationStorageGroupSlotSelectedRows(slot: ApplicationStorageGroupEntitySlot | null | undefined): BehaviorTestEntityDataRow[] {
    if (!slot) return [];
    if (Array.isArray(slot.selectedDataRows) && slot.selectedDataRows.length > 0) {
      return slot.selectedDataRows;
    }
    if (slot.selectedDataRow && slot.selectedRowKey?.trim()) return [slot.selectedDataRow];
    return [];
  }

  /**
   * @description 组装存储分组槽位下拉选项；已选行不在当前页时前置保留。
   * @param slot 数据行槽位。
   * @returns 选项列表。
   */
  function listApplicationStorageGroupSlotOptions(slot: ApplicationStorageGroupEntitySlot | null | undefined): BehaviorTestEntityDataRow[] {
    if (!slot) return [];
    const selectedRows = listApplicationStorageGroupSlotSelectedRows(slot);
    if (selectedRows.length === 0) return slot.rows;
    const offPage = selectedRows.filter((item) => !slot.rows.some((row) => row.rowKey === item.rowKey));
    return offPage.length ? [...offPage, ...slot.rows] : slot.rows;
  }

  /**
   * @description 清空指定参数下所有非 main 分组数据行槽位。
   * @param paramName 参数名。
   */
  function clearApplicationStorageGroupSelectionsForParam(requestParamKey: string): void {
    const key = requestParamKey.trim();
    applicationStorageGroupPickers.value = applicationStorageGroupPickers.value.map((item) =>
      item.requestParamKey === key || item.paramName === key ? { ...item, entitySlots: [] } : item,
    );
  }

  /**
   * @description 生成入参绑定记录稳定键。
   * @param entityPrimaryKey 实体主键。
   * @param dataPrimaryKey 可选数据行主键。
   * @returns 记录键。
   */
  function buildApplicationInputBindingRecordKey(
    entityPrimaryKey: string | number | boolean | Record<string, unknown>,
    dataPrimaryKey?: string | number | boolean | Record<string, unknown> | null,
  ): string {
    const entityPart = formatPrimaryKeyLabel(entityPrimaryKey);
    if (dataPrimaryKey === undefined || dataPrimaryKey === null || dataPrimaryKey === "") {
      return `entity:${entityPart}`;
    }
    return `entity:${entityPart}|data:${formatPrimaryKeyLabel(dataPrimaryKey)}`;
  }

  /**
   * @description 规范化绑定作用域。
   * @param scope 组键字符串或作用域对象。
   * @returns 规范化作用域。
   */
  function normalizeApplicationInputBindingScope(scope?: ApplicationInputBindingScope): {
    groupKey?: string;
    axisParamName?: string;
    candidateKey?: string;
  } {
    if (typeof scope === "string") return { groupKey: scope };
    return scope ?? {};
  }

  /**
   * @description 读取指定作用域下的绑定记录字典。
   * @param scope 作用域。
   * @returns 记录字典；无法解析时为 null。
   */
  function readApplicationInputBindingRecordsMap(scope?: ApplicationInputBindingScope): Record<string, ApplicationInputBindingRecord[]> | null {
    const normalized = normalizeApplicationInputBindingScope(scope);
    if (normalized.axisParamName && normalized.candidateKey) {
      return findCartesianAxisCandidate(normalized.axisParamName, normalized.candidateKey)?.inputBindingRecords ?? null;
    }
    return findApplicationTestGroup(normalized.groupKey)?.inputBindingRecords ?? null;
  }

  /**
   * @description 写回指定作用域下的绑定记录字典。
   * @param scope 作用域。
   * @param records 完整记录字典。
   */
  function writeApplicationInputBindingRecordsMap(
    scope: ApplicationInputBindingScope | undefined,
    records: Record<string, ApplicationInputBindingRecord[]>,
  ): void {
    const normalized = normalizeApplicationInputBindingScope(scope);
    if (normalized.axisParamName && normalized.candidateKey) {
      patchCartesianAxisCandidate(normalized.axisParamName, normalized.candidateKey, { inputBindingRecords: records });
      return;
    }
    const group = findApplicationTestGroup(normalized.groupKey);
    if (!group) return;
    patchApplicationTestGroup(group.groupKey, { inputBindingRecords: records });
  }

  /**
   * @description 列出入参参数已添加的绑定记录。
   * @param requestParamKey 完整参数路径。
   * @param scope GROUP 组键，或 CARTESIAN 轴候选作用域；缺省取第一组。
   * @returns 记录列表。
   */
  function listApplicationInputBindingRecords(requestParamKey: string, scope?: ApplicationInputBindingScope): ApplicationInputBindingRecord[] {
    const map = readApplicationInputBindingRecordsMap(scope);
    if (!map) return [];
    return map[requestParamKey.trim()] ?? [];
  }

  /**
   * @description 格式化已添加绑定记录展示文案。
   * @param record 绑定记录。
   * @returns 展示文案。
   */
  function formatApplicationInputBindingRecordLabel(record: ApplicationInputBindingRecord): string {
    const entityLabel = record.entityDisplayName.trim() || formatPrimaryKeyLabel(record.entityPrimaryKey) || "未命名实体";
    const dataLabel = (record.dataPrimaryKeyLabel ?? "").trim();
    if (!dataLabel) return entityLabel;
    return `${entityLabel} · ${dataLabel}`;
  }

  /**
   * @description 格式化入参已添加绑定数量提示。
   * @param paramName 参数名。
   * @param scope GROUP 组键或 CARTESIAN 作用域。
   * @returns 提示文案。
   */
  function formatApplicationInputBindingRecordsHint(paramName: string, scope?: ApplicationInputBindingScope): string {
    const count = listApplicationInputBindingRecords(paramName, scope).length;
    if (count === 0) return "当前未选择参数";
    return `当前选择参数：${count}个`;
  }

  /**
   * @description 清空入参参数草稿选择（多选下拉与非 main 数据行槽）。
   * @param requestParamKey 完整参数路径。
   */
  function clearApplicationInputParamDraft(requestParamKey: string): void {
    const key = requestParamKey.trim();
    patchApplicationOntologyPicker(key, { selectedRowKeys: [], selectedEntities: [] }, "input");
    clearApplicationStorageGroupSelectionsForParam(key);
  }

  /**
   * @description 按当前单实例草稿与多选子表行同步绑定记录；非 main 场景不再依赖「添加」叠多实例。
   * @param requestParamKey 完整参数路径。
   * @param scope GROUP 组键或 CARTESIAN 轴候选作用域。
   * @param options.allowMissingDataRow 允许仅绑定实例、不带数据行（子表读取规则 Tab）。
   */
  function syncApplicationInputBindingsFromEntityAndDataRows(
    requestParamKey: string,
    scope?: ApplicationInputBindingScope,
    options?: { allowMissingDataRow?: boolean },
  ): void {
    const key = requestParamKey.trim();
    if (!key) return;
    const recordsMap = readApplicationInputBindingRecordsMap(scope);
    if (!recordsMap) return;
    const picker = findApplicationOntologyPicker(key, "input");
    if (!picker) return;
    const selectedEntity = picker.selectedEntities[0];
    if (!selectedEntity || selectedEntity.primaryKey === "") {
      writeApplicationInputBindingRecordsMap(scope, { ...recordsMap, [key]: [] });
      return;
    }
    const inputRow =
      applicationInputRows.value.find((item) => resolveApplicationRequestParamKey(item) === key) ??
      applicationInputRows.value.find((item) => (item.paramName ?? "").trim() === key) ??
      null;
    const storageGroup = normalizeStorageGroup(inputRow?.storageGroup ?? "");
    const needsDataRow = !isMainStorageGroup(storageGroup) && Boolean(storageGroup);
    const allowMissingDataRow = allowEmptyDataRow || options?.allowMissingDataRow === true;
    const entityPrimaryKey = selectedEntity.savedPrimaryKey ?? selectedEntity.primaryKey;
    const entityDisplayName = selectedEntity.displayName.trim() || "未命名实体";

    if (!needsDataRow) {
      if (isApplicationTopLevelListParam(key) && applicationInputMode.value === "GROUP") return;
      writeApplicationInputBindingRecordsMap(scope, {
        ...recordsMap,
        [key]: [
          {
            recordKey: buildApplicationInputBindingRecordKey(entityPrimaryKey, undefined),
            entityPrimaryKey,
            entityDisplayName,
          },
        ],
      });
      return;
    }

    const storagePicker = findApplicationStorageGroupPicker(buildApplicationStorageGroupPickerKey(key, storageGroup));
    const slot = storagePicker ? findApplicationStorageGroupEntitySlot(storagePicker, selectedEntity.rowKey) : null;
    const selectedRows = listApplicationStorageGroupSlotSelectedRows(slot);
    if (selectedRows.length === 0) {
      if (!allowMissingDataRow) {
        writeApplicationInputBindingRecordsMap(scope, { ...recordsMap, [key]: [] });
        return;
      }
      writeApplicationInputBindingRecordsMap(scope, {
        ...recordsMap,
        [key]: [
          {
            recordKey: buildApplicationInputBindingRecordKey(entityPrimaryKey, undefined),
            entityPrimaryKey,
            entityDisplayName,
            dataPrimaryKey: undefined,
            dataPrimaryKeyLabel: "",
          },
        ],
      });
      return;
    }

    writeApplicationInputBindingRecordsMap(scope, {
      ...recordsMap,
      [key]: selectedRows.map((row) => ({
        recordKey: buildApplicationInputBindingRecordKey(entityPrimaryKey, row.dataPrimaryKey),
        entityPrimaryKey,
        entityDisplayName,
        dataPrimaryKey: row.dataPrimaryKey,
        dataPrimaryKeyLabel: row.dataPrimaryKeyLabel.trim(),
      })),
    });
  }

  /**
   * @description GROUP 非 List：将当前草稿选择同步为组内绑定记录（兼容旧调用名）。
   * @param requestParamKey 完整参数路径。
   * @param scope GROUP 组键。
   * @param options.allowMissingDataRow 允许仅绑定实例。
   */
  function syncApplicationInputSingleBindingFromDraft(
    requestParamKey: string,
    scope?: ApplicationInputBindingScope,
    options?: { allowMissingDataRow?: boolean },
  ): void {
    const key = requestParamKey.trim();
    if (!key || applicationInputMode.value !== "GROUP") return;
    const normalized = normalizeApplicationInputBindingScope(scope);
    if (!normalized.groupKey || normalized.axisParamName) return;
    syncApplicationInputBindingsFromEntityAndDataRows(key, scope, options);
  }

  /**
   * @description 进入「按子表读取规则」：清空子表数据行选择，并将已有/草稿绑定收敛为仅实体主键，供规则作用于实例行。
   * @param requestParamKey 完整参数路径。
   * @param scope GROUP 组键或 CARTESIAN 轴候选作用域。
   */
  function prepareApplicationListReadRuleEntityBinding(requestParamKey: string, scope?: ApplicationInputBindingScope): void {
    const key = requestParamKey.trim();
    if (!key) return;
    clearApplicationStorageGroupSelectionsForParam(key);
    syncApplicationStorageGroupSlotsForParam(key);
    const recordsMap = readApplicationInputBindingRecordsMap(scope);
    if (recordsMap) {
      const existing = listApplicationInputBindingRecords(key, scope);
      if (existing.length > 0) {
        const first = existing[0];
        if (first) {
          writeApplicationInputBindingRecordsMap(scope, {
            ...recordsMap,
            [key]: [
              {
                recordKey: buildApplicationInputBindingRecordKey(first.entityPrimaryKey, undefined),
                entityPrimaryKey: first.entityPrimaryKey,
                entityDisplayName: first.entityDisplayName,
                dataPrimaryKey: undefined,
                dataPrimaryKeyLabel: "",
              },
            ],
          });
        }
      }
    }
    syncApplicationInputBindingsFromEntityAndDataRows(key, scope, { allowMissingDataRow: true });
    syncApplicationSharedPropertyFormState(key, scope);
  }

  /**
   * @description 读取 GROUP 非 List 组内单条绑定对应的实体行键，供下拉回显。
   * @param requestParamKey 完整参数路径。
   * @param scope GROUP 组键。
   * @returns 实体行键；无绑定时为空串。
   */
  function readApplicationInputSingleBindingEntityRowKey(requestParamKey: string, scope?: ApplicationInputBindingScope): string {
    const record = listApplicationInputBindingRecords(requestParamKey, scope)[0];
    if (!record) return "";
    const picker = findApplicationOntologyPicker(requestParamKey, "input");
    if (!picker) return "";
    const matched =
      listApplicationOntologySelectOptions(picker).find((item) => (item.savedPrimaryKey ?? item.primaryKey) === record.entityPrimaryKey) ??
      picker.rows.find((item) => (item.savedPrimaryKey ?? item.primaryKey) === record.entityPrimaryKey) ??
      picker.selectedEntities.find((item) => (item.savedPrimaryKey ?? item.primaryKey) === record.entityPrimaryKey) ??
      null;
    return matched?.rowKey ?? "";
  }

  /**
   * @description 将入参草稿选择添加为可删绑定记录，成功后清空草稿。
   * @param requestParamKey 完整参数路径。
   * @param scope GROUP 组键或 CARTESIAN 轴候选作用域。
   */
  function addApplicationInputBindingRecords(requestParamKey: string, scope?: ApplicationInputBindingScope, options?: { allowMissingDataRow?: boolean }): void {
    configurationError.value = "";
    const key = requestParamKey.trim();
    const recordsMap = readApplicationInputBindingRecordsMap(scope);
    if (!recordsMap) {
      reportParameterError("缺少测试分组或 CARTESIAN 候选，无法添加绑定");
      return;
    }
    const picker = findApplicationOntologyPicker(key, "input");
    if (!picker || picker.selectionMode !== "multiple") return;
    if (picker.loading) {
      reportParameterError("请等待对象实例列表加载完成后再添加");
      return;
    }
    const selectedEntities = picker.selectedEntities;
    if (selectedEntities.length === 0) {
      reportParameterError(`请先选择「${picker.label || key}」实例`);
      return;
    }
    const inputRow =
      applicationInputRows.value.find((item) => resolveApplicationRequestParamKey(item) === key) ??
      applicationInputRows.value.find((item) => (item.paramName ?? "").trim() === key) ??
      null;
    const storageGroup = normalizeStorageGroup(inputRow?.storageGroup ?? "");
    const needsDataRow = !isMainStorageGroup(storageGroup) && Boolean(storageGroup);
    const allowMissingDataRow = allowEmptyDataRow || options?.allowMissingDataRow === true;
    const storagePicker = needsDataRow ? findApplicationStorageGroupPicker(buildApplicationStorageGroupPickerKey(key, storageGroup)) : null;
    if (needsDataRow && !allowMissingDataRow && !storagePicker) {
      reportParameterError(`请先选择参数「${key}」存储分组「${storageGroup}」的数据行`);
      return;
    }

    const existing = listApplicationInputBindingRecords(key, scope);
    const existingKeys = new Set(existing.map((item) => item.recordKey));
    const pending: ApplicationInputBindingRecord[] = [];
    let skippedDuplicate = 0;

    for (const entity of selectedEntities) {
      if (entity.primaryKey === "") {
        reportParameterError(`请先选择「${picker.label || key}」实例`);
        return;
      }
      const entityPrimaryKey = entity.savedPrimaryKey ?? entity.primaryKey;
      const entityDisplayName = entity.displayName.trim() || "未命名实体";
      if (needsDataRow && storagePicker && !allowMissingDataRow) {
        const slot = findApplicationStorageGroupEntitySlot(storagePicker, entity.rowKey);
        if (!slot) {
          reportParameterError(`请先为实例「${entityDisplayName}」选择存储分组「${storageGroup}」的数据行`);
          return;
        }
        if (slot.loading) {
          reportParameterError("请等待数据行列表加载完成后再添加");
          return;
        }
        const selectedRows = listApplicationStorageGroupSlotSelectedRows(slot);
        if (selectedRows.length === 0) {
          reportParameterError(`请先为实例「${slot.entityDisplayName}」选择存储分组「${storageGroup}」的数据行`);
          return;
        }
        for (const dataRow of selectedRows) {
          const recordKey = buildApplicationInputBindingRecordKey(entityPrimaryKey, dataRow.dataPrimaryKey);
          if (existingKeys.has(recordKey) || pending.some((item) => item.recordKey === recordKey)) {
            skippedDuplicate += 1;
            continue;
          }
          pending.push({
            recordKey,
            entityPrimaryKey,
            entityDisplayName,
            dataPrimaryKey: dataRow.dataPrimaryKey,
            dataPrimaryKeyLabel: dataRow.dataPrimaryKeyLabel.trim(),
          });
        }
        continue;
      }
      const dataPrimaryKey: ApplicationInputBindingRecord["dataPrimaryKey"] = undefined;
      const recordKey = buildApplicationInputBindingRecordKey(entityPrimaryKey, dataPrimaryKey);
      if (existingKeys.has(recordKey) || pending.some((item) => item.recordKey === recordKey)) {
        skippedDuplicate += 1;
        continue;
      }
      pending.push({
        recordKey,
        entityPrimaryKey,
        entityDisplayName,
        dataPrimaryKey,
        dataPrimaryKeyLabel: "",
      });
    }

    if (pending.length === 0) {
      reportParameterError(skippedDuplicate > 0 ? "所选绑定已在列表中" : "没有可添加的绑定");
      return;
    }

    writeApplicationInputBindingRecordsMap(scope, {
      ...recordsMap,
      [key]: [...existing, ...pending],
    });
    clearApplicationInputParamDraft(key);
    syncApplicationSharedPropertyFormState(key, scope);
    if (skippedDuplicate > 0) {
      reportParameterError(`已添加 ${pending.length} 条，跳过 ${skippedDuplicate} 条重复项`);
    }
  }

  /**
   * @description 删除入参已添加的绑定记录。
   * @param requestParamKey 完整参数路径。
   * @param recordKey 记录键。
   * @param scope GROUP 组键或 CARTESIAN 轴候选作用域。
   */
  function removeApplicationInputBindingRecord(requestParamKey: string, recordKey: string, scope?: ApplicationInputBindingScope): void {
    const key = requestParamKey.trim();
    const recordsMap = readApplicationInputBindingRecordsMap(scope);
    if (!recordsMap) return;
    const next = listApplicationInputBindingRecords(key, scope).filter((item) => item.recordKey !== recordKey);
    writeApplicationInputBindingRecordsMap(scope, {
      ...recordsMap,
      [key]: next,
    });
    syncApplicationSharedPropertyFormState(key, scope);
  }

  /**
   * @description 按已选实体同步非 main 分组数据行槽位并加载列表。
   * @param requestParamKey 完整参数路径。
   */
  function syncApplicationStorageGroupSlotsForParam(requestParamKey: string): void {
    const key = requestParamKey.trim();
    const ontologyPicker = findApplicationOntologyPicker(key, "input");
    const entities = ontologyPicker?.selectedEntities ?? [];
    for (const storagePicker of applicationStorageGroupPickers.value) {
      if (storagePicker.requestParamKey !== key && storagePicker.paramName !== key) continue;
      const prevByKey = new Map(storagePicker.entitySlots.map((slot) => [slot.entityRowKey, slot]));
      const nextSlots: ApplicationStorageGroupEntitySlot[] = entities.map((entity) => {
        const existing = prevByKey.get(entity.rowKey);
        if (existing) {
          return {
            ...existing,
            entityPrimaryKey: entity.savedPrimaryKey ?? entity.primaryKey,
            entityDisplayName: entity.displayName.trim() || "未命名实体",
          };
        }
        return {
          entityRowKey: entity.rowKey,
          entityPrimaryKey: entity.savedPrimaryKey ?? entity.primaryKey,
          entityDisplayName: entity.displayName.trim() || "未命名实体",
          loading: false,
          error: "",
          rows: [],
          total: 0,
          page: 1,
          pageSize: 10,
          ...buildApplicationStorageGroupSlotSelectionPatch([]),
        };
      });
      patchApplicationStorageGroupPicker(storagePicker.pickerKey, { entitySlots: nextSlots });
      for (const slot of nextSlots) {
        void loadApplicationStorageGroupDataRows(storagePicker.pickerKey, slot.entityRowKey);
      }
    }
  }

  /**
   * @description 更新存储分组选择器中某个实体槽位。
   * @param pickerKey 选择器键。
   * @param entityRowKey 实体行键。
   * @param patch 槽位补丁。
   */
  function patchApplicationStorageGroupEntitySlot(pickerKey: string, entityRowKey: string, patch: Partial<ApplicationStorageGroupEntitySlot>): void {
    const picker = findApplicationStorageGroupPicker(pickerKey);
    if (!picker) return;
    patchApplicationStorageGroupPicker(pickerKey, {
      entitySlots: picker.entitySlots.map((slot) => (slot.entityRowKey === entityRowKey ? { ...slot, ...patch } : slot)),
    });
  }

  /**
   * @description 加载应用行为非 main 存储分组下某实例的数据行分页列表。
   * @param pickerKey 选择器键。
   * @param entityRowKey 实体行键。
   */
  async function loadApplicationStorageGroupDataRows(pickerKey: string, entityRowKey: string): Promise<void> {
    const key = pickerKey.trim();
    const entityKey = entityRowKey.trim();
    const picker = findApplicationStorageGroupPicker(key);
    const slot = findApplicationStorageGroupEntitySlot(picker, entityKey);
    if (!picker || !slot) return;
    if (slot.entityPrimaryKey === "") {
      patchApplicationStorageGroupEntitySlot(key, entityKey, {
        loading: false,
        error: "",
        rows: [],
        total: 0,
        ...buildApplicationStorageGroupSlotSelectionPatch([]),
      });
      return;
    }
    const tokenKey = `${key}::${entityKey}`;
    const requestToken = (applicationStorageGroupLoadTokens[tokenKey] ?? 0) + 1;
    applicationStorageGroupLoadTokens[tokenKey] = requestToken;
    patchApplicationStorageGroupEntitySlot(key, entityKey, { loading: true, error: "" });
    try {
      const response = await postGetOntologyEntityRowDetailPageInterface({
        ontologyUniqueIdentifier: picker.ontologyUniqueIdentifier,
        entityPrimaryKey: slot.entityPrimaryKey,
        sort: "DESC",
        storageGroup: picker.storageGroup,
        pageNum: slot.page,
        pageSize: slot.pageSize,
      });
      if (applicationStorageGroupLoadTokens[tokenKey] !== requestToken) return;
      if (response.code !== 200) throw new Error(response.message || "实体行数据加载失败");
      const pageData = response.data ?? null;
      const rows = mapOntologyEntityRowDetailPageToDataRows(pageData, picker.storageGroup);
      const latestSlot = findApplicationStorageGroupEntitySlot(findApplicationStorageGroupPicker(key), entityKey);
      const previousSelected = listApplicationStorageGroupSlotSelectedRows(latestSlot);
      const optionByKey = new Map(rows.map((item) => [item.rowKey, item]));
      for (const item of previousSelected) optionByKey.set(item.rowKey, item);
      const nextSelected = (latestSlot?.selectedRowKeys?.length ? latestSlot.selectedRowKeys : previousSelected.map((item) => item.rowKey))
        .map((rowKey) => optionByKey.get(rowKey))
        .filter((item): item is BehaviorTestEntityDataRow => Boolean(item));
      patchApplicationStorageGroupEntitySlot(key, entityKey, {
        loading: false,
        error: "",
        rows,
        total: typeof pageData?.total === "number" ? pageData.total : 0,
        ...buildApplicationStorageGroupSlotSelectionPatch(nextSelected),
      });
    } catch (error) {
      if (applicationStorageGroupLoadTokens[tokenKey] !== requestToken) return;
      patchApplicationStorageGroupEntitySlot(key, entityKey, {
        loading: false,
        error: error instanceof Error ? error.message : "实体行数据加载失败",
        rows: [],
        total: 0,
      });
    }
  }

  /**
   * @description 切换应用行为存储分组数据行列表页码。
   * @param pickerKey 选择器键。
   * @param entityRowKey 实体行键。
   * @param page 页码。
   */
  function changeApplicationStorageGroupRowPage(pickerKey: string, entityRowKey: string, page: number): void {
    patchApplicationStorageGroupEntitySlot(pickerKey, entityRowKey, { page });
    void loadApplicationStorageGroupDataRows(pickerKey, entityRowKey);
  }

  /**
   * @description 更新应用行为存储分组数据行下拉选中值（支持多选）。
   * @param pickerKey 选择器键。
   * @param entityRowKey 实体行键。
   * @param selectedRowKeys 选中行键或键列表；空表示清空。
   * @param bindingScope GROUP/CARTESIAN 作用域。
   */
  function updateApplicationStorageGroupRowSelection(
    pickerKey: string,
    entityRowKey: string,
    selectedRowKeys: string | string[] | null | undefined,
    bindingScope?: ApplicationInputBindingScope,
  ): void {
    const picker = findApplicationStorageGroupPicker(pickerKey);
    const slot = findApplicationStorageGroupEntitySlot(picker, entityRowKey);
    if (!picker || !slot) return;
    const requestParamKey = picker.requestParamKey || picker.paramName;
    const nextKeys = (Array.isArray(selectedRowKeys) ? selectedRowKeys : selectedRowKeys ? [String(selectedRowKeys)] : [])
      .map((item) => String(item ?? "").trim())
      .filter(Boolean);
    if (nextKeys.length === 0) {
      patchApplicationStorageGroupEntitySlot(pickerKey, entityRowKey, buildApplicationStorageGroupSlotSelectionPatch([]));
      syncApplicationInputBindingsFromEntityAndDataRows(requestParamKey, bindingScope);
      syncApplicationSharedPropertyFormState(requestParamKey, bindingScope);
      return;
    }
    const optionByKey = new Map(listApplicationStorageGroupSlotOptions(slot).map((item) => [item.rowKey, item]));
    for (const row of slot.rows) optionByKey.set(row.rowKey, row);
    for (const row of listApplicationStorageGroupSlotSelectedRows(slot)) optionByKey.set(row.rowKey, row);
    const matchedRows = nextKeys.map((rowKey) => optionByKey.get(rowKey)).filter((item): item is BehaviorTestEntityDataRow => Boolean(item));
    patchApplicationStorageGroupEntitySlot(pickerKey, entityRowKey, buildApplicationStorageGroupSlotSelectionPatch(matchedRows));
    syncApplicationInputBindingsFromEntityAndDataRows(requestParamKey, bindingScope);
    syncApplicationSharedPropertyFormState(requestParamKey, bindingScope);
  }

  /**
   * @description 按 PROPERTY / WRITE_PROPERTY 行组装参数绑定选择快照。
   * @param rows 参数行。
   * @param sideLabel 错误文案侧别名。
   * @param options.skipParamValidation 为 true 时跳过未完成绑定，仅收录完整项。
   * @param options.allowMissingDataPrimaryKeys 是否允许保留缺少非 main 数据行主键的实例绑定。
   * @param options.bindingRecordsOverride GROUP 某组的绑定记录；缺省读第一组。
   * @param options.groupKey 绑定记录所属组键；与 override 二选一。
   * @returns 选择列表或错误。
   */
  function collectApplicationParamBindingSelections(
    rows: SpaceBehaviorActionInfoViewParamRow[],
    sideLabel: string,
    options?: {
      skipParamValidation?: boolean;
      allowMissingDataPrimaryKeys?: boolean;
      bindingRecordsOverride?: Record<string, ApplicationInputBindingRecord[]>;
      groupKey?: string;
    },
  ): { ok: true; selections: ApplicationTestParamBindingSelection[] } | { ok: false; error: string } {
    const skipParamValidation = options?.skipParamValidation === true;
    const allowMissingDataPrimaryKeys = skipParamValidation || options?.allowMissingDataPrimaryKeys === true;
    const selections: ApplicationTestParamBindingSelection[] = [];
    /** 写回出参仅选实例，不绑定非 main 数据行。 */
    const isOutputSide = sideLabel === "出参";
    const pickerSide: ApplicationOntologyPickerSide = isOutputSide ? "output" : "input";
    for (const row of rows) {
      const paramName = (row.paramName ?? "").trim();
      if (!paramName) {
        if (skipParamValidation) continue;
        return { ok: false, error: `${sideLabel}缺少参数名，无法测试` };
      }
      const requestParamKey = (row.requestParamKey ?? paramName).trim() || paramName;
      const ontologyId = (row.ontologyUniqueIdentifier ?? "").trim();
      if (!ontologyId) {
        if (skipParamValidation) continue;
        return { ok: false, error: `${sideLabel}参数「${paramName}」缺少对象标识，无法测试` };
      }
      const outputGroupIndex =
        isOutputSide && typeof row.groupIndex === "number" && Number.isInteger(row.groupIndex) && row.groupIndex >= 0 ? row.groupIndex : 0;
      const pickerLookupKey = isOutputSide ? `${requestParamKey}::${outputGroupIndex}` : requestParamKey;
      const ontologyPicker = findApplicationOntologyPicker(pickerLookupKey, pickerSide);
      if (!ontologyPicker) {
        if (skipParamValidation) continue;
        return { ok: false, error: `${sideLabel}缺少参数「${paramName}」实例选择器` };
      }
      if (ontologyPicker.loading) {
        if (skipParamValidation) continue;
        return { ok: false, error: "请等待对象实例列表加载完成后再测试" };
      }
      const storageGroup = isOutputSide ? "" : normalizeStorageGroup(row.storageGroup);
      const needsDataRow = !isOutputSide && !isMainStorageGroup(storageGroup) && Boolean(storageGroup);

      if (ontologyPicker.selectionMode === "multiple") {
        const records = options?.bindingRecordsOverride?.[requestParamKey] ?? listApplicationInputBindingRecords(requestParamKey, options?.groupKey);
        if (records.length === 0) {
          if (skipParamValidation) continue;
          return { ok: false, error: `请先添加「${ontologyPicker.label || paramName}」实例绑定` };
        }
        for (const record of records) {
          if (record.entityPrimaryKey === "") {
            if (skipParamValidation) continue;
            return { ok: false, error: `请先添加「${ontologyPicker.label || paramName}」实例绑定` };
          }
          if (needsDataRow && (record.dataPrimaryKey === undefined || record.dataPrimaryKey === null || record.dataPrimaryKey === "")) {
            if (!allowMissingDataPrimaryKeys) {
              return { ok: false, error: `请先为实例「${record.entityDisplayName}」添加存储分组「${storageGroup}」的数据行绑定` };
            }
          }
          selections.push({
            paramName,
            requestParamKey,
            ontologyUniqueIdentifier: ontologyId,
            entityPrimaryKey: record.entityPrimaryKey,
            storageGroup,
            dataPrimaryKey: needsDataRow ? record.dataPrimaryKey : undefined,
            ...(isOutputSide ? { groupIndex: outputGroupIndex } : {}),
          });
        }
        continue;
      }

      const selectedEntities = ontologyPicker.selectedEntities;
      if (selectedEntities.length === 0) {
        if (skipParamValidation) continue;
        return { ok: false, error: `请先选择「${ontologyPicker.label || paramName}」实例` };
      }
      if (selectedEntities.length > 1) {
        if (skipParamValidation) continue;
        return { ok: false, error: `${sideLabel}参数「${paramName}」仅支持选择一个实例` };
      }
      const storagePicker = needsDataRow ? findApplicationStorageGroupPicker(buildApplicationStorageGroupPickerKey(requestParamKey, storageGroup)) : null;
      if (needsDataRow && !storagePicker) {
        if (skipParamValidation) continue;
        return { ok: false, error: `请先选择${sideLabel}参数「${paramName}」存储分组「${storageGroup}」的数据行` };
      }
      for (const selectedEntity of selectedEntities) {
        if (selectedEntity.primaryKey === "") {
          if (skipParamValidation) continue;
          return { ok: false, error: `请先选择「${ontologyPicker.label || paramName}」实例` };
        }
        if (needsDataRow && storagePicker) {
          const slot = findApplicationStorageGroupEntitySlot(storagePicker, selectedEntity.rowKey);
          if (!slot) {
            if (skipParamValidation) continue;
            return { ok: false, error: `请先选择${sideLabel}参数「${paramName}」存储分组「${storageGroup}」的数据行` };
          }
          if (slot.loading) {
            if (skipParamValidation) continue;
            return { ok: false, error: "请等待数据行列表加载完成后再测试" };
          }
          const selectedRows = listApplicationStorageGroupSlotSelectedRows(slot);
          if (selectedRows.length === 0) {
            if (!allowMissingDataPrimaryKeys) {
              return { ok: false, error: `请先为实例「${slot.entityDisplayName}」选择存储分组「${storageGroup}」的数据行` };
            }
            selections.push({
              paramName,
              requestParamKey,
              ontologyUniqueIdentifier: ontologyId,
              entityPrimaryKey: selectedEntity.savedPrimaryKey ?? selectedEntity.primaryKey,
              storageGroup,
              dataPrimaryKey: undefined,
              ...(isOutputSide ? { groupIndex: outputGroupIndex } : {}),
            });
            continue;
          }
          for (const dataRow of selectedRows) {
            selections.push({
              paramName,
              requestParamKey,
              ontologyUniqueIdentifier: ontologyId,
              entityPrimaryKey: selectedEntity.savedPrimaryKey ?? selectedEntity.primaryKey,
              storageGroup,
              dataPrimaryKey: dataRow.dataPrimaryKey,
              ...(isOutputSide ? { groupIndex: outputGroupIndex } : {}),
            });
          }
          continue;
        }
        selections.push({
          paramName,
          requestParamKey,
          ontologyUniqueIdentifier: ontologyId,
          entityPrimaryKey: selectedEntity.savedPrimaryKey ?? selectedEntity.primaryKey,
          storageGroup,
          dataPrimaryKey: undefined,
          ...(isOutputSide ? { groupIndex: outputGroupIndex } : {}),
        });
      }
    }
    return { ok: true, selections };
  }

  /**
   * @description 更新指定参数实例选择器的部分字段。
   * @param paramName 参数名或完整 pickerKey。
   * @param patch 部分字段。
   * @param side 侧别；与 findApplicationOntologyPicker 一致。
   */
  function patchApplicationOntologyPicker(paramName: string, patch: Partial<ApplicationOntologyEntityPicker>, side?: ApplicationOntologyPickerSide): void {
    const picker = findApplicationOntologyPicker(paramName, side);
    if (!picker) return;
    const pickerKey = picker.pickerKey;
    applicationOntologyPickers.value = applicationOntologyPickers.value.map((item) => (item.pickerKey === pickerKey ? { ...item, ...patch } : item));
  }

  /**
   * @description 格式化应用行为实例下拉选项文案（仅展示名称，不展示主键）。
   * @param row 实体行。
   * @returns 选项文案。
   */
  function formatApplicationEntityOptionLabel(row: BehaviorTestEntityRow): string {
    return row.displayName.trim() || "未命名实体";
  }

  /**
   * @description 组装下拉选项；已选实体不在当前页时前置保留以便回显。
   * @param picker 对象实例选择器。
   * @returns 选项列表。
   */
  function listApplicationOntologySelectOptions(picker: ApplicationOntologyEntityPicker | null | undefined): BehaviorTestEntityRow[] {
    if (!picker) return [];
    const offPage = picker.selectedEntities.filter((item) => !picker.rows.some((row) => row.rowKey === item.rowKey));
    return offPage.length ? [...offPage, ...picker.rows] : picker.rows;
  }

  /**
   * @description 加载应用行为 PROPERTY / WRITE_PROPERTY 参数对应对象的实体分页列表。
   * @param paramName 参数名或完整 pickerKey。
   * @param side 侧别。
   */
  async function loadApplicationOntologyEntityList(paramName: string, side?: ApplicationOntologyPickerSide): Promise<void> {
    const picker = findApplicationOntologyPicker(paramName, side);
    if (!picker) return;
    const tokenKey = picker.pickerKey;
    const ontologyId = picker.ontologyUniqueIdentifier.trim();
    if (!ontologyId) {
      patchApplicationOntologyPicker(tokenKey, {
        loading: false,
        error: "缺少对象标识，无法加载实体列表",
        rows: [],
        total: 0,
      });
      return;
    }
    const requestToken = (applicationOntologyLoadTokens[tokenKey] ?? 0) + 1;
    applicationOntologyLoadTokens[tokenKey] = requestToken;
    patchApplicationOntologyPicker(tokenKey, { loading: true, error: "" });
    try {
      const keyword = picker.keyword?.trim() ?? "";
      const response = await getOntologyEntitiesInterface({
        ontologyUniqueIdentifier: ontologyId,
        pageNum: picker.page,
        pageSize: picker.pageSize,
        ...(keyword ? { keyword } : {}),
      });
      if (applicationOntologyLoadTokens[tokenKey] !== requestToken) return;
      if (response.code !== 200 || !response.data) throw new Error(response.message || "实体列表加载失败");
      const records = Array.isArray(response.data.records) ? response.data.records : [];
      const rows = records.map((item, index) => mapEntityRecordToRow(item, index));
      const previousByKey = new Map(picker.selectedEntities.map((item) => [item.rowKey, item]));
      for (const row of rows) {
        if (picker.selectedRowKeys.includes(row.rowKey)) previousByKey.set(row.rowKey, row);
      }
      const selectedEntities = picker.selectedRowKeys.map((rowKey) => previousByKey.get(rowKey)).filter((item): item is BehaviorTestEntityRow => Boolean(item));
      patchApplicationOntologyPicker(tokenKey, {
        loading: false,
        error: "",
        rows,
        total: Number(response.data.total) || records.length,
        selectedEntities,
      });
    } catch (error) {
      if (applicationOntologyLoadTokens[tokenKey] !== requestToken) return;
      patchApplicationOntologyPicker(tokenKey, {
        loading: false,
        error: error instanceof Error ? error.message : "实体列表加载失败",
        rows: [],
        total: 0,
      });
    }
  }

  /**
   * @description 切换应用行为参数实例列表页码。
   * @param paramName 参数名或完整 pickerKey。
   * @param page 页码。
   * @param side 侧别。
   */
  function changeApplicationOntologyEntityPage(paramName: string, page: number, side?: ApplicationOntologyPickerSide): void {
    patchApplicationOntologyPicker(paramName, { page }, side);
    void loadApplicationOntologyEntityList(paramName, side);
  }

  /**
   * @description 按关键字从第 1 页重新加载应用行为参数实例列表。
   * @param paramName 参数名或完整 pickerKey。
   * @param keyword 搜索关键字。
   * @param side 侧别。
   */
  function searchApplicationOntologyEntities(paramName: string, keyword: string, side?: ApplicationOntologyPickerSide): void {
    patchApplicationOntologyPicker(paramName, { keyword: keyword.trim(), page: 1 }, side);
    void loadApplicationOntologyEntityList(paramName, side);
  }

  /**
   * @description 更新应用行为参数实例下拉选中值；草稿始终最多 1 个，变更后同步非 main 分组数据行槽位。
   * @param paramName 参数名或完整 pickerKey。
   * @param selectedRowKeys 选中行键列表；空数组表示清空。
   * @param side 侧别。
   * @param bindingScope GROUP 非 List 时同步组内单条绑定。
   */
  function updateApplicationOntologyEntitySelection(
    paramName: string,
    selectedRowKeys: string[] | string | null | undefined,
    side?: ApplicationOntologyPickerSide,
    bindingScope?: ApplicationInputBindingScope,
    options?: { allowMissingDataRow?: boolean },
  ): void {
    const picker = findApplicationOntologyPicker(paramName, side);
    if (!picker) return;
    const requestParamKey = picker.requestParamKey || picker.paramName;
    const rawKeys = Array.isArray(selectedRowKeys) ? selectedRowKeys : selectedRowKeys ? [String(selectedRowKeys)] : [];
    const nextKeys = rawKeys
      .map((item) => String(item ?? "").trim())
      .filter(Boolean)
      .slice(0, 1);
    const syncOptions = options?.allowMissingDataRow === true ? { allowMissingDataRow: true } : undefined;
    const inputRow =
      applicationInputRows.value.find((item) => resolveApplicationRequestParamKey(item) === requestParamKey) ??
      applicationInputRows.value.find((item) => (item.paramName ?? "").trim() === requestParamKey) ??
      null;
    const needsDataRow = Boolean(inputRow && needsApplicationDataRowSelection(inputRow));
    if (nextKeys.length === 0) {
      patchApplicationOntologyPicker(paramName, { selectedRowKeys: [], selectedEntities: [] }, side);
      if (picker.selectionMode === "multiple") clearApplicationStorageGroupSelectionsForParam(requestParamKey);
      if (needsDataRow) syncApplicationInputBindingsFromEntityAndDataRows(requestParamKey, bindingScope, syncOptions);
      else syncApplicationInputSingleBindingFromDraft(requestParamKey, bindingScope, syncOptions);
      if (!side || side === "input") syncApplicationSharedPropertyFormState(requestParamKey, bindingScope);
      if (side === "output") syncApplicationSharedWritePropertyFormState(paramName);
      return;
    }
    const optionByKey = new Map(listApplicationOntologySelectOptions(picker).map((item) => [item.rowKey, item]));
    for (const row of picker.rows) optionByKey.set(row.rowKey, row);
    for (const entity of picker.selectedEntities) optionByKey.set(entity.rowKey, entity);
    const selectedEntities = nextKeys.map((key) => optionByKey.get(key)).filter((item): item is BehaviorTestEntityRow => Boolean(item));
    patchApplicationOntologyPicker(
      paramName,
      {
        selectedRowKeys: nextKeys,
        selectedEntities,
      },
      side,
    );
    if (picker.selectionMode === "multiple") syncApplicationStorageGroupSlotsForParam(requestParamKey);
    if (needsDataRow) syncApplicationInputBindingsFromEntityAndDataRows(requestParamKey, bindingScope, syncOptions);
    else syncApplicationInputSingleBindingFromDraft(requestParamKey, bindingScope, syncOptions);
    if (!side || side === "input") syncApplicationSharedPropertyFormState(requestParamKey, bindingScope);
    if (side === "output") syncApplicationSharedWritePropertyFormState(paramName);
  }

  /**
   * @description 按关系唯一标识加载应用行为关系两端上下文（不强制挂载侧匹配）。
   * @param linkId 关系唯一标识。
   */
  async function loadApplicationLinkContext(linkId: string): Promise<void> {
    const uniqueIdentifier = linkId.trim();
    if (!uniqueIdentifier) {
      applicationHasLinkMapping.value = false;
      clearRelationTestState();
      return;
    }
    const requestToken = ++relationContextLoadToken.value;
    applicationHasLinkMapping.value = true;
    relationContextLoading.value = true;
    relationContextError.value = "";
    try {
      ontologyLinkUniqIdentifier.value = uniqueIdentifier;
      const linkResponse = await getOntologyLinkByUniqueIdentifierInterface({ uniqueIdentifier });
      if (requestToken !== relationContextLoadToken.value) return;
      if (linkResponse.code !== 200 || !linkResponse.data) throw new Error(linkResponse.message || "关系详情加载失败");
      const linkData = linkResponse.data;
      ontologyNameFrom.value = (linkData.ontologyNameFrom ?? "").trim();
      ontologyNameTo.value = (linkData.ontologyNameTo ?? "").trim();
      ontologyUniqueIdentifierFrom.value = (linkData.ontologyUniqueIdentifierFrom ?? "").trim();
      ontologyUniqueIdentifierTo.value = (linkData.ontologyUniqueIdentifierTo ?? "").trim();
      const mountOntologyId = behaviorOntologyUniqueIdentifier.value;
      if (mountOntologyId && mountOntologyId === ontologyUniqueIdentifierFrom.value) {
        relationMountSide.value = "from";
      } else if (mountOntologyId && mountOntologyId === ontologyUniqueIdentifierTo.value) {
        relationMountSide.value = "to";
      } else {
        relationMountSide.value = "";
      }
      fromEntityPage.value = 1;
      toEntityPage.value = 1;
      selectedFromEntityRowKeys.value = [];
      selectedFromEntities.value = [];
      selectedToEntityRowKeys.value = [];
      selectedToEntities.value = [];
      await Promise.all([loadFromEntityList(), loadToEntityList()]);
    } catch (error) {
      if (requestToken !== relationContextLoadToken.value) return;
      ontologyLinkUniqIdentifier.value = "";
      ontologyNameFrom.value = "";
      ontologyNameTo.value = "";
      ontologyUniqueIdentifierFrom.value = "";
      ontologyUniqueIdentifierTo.value = "";
      relationMountSide.value = "";
      fromEntityRows.value = [];
      toEntityRows.value = [];
      relationContextError.value = error instanceof Error ? error.message : "关系信息加载失败";
    } finally {
      if (requestToken === relationContextLoadToken.value) relationContextLoading.value = false;
    }
  }

  /**
   * @description 加载应用行为测试表单：详情 INPUT 行、PROPERTY 实例选择，以及可选关系两端。
   */
  async function loadApplicationTestForm(): Promise<void> {
    const actionApi = (props.behavior?.behaviorApiName ?? "").trim();
    const ontologySpaceId = props.spaceId.trim();
    if (!actionApi) {
      clearDetailParamState();
      detailError.value = "当前行为缺少 apiName，无法加载参数";
      return;
    }
    if (!ontologySpaceId) {
      clearDetailParamState();
      detailError.value = "缺少对象空间 id，无法加载参数";
      return;
    }
    const actionKey = `${ontologySpaceId}:${actionApi}`;
    if (detailLoading.value && pendingActionKey === actionKey) return;
    cancelParameterRequests();
    pendingActionKey = actionKey;
    const requestToken = ++detailLoadToken.value;
    detailLoading.value = true;
    detailError.value = "";
    applicationInputRows.value = [];
    applicationWritePropertyOutputRows.value = [];
    applicationOntologyPickers.value = [];
    applicationStorageGroupPickers.value = [];
    applicationInputBindingRecords.value = {};
    applicationInputMode.value = "GROUP";
    applicationTestGroups.value = [createEmptyApplicationTestGroup()];
    applicationCartesianAxes.value = {};
    applicationListReadRules.value = {};
    applicationListReadRulePropertyOptions.value = {};
    applicationHasLinkMapping.value = false;
    applicationLinkSummaries.value = [];
    clearRelationTestState();
    try {
      const response = await getOntologyActionInfoInterface({ actionApi, ontologySpaceId });
      if (requestToken !== detailLoadToken.value) return;
      if (response.code !== 200 || !response.data) throw new Error(response.message || "行为详情加载失败");
      const viewState = applyActionInfoViewState(response.data, actionApi);
      applicationInputRows.value = viewState.inputRows;
      const writePropertyOutputRows = filterWritePropertyOutputRows(viewState.outputRows);
      applicationWritePropertyOutputRows.value = writePropertyOutputRows;
      const externalRows = mapExternalParamRows(viewState.inputRows);
      paramRows.value = externalRows;
      resetParamValues(externalRows);
      const pickerSeeds = collectApplicationPropertyOntologyPickers(viewState.inputRows, writePropertyOutputRows);
      applicationOntologyPickers.value = pickerSeeds.map((seed) => ({
        pickerKey: seed.pickerKey,
        paramName: seed.paramName,
        requestParamKey: seed.requestParamKey,
        ontologyUniqueIdentifier: seed.ontologyUniqueIdentifier,
        label: seed.label,
        selectionMode: seed.side === "input" ? "multiple" : "single",
        loading: false,
        error: "",
        rows: [],
        total: 0,
        page: 1,
        pageSize: 10,
        keyword: "",
        selectedRowKeys: [],
        selectedEntities: [],
      }));
      const storageGroupSeeds = collectApplicationStorageGroupPickers(viewState.inputRows, writePropertyOutputRows);
      applicationStorageGroupPickers.value = storageGroupSeeds.map((seed) => ({
        pickerKey: seed.pickerKey,
        paramName: seed.paramName,
        requestParamKey: seed.requestParamKey,
        ontologyUniqueIdentifier: seed.ontologyUniqueIdentifier,
        storageGroup: seed.storageGroup,
        label: seed.label,
        entitySlots: [],
      }));
      await Promise.all(pickerSeeds.map((seed) => loadApplicationOntologyEntityList(seed.requestParamKey, seed.side)));
      if (requestToken !== detailLoadToken.value) return;
      const linkMappings = listActionInfoLinkMappings(response.data.linkMapping);
      applicationLinkSummaries.value = linkMappings.map((item) => formatActionInfoLinkSummary(item));
      const linkId = joinActionInfoLinkIdentifiers(linkMappings).split(",")[0] ?? "";
      if (linkId) {
        await loadApplicationLinkContext(linkId);
      }
    } catch (error) {
      if (requestToken !== detailLoadToken.value) return;
      applicationInputRows.value = [];
      applicationWritePropertyOutputRows.value = [];
      applicationOntologyPickers.value = [];
      applicationStorageGroupPickers.value = [];
      applicationInputBindingRecords.value = {};
      applicationInputMode.value = "GROUP";
      applicationTestGroups.value = [createEmptyApplicationTestGroup()];
      applicationCartesianAxes.value = {};
      applicationListReadRules.value = {};
      applicationListReadRulePropertyOptions.value = {};
      applicationHasLinkMapping.value = false;
      applicationLinkSummaries.value = [];
      paramRows.value = [];
      resetParamValues([]);
      actionInfoViewState.value = null;
      resolvedActionApi.value = "";
      resolvedStorageGroup.value = "";
      resolvedOntologyUniqIdentifier.value = "";
      detailError.value = error instanceof Error ? error.message : "行为详情加载失败";
    } finally {
      if (requestToken === detailLoadToken.value) detailLoading.value = false;
    }
  }

  /**
   * @description 将表格行收窄为测试实体行类型。
   * @param row 表格行。
   * @returns 实体行。
   */
  function asEntityRow(row: unknown): BehaviorTestEntityRow {
    return row as BehaviorTestEntityRow;
  }

  /**
   * @description 切换关系 From 侧实体行选择；应用行为多选，关系实例单选。
   * @param row 实体行。
   */
  function toggleFromEntityRow(row: BehaviorTestEntityRow): void {
    const key = row.rowKey;
    if (selectedFromEntityRowKeys.value.includes(key)) {
      selectedFromEntityRowKeys.value = selectedFromEntityRowKeys.value.filter((item) => item !== key);
      selectedFromEntities.value = selectedFromEntities.value.filter((item) => item.rowKey !== key);
      return;
    }
    if (isRelationInstanceTest.value) {
      selectedFromEntityRowKeys.value = [key];
      selectedFromEntities.value = [row];
      return;
    }
    selectedFromEntityRowKeys.value = [...selectedFromEntityRowKeys.value, key];
    selectedFromEntities.value = [...selectedFromEntities.value.filter((item) => item.rowKey !== key), row];
  }

  /**
   * @description 点击 From 实体行时切换多选。
   * @param row 表格行。
   */
  function handleFromEntityRowClick(row: unknown): void {
    toggleFromEntityRow(asEntityRow(row));
  }

  /**
   * @description 切换关系 To 侧实体行选择；应用行为多选，关系实例单选。
   * @param row 实体行。
   */
  function toggleToEntityRow(row: BehaviorTestEntityRow): void {
    const key = row.rowKey;
    if (selectedToEntityRowKeys.value.includes(key)) {
      selectedToEntityRowKeys.value = selectedToEntityRowKeys.value.filter((item) => item !== key);
      selectedToEntities.value = selectedToEntities.value.filter((item) => item.rowKey !== key);
      return;
    }
    if (isRelationInstanceTest.value) {
      selectedToEntityRowKeys.value = [key];
      selectedToEntities.value = [row];
      return;
    }
    selectedToEntityRowKeys.value = [...selectedToEntityRowKeys.value, key];
    selectedToEntities.value = [...selectedToEntities.value.filter((item) => item.rowKey !== key), row];
  }

  /**
   * @description 点击 To 实体行时切换多选。
   * @param row 表格行。
   */
  function handleToEntityRowClick(row: unknown): void {
    toggleToEntityRow(asEntityRow(row));
  }

  /**
   * @description 更新外部输入参数值（OBJECT / CARTESIAN 共用）。
   * @param paramName 参数名。
   * @param value 输入值。
   */
  function updateParamValue(paramName: string, value: string): void {
    paramValues[paramName] = value;
    if (applicationInputMode.value === "GROUP") {
      const firstGroup = applicationTestGroups.value[0];
      if (firstGroup) {
        patchApplicationTestGroup(firstGroup.groupKey, {
          externalValues: {
            ...(firstGroup.externalValues ?? {}),
            [paramName]: value,
          },
        });
      }
    }
  }

  /**
   * @description 读取 GROUP 某组 EXTERNAL 草稿值。
   * @param groupKey 组键。
   * @param paramKey 参数路径键。
   * @returns 草稿文案。
   */
  function readApplicationTestGroupExternalValue(groupKey: string, paramKey: string): string {
    const group = findApplicationTestGroup(groupKey);
    if (!group) return "";
    return group.externalValues?.[paramKey.trim()] ?? "";
  }

  /**
   * @description 更新 GROUP 某组 EXTERNAL 草稿值。
   * @param groupKey 组键。
   * @param paramKey 参数路径键。
   * @param value 输入值。
   */
  function updateApplicationTestGroupExternalValue(groupKey: string, paramKey: string, value: string): void {
    const group = findApplicationTestGroup(groupKey);
    if (!group) return;
    const key = paramKey.trim();
    if (!key) return;
    patchApplicationTestGroup(groupKey, {
      externalValues: {
        ...(group.externalValues ?? {}),
        [key]: value,
      },
    });
  }

  /**
   * @description 按对象标识分页加载关系 From 侧实体列表。
   */
  async function loadFromEntityList(): Promise<void> {
    const ontologyUniqueIdentifier = ontologyUniqueIdentifierFrom.value.trim();
    if (!ontologyUniqueIdentifier) {
      fromEntityRows.value = [];
      fromEntityTotal.value = 0;
      fromEntityError.value = "关系缺少 From 对象标识，无法加载实体列表";
      return;
    }
    const requestToken = ++fromEntityLoadToken.value;
    fromEntityLoading.value = true;
    fromEntityError.value = "";
    try {
      const keyword = fromEntityKeyword.value.trim();
      const response = await getOntologyEntitiesInterface({
        ontologyUniqueIdentifier,
        pageNum: fromEntityPage.value,
        pageSize: fromEntityPageSize.value,
        ...(keyword ? { keyword } : {}),
      });
      if (requestToken !== fromEntityLoadToken.value) return;
      if (response.code !== 200 || !response.data) throw new Error(response.message || "实体列表加载失败");
      const records = Array.isArray(response.data.records) ? response.data.records : [];
      fromEntityRows.value = records.map((item, index) => mapEntityRecordToRow(item, index));
      fromEntityTotal.value = Number(response.data.total) || records.length;
      selectedFromEntities.value = selectedFromEntityRows.value;
    } catch (error) {
      if (requestToken !== fromEntityLoadToken.value) return;
      fromEntityRows.value = [];
      fromEntityTotal.value = 0;
      fromEntityError.value = error instanceof Error ? error.message : "实体列表加载失败";
    } finally {
      if (requestToken === fromEntityLoadToken.value) fromEntityLoading.value = false;
    }
  }

  /**
   * @description 按对象标识分页加载关系 To 侧实体列表。
   */
  async function loadToEntityList(): Promise<void> {
    const ontologyUniqueIdentifier = ontologyUniqueIdentifierTo.value.trim();
    if (!ontologyUniqueIdentifier) {
      toEntityRows.value = [];
      toEntityTotal.value = 0;
      toEntityError.value = "关系缺少 To 对象标识，无法加载实体列表";
      return;
    }
    const requestToken = ++toEntityLoadToken.value;
    toEntityLoading.value = true;
    toEntityError.value = "";
    try {
      const keyword = toEntityKeyword.value.trim();
      const response = await getOntologyEntitiesInterface({
        ontologyUniqueIdentifier,
        pageNum: toEntityPage.value,
        pageSize: toEntityPageSize.value,
        ...(keyword ? { keyword } : {}),
      });
      if (requestToken !== toEntityLoadToken.value) return;
      if (response.code !== 200 || !response.data) throw new Error(response.message || "实体列表加载失败");
      const records = Array.isArray(response.data.records) ? response.data.records : [];
      toEntityRows.value = records.map((item, index) => mapEntityRecordToRow(item, index));
      toEntityTotal.value = Number(response.data.total) || records.length;
      selectedToEntities.value = selectedToEntityRows.value;
    } catch (error) {
      if (requestToken !== toEntityLoadToken.value) return;
      toEntityRows.value = [];
      toEntityTotal.value = 0;
      toEntityError.value = error instanceof Error ? error.message : "实体列表加载失败";
    } finally {
      if (requestToken === toEntityLoadToken.value) toEntityLoading.value = false;
    }
  }

  /**
   * @description 切换 From 实体列表页码。
   * @param page 页码。
   */
  function changeFromEntityPage(page: number): void {
    fromEntityPage.value = page;
    void loadFromEntityList();
  }

  /**
   * @description 切换 From 实体列表每页条数。
   * @param size 每页条数。
   */
  function changeFromEntityPageSize(size: number): void {
    fromEntityPageSize.value = size;
    fromEntityPage.value = 1;
    void loadFromEntityList();
  }

  /**
   * @description 按关键字从第 1 页重新加载 From 实体列表。
   * @param keyword 搜索关键字。
   */
  function searchFromEntities(keyword: string): void {
    fromEntityKeyword.value = keyword.trim();
    fromEntityPage.value = 1;
    void loadFromEntityList();
  }

  /**
   * @description 切换 To 实体列表页码。
   * @param page 页码。
   */
  function changeToEntityPage(page: number): void {
    toEntityPage.value = page;
    void loadToEntityList();
  }

  /**
   * @description 切换 To 实体列表每页条数。
   * @param size 每页条数。
   */
  function changeToEntityPageSize(size: number): void {
    toEntityPageSize.value = size;
    toEntityPage.value = 1;
    void loadToEntityList();
  }

  /**
   * @description 按关键字从第 1 页重新加载 To 实体列表。
   * @param keyword 搜索关键字。
   */
  function searchToEntities(keyword: string): void {
    toEntityKeyword.value = keyword.trim();
    toEntityPage.value = 1;
    void loadToEntityList();
  }

  /**
   * @description 加载关系实例测试上下文：行为详情取 link id，再查关系两端并加载实体列表（不强制挂载侧匹配）。
   */
  async function loadRelationTestContext(): Promise<void> {
    const actionApi = (props.behavior?.behaviorApiName ?? "").trim();
    const ontologySpaceId = props.spaceId.trim();
    const mountOntologyId = behaviorOntologyUniqueIdentifier.value;
    if (!actionApi) {
      clearRelationTestState();
      relationContextError.value = "当前行为缺少 apiName，无法加载关系信息";
      return;
    }
    if (!ontologySpaceId) {
      clearRelationTestState();
      relationContextError.value = "缺少对象空间 id，无法加载关系信息";
      return;
    }
    const requestToken = ++relationContextLoadToken.value;
    relationContextLoading.value = true;
    relationContextError.value = "";
    try {
      const detailResponse = await getOntologyActionInfoInterface({ actionApi, ontologySpaceId });
      if (requestToken !== relationContextLoadToken.value) return;
      if (detailResponse.code !== 200 || !detailResponse.data) throw new Error(detailResponse.message || "行为详情加载失败");
      applyActionInfoViewState(detailResponse.data, actionApi);
      const linkMappings = listActionInfoLinkMappings(detailResponse.data.linkMapping);
      const linkId = (linkMappings[0]?.ontologyLinkUniqIdentifier ?? "").trim();
      if (!linkId) throw new Error("行为未配置关系唯一标识，无法测试");
      ontologyLinkUniqIdentifier.value = linkId;
      const linkResponse = await getOntologyLinkByUniqueIdentifierInterface({ uniqueIdentifier: linkId });
      if (requestToken !== relationContextLoadToken.value) return;
      if (linkResponse.code !== 200 || !linkResponse.data) throw new Error(linkResponse.message || "关系详情加载失败");
      const linkData = linkResponse.data;
      ontologyNameFrom.value = (linkData.ontologyNameFrom ?? "").trim();
      ontologyNameTo.value = (linkData.ontologyNameTo ?? "").trim();
      ontologyUniqueIdentifierFrom.value = (linkData.ontologyUniqueIdentifierFrom ?? "").trim();
      ontologyUniqueIdentifierTo.value = (linkData.ontologyUniqueIdentifierTo ?? "").trim();
      if (mountOntologyId && mountOntologyId === ontologyUniqueIdentifierFrom.value) {
        relationMountSide.value = "from";
      } else if (mountOntologyId && mountOntologyId === ontologyUniqueIdentifierTo.value) {
        relationMountSide.value = "to";
      } else {
        relationMountSide.value = "";
      }
      fromEntityPage.value = 1;
      toEntityPage.value = 1;
      selectedFromEntityRowKeys.value = [];
      selectedFromEntities.value = [];
      selectedToEntityRowKeys.value = [];
      selectedToEntities.value = [];
      await Promise.all([loadFromEntityList(), loadToEntityList()]);
    } catch (error) {
      if (requestToken !== relationContextLoadToken.value) return;
      ontologyLinkUniqIdentifier.value = "";
      ontologyNameFrom.value = "";
      ontologyNameTo.value = "";
      ontologyUniqueIdentifierFrom.value = "";
      ontologyUniqueIdentifierTo.value = "";
      relationMountSide.value = "";
      fromEntityRows.value = [];
      toEntityRows.value = [];
      relationContextError.value = error instanceof Error ? error.message : "关系信息加载失败";
    } finally {
      if (requestToken === relationContextLoadToken.value) relationContextLoading.value = false;
    }
  }

  /**
   * @description 按属性类型组装共用外部输入 params（OBJECT / CARTESIAN）；失败时返回错误文案。
   * @param options.skipParamValidation 为 true 时跳过无法转换的外部参数。
   * @returns 成功时返回 params；失败时返回 error。
   */
  function buildExternalParamsPayload(options?: { skipParamValidation?: boolean }): { params: Record<string, unknown> } | { error: string } {
    const skipParamValidation = options?.skipParamValidation === true;
    const payload: Record<string, unknown> = {};
    for (const row of paramRows.value) {
      const rawValue = paramValues[row.paramName] ?? "";
      const coerced = coerceBehaviorTestParamValue(rawValue, row.propertyType, row.propertyDisplayName || row.paramName);
      if (!coerced.ok) {
        if (skipParamValidation) continue;
        return { error: coerced.error };
      }
      payload[row.paramName] = coerced.value;
    }
    return { params: payload };
  }

  /**
   * @description 按组组装 GROUP 外部输入 params 数组；失败时返回带组序号的错误。
   * @param options.skipParamValidation 为 true 时跳过无法转换的外部参数。
   * @returns 成功时返回与组序对齐的 params 数组；失败时返回 error。
   */
  function buildGroupExternalParamsPayload(options?: { skipParamValidation?: boolean }): { params: Array<Record<string, unknown>> } | { error: string } {
    const skipParamValidation = options?.skipParamValidation === true;
    const result: Array<Record<string, unknown>> = [];
    for (let index = 0; index < applicationTestGroups.value.length; index += 1) {
      const group = applicationTestGroups.value[index];
      if (!group) continue;
      const payload: Record<string, unknown> = {};
      for (const row of paramRows.value) {
        const rawValue = group.externalValues?.[row.paramName] ?? "";
        const coerced = coerceBehaviorTestParamValue(rawValue, row.propertyType, row.propertyDisplayName || row.paramName);
        if (!coerced.ok) {
          if (skipParamValidation) continue;
          return { error: `第 ${index + 1} 组：${coerced.error}` };
        }
        payload[row.paramName] = coerced.value;
      }
      result.push(payload);
    }
    return { params: result };
  }

  /**
   * @description 校验参数配置并组装请求，不执行行为。
   * @param options.skipParamValidation 为 true 时跳过入参/出参完整性校验（行为测试执行用）。
   * @param options.allowMissingDataPrimaryKeys 为 true 时仅允许非 main 绑定省略数据行主键。
   * @returns 参数请求或校验错误。
   */
  function buildParameterRequest(options?: { skipParamValidation?: boolean; allowMissingDataPrimaryKeys?: boolean }): BuildApplicationTestRequestParamsResult {
    const skipParamValidation = options?.skipParamValidation === true;
    const allowMissingDataPrimaryKeys = skipParamValidation || options?.allowMissingDataPrimaryKeys === true;
    if (detailLoading.value || detailError.value || !resolvedActionApi.value) return { ok: false, error: detailError.value || "请等待行为参数加载完成" };
    const isObjectMode = applicationInputMode.value === "OBJECT";
    if (!skipParamValidation) {
      if (applicationHasLinkMapping.value && (relationContextLoading.value || relationContextError.value))
        return { ok: false, error: relationContextError.value || "请等待关系信息加载完成" };
      if (applicationHasLinkMapping.value && (fromEntityLoading.value || toEntityLoading.value || fromEntityError.value || toEntityError.value))
        return { ok: false, error: fromEntityError.value || toEntityError.value || "请等待关系实例加载完成" };
      if (
        !isObjectMode &&
        (applicationOntologyPickers.value.some((item) => item.loading || item.error) ||
          applicationStorageGroupPickers.value.some((item) => item.entitySlots.some((slot) => slot.loading || slot.error)))
      )
        return { ok: false, error: "请等待实例和数据行加载完成，加载失败时请重试" };
    }
    const propertyInputRows = applicationInputRows.value.filter((row) => normalizeApplicationSourceType(row.sourceType) === "PROPERTY");

    if (isObjectMode) {
      const external = buildExternalParamsPayload({ skipParamValidation });
      if ("error" in external) return { ok: false, error: external.error };
      const hasLinkEndpoints = selectedFromEntityRows.value.length > 0 || selectedToEntityRows.value.length > 0;
      if (applicationHasLinkMapping.value && !hasLinkEndpoints && !skipParamValidation) {
        return { ok: false, error: "请至少选择关系 From 或 To 一端实例" };
      }
      return buildApplicationTestRequestParams({
        ontologySpaceId: props.spaceId.trim(),
        actionApi: resolvedActionApi.value.trim(),
        inputMode: "OBJECT",
        params: external.params,
        inputParamSelections: [],
        outputParamSelections: [],
        linkEntitySelection:
          applicationHasLinkMapping.value && hasLinkEndpoints
            ? {
                ontologyUniqueIdentifierFrom: ontologyUniqueIdentifierFrom.value,
                ontologyUniqueIdentifierTo: ontologyUniqueIdentifierTo.value,
                primaryKeysFrom: selectedFromEntityRows.value.map((item) => item.savedPrimaryKey ?? item.primaryKey),
                primaryKeysTo: selectedToEntityRows.value.map((item) => item.savedPrimaryKey ?? item.primaryKey),
                mountSide: relationMountSide.value,
              }
            : null,
        listReadRules: collectApplicationListReadRulesForRequest(),
      });
    }

    const outputSelections = collectApplicationParamBindingSelections(applicationWritePropertyOutputRows.value, "出参", {
      skipParamValidation,
      allowMissingDataPrimaryKeys,
    });
    if (!outputSelections.ok) return outputSelections;

    if (applicationInputMode.value === "GROUP") {
      if (applicationTestGroups.value.length === 0) return { ok: false, error: "请至少保留一组测试参数" };
      const groupExternal = buildGroupExternalParamsPayload({ skipParamValidation });
      if ("error" in groupExternal) return { ok: false, error: groupExternal.error };
      const firstGroup = applicationTestGroups.value[0];
      if (firstGroup) {
        const groupHasBindings = Object.values(firstGroup.inputBindingRecords).some((records) => records.length > 0);
        const legacyHasBindings = Object.values(applicationInputBindingRecords.value).some((records) => records.length > 0);
        if (!groupHasBindings && legacyHasBindings) {
          patchApplicationTestGroup(firstGroup.groupKey, { inputBindingRecords: { ...applicationInputBindingRecords.value } });
        }
      }
      const groupInputs = [];
      for (let index = 0; index < applicationTestGroups.value.length; index += 1) {
        const group = applicationTestGroups.value[index];
        if (!group) continue;
        const inputSelections = collectApplicationParamBindingSelections(propertyInputRows, "入参", {
          skipParamValidation,
          allowMissingDataPrimaryKeys,
          bindingRecordsOverride: group.inputBindingRecords,
          groupKey: group.groupKey,
        });
        if (!inputSelections.ok) return { ok: false, error: `第 ${index + 1} 组：${inputSelections.error}` };
        let linkFromPrimaryKey = resolveEntityPrimaryKeyByRowKey(fromEntityRows.value, group.selectedFromRowKey);
        let linkToPrimaryKey = resolveEntityPrimaryKeyByRowKey(toEntityRows.value, group.selectedToRowKey);
        if (applicationHasLinkMapping.value) {
          if (linkFromPrimaryKey === null && selectedFromEntityRows.value[index]) {
            const row = selectedFromEntityRows.value[index];
            linkFromPrimaryKey = row?.savedPrimaryKey ?? row?.primaryKey ?? null;
          }
          if (linkToPrimaryKey === null && selectedToEntityRows.value[index]) {
            const row = selectedToEntityRows.value[index];
            linkToPrimaryKey = row?.savedPrimaryKey ?? row?.primaryKey ?? null;
          }
          if (!skipParamValidation && linkFromPrimaryKey === null && linkToPrimaryKey === null) {
            return { ok: false, error: `请至少选择第 ${index + 1} 组关系 From 或 To 一端实例` };
          }
        }
        groupInputs.push({
          inputParamSelections: inputSelections.selections,
          linkFromPrimaryKey: applicationHasLinkMapping.value ? linkFromPrimaryKey : null,
          linkToPrimaryKey: applicationHasLinkMapping.value ? linkToPrimaryKey : null,
        });
      }
      return buildApplicationTestRequestParams({
        ontologySpaceId: props.spaceId.trim(),
        actionApi: resolvedActionApi.value.trim(),
        inputMode: "GROUP",
        params: paramRows.value.length > 0 ? groupExternal.params : {},
        inputParamSelections: [],
        groupInputs,
        oneDimensionalParamKeys: collectApplicationOneDimensionalParamKeys(),
        outputParamSelections: outputSelections.selections,
        allowMissingDataPrimaryKeys,
        linkEntitySelection: null,
        listReadRules: collectApplicationListReadRulesForRequest(),
      });
    }

    if (applicationInputMode.value === "CARTESIAN") {
      ensureApplicationCartesianAxesInitialized();
      const axisNames = listApplicationCartesianAxisNames();
      if (axisNames.length === 0 && propertyInputRows.length > 0 && !skipParamValidation) {
        return { ok: false, error: "请至少配置一个 CARTESIAN 入参轴" };
      }
      const cartesianAxes = [];
      for (const axisParamName of axisNames) {
        const candidates = listCartesianAxisCandidates(axisParamName);
        if (candidates.length === 0) {
          if (skipParamValidation) continue;
          return { ok: false, error: `请至少为入参轴「${axisParamName}」保留一个候选` };
        }
        const axisRows = propertyInputRows.filter((row) => isApplicationRowOnCartesianAxis(row, axisParamName));
        const candidateSelections = [];
        for (let index = 0; index < candidates.length; index += 1) {
          const candidate = candidates[index];
          if (!candidate) continue;
          const inputSelections = collectApplicationParamBindingSelections(axisRows, "入参", {
            skipParamValidation,
            allowMissingDataPrimaryKeys,
            bindingRecordsOverride: candidate.inputBindingRecords,
          });
          if (!inputSelections.ok) {
            return { ok: false, error: `入参轴「${axisParamName}」第 ${index + 1} 个候选：${inputSelections.error}` };
          }
          candidateSelections.push(inputSelections.selections);
        }
        cartesianAxes.push({ axisParamName, candidates: candidateSelections });
      }
      const hasLinkEndpoints = selectedFromEntityRows.value.length > 0 || selectedToEntityRows.value.length > 0;
      if (applicationHasLinkMapping.value && !hasLinkEndpoints && !skipParamValidation) {
        return { ok: false, error: "请至少选择关系 From 或 To 一端实例" };
      }
      const cartesianExternal = buildExternalParamsPayload({ skipParamValidation });
      if ("error" in cartesianExternal) return { ok: false, error: cartesianExternal.error };
      return buildApplicationTestRequestParams({
        ontologySpaceId: props.spaceId.trim(),
        actionApi: resolvedActionApi.value.trim(),
        inputMode: "CARTESIAN",
        params: cartesianExternal.params,
        inputParamSelections: [],
        cartesianAxes,
        outputParamSelections: outputSelections.selections,
        allowMissingDataPrimaryKeys,
        linkEntitySelection:
          applicationHasLinkMapping.value && hasLinkEndpoints
            ? {
                ontologyUniqueIdentifierFrom: ontologyUniqueIdentifierFrom.value,
                ontologyUniqueIdentifierTo: ontologyUniqueIdentifierTo.value,
                primaryKeysFrom: selectedFromEntityRows.value.map((item) => item.savedPrimaryKey ?? item.primaryKey),
                primaryKeysTo: selectedToEntityRows.value.map((item) => item.savedPrimaryKey ?? item.primaryKey),
                mountSide: relationMountSide.value,
              }
            : null,
        listReadRules: collectApplicationListReadRulesForRequest(),
      });
    }

    const sharedExternal = buildExternalParamsPayload({ skipParamValidation });
    if ("error" in sharedExternal) return { ok: false, error: sharedExternal.error };
    const inputSelections = collectApplicationParamBindingSelections(propertyInputRows, "入参", {
      skipParamValidation,
      allowMissingDataPrimaryKeys,
    });
    if (!inputSelections.ok) return inputSelections;
    const hasLinkEndpoints = selectedFromEntityRows.value.length > 0 || selectedToEntityRows.value.length > 0;
    if (applicationHasLinkMapping.value && !hasLinkEndpoints) {
      if (!skipParamValidation) return { ok: false, error: "请至少选择关系 From 或 To 一端实例" };
    }
    return buildApplicationTestRequestParams({
      ontologySpaceId: props.spaceId.trim(),
      actionApi: resolvedActionApi.value.trim(),
      inputMode: applicationInputMode.value,
      params: sharedExternal.params,
      inputParamSelections: inputSelections.selections,
      outputParamSelections: outputSelections.selections,
      allowMissingDataPrimaryKeys,
      linkEntitySelection:
        applicationHasLinkMapping.value && hasLinkEndpoints
          ? {
              ontologyUniqueIdentifierFrom: ontologyUniqueIdentifierFrom.value,
              ontologyUniqueIdentifierTo: ontologyUniqueIdentifierTo.value,
              primaryKeysFrom: selectedFromEntityRows.value.map((item) => item.savedPrimaryKey ?? item.primaryKey),
              primaryKeysTo: selectedToEntityRows.value.map((item) => item.savedPrimaryKey ?? item.primaryKey),
              mountSide: relationMountSide.value,
            }
          : null,
      listReadRules: collectApplicationListReadRulesForRequest(),
    });
  }

  const configurationError = ref("");
  /** @description 展示参数选择校验提示。 @param message 校验提示。 */
  function reportParameterError(message: string): void {
    configurationError.value = message;
  }
  /** @description 使所有参数请求失效，关闭或销毁后不再写入状态。 */
  function cancelParameterRequests(): void {
    detailLoadToken.value += 1;
    relationContextLoadToken.value += 1;
    fromEntityLoadToken.value += 1;
    toEntityLoadToken.value += 1;
    detailLoading.value = false;
    relationContextLoading.value = false;
    fromEntityLoading.value = false;
    toEntityLoading.value = false;
    for (const picker of applicationOntologyPickers.value) picker.loading = false;
    for (const picker of applicationStorageGroupPickers.value) {
      for (const slot of picker.entitySlots) slot.loading = false;
    }
    for (const key of Object.keys(applicationOntologyLoadTokens)) applicationOntologyLoadTokens[key] = (applicationOntologyLoadTokens[key] ?? 0) + 1;
    for (const key of Object.keys(applicationStorageGroupLoadTokens))
      applicationStorageGroupLoadTokens[key] = (applicationStorageGroupLoadTokens[key] ?? 0) + 1;
  }
  onScopeDispose(cancelParameterRequests);
  /**
   * @description 校验并复制配置快照，不触发测试。
   * @param options.allowMissingDataPrimaryKeys 为 true 时仅允许非 main 绑定省略数据行主键。
   * @returns 配置快照或校验错误。
   */
  function createParameterSnapshot(options?: {
    allowMissingDataPrimaryKeys?: boolean;
  }): { ok: true; snapshot: BehaviorParameterSnapshot } | { ok: false; error: string } {
    const built = buildParameterRequest(options);
    if (!built.ok) return built;
    return {
      ok: true,
      snapshot: cloneBehaviorParameterSnapshot({
        actionApi: resolvedActionApi.value,
        spaceId: props.spaceId.trim(),
        request: built.request,
        values: paramValues,
        inputBindings: applicationInputBindingRecords.value,
        inputMode: applicationInputMode.value,
        testGroups: applicationTestGroups.value,
        cartesianAxes: applicationCartesianAxes.value,
        listReadRules: applicationListReadRules.value,
        ontologyPickers: applicationOntologyPickers.value,
        storagePickers: applicationStorageGroupPickers.value,
        fromEntities: selectedFromEntityRows.value,
        toEntities: selectedToEntityRows.value,
      }),
    };
  }
  /** @description 恢复相同行为与空间的参数配置，拒绝错配快照。 @param snapshot 已保存配置。 @returns 是否成功恢复。 */
  function restoreParameterSnapshot(snapshot: BehaviorParameterSnapshot): boolean {
    if (snapshot.actionApi !== resolvedActionApi.value || snapshot.spaceId !== props.spaceId.trim() || detailError.value || detailLoading.value) return false;
    cancelParameterRequests();
    const copy = cloneBehaviorParameterSnapshot(snapshot);
    for (const key of Object.keys(paramValues)) delete paramValues[key];
    Object.assign(paramValues, copy.values);
    applicationInputMode.value = copy.inputMode ?? "GROUP";
    if (copy.testGroups && copy.testGroups.length > 0) {
      applicationTestGroups.value = copy.testGroups.map((group, index) => {
        const seeded =
          !group.externalValues || Object.keys(group.externalValues).length === 0 ? (index === 0 ? { ...copy.values } : {}) : { ...group.externalValues };
        const externalValues: Record<string, string> = {};
        for (const row of paramRows.value) {
          const key = row.paramName.trim();
          if (!key) continue;
          externalValues[key] = seeded[key] ?? "";
        }
        for (const [key, value] of Object.entries(seeded)) {
          if (!(key in externalValues)) externalValues[key] = value;
        }
        return {
          ...group,
          externalValues,
        };
      });
      syncApplicationInputBindingRecordsFromFirstGroup();
    } else {
      applicationTestGroups.value = [
        {
          ...createEmptyApplicationTestGroup(),
          inputBindingRecords: copy.inputBindings,
          externalValues: { ...copy.values },
          selectedFromRowKey: copy.fromEntities[0]?.rowKey ?? "",
          selectedToRowKey: copy.toEntities[0]?.rowKey ?? "",
        },
      ];
      applicationInputBindingRecords.value = copy.inputBindings;
    }
    applicationCartesianAxes.value = copy.cartesianAxes ? { ...copy.cartesianAxes } : {};
    if (applicationInputMode.value === "CARTESIAN") ensureApplicationCartesianAxesInitialized();
    applicationListReadRules.value = copy.listReadRules ? { ...copy.listReadRules } : {};
    applicationOntologyPickers.value = copy.ontologyPickers.map((picker) => ({
      ...picker,
      requestParamKey: (picker.requestParamKey ?? "").trim() || picker.paramName,
    }));
    applicationStorageGroupPickers.value = copy.storagePickers.map((picker) => ({
      ...picker,
      requestParamKey: (picker.requestParamKey ?? "").trim() || picker.paramName,
    }));
    selectedFromEntities.value = copy.fromEntities;
    selectedFromEntityRowKeys.value = copy.fromEntities.map((row) => row.rowKey);
    selectedToEntities.value = copy.toEntities;
    selectedToEntityRowKeys.value = copy.toEntities.map((row) => row.rowKey);
    return true;
  }

  /** @description 将当前实例预选到匹配对象的应用参数及关系挂载侧，不覆盖无关对象。 @param row 当前实例及原始主键快照。 */
  function applyInitialEntitySelection(row: BehaviorTestEntityRow): void {
    const objectId = row.raw.ontologyUniqueIdentifier?.trim();
    if (!objectId) return;
    for (const picker of [...applicationOntologyPickers.value]) {
      if (picker.ontologyUniqueIdentifier !== objectId) continue;
      patchApplicationOntologyPicker(picker.pickerKey, {
        rows: mergeBehaviorTestEntityRows(picker.rows, row),
        selectedEntities: [row],
        selectedRowKeys: [row.rowKey],
      });
      if (picker.selectionMode === "multiple") {
        const bindingKey = picker.requestParamKey || picker.paramName;
        const input =
          applicationInputRows.value.find((item) => resolveApplicationRequestParamKey(item) === bindingKey) ??
          applicationInputRows.value.find((item) => item.paramName === picker.paramName);
        const group = normalizeStorageGroup(input?.storageGroup ?? "");
        const existing = listApplicationInputBindingRecords(bindingKey);
        const alreadyBound = existing.some((item) => JSON.stringify(item.entityPrimaryKey) === JSON.stringify(row.savedPrimaryKey ?? row.primaryKey));
        if (!group || isMainStorageGroup(group)) {
          if (!alreadyBound) addApplicationInputBindingRecords(bindingKey);
        } else {
          syncApplicationStorageGroupSlotsForParam(bindingKey);
        }
      }
    }
    if (relationMountSide.value === "from" && ontologyUniqueIdentifierFrom.value === objectId) {
      fromEntityRows.value = mergeBehaviorTestEntityRows(fromEntityRows.value, row);
      selectedFromEntities.value = [row];
      selectedFromEntityRowKeys.value = [row.rowKey];
      const firstGroup = applicationTestGroups.value[0];
      if (firstGroup && applicationInputMode.value === "GROUP") {
        patchApplicationTestGroup(firstGroup.groupKey, { selectedFromRowKey: row.rowKey });
      }
    }
    if (relationMountSide.value === "to" && ontologyUniqueIdentifierTo.value === objectId) {
      toEntityRows.value = mergeBehaviorTestEntityRows(toEntityRows.value, row);
      selectedToEntities.value = [row];
      selectedToEntityRowKeys.value = [row.rowKey];
      const firstGroup = applicationTestGroups.value[0];
      if (firstGroup && applicationInputMode.value === "GROUP") {
        patchApplicationTestGroup(firstGroup.groupKey, { selectedToRowKey: row.rowKey });
      }
    }
  }

  return {
    applyInitialEntitySelection,
    applyActionInfoViewState,
    loadApplicationTestForm,
    loadRelationTestContext,
    buildParameterRequest,
    updateParamValue,
    readApplicationTestGroupExternalValue,
    updateApplicationTestGroupExternalValue,
    isApplicationTest,
    detailLoading,
    detailError,
    actionInfoViewState,
    applicationInputRows,
    applicationInputParamTree,
    applicationOutputParamTree,
    applicationOutputGroupIndexes,
    applicationLinkSummaries,
    findApplicationParamLeafRow,
    asApplicationInputRow,
    normalizeApplicationSourceType,
    paramValues,
    findApplicationOntologyPicker,
    updateApplicationOntologyEntitySelection,
    listApplicationOntologySelectOptions,
    formatApplicationEntityOptionLabel,
    changeApplicationOntologyEntityPage,
    searchApplicationOntologyEntities,
    findApplicationStorageGroupPickerForRow,
    updateApplicationStorageGroupRowSelection,
    listApplicationStorageGroupSlotOptions,
    formatApplicationStorageGroupOptionLabel,
    changeApplicationStorageGroupRowPage,
    addApplicationInputBindingRecords,
    shouldAllowApplicationInputMultiBinding,
    syncApplicationInputSingleBindingFromDraft,
    syncApplicationInputBindingsFromEntityAndDataRows,
    readApplicationInputSingleBindingEntityRowKey,
    formatApplicationInputBindingRecordsHint,
    listApplicationInputBindingRecords,
    formatApplicationInputBindingRecordLabel,
    removeApplicationInputBindingRecord,
    applicationInputMode,
    applicationTestGroups,
    addApplicationTestGroup,
    removeApplicationTestGroup,
    updateApplicationInputMode,
    updateApplicationTestGroupFromSelection,
    updateApplicationTestGroupToSelection,
    updateApplicationCartesianFromSelection,
    updateApplicationCartesianToSelection,
    findApplicationTestGroup,
    applicationCartesianAxes,
    addCartesianAxisCandidate,
    removeCartesianAxisCandidate,
    listCartesianAxisCandidates,
    ensureApplicationCartesianAxesInitialized,
    listApplicationCartesianAxisNames,
    applicationListReadRules,
    needsApplicationDataRowSelection,
    shouldShowApplicationListReadRuleForm,
    prepareApplicationListReadRuleEntityBinding,
    findApplicationListReadRuleDraft,
    updateApplicationListReadRuleDraft,
    listApplicationListReadRulePropertyOptions,
    ensureApplicationListReadRulePropertyOptions,
    resolveApplicationRequestParamKey,
    buildApplicationSharedPropertyFormGroupKey,
    listApplicationSharedPropertyFormSiblingRows,
    isApplicationSharedPropertyFormLeader,
    formatApplicationSharedPropertyFormHint,
    formatApplicationSharedPropertyFollowerHint,
    syncApplicationSharedPropertyFormState,
    syncApplicationSharedPropertyFormListReadRules,
    resolveApplicationOutputPickerLookupKey,
    buildApplicationSharedWritePropertyFormGroupKey,
    listApplicationSharedWritePropertyFormSiblingRows,
    isApplicationSharedWritePropertyFormLeader,
    formatApplicationSharedWritePropertyFormHint,
    formatApplicationSharedWritePropertyFollowerHint,
    syncApplicationSharedWritePropertyFormState,
    applicationWritePropertyOutputRows,
    showRelationLinkForm,
    relationContextLoading,
    relationContextError,
    ontologyNameFrom,
    ontologyNameTo,
    fromEntityLoading,
    fromEntityError,
    fromEntityRows,
    handleFromEntityRowClick,
    selectedFromEntityRowKeys,
    asEntityRow,
    toggleFromEntityRow,
    fromEntityTotal,
    fromEntityPage,
    fromEntityPageSize,
    changeFromEntityPage,
    changeFromEntityPageSize,
    searchFromEntities,
    toEntityLoading,
    toEntityError,
    toEntityRows,
    handleToEntityRowClick,
    selectedToEntityRowKeys,
    toggleToEntityRow,
    toEntityTotal,
    toEntityPage,
    toEntityPageSize,
    changeToEntityPage,
    changeToEntityPageSize,
    searchToEntities,
    clearDetailParamState,
    detailLoadToken,
    applicationOntologyPickers,
    applicationStorageGroupPickers,
    applicationInputBindingRecords,
    applicationHasLinkMapping,
    clearRelationTestState,
    resolvedActionApi,
    resolvedStorageGroup,
    resolvedOntologyUniqIdentifier,
    filterWritePropertyOutputRows,
    mapExternalParamRows,
    paramRows,
    resetParamValues,
    loadApplicationOntologyEntityList,
    loadApplicationLinkContext,
    behaviorOntologyUniqueIdentifier,
    relationContextLoadToken,
    ontologyLinkUniqIdentifier,
    ontologyUniqueIdentifierFrom,
    ontologyUniqueIdentifierTo,
    relationMountSide,
    selectedFromEntities,
    selectedToEntities,
    loadFromEntityList,
    loadToEntityList,
    collectApplicationParamBindingSelections,
    selectedFromEntityRows,
    selectedToEntityRows,
    buildExternalParamsPayload,
    patchApplicationOntologyPicker,
    clearApplicationStorageGroupSelectionsForParam,
    syncApplicationStorageGroupSlotsForParam,
    findApplicationStorageGroupPicker,
    findApplicationStorageGroupEntitySlot,
    patchApplicationStorageGroupEntitySlot,
    loadApplicationStorageGroupDataRows,
    buildApplicationInputBindingRecordKey,
    clearApplicationInputParamDraft,
    formatPrimaryKeyLabel,
    isRelationInstanceTest,
    clearApplicationTestFormState,
    applicationOntologyLoadTokens,
    mapEntityRecordToRow,
    fromEntityLoadToken,
    toEntityLoadToken,
    patchApplicationStorageGroupPicker,
    applicationStorageGroupLoadTokens,
    readEntityPrimaryKey,
    readEntityDisplayName,
    readEntityOntologyName,
    buildEntityPropertySummary,
    formatApplicationInputSourceTypeLabel,
    formatApplicationOutputModeLabel,
    configurationError,
    cancelParameterRequests,
    createParameterSnapshot,
    restoreParameterSnapshot,
  };
}
