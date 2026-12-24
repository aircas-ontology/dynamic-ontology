import type { OntologyAdminRoleType, OntologyAdminRoleVo } from "./postOntologyAdminRolesType";

/** 角色列表查询参数。 */
export interface GetOntologyAdminRolesParams {
  roleType?: OntologyAdminRoleType;
  roleName?: string;
}

/** 角色列表响应数据。 */
export type GetOntologyAdminRolesData = OntologyAdminRoleVo[];
