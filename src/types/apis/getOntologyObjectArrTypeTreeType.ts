import type { OntologyPropertyInfo } from "./getOntologyPropertyByOntologyIdType";

/** 对象属性分类树查询请求参数。 */
export interface GetOntologyObjectArrTypeTreeParams {
  ontologyUniqueIdentifier: string;
}

/** 对象属性分类树附带的元数据 schema 节点。 */
export interface OntologyObjectArrTypeMetadataSchemaNode {
  /** schema 节点 id。 */
  schemaId: number;
  /** 节点名称。 */
  name: string;
  /** 父节点 id；根为 0。 */
  parentId?: number | null;
  /** 值类型：INPUT / ENUM / RANGE。 */
  valueType?: string | null;
  /** 原始字符串取值；ENUM 用逗号拼接，RANGE 用 min,max。 */
  value?: string | null;
  /** 子节点。 */
  children?: OntologyObjectArrTypeMetadataSchemaNode[] | null;
}

/** 对象属性分类树节点。 */
export interface GetOntologyObjectArrTypeTreeData {
  categoryId: number;
  name: string;
  propertyInfos?: OntologyPropertyInfo[];
  children?: GetOntologyObjectArrTypeTreeData[];
  /** 对象级元数据 schema，用于属性元数据回显。 */
  metadataSchema?: OntologyObjectArrTypeMetadataSchemaNode | OntologyObjectArrTypeMetadataSchemaNode[] | null;
}
