/** 查询对象实体实例的请求参数。 */
export interface GetOntologyEntitiesParams {
  ontologyUniqueIdentifier: string;
  pageNum?: number;
  pageSize?: number;
  /** 搜索关键字；不传或空字符串表示不按关键字过滤。 */
  keyword?: string;
}

/** 实体实例的主属性信息；动态属性字段由后端按对象定义返回。 */
export interface OntologyEntityInfo {
  id?: number | string;
  entityPrimaryKey?: number | string;
  ontologyUniqueIdentifier?: string;
  properties?: Record<string, unknown> | OntologyEntityPropertyItem[];
  [propertyName: string]: unknown;
}

/** 实体实例的动态属性项。 */
export interface OntologyEntityPropertyItem {
  propertyApiName?: string;
  propertyDisplayName?: string;
  propertyName?: string;
  propertyValue?: unknown;
}

/** 对象实体实例分页数据。 */
export interface GetOntologyEntitiesData {
  records: OntologyEntityInfo[];
  total: number;
  size: number;
  current: number;
  pages?: number;
}
