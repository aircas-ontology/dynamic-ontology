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
 * @description 按登录用户名解析用户权限页可见 Tab。所有已登录用户可见用户管理和空间用户，平台管理员和空间管理员额外可见角色管理。
 * @param username 当前登录用户名；未登录时为 null。
 * @param role 登录接口返回的全局角色。
 * @param spacePermissions 登录接口返回的空间授权。
 * @returns 当前用户可见的 Tab 列表。
 */
export function resolveUserPermissionTabs(username: string | null, role?: string, spacePermissions?: { role?: string }[]): UserPermissionTab[] {
  if (typeof username !== "string" || !username.trim()) return [];
  const canViewRoleManagement = role === "PLATFORM_ADMIN" || spacePermissions?.some((entry) => entry.role === "SPACE_ADMIN") === true;
  return canViewRoleManagement ? USER_PERMISSION_TABS : USER_PERMISSION_TABS.slice(0, 2);
}

/**
 * @description 解析用户权限页默认激活 Tab。所有已登录用户默认用户管理。
 * @param username 当前登录用户名；未登录时为 null。
 * @returns 默认 Tab 标识。
 */
export function resolveUserPermissionDefaultTab(username: string | null): UserPermissionTabName {
  return resolveUserPermissionTabs(username)[0]?.name ?? "user-management";
}
