import type { TestOntologyActionEntityBinding, TestOntologyActionInputMode, TestOntologyActionListReadRule, TestOntologyActionParams } from "@/types";
import { isMainStorageGroup, normalizeStorageGroup } from "./resolveAttributeValueSelection.ts";

/** 应用行为测试单个参数绑定选择快照。 */
export interface ApplicationTestParamBindingSelection {
  /** mappingIns.parameterName。 */
  paramName: string;
  /** 提交键；缺省回退 paramName。 */
  requestParamKey?: string;
  ontologyUniqueIdentifier: string;
  entityPrimaryKey: string | number | boolean | Record<string, unknown>;
  /** mappingIns.storageGroup；main 或空不传 dataPrimaryKeys。 */
  storageGroup: string;
  /** 非 main 时默认必填；测试允许缺省时省略的数据行主键。 */
  dataPrimaryKey?: string | number | boolean | Record<string, unknown> | null;
  /** 出参分组序号。缺省为第 0 组。 */
  groupIndex?: number;
}

/** 应用行为测试关系两端快照（多选）。 */
export interface ApplicationTestLinkEntitySelection {
  ontologyUniqueIdentifierFrom: string;
  ontologyUniqueIdentifierTo: string;
  primaryKeysFrom: Array<string | number | boolean | Record<string, unknown>>;
  primaryKeysTo: Array<string | number | boolean | Record<string, unknown>>;
  /** 挂载侧：from / to；未知时约定 From 为本端、To 为对端。 */
  mountSide: "from" | "to" | "";
}

/** GROUP 模式下单组入参与关系快照。 */
export interface ApplicationTestGroupInputSnapshot {
  /** 本组 PROPERTY 入参绑定。 */
  inputParamSelections: ApplicationTestParamBindingSelection[];
  /** 本组关系 From 主键；无关系时 null。 */
  linkFromPrimaryKey?: string | number | boolean | Record<string, unknown> | null;
  /** 本组关系 To 主键；无关系时 null。 */
  linkToPrimaryKey?: string | number | boolean | Record<string, unknown> | null;
}

/** CARTESIAN 模式下单个入参轴（顶层 List 或标量 PROPERTY）的候选快照。 */
export interface ApplicationTestCartesianAxisSnapshot {
  /** 顶层参数名（轴标识）。 */
  axisParamName: string;
  /** 各候选的 PROPERTY 绑定列表（候选内可多元素）。 */
  candidates: ApplicationTestParamBindingSelection[][];
}

/** 组装应用行为测试请求的入参。 */
export interface BuildApplicationTestRequestParamsInput {
  ontologySpaceId: string;
  actionApi: string;
  /** 入参模式；缺省按旧扁平格式。 */
  inputMode?: TestOntologyActionInputMode;
  /**
   * EXTERNAL 入参已转换取值。
   * GROUP 传与组序对齐的对象数组；OBJECT / CARTESIAN 传对象。
   */
  params: Record<string, unknown> | Array<Record<string, unknown>>;
  /** INPUT PROPERTY 参数绑定（同名可多条）；非 GROUP / CARTESIAN 使用。 */
  inputParamSelections: ApplicationTestParamBindingSelection[];
  /** GROUP：按组拆分的入参与关系；有值且 inputMode=GROUP 时优先。 */
  groupInputs?: ApplicationTestGroupInputSnapshot[];
  /**
   * GROUP：一级非 List 参数键；这些键输出与组序对齐的一维绑定数组。
   * 未列出的键保持二维（每组一个内层数组）。
   */
  oneDimensionalParamKeys?: string[];
  /** CARTESIAN：按顶层参数轴拆分的候选；有值且 inputMode=CARTESIAN 时优先。 */
  cartesianAxes?: ApplicationTestCartesianAxisSnapshot[];
  /** OUTPUT WRITE_PROPERTY 参数绑定。按 groupIndex 拆成 outputParams 数组。 */
  outputParamSelections: ApplicationTestParamBindingSelection[];
  /**
   * 关系两端：
   * - GROUP 整组对齐时用 groupInputs 内主键；
   * - CARTESIAN / 旧扁平用本字段（From、To 可各自多选）。
   */
  linkEntitySelection: ApplicationTestLinkEntitySelection | null;
  /** 是否允许非 main 绑定省略数据行主键；默认 false。 */
  allowMissingDataPrimaryKeys?: boolean;
  /**
   * 子表读取规则：完整参数路径 → 规则。
   * OBJECT / GROUP / CARTESIAN 均可；调用方负责按「未选手表行」过滤。
   */
  listReadRules?: Record<string, TestOntologyActionListReadRule>;
}

/** 组装成功。 */
export interface BuildApplicationTestRequestParamsSuccess {
  ok: true;
  request: TestOntologyActionParams;
}

/** 组装失败。 */
export interface BuildApplicationTestRequestParamsFailure {
  ok: false;
  error: string;
}

export type BuildApplicationTestRequestParamsResult = BuildApplicationTestRequestParamsSuccess | BuildApplicationTestRequestParamsFailure;

/**
 * @description 判断主键是否可用于提交。
 * @param value 主键。
 * @returns 可用时为 true。
 */
function hasUsablePrimaryKey(value: unknown): boolean {
  return value !== null && value !== undefined && value !== "";
}

/**
 * @description 读取提交用参数键。
 * @param selection 选择快照。
 * @returns 参数键。
 */
function readRequestParamKey(selection: ApplicationTestParamBindingSelection): string {
  return (selection.requestParamKey ?? selection.paramName).trim();
}

/**
 * @description 将单条选择快照转为实体绑定对象。
 * @param selection 选择快照。
 * @param sideLabel 错误文案侧别名。
 * @param allowMissingDataPrimaryKeys 是否允许非 main 绑定省略数据行主键。
 * @returns 绑定对象或错误。
 */
function mapSelectionToEntityBinding(
  selection: ApplicationTestParamBindingSelection,
  sideLabel: string,
  allowMissingDataPrimaryKeys: boolean,
): { ok: true; binding: TestOntologyActionEntityBinding } | { ok: false; error: string } {
  const paramName = readRequestParamKey(selection) || selection.paramName.trim();
  if (!paramName) return { ok: false, error: `${sideLabel}缺少参数名，无法测试` };
  if (!hasUsablePrimaryKey(selection.entityPrimaryKey)) {
    return { ok: false, error: `请先选择${sideLabel}参数「${paramName}」的实例` };
  }
  const storageGroup = normalizeStorageGroup(selection.storageGroup);
  const next: TestOntologyActionEntityBinding = { entityPrimaryKey: selection.entityPrimaryKey };
  if (!isMainStorageGroup(storageGroup) && storageGroup) {
    if (!hasUsablePrimaryKey(selection.dataPrimaryKey)) {
      if (!allowMissingDataPrimaryKeys) {
        return { ok: false, error: `请先选择${sideLabel}参数「${paramName}」存储分组「${storageGroup}」的数据行` };
      }
    } else {
      next.dataPrimaryKeys = {
        [storageGroup]: selection.dataPrimaryKey as string | number | boolean | Record<string, unknown>,
      };
    }
  }
  return { ok: true, binding: next };
}

/**
 * @description 将入参选择列表组装为 paramName → 绑定数组。
 * @param selections 选择快照（同名可多条）。
 * @param allowMissingDataPrimaryKeys 是否允许非 main 绑定省略数据行主键。
 * @returns 成功时返回 map；失败时返回 error。
 */
function buildInputParamBindings(
  selections: ApplicationTestParamBindingSelection[],
  allowMissingDataPrimaryKeys: boolean,
): { ok: true; bindings: Record<string, TestOntologyActionEntityBinding[]> } | { ok: false; error: string } {
  const bindings: Record<string, TestOntologyActionEntityBinding[]> = {};
  for (const selection of selections) {
    const mapped = mapSelectionToEntityBinding(selection, "入参", allowMissingDataPrimaryKeys);
    if (!mapped.ok) return mapped;
    const paramName = readRequestParamKey(selection);
    const list = bindings[paramName] ?? [];
    list.push(mapped.binding);
    bindings[paramName] = list;
  }
  return { ok: true, bindings };
}

/**
 * @description 将 GROUP 多组入参组装为 paramKey → 绑定数组。
 * 默认二维（每组一个内层数组）；`oneDimensionalParamKeys` 中的键压成与组序对齐的一维数组（每组至多取首条）。
 * @param groupInputs 各组快照。
 * @param allowMissingDataPrimaryKeys 是否允许省略数据行主键。
 * @param oneDimensionalParamKeys 输出一维数组的参数键。
 * @returns 成功时返回 map；失败时返回 error。
 */
function buildGroupInputParamBindings(
  groupInputs: ApplicationTestGroupInputSnapshot[],
  allowMissingDataPrimaryKeys: boolean,
  oneDimensionalParamKeys?: ReadonlyArray<string>,
):
  | {
      ok: true;
      bindings: Record<string, TestOntologyActionEntityBinding[] | TestOntologyActionEntityBinding[][]>;
    }
  | { ok: false; error: string } {
  const keySet = new Set<string>();
  for (const group of groupInputs) {
    for (const selection of group.inputParamSelections) {
      const key = readRequestParamKey(selection);
      if (key) keySet.add(key);
    }
  }
  const oneDimensionalKeySet = new Set((oneDimensionalParamKeys ?? []).map((item) => item.trim()).filter(Boolean));
  const perGroupBindings: Array<Record<string, TestOntologyActionEntityBinding[]>> = [];
  for (const group of groupInputs) {
    const groupBuilt = buildInputParamBindings(group.inputParamSelections, allowMissingDataPrimaryKeys);
    if (!groupBuilt.ok) return groupBuilt;
    perGroupBindings.push(groupBuilt.bindings);
  }
  const bindings: Record<string, TestOntologyActionEntityBinding[] | TestOntologyActionEntityBinding[][]> = {};
  for (const key of keySet) {
    if (oneDimensionalKeySet.has(key)) {
      const flat: TestOntologyActionEntityBinding[] = [];
      for (const groupBindings of perGroupBindings) {
        const list = groupBindings[key] ?? [];
        const first = list[0];
        if (first) flat.push(first);
      }
      bindings[key] = flat;
      continue;
    }
    bindings[key] = perGroupBindings.map((groupBindings) => groupBindings[key] ?? []);
  }
  return { ok: true, bindings };
}

/**
 * @description 将 CARTESIAN 各轴候选组装为 paramKey → 候选绑定二维数组（各轴外层长度可不同）。
 * @param cartesianAxes 各顶层参数轴快照。
 * @param allowMissingDataPrimaryKeys 是否允许省略数据行主键。
 * @returns 成功时返回二维 map；失败时返回 error。
 */
function buildCartesianInputParamBindings(
  cartesianAxes: ApplicationTestCartesianAxisSnapshot[],
  allowMissingDataPrimaryKeys: boolean,
): { ok: true; bindings: Record<string, TestOntologyActionEntityBinding[][]> } | { ok: false; error: string } {
  const bindings: Record<string, TestOntologyActionEntityBinding[][]> = {};
  for (const axis of cartesianAxes) {
    const axisName = axis.axisParamName.trim();
    if (!axisName) return { ok: false, error: "CARTESIAN 入参轴缺少参数名，无法测试" };
    if (!Array.isArray(axis.candidates) || axis.candidates.length === 0) {
      return { ok: false, error: `请至少为入参轴「${axisName}」保留一个候选` };
    }
    const keySet = new Set<string>();
    for (const candidate of axis.candidates) {
      for (const selection of candidate) {
        const key = readRequestParamKey(selection);
        if (key) keySet.add(key);
      }
    }
    if (keySet.size === 0) {
      return { ok: false, error: `入参轴「${axisName}」缺少可提交的参数绑定` };
    }
    for (const key of keySet) {
      bindings[key] = [];
    }
    for (let index = 0; index < axis.candidates.length; index += 1) {
      const candidate = axis.candidates[index] ?? [];
      const candidateBuilt = buildInputParamBindings(candidate, allowMissingDataPrimaryKeys);
      if (!candidateBuilt.ok) return { ok: false, error: `入参轴「${axisName}」第 ${index + 1} 个候选：${candidateBuilt.error}` };
      for (const key of keySet) {
        const list = bindings[key] ?? [];
        list.push(candidateBuilt.bindings[key] ?? []);
        bindings[key] = list;
      }
    }
  }
  return { ok: true, bindings };
}

/**
 * @description 将出参选择按 groupIndex 组装为数组，每组一个参数键到实例绑定的映射。
 * @param selections 选择快照。
 * @param allowMissingDataPrimaryKeys 是否允许非 main 绑定省略数据行主键。
 * @returns 成功时返回分组数组；失败时返回 error。
 */
function buildOutputParamBindings(
  selections: ApplicationTestParamBindingSelection[],
  allowMissingDataPrimaryKeys: boolean,
): { ok: true; bindings: Array<Record<string, TestOntologyActionEntityBinding>> } | { ok: false; error: string } {
  const prepared: Array<{ key: string; groupIndex: number; binding: TestOntologyActionEntityBinding }> = [];
  let maxGroupIndex = -1;
  for (const selection of selections) {
    const mapped = mapSelectionToEntityBinding(selection, "出参", allowMissingDataPrimaryKeys);
    if (!mapped.ok) return mapped;
    const groupIndex =
      typeof selection.groupIndex === "number" && Number.isInteger(selection.groupIndex) && selection.groupIndex >= 0 ? selection.groupIndex : 0;
    maxGroupIndex = Math.max(maxGroupIndex, groupIndex);
    prepared.push({ key: readRequestParamKey(selection), groupIndex, binding: mapped.binding });
  }
  if (maxGroupIndex < 0) return { ok: true, bindings: [] };
  const bindings = Array.from({ length: maxGroupIndex + 1 }, () => ({}) as Record<string, TestOntologyActionEntityBinding>);
  for (const item of prepared) {
    const group = bindings[item.groupIndex] ?? {};
    group[item.key] = item.binding;
    bindings[item.groupIndex] = group;
  }
  return { ok: true, bindings };
}

/**
 * @description 写入关系两端主键列表。
 * @param link 关系选择。
 * @returns 成功时返回 keys；失败时返回 error。
 */
function buildLinkEntityPrimaryKeys(
  link: ApplicationTestLinkEntitySelection,
):
  | { ok: true; keys: { from: Array<string | number | boolean | Record<string, unknown>>; to: Array<string | number | boolean | Record<string, unknown>> } }
  | { ok: false; error: string } {
  const fromKeys = link.primaryKeysFrom.filter((item) => hasUsablePrimaryKey(item));
  const toKeys = link.primaryKeysTo.filter((item) => hasUsablePrimaryKey(item));
  if (fromKeys.length === 0 && toKeys.length === 0) {
    return { ok: false, error: "请至少选择关系 From 或 To 一端实例" };
  }
  return { ok: true, keys: { from: fromKeys, to: toKeys } };
}

/** 读取全部子表行时的 rowCount。 */
export const APPLICATION_LIST_READ_ALL_ROW_COUNT = -1;

/**
 * @description 将草稿或请求规则规范化为可提交的 listReadRules 单项。
 * @param rule 行数与可选排序。
 * @returns 合法规则；全选仅含 rowCount -1；无效时返回 null。
 */
export function normalizeListReadRule(
  rule:
    | {
        rowCount: number | string;
        orderByProperty?: string;
        sort?: string;
      }
    | null
    | undefined,
): TestOntologyActionListReadRule | null {
  if (!rule) return null;
  const rowCount = Number(rule.rowCount);
  if (rowCount === APPLICATION_LIST_READ_ALL_ROW_COUNT) {
    return { rowCount: APPLICATION_LIST_READ_ALL_ROW_COUNT };
  }
  if (!Number.isFinite(rowCount) || rowCount <= 0) return null;
  const orderByProperty = (rule.orderByProperty ?? "").trim();
  if (!orderByProperty) return null;
  const sort = rule.sort === "DESC" ? "DESC" : rule.sort === "ASC" ? "ASC" : null;
  if (!sort) return null;
  return { rowCount: Math.floor(rowCount), orderByProperty, sort };
}

/**
 * @description 规范化并过滤可提交的 listReadRules。
 * @param rules 原始规则字典。
 * @returns 合法规则；无有效项时为 undefined。
 */
function buildListReadRules(rules: Record<string, TestOntologyActionListReadRule> | undefined): Record<string, TestOntologyActionListReadRule> | undefined {
  if (!rules) return undefined;
  const next: Record<string, TestOntologyActionListReadRule> = {};
  for (const [rawKey, rule] of Object.entries(rules)) {
    const key = rawKey.trim();
    if (!key || !rule) continue;
    const normalized = normalizeListReadRule(rule);
    if (!normalized) continue;
    next[key] = normalized;
  }
  return Object.keys(next).length > 0 ? next : undefined;
}

/**
 * @description 按文档规则组装应用行为测试请求体。
 * GROUP 时 List 一级为二维、非 List 一级可为一维；CARTESIAN 为二维；出参与 params 共用一份。
 * OBJECT 不传 PROPERTY 实例绑定，可带 params、listReadRules，以及可选关系两端 `entityPrimaryKeys`。
 * @param input 表单快照。
 * @returns 请求体或错误信息。
 */
export function buildApplicationTestRequestParams(input: BuildApplicationTestRequestParamsInput): BuildApplicationTestRequestParamsResult {
  const ontologySpaceId = input.ontologySpaceId.trim();
  const actionApi = input.actionApi.trim();
  if (!ontologySpaceId) return { ok: false, error: "缺少对象空间 id，无法测试" };
  if (!actionApi) return { ok: false, error: "缺少行为 api，无法测试" };

  const allowMissingDataPrimaryKeys = input.allowMissingDataPrimaryKeys === true;
  const inputMode = input.inputMode;
  const useObjectMode = inputMode === "OBJECT";
  const useGroupMode = inputMode === "GROUP" && Array.isArray(input.groupInputs);
  const useCartesianMode = inputMode === "CARTESIAN" && Array.isArray(input.cartesianAxes);

  const request: TestOntologyActionParams = {
    ontologySpaceId,
    actionApi,
  };
  if (inputMode) request.inputMode = inputMode;

  if (Array.isArray(input.params)) {
    if (input.params.some((item) => Object.keys(item).length > 0)) {
      request.params = input.params.map((item) => ({ ...item }));
    }
  } else if (Object.keys(input.params).length) {
    request.params = { ...input.params };
  }

  const listReadRules = buildListReadRules(input.listReadRules);
  if (listReadRules) request.listReadRules = listReadRules;

  if (useObjectMode) {
    const link = input.linkEntitySelection;
    if (link) {
      const linkBuilt = buildLinkEntityPrimaryKeys(link);
      if (!linkBuilt.ok) return linkBuilt;
      request.entityPrimaryKeys = linkBuilt.keys;
    }
    return { ok: true, request };
  }

  const outputBuilt = buildOutputParamBindings(input.outputParamSelections, allowMissingDataPrimaryKeys);
  if (!outputBuilt.ok) return outputBuilt;

  if (useGroupMode) {
    const groupInputs = input.groupInputs ?? [];
    if (groupInputs.length === 0) return { ok: false, error: "请至少保留一组测试参数" };
    const inputBuilt = buildGroupInputParamBindings(groupInputs, allowMissingDataPrimaryKeys, input.oneDimensionalParamKeys);
    if (!inputBuilt.ok) return inputBuilt;
    if (Object.keys(inputBuilt.bindings).length) {
      request.inputParams = inputBuilt.bindings;
    }
    const hasAnyLink = groupInputs.some((group) => hasUsablePrimaryKey(group.linkFromPrimaryKey) || hasUsablePrimaryKey(group.linkToPrimaryKey));
    if (hasAnyLink) {
      const fromKeys: Array<string | number | boolean | Record<string, unknown>> = [];
      const toKeys: Array<string | number | boolean | Record<string, unknown>> = [];
      for (let index = 0; index < groupInputs.length; index += 1) {
        const group = groupInputs[index];
        if (!group) continue;
        const hasFrom = hasUsablePrimaryKey(group.linkFromPrimaryKey);
        const hasTo = hasUsablePrimaryKey(group.linkToPrimaryKey);
        if (!hasFrom && !hasTo) {
          return { ok: false, error: `请至少选择第 ${index + 1} 组关系 From 或 To 一端实例` };
        }
        if (hasFrom) {
          fromKeys.push(group.linkFromPrimaryKey as string | number | boolean | Record<string, unknown>);
        }
        if (hasTo) {
          toKeys.push(group.linkToPrimaryKey as string | number | boolean | Record<string, unknown>);
        }
      }
      request.entityPrimaryKeys = { from: fromKeys, to: toKeys };
    }
  } else if (useCartesianMode) {
    const cartesianAxes = input.cartesianAxes ?? [];
    if (cartesianAxes.length === 0) return { ok: false, error: "请至少配置一个 CARTESIAN 入参轴" };
    const inputBuilt = buildCartesianInputParamBindings(cartesianAxes, allowMissingDataPrimaryKeys);
    if (!inputBuilt.ok) return inputBuilt;
    if (Object.keys(inputBuilt.bindings).length) {
      request.inputParams = inputBuilt.bindings;
    }
    const link = input.linkEntitySelection;
    if (link) {
      const linkBuilt = buildLinkEntityPrimaryKeys(link);
      if (!linkBuilt.ok) return linkBuilt;
      request.entityPrimaryKeys = linkBuilt.keys;
    }
  } else {
    const inputBuilt = buildInputParamBindings(input.inputParamSelections, allowMissingDataPrimaryKeys);
    if (!inputBuilt.ok) return inputBuilt;
    if (Object.keys(inputBuilt.bindings).length) {
      request.inputParams = inputBuilt.bindings;
    }
    const link = input.linkEntitySelection;
    if (link) {
      const linkBuilt = buildLinkEntityPrimaryKeys(link);
      if (!linkBuilt.ok) return linkBuilt;
      request.entityPrimaryKeys = linkBuilt.keys;
    }
  }

  if (outputBuilt.bindings.some((group) => Object.keys(group).length > 0)) {
    request.outputParams = outputBuilt.bindings;
  }

  return { ok: true, request };
}
