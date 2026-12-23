import type {
  UserPermissionCreateUserDraft,
  UserPermissionRoleItem,
  UserPermissionSpaceOption,
  UserPermissionSpaceRoleAssignment,
  UserPermissionUserItem,
  UserPermissionUserKind,
} from "@/types";
import { isUserPermissionAdmin } from "../../../utils/userPermissionAdmin.ts";
import { userPermissionSpaceOptionMock, userPermissionUserListMock } from "../../../mocks/userPermissionMock/userPermissionMock.ts";
import { listRoleManagementRoles } from "./roleManagementMockStore.ts";

const OPEN_API_KEY_PREFIX = "oak_";

/** 用户类型选项。 */
export const USER_PERMISSION_USER_KIND_OPTIONS: { value: UserPermissionUserKind; label: string }[] = [
  { value: "ui", label: "界面用户" },
  { value: "openapi", label: "openApi用户" },
];

let userManagementUsers: UserPermissionUserItem[] = cloneUserManagementUsers(userPermissionUserListMock);
let userManagementPasswords = new Map<string, string>();
let nextOpenApiSequence = resolveNextOpenApiSequence(userManagementUsers);

/**
 * @description 复制空间角色分配，避免调用方改写内存 mock。
 * @param spaceRoles 原始分配列表。
 * @returns 分配列表副本。
 */
function cloneSpaceRoles(spaceRoles: UserPermissionSpaceRoleAssignment[]): UserPermissionSpaceRoleAssignment[] {
  return spaceRoles.map((assignment) => ({ ...assignment }));
}

/**
 * @description 复制用户列表，避免调用方直接改写内存 mock。
 * @param users 原始用户列表。
 * @returns 用户列表副本。
 */
function cloneUserManagementUsers(users: UserPermissionUserItem[]): UserPermissionUserItem[] {
  return users.map((user) => ({
    id: user.id,
    username: user.username,
    apiKey: user.apiKey,
    picture: user.picture,
    userKind: user.userKind,
    createdTime: user.createdTime,
    spaceRoles: cloneSpaceRoles(user.spaceRoles),
  }));
}

/**
 * @description 解析用户列表行的稳定主键：界面用户用用户名，openApi 用户用 apiKey。
 * @param user 用户列表项。
 * @returns 非空主键。
 */
export function resolveUserManagementRowKey(user: UserPermissionUserItem): string {
  return user.username || user.apiKey;
}

/**
 * @description 从用户列表中去掉管理员，供用户管理页展示。
 * @param users 完整用户列表。
 * @returns 不含 admin 的用户列表副本。
 */
export function filterVisibleUserManagementUsers(users: UserPermissionUserItem[]): UserPermissionUserItem[] {
  return cloneUserManagementUsers(users.filter((user) => !isUserPermissionAdmin(user.username)));
}

/**
 * @description 从现有 apiKey 中解析下一个 openApi 序号。
 * @param users 当前用户列表。
 * @returns 下一个序号。
 */
function resolveNextOpenApiSequence(users: UserPermissionUserItem[]): number {
  const sequences = users
    .map((user) => {
      const match = /^oak_(\d+)$/.exec(user.apiKey);
      return match ? Number(match[1]) : 0;
    })
    .filter((value) => Number.isFinite(value));
  return (sequences.length > 0 ? Math.max(...sequences) : 0) + 1;
}

/**
 * @description 生成不与现有 apiKey 冲突的 openApi 密钥。
 * @param users 当前用户列表。
 * @returns 新的 `oak_<n>` apiKey。
 */
function createNextOpenApiKey(users: UserPermissionUserItem[]): string {
  let sequence = nextOpenApiSequence;
  let apiKey = `${OPEN_API_KEY_PREFIX}${String(sequence).padStart(3, "0")}`;
  while (users.some((user) => user.apiKey === apiKey)) {
    sequence += 1;
    apiKey = `${OPEN_API_KEY_PREFIX}${String(sequence).padStart(3, "0")}`;
  }
  nextOpenApiSequence = sequence + 1;
  return apiKey;
}

/**
 * @description 将日期或接口时间文本格式化为用户管理列表创建时间。
 * @param value 需要格式化的时间。
 * @returns `YYYY-MM-DD HH:mm:ss` 文本；无法解析时返回空字符串。
 */
export function formatUserManagementCreatedTime(value: Date | string): string {
  if (typeof value === "string") {
    const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(value.trim());
    if (!match) return "";
    return `${match[1]} ${match[2]}:${match[3]}:${match[4] ?? "00"}`;
  }
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  const hour = String(value.getHours()).padStart(2, "0");
  const minute = String(value.getMinutes()).padStart(2, "0");
  const second = String(value.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

/**
 * @description 将用户类型转换为列表展示文案。
 * @param userKind 用户类型。
 * @returns 界面用户或 openApi用户。
 */
export function formatUserManagementUserKindLabel(userKind: UserPermissionUserKind): string {
  return USER_PERMISSION_USER_KIND_OPTIONS.find((option) => option.value === userKind)?.label ?? "界面用户";
}

/**
 * @description 将空间角色分配格式化为列表摘要。
 * @param spaceRoles 空间角色分配。
 * @returns `空间 / 角色` 以中文分号连接的文本。
 */
export function formatUserManagementSpaceRoleSummary(spaceRoles: UserPermissionSpaceRoleAssignment[]): string {
  const spaces = listUserManagementSpaces();
  const roles = listRoleManagementRoles();
  return spaceRoles
    .map((assignment) => {
      const spaceName = assignment.spaceDisplayName ?? spaces.find((space) => space.spaceId === assignment.spaceId)?.displayName ?? assignment.spaceId;
      const roleName = assignment.roleName ?? roles.find((role) => role.id === assignment.roleId)?.displayName ?? assignment.roleId;
      return `${spaceName} / ${roleName}`;
    })
    .join("；");
}

/**
 * @description 判断单选值是否为合法用户类型。
 * @param value 待判断值。
 * @returns 是否为界面用户或 openApi 用户。
 */
export function isUserPermissionUserKind(value: unknown): value is UserPermissionUserKind {
  return value === "ui" || value === "openapi";
}

/**
 * @description 校验新增用户草稿：界面用户需用户名和密码；空间角色可选，已填写时校验空间和角色匹配关系。
 * @param draft 新增用户草稿。
 * @param users 当前用户列表。
 * @param spaces 可选空间。
 * @param roles 可选角色。
 * @returns 校验失败原因；通过时返回空字符串。
 */
export function validateUserManagementCreateDraft(
  draft: UserPermissionCreateUserDraft,
  users: UserPermissionUserItem[],
  spaces: UserPermissionSpaceOption[],
  roles: UserPermissionRoleItem[],
): string {
  if (!isUserPermissionUserKind(draft.userKind)) return "请选择用户类型";

  if (draft.userKind === "ui") {
    const normalizedUsername = draft.username.trim();
    if (!normalizedUsername) return "请输入用户名";
    if (users.some((user) => user.username === normalizedUsername)) return "用户名已存在";
    if (!draft.password) return "请输入密码";
  }

  return draft.spaceRoles.length === 0 ? "" : validateUserManagementSpaceRoles(draft.userKind, draft.spaceRoles, spaces, roles);
}

/**
 * @description 校验空间角色分配：至少一个空间、空间不重复、每空间一个合法角色且与用户类型匹配。
 * @param userKind 用户类型。
 * @param spaceRoles 空间角色分配。
 * @param spaces 可选空间。
 * @param roles 可选角色。
 * @returns 校验失败原因；通过时返回空字符串。
 */
export function validateUserManagementSpaceRoles(
  userKind: UserPermissionUserKind,
  spaceRoles: UserPermissionSpaceRoleAssignment[],
  spaces: UserPermissionSpaceOption[],
  roles: UserPermissionRoleItem[],
): string {
  if (spaceRoles.length === 0) return "请至少选择一个空间";

  const selectedSpaceIds = new Set<string>();
  for (const assignment of spaceRoles) {
    if (!assignment.spaceId) return "请至少选择一个空间";
    if (selectedSpaceIds.has(assignment.spaceId)) return "同一空间不能重复选择";
    selectedSpaceIds.add(assignment.spaceId);
    if (!spaces.some((space) => space.spaceId === assignment.spaceId)) return "空间不存在";
    if (!assignment.roleId) return "请为每个空间选择角色";
    const assignedRole = roles.find((role) => role.id === assignment.roleId);
    if (!assignedRole) return "角色不存在";
    if (assignedRole.audience !== userKind) {
      return userKind === "openapi" ? "openApi用户只能使用openApi角色" : "界面用户不能使用openApi角色";
    }
  }

  return "";
}

/**
 * @description 判断指定角色是否已被任一用户占用。
 * @param roleId 角色 id。
 * @returns 有用户分配该角色时返回 true。
 */
export function hasUserManagementRoleAssignment(roleId: string): boolean {
  const normalizedRoleId = roleId.trim();
  if (!normalizedRoleId) return false;
  return userManagementUsers.some((user) => user.spaceRoles.some((assignment) => assignment.roleId === normalizedRoleId));
}

/**
 * @description 读取当前内存中的可选空间。
 * @returns 空间选项副本。
 */
export function listUserManagementSpaces(): UserPermissionSpaceOption[] {
  return userPermissionSpaceOptionMock.map((space) => ({ ...space }));
}

/**
 * @description 读取当前内存中的用户管理列表。
 * @returns 用户列表副本。
 */
export function listUserManagementUsers(): UserPermissionUserItem[] {
  return cloneUserManagementUsers(userManagementUsers);
}

/**
 * @description 向内存 mock 新增用户；界面用户保存密码但不返回，openApi 用户自动生成 apiKey 且用户名为空。
 * @param draft 新增用户草稿。
 * @param createdAt 创建时间，默认当前时间。
 * @returns 新增后的用户项。
 */
export function createUserManagementUser(draft: UserPermissionCreateUserDraft, createdAt: Date = new Date()): UserPermissionUserItem {
  const spaces = listUserManagementSpaces();
  const roles = listRoleManagementRoles();
  const validationError = validateUserManagementCreateDraft(draft, userManagementUsers, spaces, roles);
  if (validationError) throw new Error(validationError);

  const createdUser: UserPermissionUserItem = {
    username: draft.userKind === "ui" ? draft.username.trim() : "",
    apiKey: draft.userKind === "openapi" ? createNextOpenApiKey(userManagementUsers) : "",
    userKind: draft.userKind,
    createdTime: formatUserManagementCreatedTime(createdAt),
    spaceRoles: cloneSpaceRoles(draft.spaceRoles),
  };
  if (draft.userKind === "ui") userManagementPasswords.set(createdUser.username, draft.password);
  userManagementUsers = [...userManagementUsers, createdUser];
  return {
    username: createdUser.username,
    apiKey: createdUser.apiKey,
    userKind: createdUser.userKind,
    createdTime: createdUser.createdTime,
    spaceRoles: cloneSpaceRoles(createdUser.spaceRoles),
  };
}

/**
 * @description 更新指定用户的空间角色；管理员拒绝修改。
 * @param rowKey 用户行主键。
 * @param spaceRoles 新的空间角色分配。
 * @returns 更新后的用户项。
 */
export function updateUserManagementUser(rowKey: string, spaceRoles: UserPermissionSpaceRoleAssignment[]): UserPermissionUserItem {
  const target = userManagementUsers.find((user) => resolveUserManagementRowKey(user) === rowKey);
  if (!target) throw new Error("用户不存在");
  if (isUserPermissionAdmin(target.username)) throw new Error("管理员不可修改");
  const validationError = validateUserManagementSpaceRoles(target.userKind, spaceRoles, listUserManagementSpaces(), listRoleManagementRoles());
  if (validationError) throw new Error(validationError);
  target.spaceRoles = cloneSpaceRoles(spaceRoles);
  return {
    username: target.username,
    apiKey: target.apiKey,
    userKind: target.userKind,
    createdTime: target.createdTime,
    spaceRoles: cloneSpaceRoles(target.spaceRoles),
  };
}

/**
 * @description 删除指定用户；管理员拒绝删除。
 * @param rowKey 用户行主键。
 * @returns 无返回值。
 */
export function deleteUserManagementUser(rowKey: string): void {
  const target = userManagementUsers.find((user) => resolveUserManagementRowKey(user) === rowKey);
  if (!target) throw new Error("用户不存在");
  if (isUserPermissionAdmin(target.username)) throw new Error("管理员不可删除");
  if (target.userKind === "ui") userManagementPasswords.delete(target.username);
  userManagementUsers = userManagementUsers.filter((user) => resolveUserManagementRowKey(user) !== rowKey);
}

/**
 * @description 将内存 mock 恢复为初始演示数据，供测试隔离使用。
 * @returns 无返回值。
 */
export function resetUserManagementMockStore(): void {
  userManagementUsers = cloneUserManagementUsers(userPermissionUserListMock);
  userManagementPasswords = new Map();
  nextOpenApiSequence = resolveNextOpenApiSequence(userManagementUsers);
}
