import type {
  UserPermissionAccessLevel,
  UserPermissionResourceAccess,
  UserPermissionResourceKey,
  UserPermissionResourceOption,
  UserPermissionRoleAudience,
  UserPermissionRoleItem,
  UserPermissionRoleKind,
} from "@/types";
import { userPermissionRoleListMock } from "../../../mocks/userPermissionMock/userPermissionMock.ts";

/**
 * @description 将角色适用用户类型转换为列表展示文案。
 * @param audience 角色适用用户类型。
 * @returns 界面用户角色或 openApi用户角色。
 */
export function formatRoleManagementAudienceLabel(audience: UserPermissionRoleAudience): string {
  return audience === "openapi" ? "openApi用户角色" : "界面用户角色";
}

/**
 * @description 将角色标识转换为列表展示文案。
 * @param kind 内置或自定义。
 * @returns 内置或自定义。
 */
export function formatRoleManagementKindLabel(kind: UserPermissionRoleKind): string {
  return kind === "builtin" ? "内置" : "自定义";
}

/** 角色管理六类资源展示选项。 */
export const USER_PERMISSION_RESOURCE_OPTIONS: UserPermissionResourceOption[] = [
  { key: "space", label: "空间" },
  { key: "object", label: "对象" },
  { key: "relation", label: "关系" },
  { key: "function", label: "函数" },
  { key: "behavior", label: "行为" },
  { key: "behaviorSchedule", label: "行为调度" },
];

let roleManagementRoles: UserPermissionRoleItem[] = cloneRoleManagementRoles(userPermissionRoleListMock);
let nextCustomRoleSequence = 1;

/**
 * @description 复制角色列表，避免调用方改写内存 mock。
 * @param roles 原始角色列表。
 * @returns 角色列表副本。
 */
function cloneRoleManagementRoles(roles: UserPermissionRoleItem[]): UserPermissionRoleItem[] {
  return roles.map((role) => ({ ...role, permissions: { ...role.permissions } }));
}

/**
 * @description 创建自定义角色默认权限，六类资源均为读。
 * @returns 默认权限配置。
 */
export function createDefaultRoleResourceAccess(): UserPermissionResourceAccess {
  return {
    space: "read",
    object: "read",
    relation: "read",
    function: "read",
    behavior: "read",
    behaviorSchedule: "read",
  };
}

/**
 * @description 校验角色名称；去除首尾空白后必须非空且不得与其他角色重复。
 * @param displayName 待校验角色名称。
 * @param roles 当前角色列表。
 * @param excludeRoleId 编辑时排除的当前角色 id。
 * @returns 校验失败原因；通过时返回空字符串。
 */
export function validateRoleManagementDisplayName(displayName: string, roles: UserPermissionRoleItem[], excludeRoleId = ""): string {
  const normalizedName = displayName.trim();
  if (!normalizedName) return "请输入角色名称";
  if (roles.some((role) => role.displayName === normalizedName && role.id !== excludeRoleId)) return "角色名称已存在";
  return "";
}

/**
 * @description 读取当前内存中的角色列表。
 * @returns 角色列表副本。
 */
export function listRoleManagementRoles(): UserPermissionRoleItem[] {
  return cloneRoleManagementRoles(roleManagementRoles);
}

/**
 * @description 向内存 mock 新增自定义角色；后续接入真实接口后删除。
 * @param displayName 角色名称。
 * @param permissions 六类资源权限，默认全部为读。
 * @returns 新增后的角色项。
 */
export function createRoleManagementRole(
  displayName: string,
  permissions: UserPermissionResourceAccess = createDefaultRoleResourceAccess(),
): UserPermissionRoleItem {
  const validationError = validateRoleManagementDisplayName(displayName, roleManagementRoles);
  if (validationError) throw new Error(validationError);

  const createdRole: UserPermissionRoleItem = {
    id: `role-custom-${nextCustomRoleSequence}`,
    displayName: displayName.trim(),
    kind: "custom",
    audience: "ui",
    permissions: { ...permissions },
  };
  nextCustomRoleSequence += 1;
  roleManagementRoles = [...roleManagementRoles, createdRole];
  return { ...createdRole, permissions: { ...createdRole.permissions } };
}

/**
 * @description 更新自定义角色某一类资源权限；内置角色拒绝修改。
 * @param roleId 目标角色 id。
 * @param resourceKey 资源键。
 * @param accessLevel 读或写。
 * @returns 更新后的角色项。
 */
export function updateRoleManagementAccess(
  roleId: string,
  resourceKey: UserPermissionResourceKey,
  accessLevel: UserPermissionAccessLevel,
): UserPermissionRoleItem {
  const target = roleManagementRoles.find((role) => role.id === roleId);
  if (!target) throw new Error("角色不存在");
  if (target.kind === "builtin") throw new Error("内置角色不可修改");
  target.permissions = { ...target.permissions, [resourceKey]: accessLevel };
  return { ...target, permissions: { ...target.permissions } };
}

/**
 * @description 更新自定义角色名称和六类资源权限；内置角色拒绝修改。
 * @param roleId 目标角色 id。
 * @param displayName 角色名称。
 * @param permissions 六类资源权限。
 * @returns 更新后的角色项。
 */
export function updateRoleManagementRole(roleId: string, displayName: string, permissions: UserPermissionResourceAccess): UserPermissionRoleItem {
  const target = roleManagementRoles.find((role) => role.id === roleId);
  if (!target) throw new Error("角色不存在");
  if (target.kind === "builtin") throw new Error("内置角色不可修改");
  const validationError = validateRoleManagementDisplayName(displayName, roleManagementRoles, roleId);
  if (validationError) throw new Error(validationError);
  target.displayName = displayName.trim();
  target.permissions = { ...permissions };
  return { ...target, permissions: { ...target.permissions } };
}

/**
 * @description 删除自定义角色；内置角色拒绝删除。
 * @param roleId 目标角色 id。
 * @returns 无返回值。
 */
export function deleteRoleManagementRole(roleId: string): void {
  const target = roleManagementRoles.find((role) => role.id === roleId);
  if (!target) throw new Error("角色不存在");
  if (target.kind === "builtin") throw new Error("内置角色不可删除");
  roleManagementRoles = roleManagementRoles.filter((role) => role.id !== roleId);
}

/**
 * @description 将角色内存 mock 恢复为初始演示数据。
 * @returns 无返回值。
 */
export function resetRoleManagementMockStore(): void {
  roleManagementRoles = cloneRoleManagementRoles(userPermissionRoleListMock);
  nextCustomRoleSequence = 1;
}
