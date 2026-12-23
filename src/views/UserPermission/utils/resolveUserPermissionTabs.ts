import { isUserPermissionAdmin } from "../../../utils/userPermissionAdmin.ts";

/** 用户权限页 Tab 标识。 */
export type UserPermissionTabName = "user-management" | "space-user-management" | "role-management";

/** 用户权限页 Tab 展示项。 */
export interface UserPermissionTab {
  name: UserPermissionTabName;
  label: string;
}

const USER_PERMISSION_TABS: UserPermissionTab[] = [
  { name: "user-management", label: "用户管理" },
  { name: "space-user-management", label: "空间用户" },
  { name: "role-management", label: "角色管理" },
];

/**
 * @description 按登录用户名解析用户权限页可见 Tab。管理员可见用户管理和角色管理，其他用户不可见。
 * @param username 当前登录用户名；未登录时为 null。
 * @returns 当前用户可见的 Tab 列表。
 */
export function resolveUserPermissionTabs(username: string | null): UserPermissionTab[] {
  if (isUserPermissionAdmin(username)) return USER_PERMISSION_TABS;
  return [];
}

/**
 * @description 解析用户权限页默认激活 Tab。管理员默认用户管理。
 * @param username 当前登录用户名；未登录时为 null。
 * @returns 默认 Tab 标识。
 */
export function resolveUserPermissionDefaultTab(username: string | null): UserPermissionTabName {
  return resolveUserPermissionTabs(username)[0]?.name ?? "user-management";
}
