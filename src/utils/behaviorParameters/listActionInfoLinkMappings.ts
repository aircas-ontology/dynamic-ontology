import type { GetOntologyActionInfoLinkMapping } from "@/types";

/**
 * @description 将详情 linkMapping 收成列表。兼容旧的单个对象和新的数组。
 * @param linkMapping 详情关系绑定。
 * @returns 关系绑定列表。
 */
export function listActionInfoLinkMappings(
  linkMapping: GetOntologyActionInfoLinkMapping | readonly GetOntologyActionInfoLinkMapping[] | null | undefined,
): GetOntologyActionInfoLinkMapping[] {
  if (Array.isArray(linkMapping)) return linkMapping.filter((item) => Boolean(item) && typeof item === "object");
  if (linkMapping && typeof linkMapping === "object") return [linkMapping];
  return [];
}

/**
 * @description 按详情顺序收集关系 id。单个字段里的逗号分隔也会拆开并去重。
 * @param mappings 关系绑定列表。
 * @returns 逗号拼接的关系 id；没有 id 时为空串。
 */
export function joinActionInfoLinkIdentifiers(mappings: readonly GetOntologyActionInfoLinkMapping[]): string {
  const relationIds: string[] = [];
  for (const item of mappings) {
    const raw = typeof item.ontologyLinkUniqIdentifier === "string" ? item.ontologyLinkUniqIdentifier : "";
    for (const segment of raw.split(",")) {
      const relationId = segment.trim();
      if (!relationId || relationIds.includes(relationId)) continue;
      relationIds.push(relationId);
    }
  }
  return relationIds.join(",");
}

/**
 * @description 生成一条关系的回显文案。
 * @param item 关系绑定。
 * @returns 名称和两端对象。
 */
export function formatActionInfoLinkSummary(item: GetOntologyActionInfoLinkMapping): string {
  const name = (item.ontologyLinkName ?? item.ontologyLinkApiName ?? item.ontologyLinkUniqIdentifier ?? "").trim() || "关系";
  const fromName = (item.ontologyNameFrom ?? "").trim() || "—";
  const toName = (item.ontologyNameTo ?? "").trim() || "—";
  return `${name}：${fromName} → ${toName}`;
}
