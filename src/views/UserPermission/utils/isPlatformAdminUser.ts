import type { UserPermissionUserItem } from "@/types";

/**
 * @description 判断用户是否为平台管理员：spaceRoles 中任一项的 roleCode 为 PLATFORM_ADMIN。
 * @param user 用户列表项；缺失时视为非平台管理员。
 * @returns 是平台管理员时返回 true。
 */
export function isPlatformAdminUser(user: UserPermissionUserItem | null | undefined): boolean {
  if (!user || !Array.isArray(user.spaceRoles)) return false;
  return user.spaceRoles.some((assignment) => assignment.roleCode === "PLATFORM_ADMIN");
}
