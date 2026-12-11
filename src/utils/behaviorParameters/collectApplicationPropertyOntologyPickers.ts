import type { SpaceBehaviorActionInfoViewParamRow } from "@/types";
import { isMainStorageGroup, normalizeStorageGroup } from "./resolveAttributeValueSelection.ts";

/** 应用行为实例选择器侧别：入参 PROPERTY / 写回 WRITE_PROPERTY。 */
export type ApplicationOntologyPickerSide = "input" | "output";

/**
 * @description 解析参数行的请求路径键（优先 requestParamKey）。
 * @param row 参数行。
 * @returns 路径键；空则为空串。
 */
function resolveRowRequestParamKey(row: Pick<SpaceBehaviorActionInfoViewParamRow, "paramName" | "requestParamKey">): string {
  const paramName = (row.paramName ?? "").trim();
  return ((row.requestParamKey ?? "").trim() || paramName).trim();
}

/** 应用行为测试中 PROPERTY / WRITE_PROPERTY 对应的对象实例选择器种子（按侧别 + 路径独立）。 */
export interface ApplicationPropertyOntologyPickerSeed {
  /** 选择器键：`input::requestParamKey` 或 `output::requestParamKey`。 */
  pickerKey: string;
  /** 侧别。 */
  side: ApplicationOntologyPickerSide;
  /** 叶子参数名（展示用）。 */
  paramName: string;
  /** 完整参数路径键。 */
  requestParamKey: string;
  ontologyUniqueIdentifier: string;
  /** 展示标签：优先属性 displayName，否则参数名或对象标识。 */
  label: string;
}

/** 应用行为测试非 main 存储分组的数据行选择器种子（按路径独立）。 */
export interface ApplicationStorageGroupPickerSeed {
  /** requestParamKey::storageGroup */
  pickerKey: string;
  /** 叶子参数名（展示用）。 */
  paramName: string;
  /** 完整参数路径键。 */
  requestParamKey: string;
  ontologyUniqueIdentifier: string;
  storageGroup: string;
  /** 展示标签。 */
  label: string;
}

/**
 * @description 组装应用行为对象实例选择器键（区分入参 / 写回出参；第二段为 requestParamKey）。
 * @param side 侧别。
 * @param requestParamKey 完整参数路径（或顶层 paramName）。
 * @returns 选择器键。
 */
export function buildApplicationOntologyPickerKey(side: ApplicationOntologyPickerSide, requestParamKey: string): string {
  return `${side}::${requestParamKey.trim()}`;
}

/**
 * @description 向选择器列表追加参数级对象种子（按侧别 + requestParamKey 去重）。
 * @param seen 已收录选择器键集合。
 * @param result 选择器种子列表。
 * @param side 侧别。
 * @param row 参数行。
 */
function pushOntologyPickerSeed(
  seen: Set<string>,
  result: ApplicationPropertyOntologyPickerSeed[],
  side: ApplicationOntologyPickerSide,
  row: SpaceBehaviorActionInfoViewParamRow,
): void {
  const paramName = (row.paramName ?? "").trim();
  const requestParamKey = resolveRowRequestParamKey(row);
  const ontologyUniqueIdentifier = (row.ontologyUniqueIdentifier ?? "").trim();
  if (!paramName || !requestParamKey || !ontologyUniqueIdentifier) return;
  const groupIndex =
    side === "output" ? (typeof row.groupIndex === "number" && Number.isInteger(row.groupIndex) && row.groupIndex >= 0 ? row.groupIndex : 0) : undefined;
  const lookupKey = side === "output" ? `${requestParamKey}::${groupIndex}` : requestParamKey;
  const pickerKey = buildApplicationOntologyPickerKey(side, lookupKey);
  if (seen.has(pickerKey)) return;
  seen.add(pickerKey);
  const label = (row.propertyDisplayName ?? "").trim() || paramName || ontologyUniqueIdentifier;
  result.push({ pickerKey, side, paramName, requestParamKey: lookupKey, ontologyUniqueIdentifier, label });
}

/**
 * @description 组装非 main 存储分组选择器键（按 requestParamKey）。
 * @param requestParamKey 完整参数路径。
 * @param storageGroup 存储分组。
 * @returns 选择器键。
 */
export function buildApplicationStorageGroupPickerKey(requestParamKey: string, storageGroup: string): string {
  return `${requestParamKey.trim()}::${normalizeStorageGroup(storageGroup)}`;
}

/**
 * @description 向非 main 分组选择器追加种子（按 requestParamKey + storageGroup 去重）。
 * @param seen 已收录键集合。
 * @param result 种子列表。
 * @param row 参数行。
 */
function pushStorageGroupPickerSeed(seen: Set<string>, result: ApplicationStorageGroupPickerSeed[], row: SpaceBehaviorActionInfoViewParamRow): void {
  const paramName = (row.paramName ?? "").trim();
  const requestParamKey = resolveRowRequestParamKey(row);
  const ontologyUniqueIdentifier = (row.ontologyUniqueIdentifier ?? "").trim();
  const storageGroup = normalizeStorageGroup(row.storageGroup);
  if (!paramName || !requestParamKey || !ontologyUniqueIdentifier || !storageGroup || isMainStorageGroup(storageGroup)) return;
  const pickerKey = buildApplicationStorageGroupPickerKey(requestParamKey, storageGroup);
  if (seen.has(pickerKey)) return;
  seen.add(pickerKey);
  const label = `${(row.propertyDisplayName ?? "").trim() || paramName || ontologyUniqueIdentifier} · ${storageGroup}`.trim();
  result.push({ pickerKey, paramName, requestParamKey, ontologyUniqueIdentifier, storageGroup, label });
}

/**
 * @description 从 INPUT PROPERTY 与 OUTPUT WRITE_PROPERTY 行按侧别 + requestParamKey 收集实例选择器。
 * @param inputRows 行为详情 INPUT 行。
 * @param writePropertyOutputRows WRITE_PROPERTY 出参行；缺省为空。
 * @returns 选择器种子列表（保持首次出现顺序）。
 */
export function collectApplicationPropertyOntologyPickers(
  inputRows: SpaceBehaviorActionInfoViewParamRow[],
  writePropertyOutputRows: SpaceBehaviorActionInfoViewParamRow[] = [],
): ApplicationPropertyOntologyPickerSeed[] {
  const seen = new Set<string>();
  const result: ApplicationPropertyOntologyPickerSeed[] = [];
  for (const row of inputRows) {
    if ((row.sourceType ?? "").trim().toUpperCase() !== "PROPERTY") continue;
    pushOntologyPickerSeed(seen, result, "input", row);
  }
  for (const row of writePropertyOutputRows) {
    if ((row.outputMode ?? "").trim().toUpperCase() !== "WRITE_PROPERTY") continue;
    pushOntologyPickerSeed(seen, result, "output", row);
  }
  return result;
}

/**
 * @description 从 INPUT PROPERTY 按路径收集非 main 存储分组数据行选择器（写回出参仅选实例，不收集）。
 * @param inputRows 行为详情 INPUT 行。
 * @param _writePropertyOutputRows 保留参数位以兼容既有调用；写回出参不再生成数据行选择器。
 * @returns 分组选择器种子列表。
 */
export function collectApplicationStorageGroupPickers(
  inputRows: SpaceBehaviorActionInfoViewParamRow[],
  _writePropertyOutputRows: SpaceBehaviorActionInfoViewParamRow[] = [],
): ApplicationStorageGroupPickerSeed[] {
  const seen = new Set<string>();
  const result: ApplicationStorageGroupPickerSeed[] = [];
  for (const row of inputRows) {
    if ((row.sourceType ?? "").trim().toUpperCase() !== "PROPERTY") continue;
    pushStorageGroupPickerSeed(seen, result, row);
  }
  return result;
}

/**
 * @description 规范化入参来源类型展示文案。
 * @param sourceType 原始 sourceType。
 * @returns 展示文案。
 */
export function formatApplicationInputSourceTypeLabel(sourceType: string): string {
  const normalized = sourceType.trim().toUpperCase();
  if (normalized === "EXTERNAL") return "外部输入";
  if (normalized === "FIXED") return "固定值";
  if (normalized === "PROPERTY") return "对象属性";
  if (normalized === "OBJECT") return "对象";
  if (normalized === "LIST") return "列表";
  return sourceType.trim() || "—";
}

/**
 * @description 规范化出参 outputMode 展示文案。
 * @param outputMode 原始 outputMode。
 * @returns 展示文案。
 */
export function formatApplicationOutputModeLabel(outputMode: string): string {
  const normalized = outputMode.trim().toUpperCase();
  if (normalized === "WRITE_PROPERTY") return "写入对象属性";
  if (normalized === "RESULT_ONLY") return "仅返回结果";
  return outputMode.trim() || "—";
}
