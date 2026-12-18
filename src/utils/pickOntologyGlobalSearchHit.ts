import type { OntologyGlobalSearchItem, OntologyGlobalSearchTypeCode } from "@/types";

export type OntologySearchPick =
  | { status: "one"; item: OntologyGlobalSearchItem }
  | { status: "many"; count: number }
  | { status: "none" };

/**
 * @description 把助手点击的类型名换成全局检索的 searchType。
 * @param typeLabel 空间、对象、关系、属性或实例。
 * @returns 检索类型码；无法识别时返回 undefined，表示五类全查。
 */
export function ontologySearchTypeCode(typeLabel: string): OntologyGlobalSearchTypeCode | undefined {
  const text = typeLabel.trim();
  if (text === "空间") return 1;
  if (text === "对象") return 2;
  if (text === "关系" || text === "关系分组") return 3;
  if (text === "属性") return 4;
  if (text === "实例") return 5;
  return undefined;
}

/**
 * @description 在全局检索结果中只自动打开名称和类型都一致的一条。
 * @param items 检索结果。
 * @param keyword 点击的名称。
 * @param typeLabel 点击的类型。
 * @returns 唯一命中、同名多条，或没有同名结果。
 */
export function pickOntologyGlobalSearchHit(items: OntologyGlobalSearchItem[], keyword: string, typeLabel: string): OntologySearchPick {
  const name = keyword.trim();
  const exact = items.filter((item) => item.name.trim() === name && typeMatches(item.type, typeLabel));
  if (exact.length === 1) return { status: "one", item: exact[0] };
  if (exact.length > 1) return { status: "many", count: exact.length };
  return { status: "none" };
}

/**
 * @description 判断检索结果类型是否就是点击的类型。关系同时接受关系分组。
 * @param itemType 结果上的类型。
 * @param typeLabel 点击类型。
 * @returns 是否同一类。
 */
function typeMatches(itemType: string, typeLabel: string): boolean {
  const requested = typeLabel.trim();
  if (!requested) return true;
  if (requested === "关系") return itemType === "关系" || itemType === "关系分组";
  return itemType === requested;
}
