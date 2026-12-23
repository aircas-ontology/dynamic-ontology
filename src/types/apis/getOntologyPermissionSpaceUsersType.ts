/** 空间用户权限列表项。 */
export interface GetOntologyPermissionSpaceUserItem {
  spaceId: number;
  userId: number;
  username: string;
  userType: "SYSTEM_USER" | "OPENAPI_USER";
  roleId?: number;
  roleCode?: string;
  roleName?: string;
  permissions: string[];
  grantedBy?: number;
  createTime?: string;
  updateTime?: string;
}

/** 空间用户权限列表响应数据。 */
export type GetOntologyPermissionSpaceUsersData = GetOntologyPermissionSpaceUserItem[];
