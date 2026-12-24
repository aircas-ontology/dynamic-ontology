import { postOntologyAdminUsersInterface } from "@/apis";
import type { UserPermissionCreateUserDraft, UserPermissionRoleItem, UserPermissionUserItem } from "@/types";
import { formatUserManagementCreatedTime } from "./userManagementMockStore";

/**
 * @description 将新增用户表单提交到后台，并映射为页面用户项。
 * @param draft 用户表单草稿。
 * @param roles 当前角色选项，用于把角色 id 转换为角色编码。
 * @returns 创建后的用户页面项。
 */
export async function createOntologyAdminUser(draft: UserPermissionCreateUserDraft, roles: UserPermissionRoleItem[]): Promise<UserPermissionUserItem> {
  const response = await postOntologyAdminUsersInterface({
    username: draft.username.trim() || undefined,
    password: draft.password || undefined,
    userType: draft.userKind === "openapi" ? "OPENAPI_USER" : "SYSTEM_USER",
    picture: draft.picture || undefined,
    spaceRoles: draft.spaceRoles.map((assignment) => {
      const role = roles.find((item) => item.id === assignment.roleId);
      if (!role?.roleCode) throw new Error("角色编码不存在");
      return { spaceId: Number(assignment.spaceId), roleCode: role.roleCode };
    }),
  });
  const user = response.data;
  return {
    id: user.id,
    username: user.username,
    apiKey: user.openapiKey ?? "",
    userKind: user.userType === "OPENAPI_USER" ? "openapi" : "ui",
    createdTime: formatUserManagementCreatedTime(user.createTime ?? ""),
    spaceRoles: user.spaceRoles.map((assignment) => ({
      spaceId: assignment.spaceId === null ? "" : String(assignment.spaceId),
      roleId: assignment.roleId === undefined ? assignment.roleCode : String(assignment.roleId),
      roleCode: assignment.roleCode,
    })),
  };
}
