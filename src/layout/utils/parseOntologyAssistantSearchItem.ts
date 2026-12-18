import type { OntologyGlobalSearchItem, OntologySpaceType } from "@/types";

/** 本体助手请求宿主按名称和类型检索并跳转。 */
export const ONTOLOGY_ASSISTANT_SEARCH_MESSAGE = "ontology:search-and-open";

export interface OntologyAssistantSearchRequest {
  keyword: string;
  searchType: string;
}

const STRING_FIELDS = ["desc", "spaceName", "uniqueIdentifier", "ontologyUniqueIdentifier", "ontologyName", "instanceId"] as const;

const NUMBER_FIELDS = ["spaceId", "objectId", "propertyId"] as const;

/**
 * @description 读取助手点击传来的名称和类型。兼容只带 name 的旧字段。
 * @param value 消息体或其中的 item。
 * @returns 检索请求；名称或类型缺失时返回 null。
 */
export function parseOntologyAssistantSearchRequest(value: unknown): OntologyAssistantSearchRequest | null {
  if (!value || typeof value !== "object") return null;
  const source = value as Record<string, unknown>;
  const keyword = readText(source.keyword) || readText(source.name);
  const searchType = readText(source.searchType) || readText(source.type);
  if (!keyword || !searchType) return null;
  return { keyword, searchType };
}

/**
 * @description 把助手 postMessage 里的条目收成全局检索结果，只保留跳转用得到的字段。
 * @param value 消息中的 item。
 * @returns 可交给 openOntologyGlobalSearchItem 的条目；类型缺失或数字非法时返回 null。
 */
export function parseOntologyAssistantSearchItem(value: unknown): OntologyGlobalSearchItem | null {
  if (!value || typeof value !== "object") return null;
  const source = value as Record<string, unknown>;
  const type = readText(source.type);
  if (!type) return null;
  const item: OntologyGlobalSearchItem = {
    name: readText(source.name),
    type,
  };
  const spaceType = readSpaceType(source.spaceType);
  if (spaceType !== undefined) item.spaceType = spaceType;
  for (const key of STRING_FIELDS) {
    const text = readText(source[key]);
    if (text) item[key] = text;
  }
  for (const key of NUMBER_FIELDS) {
    if (source[key] === undefined || source[key] === null || source[key] === "") continue;
    const numeric = typeof source[key] === "number" ? source[key] : Number(source[key]);
    if (!Number.isFinite(numeric)) return null;
    item[key] = numeric;
  }
  return item;
}

/**
 * @description 读取非空字符串字段。
 * @param value 原始值。
 * @returns 去掉首尾空白后的文本；非字符串或空白时返回空串。
 */
function readText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * @description 读取空间类型 0 或 1。
 * @param value 原始值。
 * @returns 对象空间或主题空间；无法识别时返回 undefined。
 */
function readSpaceType(value: unknown): OntologySpaceType | undefined {
  if (value === 0 || value === "0") return 0;
  if (value === 1 || value === "1") return 1;
  return undefined;
}
