import { postOntologyAdminRolesInterface } from "@/apis";
import type { UserPermissionResourceAccess, UserPermissionRoleItem } from "@/types";
import { appendRoleManagementRole, mapOntologyAdminRoleVoToRoleItem, mapResourceAccessToPermissionCodes } from "./roleManagementMockStore";

/**
 * @description 调用后台新建角色接口，并把返回的 RoleVO 写入当前角色列表。
 * @param displayName 角色名称。
 * @param permissions 六类资源权限。
 * @param roleCode 角色编码。
 * @returns 映射后的页面角色项。
 */
export async function createOntologyAdminRole(
  displayName: string,
  permissions: UserPermissionResourceAccess,
  roleCode: string,
): Promise<UserPermissionRoleItem> {
  const response = await postOntologyAdminRolesInterface({
    roleCode: roleCode.trim(),
    roleName: displayName.trim(),
    roleType: "USER",
    permissionCodes: mapResourceAccessToPermissionCodes(permissions),
  });
  return appendRoleManagementRole(mapOntologyAdminRoleVoToRoleItem(response.data));
}
