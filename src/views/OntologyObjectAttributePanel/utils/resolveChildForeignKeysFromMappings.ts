import type { OntologyTableFieldMapping } from "@/types";
import type { BoundChildStorageGroupOption } from "./collectBoundChildStorageGroups";

/**
 * @description 判断映射列名是否属于给定子表分组的字段候选。
 * @param group 子表存储分组。
 * @param columnName 映射列名。
 * @returns 列名是否在分组字段中。
 */
function groupHasColumn(group: BoundChildStorageGroupOption, columnName: string): boolean {
  const normalized = columnName.trim();
  if (!normalized) return false;
  return group.fields.some((field) => field.name === normalized);
}

/**
 * @description 规范化表名用于匹配映射记录。
 * @param tableName 表名。
 * @returns 去空白并转小写后的表名。
 */
function normalizeTableName(tableName: string): string {
  return tableName.trim().toLowerCase();
}

/**
 * @description 按主子表字段映射回填子表外键列；优先匹配目标表/列，其次源表/列。
 * @param groups 已绑定的子表存储分组。
 * @param mappings 接口返回的字段映射列表。
 * @returns storageGroup → 外键列名；未匹配到有效列的分组不写入。
 */
export function resolveChildForeignKeysFromMappings(
  groups: readonly BoundChildStorageGroupOption[],
  mappings: readonly OntologyTableFieldMapping[],
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const group of groups) {
    const tableName = normalizeTableName(group.tableName);
    if (!tableName) continue;

    const byTarget = mappings.find((mapping) => normalizeTableName(mapping.targetTableName ?? "") === tableName);
    const targetColumn = byTarget?.targetColumnName?.trim() ?? "";
    if (targetColumn && groupHasColumn(group, targetColumn)) {
      result[group.storageGroup] = targetColumn;
      continue;
    }

    const bySource = mappings.find((mapping) => normalizeTableName(mapping.sourceTableName ?? "") === tableName);
    const sourceColumn = bySource?.sourceColumnName?.trim() ?? "";
    if (sourceColumn && groupHasColumn(group, sourceColumn)) {
      result[group.storageGroup] = sourceColumn;
    }
  }
  return result;
}
