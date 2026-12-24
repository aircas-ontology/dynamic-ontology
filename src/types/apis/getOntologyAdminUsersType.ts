import type { OntologyAdminUserType, PostOntologyAdminUserSpaceRoleData } from "./postOntologyAdminUsersType";

/** 用户列表查询参数。 */
export interface GetOntologyAdminUsersParams {
  username?: string;
  userType?: OntologyAdminUserType;
}

/** 用户列表响应项。 */
export interface GetOntologyAdminUserItem {
  id: number;
  username: string;
  userType: OntologyAdminUserType;
  openapiKey?: string;
  picture?: string;
  spaceRoles: PostOntologyAdminUserSpaceRoleData[];
  createTime?: string;
  updateTime?: string;
}

/** 用户列表响应数据。 */
export type GetOntologyAdminUsersData = GetOntologyAdminUserItem[];
