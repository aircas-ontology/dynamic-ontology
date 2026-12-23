import type {
  OntologyAdminPermissionCode,
  OntologyAdminRoleVo,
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

/**
 * @description 格式化角色更新时间，统一显示为 `YYYY-MM-DD HH-MM-SS`。
 * @param value 后端返回的更新时间文本。
 * @returns 格式化后的时间；无值或格式不匹配时返回空字符串。
 */
export function formatRoleManagementUpdateTime(value?: string): string {
  const match = value?.trim().match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2}):(\d{2})/);
  return match ? `${match[1]} ${match[2]}-${match[3]}-${match[4]}` : "";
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
  return roles.map((role) => ({
    ...role,
    permissions: { ...role.permissions },
    permissionDetails: role.permissionDetails?.map((item) => ({ ...item })) ?? [],
  }));
}

/** 资源键与读/写权限编码的对应关系。 */
const RESOURCE_PERMISSION_CODES: Record<UserPermissionResourceKey, Record<"read" | "write", OntologyAdminPermissionCode>> = {
  space: { read: "SPACE_READ", write: "SPACE_WRITE" },
  object: { read: "OBJECT_READ", write: "OBJECT_WRITE" },
  relation: { read: "RELATION_READ", write: "RELATION_WRITE" },
  function: { read: "FUNCTION_READ", write: "FUNCTION_WRITE" },
  behavior: { read: "ACTION_READ", write: "ACTION_WRITE" },
  behaviorSchedule: { read: "SCHEDULE_READ", write: "SCHEDULE_WRITE" },
};

/** 后台资源类型与页面资源键的对应关系。 */
const RESOURCE_TYPE_TO_KEY: Record<string, UserPermissionResourceKey> = {
  SPACE: "space",
  OBJECT: "object",
  RELATION: "relation",
  FUNCTION: "function",
  ACTION: "behavior",
  SCHEDULE: "behaviorSchedule",
};

/** 角色编码：大写字母开头，仅含大写字母、数字和下划线，长度 2~64。 */
const ROLE_CODE_PATTERN = /^[A-Z][A-Z0-9_]{1,63}$/;

/**
 * @description 创建自定义角色默认权限，六类资源均为不可查看。
 * @returns 默认权限配置。
 */
export function createDefaultRoleResourceAccess(): UserPermissionResourceAccess {
  return {
    space: "none",
    object: "none",
    relation: "none",
    function: "none",
    behavior: "none",
    behaviorSchedule: "none",
  };
}

/**
 * @description 校验角色编码格式。
 * @param roleCode 待校验角色编码。
 * @returns 校验失败原因；通过时返回空字符串。
 */
export function validateRoleManagementRoleCode(roleCode: string): string {
  const normalizedCode = roleCode.trim();
  if (!normalizedCode) return "请输入角色编码";
  if (!ROLE_CODE_PATTERN.test(normalizedCode)) return "角色编码只能包含大写字母、数字和下划线";
  return "";
}

/**
 * @description 校验行为写必须同时具备对象写和关系写。
 * @param permissions 六类资源权限。
 * @returns 校验失败原因；通过时返回空字符串。
 */
export function validateRoleManagementPermissionAccess(permissions: UserPermissionResourceAccess): string {
  if (permissions.behavior !== "write") return "";
  if (permissions.object !== "write") return "权限 行为写 需要同时选择 OBJECT_WRITE";
  if (permissions.relation !== "write") return "权限 行为写 需要同时选择 RELATION_WRITE";
  return "";
}

/**
 * @description 将页面三选一权限映射为后台权限编码数组；不可查看不提交。
 * @param permissions 六类资源权限。
 * @returns 权限编码数组。
 */
export function mapResourceAccessToPermissionCodes(permissions: UserPermissionResourceAccess): OntologyAdminPermissionCode[] {
  const permissionCodes: OntologyAdminPermissionCode[] = [];
  for (const resource of USER_PERMISSION_RESOURCE_OPTIONS) {
    const accessLevel = permissions[resource.key];
    if (accessLevel === "none") continue;
    permissionCodes.push(RESOURCE_PERMISSION_CODES[resource.key][accessLevel]);
  }
  return permissionCodes;
}

/**
 * @description 将后台角色 RoleVO 映射为页面角色列表项。
 * @param roleVo 后台角色详情。
 * @returns 页面角色列表项。
 */
export function mapOntologyAdminRoleVoToRoleItem(roleVo: OntologyAdminRoleVo): UserPermissionRoleItem {
  const permissions = createDefaultRoleResourceAccess();
  const permissionDetails = roleVo.permissions
    .slice()
    .sort((left, right) => (left.sortOrder ?? Number.MAX_SAFE_INTEGER) - (right.sortOrder ?? Number.MAX_SAFE_INTEGER));
  for (const item of permissionDetails) {
    const resourceKey = RESOURCE_TYPE_TO_KEY[item.resourceType];
    if (!resourceKey || !item.selected) continue;
    if (item.operation === "WRITE") {
      permissions[resourceKey] = "write";
      continue;
    }
    if (permissions[resourceKey] !== "write") permissions[resourceKey] = "read";
  }
  return {
    id: String(roleVo.id),
    displayName: roleVo.roleName,
    roleCode: roleVo.roleCode,
    kind: roleVo.isBuiltin ? "builtin" : "custom",
    audience: roleVo.roleType === "OPENAPI" ? "openapi" : "ui",
    permissions,
    permissionDetails,
    updateTime: roleVo.updateTime,
  };
}

/**
 * @description 将接口返回的角色插入当前内存列表，供列表刷新使用。
 * @param role 页面角色项。
 * @returns 插入后的角色项副本。
 */
export function appendRoleManagementRole(role: UserPermissionRoleItem): UserPermissionRoleItem {
  const createdRole: UserPermissionRoleItem = { ...role, permissions: { ...role.permissions } };
  roleManagementRoles = [...roleManagementRoles.filter((item) => item.id !== createdRole.id), createdRole];
  return { ...createdRole, permissions: { ...createdRole.permissions } };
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
 * @param permissions 六类资源权限，默认全部为不可查看。
 * @returns 新增后的角色项。
 */
export function createRoleManagementRole(
  displayName: string,
  permissions: UserPermissionResourceAccess = createDefaultRoleResourceAccess(),
  roleCode = "",
): UserPermissionRoleItem {
  const validationError = validateRoleManagementDisplayName(displayName, roleManagementRoles);
  if (validationError) throw new Error(validationError);

  const createdRole: UserPermissionRoleItem = {
    id: `role-custom-${nextCustomRoleSequence}`,
    displayName: displayName.trim(),
    roleCode: roleCode.trim() || undefined,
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
 * @param accessLevel 读、写或不可查看。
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
