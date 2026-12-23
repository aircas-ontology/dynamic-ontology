import type { PostOntologyAdminUserSpaceRole } from "./postOntologyAdminUsersType";

/** 编辑用户请求参数。 */
export interface PutOntologyAdminUserParams {
  picture?: string;
  spaceRoles?: PostOntologyAdminUserSpaceRole[] | null;
}

/** 编辑用户响应数据。 */
export type PutOntologyAdminUserData = null;
