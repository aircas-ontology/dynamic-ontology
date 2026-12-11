/**
 * @description 按逗号拆开应用行为关系 id，去掉空白段并按首次出现去重。
 * @param value 表单或详情中的 ontologyLinkUniqIdentifier。
 * @returns 有序关系 id 列表。
 */
export function splitApplicationRelationIds(value: string): string[] {
  const relationIds: string[] = [];
  for (const segment of value.split(",")) {
    const relationId = segment.trim();
    if (!relationId || relationIds.includes(relationId)) continue;
    relationIds.push(relationId);
  }
  return relationIds;
}

/**
 * @description 按勾选顺序把应用行为关系 id 拼成 ontologyLinkUniqIdentifier。
 * @param relationIds 已选关系 id。
 * @returns 英文逗号拼接结果；没有有效 id 时为空字符串。
 */
export function joinApplicationRelationIds(relationIds: readonly string[]): string {
  return splitApplicationRelationIds(relationIds.join(",")).join(",");
}
