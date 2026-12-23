/** 后台角色权限编码。 */
export type OntologyAdminPermissionCode =
  | "SPACE_READ"
  | "SPACE_WRITE"
  | "OBJECT_READ"
  | "OBJECT_WRITE"
  | "RELATION_READ"
  | "RELATION_WRITE"
  | "FUNCTION_READ"
  | "FUNCTION_WRITE"
  | "ACTION_READ"
  | "ACTION_WRITE"
  | "SCHEDULE_READ"
  | "SCHEDULE_WRITE";

/** 后台角色类型。 */
export type OntologyAdminRoleType = "USER" | "OPENAPI";

/** 新建角色接口请求参数。 */
export interface PostOntologyAdminRolesParams {
  roleCode: string;
  roleName: string;
  roleType?: "USER";
  permissionCodes?: OntologyAdminPermissionCode[];
}

/** 角色权限点亮项。 */
export interface OntologyAdminRolePermissionItem {
  permissionCode: OntologyAdminPermissionCode;
  permissionName?: string;
  resourceType: string;
  resourceName?: string;
  operation: "READ" | "WRITE";
  operationName?: string;
  sortOrder?: number;
  selected: boolean;
  exclusiveGroup?: string;
  requiredPermissionCodes?: string;
}

/** 角色详情 RoleVO。 */
export interface OntologyAdminRoleVo {
  id: number;
  roleCode: string;
  roleName: string;
  roleType: OntologyAdminRoleType;
  isBuiltin: boolean;
  permissionCodes: OntologyAdminPermissionCode[];
  permissions: OntologyAdminRolePermissionItem[];
  createTime?: string;
  updateTime?: string;
}

/** 新建角色接口响应 data。 */
export type PostOntologyAdminRolesData = OntologyAdminRoleVo;
