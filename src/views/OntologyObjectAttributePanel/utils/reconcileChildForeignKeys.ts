import type { OntologyTableFieldMapping } from "@/types";
import type { BoundChildStorageGroupOption } from "./collectBoundChildStorageGroups";
import { resolveChildForeignKeysFromMappings } from "./resolveChildForeignKeysFromMappings.ts";

/** 子表外键的当前选择与已保存基线。 */
export interface ChildForeignKeyRecords {
  /** 当前外键列，键为存储分组。 */
  current: Record<string, string>;
  /** 已保存外键列，键为存储分组。 */
  saved: Record<string, string>;
}

/**
 * @description 复制仍绑定分组上的非空外键列。
 * @param source 外键字典。
 * @param activeGroups 仍绑定的存储分组。
 * @returns 去掉空白和已解绑分组后的外键字典。
 */
function copyActiveForeignKeys(source: Record<string, string>, activeGroups: ReadonlySet<string>): Record<string, string> {
  const copied: Record<string, string> = {};
  for (const [storageGroup, value] of Object.entries(source)) {
    const trimmed = value.trim();
    if (trimmed && activeGroups.has(storageGroup)) copied[storageGroup] = trimmed;
  }
  return copied;
}

/**
 * @description 在绑定分组或字段映射变化时同步子表外键的当前值与已保存基线。字段尚未加载时保留已有选择；未手动修改时采用最新映射；手动修改不被映射覆盖；映射为空时不把已有外键写成空。
 * @param state 当前外键与已保存基线。
 * @param groups 仍绑定的子表存储分组。
 * @param mappings 主子表字段映射。
 * @returns 同步后的当前外键与已保存基线。
 */
export function reconcileChildForeignKeys(
  state: ChildForeignKeyRecords,
  groups: readonly BoundChildStorageGroupOption[],
  mappings: readonly OntologyTableFieldMapping[],
): ChildForeignKeyRecords {
  const activeGroups = new Set(groups.map((group) => group.storageGroup));
  const current = copyActiveForeignKeys(state.current, activeGroups);
  const saved = copyActiveForeignKeys(state.saved, activeGroups);
  const resolved = resolveChildForeignKeysFromMappings(groups, mappings);

  for (const group of groups) {
    if (group.fields.length === 0) continue;
    const storageGroup = group.storageGroup;
    const currentValue = current[storageGroup] ?? "";
    const savedValue = saved[storageGroup] ?? "";
    const nextColumn = (resolved[storageGroup] ?? "").trim();
    const dirty = currentValue !== savedValue;
    if (currentValue && !group.fields.some((field) => field.name === currentValue)) delete current[storageGroup];
    if (!dirty && nextColumn) {
      current[storageGroup] = nextColumn;
      saved[storageGroup] = nextColumn;
    }
  }

  return { current, saved };
}
