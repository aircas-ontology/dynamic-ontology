import { isMainStorageGroup } from "./resolveDatasourceTableRole.ts";

/** 子表存储分组外键下拉所需的字段选项。 */
export interface BoundChildStorageGroupFieldOption {
  id: string;
  name: string;
  isPrimary: boolean;
}

/** 提交后仍绑定的子表存储分组及其可选外键列。 */
export interface BoundChildStorageGroupOption {
  /** 属性存储分组名。 */
  storageGroup: string;
  /** 绑定数据源库 id。 */
  databaseId: string;
  /** 绑定数据源表 id。 */
  tableId: string;
  /** 绑定物理表名，用于匹配字段映射。 */
  tableName: string;
  /** 绑定表展示文案。 */
  tableLabel: string;
  /** 外键列候选项。 */
  fields: BoundChildStorageGroupFieldOption[];
}

/** 收集子表分组时使用的属性片段。 */
export interface BoundChildStorageGroupProperty {
  id: string;
  storageGroup: string;
}

/** 收集子表分组时使用的绑定片段。 */
export interface BoundChildStorageGroupBind {
  databaseId: string;
  databaseName: string;
  tableId: string;
  tableName: string;
}

/** 收集子表分组时使用的数据源表片段。 */
export interface BoundChildStorageGroupTable {
  databaseId: string;
  databaseName: string;
  table: {
    id: string;
    name: string;
    fields: BoundChildStorageGroupFieldOption[];
  };
}

/**
 * @description 按草稿绑定收集提交后仍绑定的非 main 存储分组，并附带对应表字段供外键选择。
 * @param properties 对象属性及存储分组。
 * @param binds 属性 id 到数据源绑定的映射。
 * @param tables 可选数据源表（含字段）。
 * @returns 子表存储分组列表；同一分组只保留首次绑定表。
 */
export function collectBoundChildStorageGroups(
  properties: readonly BoundChildStorageGroupProperty[],
  binds: ReadonlyMap<string, BoundChildStorageGroupBind | null | undefined>,
  tables: readonly BoundChildStorageGroupTable[],
): BoundChildStorageGroupOption[] {
  const groups = new Map<string, BoundChildStorageGroupOption>();
  for (const property of properties) {
    const bind = binds.get(property.id) ?? null;
    if (!bind) continue;
    if (isMainStorageGroup(property.storageGroup)) continue;
    const storageGroup = property.storageGroup.trim();
    if (!storageGroup || groups.has(storageGroup)) continue;
    const matched = tables.find((item) => item.databaseId === bind.databaseId && item.table.id === bind.tableId);
    groups.set(storageGroup, {
      storageGroup,
      databaseId: bind.databaseId,
      tableId: bind.tableId,
      tableName: matched?.table.name ?? bind.tableName,
      tableLabel: matched ? `${matched.databaseName}.${matched.table.name}` : `${bind.databaseName}.${bind.tableName}`,
      fields: matched?.table.fields ?? [],
    });
  }
  return [...groups.values()];
}
