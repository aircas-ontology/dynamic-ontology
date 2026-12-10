import type { DeleteEntityRelationParams, EntityRelationEditParams } from "../apis/ontologyEntityRelationType";

/** 对象空间关系工作台业务契约。 */

export const ROOT_RELATION_CATEGORY_ID = "relation-all";

export const RELATION_CARDINALITIES = ["一对一", "一对多", "多对一", "多对多"] as const;

export type OntologyRelationCardinality = (typeof RELATION_CARDINALITIES)[number];

export type RelationViewMode = "graph" | "graph2d" | "list";

export type RelationGraphLayoutMode = "star" | "network";

export type SpaceRelationHopLevel = 1 | 2 | 3;

export type OntologySpaceRelationLoadStatus = "loading" | "ready" | "empty" | "error";

export interface OntologyRelationCategoryNode {
  id: string;
  label: string;
  children: OntologyRelationCategoryNode[];
}

export interface OntologyRelationClass {
  /** 仅实体关系查询行携带；不得使用管理分类关系推导删除参数。 */
  entityRelationDeleteParams?: DeleteEntityRelationParams;
  /** 仅实体关系查询行携带；供编辑弹窗回显。 */
  entityRelationEditParams?: EntityRelationEditParams;
  id: string;
  categoryId: string;
  categoryName: string;
  displayName: string;
  apiName: string;
  sourceName: string;
  targetName: string;
  /** 源对象唯一标识，供创建 LINK 行为外层 ontologyIdentifier。 */
  sourceOntologyId: string;
  /** 目标对象唯一标识。 */
  targetOntologyId: string;
  cardinality: OntologyRelationCardinality;
  description: string;
}

export interface SpaceRelationObjectOption {
  value: string;
  label: string;
}

export interface SpaceRelationWorkspaceData {
  categoryTree: OntologyRelationCategoryNode[];
  relations: OntologyRelationClass[];
  objectOptions: SpaceRelationObjectOption[];
}

export interface SpaceRelationFilterState {
  seedNames: string[];
  maxHop: SpaceRelationHopLevel;
  applied: boolean;
}

export interface RelationCategoryWritePayload {
  parentId: string;
  name: string;
}

export interface RelationCategoryUpdatePayload {
  id: string;
  name: string;
}

export interface RelationClassWritePayload {
  categoryId?: string;
  displayName: string;
  apiName: string;
  sourceName: string;
  targetName: string;
  cardinality: OntologyRelationCardinality;
  description: string;
}

export interface RelationClassUpdatePayload extends RelationClassWritePayload {
  id: string;
}
