/** 用户权限页管理员登录用户名。 */
export const USER_PERMISSION_ADMIN_USERNAME = "admin";

/**
 * @description 判断登录用户名是否为管理员。去除首尾空白后与 admin 精确匹配，区分大小写。
 * @param username 当前登录用户名；未登录时为 null。
 * @returns 管理员返回 true。
 */
export function isUserPermissionAdmin(username: string | null): boolean {
  return typeof username === "string" && username.trim() === USER_PERMISSION_ADMIN_USERNAME;
}

/**
 * @description 非管理员访问用户权限页时重定向到空间管理。
 * @param username 当前登录用户名；未登录时为 null。
 * @returns 重定向目标；管理员放行时返回 undefined。
 */
export function resolveUserPermissionRouteRedirect(username: string | null): { name: "OntologySpaceManagement" } | undefined {
  if (isUserPermissionAdmin(username)) return undefined;
  return { name: "OntologySpaceManagement" };
}
