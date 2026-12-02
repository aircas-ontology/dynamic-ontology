/** 根据分类查询对象列表的请求参数。 */
export interface GetOntologyObjectByCategoryIdParams {
  categoryId?: number;
}

/** 根据分类查询返回的对象元数据。 */
export interface OntologyObjectQueryItem {
  uniqueIdentifier?: string;
  createTime?: string;
  updateTime?: string;
  latestQueryTime?: string;
  icon?: string;
  displayName?: string;
  description?: string;
  apiName?: string;
  metaGroupId?: string[];
  spaceId?: number;
  ontologyCategoryId?: number;
  parentOntologyUniqueIdentifier?: string;
  parentOntologyDisplayName?: string;
  entityCount?: number;
  relationCount?: number;
  propertyCount?: number;
  actionCount?: number;
  /** 对象来源，例如资产构建 ASSET_BUILD。 */
  source?: string;
}

/** 根据分类查询接口的 data 响应数组。 */
export type GetOntologyObjectByCategoryIdData = OntologyObjectQueryItem[];
