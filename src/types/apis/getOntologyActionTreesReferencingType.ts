/** 反查引用给定行为的行为树请求参数（扁平 query）。 */
export interface GetOntologyActionTreesReferencingParams {
  /** 对象空间 id，必填。 */
  ontologySpaceId: number;
  /** 行为 id；可重复传参或逗号分隔。 */
  actionIds?: number | number[] | string | string[];
  /** 行为 api；可重复传参或逗号分隔；与 actionIds 合并。 */
  actionApis?: string | string[];
}

/** 引用了指定行为的行为树条目（ActionTreeReferencingVO）。 */
export interface GetOntologyActionTreesReferencingItem {
  /** 行为树 id，对应 ontology_action.id。 */
  id?: number;
  /** 行为树 api。 */
  actionApi?: string | null;
  /** 行为树显示名称。 */
  displayName?: string | null;
  /** 行为树描述。 */
  description?: string | null;
  /** 状态：1 已发布，2 草稿（建主题时不可选）。 */
  status?: number | null;
  /** 节点绑定且命中本次查询条件的行为 api。 */
  referencedActionApis?: string[] | null;
}

/** 反查引用给定行为的行为树响应 data。 */
export type GetOntologyActionTreesReferencingData = GetOntologyActionTreesReferencingItem[];
