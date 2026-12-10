/** 根据对象查询一跳关系的参数。 */
export interface OntologyLinkOptionsParams {
  ontologyUniqueIdentifier: string;
}

/** 对象关系数据，后端未将响应字段标为必填。 */
export interface OntologyLinkOptionRecord {
  uniqueIdentifier?: string;
  name?: string;
  ontologyUniqueIdentifierFrom?: string;
  ontologyNameFrom?: string;
  ontologyIconFrom?: string;
  ontologyUniqueIdentifierTo?: string;
  ontologyNameTo?: string;
  ontologyIconTo?: string;
  categoryId?: number;
  apiName?: string;
  description?: string;
}
