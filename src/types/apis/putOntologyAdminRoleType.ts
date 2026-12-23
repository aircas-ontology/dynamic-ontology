import type { OntologyAdminPermissionCode, OntologyAdminRoleVo } from "./postOntologyAdminRolesType";

/** 编辑角色请求参数。 */
export interface PutOntologyAdminRoleParams {
  roleName: string;
  permissionCodes?: OntologyAdminPermissionCode[] | null;
}

/** 编辑角色响应数据。 */
export type PutOntologyAdminRoleData = OntologyAdminRoleVo;
