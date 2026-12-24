import type { OntologyAdminRolePermissionItem } from "../apis/postOntologyAdminRolesType";

/** 用户权限页用户类型。 */
export type UserPermissionUserKind = "ui" | "openapi";

/** 用户权限页可选空间。 */
export interface UserPermissionSpaceOption {
  spaceId: string;
  displayName: string;
}

/** 用户在单个空间上的角色分配。 */
export interface UserPermissionSpaceRoleAssignment {
  spaceId: string;
  roleId: string;
  /** 后端原始角色编码，用于保留不可管理空间的已有绑定。 */
  roleCode?: string;
  spaceDisplayName?: string;
  roleName?: string;
}

/** 用户权限页用户列表项。 */
export interface UserPermissionUserItem {
  id?: number;
  username: string;
  apiKey: string;
  picture?: string;
  userKind: UserPermissionUserKind;
  createdTime: string;
  spaceRoles: UserPermissionSpaceRoleAssignment[];
}

/** 用户权限页新增用户草稿。 */
export interface UserPermissionCreateUserDraft {
  userKind: UserPermissionUserKind;
  username: string;
  password: string;
  picture: string;
  spaceRoles: UserPermissionSpaceRoleAssignment[];
}

/** 用户权限列表查询状态。 */
export type UserPermissionListStatus = "loading" | "success" | "empty" | "error";

/** 用户权限新增命令状态。 */
export type UserPermissionCreateStatus = "idle" | "submitting" | "success" | "error";

/** 用户权限访问级别。 */
export type UserPermissionAccessLevel = "read" | "write" | "none";

/** 角色可配置资源键。 */
export type UserPermissionResourceKey = "space" | "object" | "relation" | "function" | "behavior" | "behaviorSchedule";

/** 角色六类资源访问配置。 */
export interface UserPermissionResourceAccess {
  space: UserPermissionAccessLevel;
  object: UserPermissionAccessLevel;
  relation: UserPermissionAccessLevel;
  function: UserPermissionAccessLevel;
  behavior: UserPermissionAccessLevel;
  behaviorSchedule: UserPermissionAccessLevel;
}

/** 角色资源选项展示项。 */
export interface UserPermissionResourceOption {
  key: UserPermissionResourceKey;
  label: string;
}

/** 角色类型：内置或自定义。 */
export type UserPermissionRoleKind = "builtin" | "custom";

/** 角色适用的用户类型。 */
export type UserPermissionRoleAudience = "ui" | "openapi";

/** 角色管理列表项。 */
export interface UserPermissionRoleItem {
  id: string;
  displayName: string;
  roleCode?: string;
  kind: UserPermissionRoleKind;
  audience: UserPermissionRoleAudience;
  permissions: UserPermissionResourceAccess;
  permissionDetails?: OntologyAdminRolePermissionItem[];
  updateTime?: string;
}
