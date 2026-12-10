/** 批量更新属性时使用的数据源信息。 */
export interface BatchUpdateOntologyPropertyDatasource {
  /** Schema 名称。 */
  schemaName: string;
  /** 数据源表名。 */
  datasourceId: string;
  /** 数据源列名。 */
  datasourceColumnName: string;
}

/** 批量更新中的单条属性信息。 */
export interface BatchUpdateOntologyPropertyItem {
  /** 属性唯一标识。 */
  uniqueIdentifier: string;
  /** 可选的属性数据源信息。 */
  datasource?: BatchUpdateOntologyPropertyDatasource;
  /** 属性名称。 */
  displayName: string;
  /** 数据类型。 */
  dataType: string;
  /** 属性描述。 */
  description?: string;
  /** 是否为名称键。 */
  isTitleKey: boolean;
  /** 是否为主键。 */
  isPrimaryKey: boolean;
  /** 属性默认值。 */
  defaultValue?: string;
  /** 属性存储分组。 */
  storageGroup: string;
  /** 属性分类 id。 */
  categoryId?: number;
  /** 属性元数据（JSON 对象字符串）；不支持旧格式 selectedRecords。 */
  metadata?: unknown;
}

/** 已绑定子表的存储分组与外键列。 */
export interface BatchUpdateStorageGroupRelation {
  /** 存储分组。 */
  storageGroup: string;
  /** 子表外键列名。 */
  childColumnName: string;
}

/** 批量更新对象属性的请求参数（query + body）。 */
export interface BatchUpdateOntologyPropertiesParams {
  /** 对象唯一标识，作为 query 拼接到 `/ontology/property/batch`。 */
  ontologyUniqueIdentifier: string;
  /** 属性更新请求列表。 */
  properties: BatchUpdateOntologyPropertyItem[];
  /** 每一个已绑定子表的存储分组须指定关联列，无子表时可省略。 */
  storageGroupRelations?: BatchUpdateStorageGroupRelation[];
}

/** 批量更新对象属性的响应 data。 */
export type BatchUpdateOntologyPropertiesData = unknown;
