/**
 * @description 将主表排到回显列表前面，并保持主表之间、非主表之间的原有顺序。
 * @param tables 过滤后的回显数据表。
 * @param resolveRole 读取每张表的角色文案。
 * @returns 主表在前的新数组，不修改入参。
 */
export function orderDatasourceDisplayTables<T>(tables: readonly T[], resolveRole: (table: T) => string): T[] {
  return tables
    .map((table, index) => ({ table, index, rank: resolveRole(table) === "主表" ? 0 : 1 }))
    .sort((left, right) => left.rank - right.rank || left.index - right.index)
    .map((item) => item.table);
}
