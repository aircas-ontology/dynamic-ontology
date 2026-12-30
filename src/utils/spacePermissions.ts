import type { LoginData, ManagementWorkspaceTab } from "@/types";

type Resource = "SPACE" | "OBJECT" | "RELATION" | "FUNCTION" | "ACTION" | "SCHEDULE";
export const workspaceResources: Record<ManagementWorkspaceTab, Resource> = {
  object: "OBJECT",
  relation: "RELATION",
  "function-operator": "FUNCTION",
  behavior: "ACTION",
  "behavior-schedule": "SCHEDULE",
};

/**
 * @description 平台管理员或至少管理一个空间的用户可见用户权限菜单。
 * @param login 当前会话权限。
 * @returns 是否展示用户权限菜单。
 */
export function canShowUserPermissionMenu(login: LoginData): boolean {
  return login.role === "PLATFORM_ADMIN" || login.spacePermissions?.some((entry) => entry.role === "SPACE_ADMIN") === true;
}

/**
 * @description 判断当前登录用户是否可以创建对象空间。
 * @param login 当前会话权限。
 * @returns 平台管理员可创建对象空间。
 */
export function canCreateOntologySpace(login: LoginData): boolean {
  return login.role === "PLATFORM_ADMIN";
}

/**
 * @description 仅平台管理员可见系统日志菜单。
 * @param login 当前会话权限。
 * @returns 是否展示系统日志菜单。
 */
export function canShowSystemLogMenu(login: LoginData): boolean {
  return login.role === "PLATFORM_ADMIN";
}

/**
 * @description 非平台管理员访问系统日志页时重定向到空间管理。
 * @param login 当前会话权限。
 * @returns 重定向目标；平台管理员放行时返回 undefined。
 */
export function resolveSystemLogRouteRedirect(login: LoginData): { name: "OntologySpaceManagement" } | undefined {
  if (canShowSystemLogMenu(login)) return undefined;
  return { name: "OntologySpaceManagement" };
}

/**
 * @description 匹配当前空间的授权记录并判断平台或空间管理员身份。
 * @param spaceId 空间标识。
 * @param login 当前会话权限。
 * @returns 空间授权和管理员标记。
 */
export function resolveSpaceMembership(spaceId: string | number, login: LoginData) {
  const entry = login.spacePermissions?.find((item) => String(item.spaceId) === String(spaceId));
  return { entry, isAdmin: login.role === "PLATFORM_ADMIN" || entry?.role === "SPACE_ADMIN" };
}

/**
 * @description 按管理员身份展示用户类型，普通用户的写权限不影响身份。
 * @param spaceId 列表行的空间标识。
 * @param login 当前会话权限。
 * @returns 当前用户在该空间的身份名称。
 */
export function resolveSpaceUserType(spaceId: string | number, login: LoginData) {
  return resolveSpaceMembership(spaceId, login).isAdmin ? "管理员" : "普通用户";
}

/**
 * @description 按当前空间判断资源访问，写权限同时允许查看。
 * @param spaceId 路由或列表空间标识。
 * @param resource 资源类型。
 * @param login 当前会话权限。
 * @returns 查看和修改能力。
 */
export function resolveSpaceAccess(spaceId: string | number, resource: Resource, login: LoginData) {
  const { entry, isAdmin } = resolveSpaceMembership(spaceId, login);
  const write = isAdmin || !!entry?.permissions?.includes(resource + "_WRITE");
  return { read: write || !!entry?.permissions?.includes(resource + "_READ"), write };
}

/**
 * @description 浏览和管理共用进入规则，管理员、空间可写或空间可读且另有权限时允许进入。
 * @param spaceId 目标空间标识。
 * @param login 当前登录权限。
 * @returns 是否允许从当前入口进入空间。
 */
export function canEnterSpace(spaceId: string | number, login: LoginData): boolean {
  const { entry, isAdmin } = resolveSpaceMembership(spaceId, login);
  if (isAdmin) return true;
  const codes = entry?.permissions ?? [];
  return codes.includes("SPACE_WRITE") || (codes.includes("SPACE_READ") && codes.some((code) => code !== "SPACE_READ"));
}
