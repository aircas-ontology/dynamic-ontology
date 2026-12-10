/** 更新实体关系的可见时间窗口。 */
export interface EntityRelationVisibilityWindow {
  /** 可见窗口开始时间（毫秒绝对时间戳）。 */
  startTime?: number;
  /** 可见窗口结束时间（毫秒绝对时间戳）。 */
  endTime?: number;
}

/** 删除单条实体关系，参数来自实体关系查询的原始记录。 */
export interface DeleteEntityRelationParams {
  linkUniqIdentifier: string;
  entityPrimaryKeyFrom: unknown;
  entityPrimaryKeyTo: unknown;
}

/** 列表回显编辑实体关系时使用的原始字段。 */
export interface EntityRelationEditParams {
  linkUniqIdentifier: string;
  linkName?: string;
  ontologyFrom?: string;
  ontologyTo?: string;
  entityPrimaryKeyFrom: unknown;
  entityPrimaryKeyTo: unknown;
  displayNameFrom?: string;
  displayNameTo?: string;
  /** 列表返回的可见窗口；可能为 ISO 字符串或毫秒时间戳。 */
  visibilityWindows?: Array<{ startTime?: string | number; endTime?: string | number }>;
}

/** 更新单条实体关系的请求体。主键保持后端原始类型。 */
export interface UpdateEntityRelationParams {
  linkUniqIdentifier: string;
  entityPrimaryKeyFrom: unknown;
  entityPrimaryKeyTo: unknown;
  visibilityWindows?: EntityRelationVisibilityWindow[];
  status: "ENABLE" | "DISABLE" | "DELETE";
}
