/** 查询对象主表在数据湖中的主子表字段映射参数。 */
export interface GetOntologyTableFieldMappingParams {
  /** 对象 unique identifier。 */
  ontologyUniqueIdentifier: string;
}

/** 主子表字段映射项。 */
export interface OntologyTableFieldMapping {
  /** 映射记录 id。 */
  id?: number;
  /** 源表名。 */
  sourceTableName?: string;
  /** 源列名。 */
  sourceColumnName?: string;
  /** 目标表名。 */
  targetTableName?: string;
  /** 目标列名。 */
  targetColumnName?: string;
  /** 创建时间。 */
  createTime?: string;
}

/** 查询主子表字段映射的响应 data。 */
export type GetOntologyTableFieldMappingData = OntologyTableFieldMapping[] | null;
