/** 新增用户类型。 */
export type OntologyAdminUserType = "SYSTEM_USER" | "OPENAPI_USER";

/** 新增用户空间角色绑定。 */
export interface PostOntologyAdminUserSpaceRole {
  spaceId: number;
  roleCode: string;
}

/** 新增用户请求参数。 */
export interface PostOntologyAdminUsersParams {
  username?: string;
  password?: string;
  userType?: OntologyAdminUserType;
  picture?: string;
  spaceRoles?: PostOntologyAdminUserSpaceRole[];
}

/** 新增用户响应中的空间角色。 */
export interface PostOntologyAdminUserSpaceRoleData extends Omit<PostOntologyAdminUserSpaceRole, "spaceId"> {
  id?: number;
  spaceId: number | null;
  spaceDisplayName?: string;
  roleId?: number;
  roleName?: string;
  grantedBy?: number;
  createTime?: string;
}

/** 新增用户响应数据。 */
export interface PostOntologyAdminUsersData {
  id: number;
  username: string;
  userType: OntologyAdminUserType;
  openapiKey?: string;
  picture?: string;
  spaceRoles: PostOntologyAdminUserSpaceRoleData[];
  createTime?: string;
  updateTime?: string;
}
