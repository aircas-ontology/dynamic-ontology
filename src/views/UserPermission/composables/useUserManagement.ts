import { isUserPermissionAdmin } from "../../../utils/userPermissionAdmin.ts";
import { onScopeDispose, ref } from "vue";
import type {
  OntologyAdminUserType,
  UserPermissionCreateStatus,
  UserPermissionCreateUserDraft,
  UserPermissionListStatus,
  UserPermissionSpaceRoleAssignment,
  UserPermissionUserItem,
  UserPermissionRoleItem,
  UserPermissionSpaceOption,
} from "@/types";
import { deleteOntologyAdminUserInterface, getOntologyAdminUsersInterface, putOntologyAdminUserInterface, putOntologyAdminUserPasswordInterface } from "@/apis";
import { listRoleManagementRoles } from "../utils/roleManagementMockStore.ts";
import {
  createUserManagementUser,
  deleteUserManagementUser,
  formatUserManagementCreatedTime,
  listUserManagementSpaces,
  resolveUserManagementRowKey,
  updateUserManagementUser,
  validateUserManagementCreateDraft,
  validateUserManagementSpaceRoles,
} from "../utils/userManagementMockStore.ts";

/** 用户管理可注入的列表查询与命令实现，便于测试替换。 */
export interface UseUserManagementOptions {
  currentUsername?: string | null;
  preventSelfEdit?: boolean;
  listUsers?: (keyword?: string, userType?: OntologyAdminUserType) => Promise<UserPermissionUserItem[]>;
  createUser?: (draft: UserPermissionCreateUserDraft) => Promise<UserPermissionUserItem>;
  updateUser?: (
    rowKey: string,
    spaceRoles: UserPermissionSpaceRoleAssignment[],
    picture: string,
    roles: UserPermissionRoleItem[],
  ) => Promise<UserPermissionUserItem>;
  deleteUser?: (rowKey: string) => Promise<void>;
  resetPassword?: (userId: number, password: string) => Promise<void>;
  canManageSpace?: (spaceId: string) => boolean;
  listSpaces?: () => UserPermissionSpaceOption[];
  listRoles?: () => UserPermissionRoleItem[];
}

/**
 * @description 按可选条件查询用户列表。
 * @param username 已去除首尾空格的用户名关键词。
 * @param userType 用户类型。
 * @returns 当前用户列表。
 */
async function listOntologyAdminUsers(username?: string, userType?: OntologyAdminUserType): Promise<UserPermissionUserItem[]> {
  const response = await getOntologyAdminUsersInterface({ ...(username ? { username } : {}), ...(userType ? { userType } : {}) });
  return response.data
    .slice()
    .sort((left, right) => right.id - left.id)
    .map((user) => ({
      id: user.id,
      username: user.username,
      apiKey: user.openapiKey ?? "",
      picture: user.picture,
      userKind: user.userType === "OPENAPI_USER" ? "openapi" : "ui",
      createdTime: formatUserManagementCreatedTime(user.createTime ?? ""),
      spaceRoles: user.spaceRoles.map((assignment) => ({
        spaceId: assignment.spaceId === null ? "" : String(assignment.spaceId),
        roleId: assignment.roleId === undefined ? assignment.roleCode : String(assignment.roleId),
        roleCode: assignment.roleCode,
        spaceDisplayName: assignment.spaceDisplayName,
        roleName: assignment.roleName,
      })),
    }));
}

/**
 * @description 向内存 mock 新增用户；后续接入真实接口后改为请求后台。
 * @param draft 新增用户草稿。
 * @returns 新增后的用户项。
 */
async function createMockUserManagementUser(draft: UserPermissionCreateUserDraft): Promise<UserPermissionUserItem> {
  return createUserManagementUser(draft);
}

/**
 * @description 向内存 mock 更新用户空间角色；后续接入真实接口后改为请求后台。
 * @param rowKey 用户行主键。
 * @param spaceRoles 新的空间角色分配。
 * @returns 更新后的用户项。
 */
async function updateMockUserManagementUser(
  rowKey: string,
  spaceRoles: UserPermissionSpaceRoleAssignment[],
  _picture: string,
): Promise<UserPermissionUserItem> {
  return updateUserManagementUser(rowKey, spaceRoles);
}

/**
 * @description 整体替换空间绑定，保留原绑定的角色编码，表单行使用当前选择的角色。
 * @param rowKey 用户标识。
 * @param spaceRoles 合并后的空间绑定。
 * @param picture 用户头像。
 * @param roles 可选角色。
 * @returns 更新后的用户信息。
 */
async function updateOntologyAdminUser(
  rowKey: string,
  spaceRoles: UserPermissionSpaceRoleAssignment[],
  picture: string,
  roles: UserPermissionRoleItem[],
): Promise<UserPermissionUserItem> {
  const roleBindings = spaceRoles.map((assignment) => {
    const roleCode = assignment.roleCode || roles.find((item) => item.id === assignment.roleId)?.roleCode;
    if (!roleCode) throw new Error("角色编码不存在");
    return { spaceId: Number(assignment.spaceId), roleCode };
  });
  await putOntologyAdminUserInterface(Number(rowKey), { picture, spaceRoles: roleBindings });
  return { username: "", apiKey: "", userKind: "ui", createdTime: "", spaceRoles };
}

/**
 * @description 从内存 mock 删除用户；后续接入真实接口后改为请求后台。
 * @param rowKey 用户行主键。
 * @returns 删除完成后结束。
 */
async function deleteMockUserManagementUser(rowKey: string): Promise<void> {
  deleteUserManagementUser(rowKey);
}

/** @description 通过后台接口删除用户。 */
async function deleteOntologyAdminUser(rowKey: string): Promise<void> {
  await deleteOntologyAdminUserInterface(Number(rowKey));
}

/** @description 通过后台接口重置界面用户密码。 */
async function resetOntologyAdminUserPassword(userId: number, password: string): Promise<void> {
  await putOntologyAdminUserPasswordInterface(userId, { password });
}

/**
 * @description 管理用户列表查询、新增、编辑空间角色和删除，处理加载、空态、错误与重复提交。
 * @param options 可选实现；默认使用页面内存 mock。
 * @returns 用户管理页面状态与操作方法。
 */
export function useUserManagement(options: UseUserManagementOptions = {}) {
  const currentUsername = options.currentUsername?.trim();
  const listUsers = options.listUsers ?? listOntologyAdminUsers;
  const createUser = options.createUser ?? createMockUserManagementUser;
  const updateUser = options.updateUser ?? updateOntologyAdminUser;
  const deleteUser = options.deleteUser ?? deleteOntologyAdminUser;
  const resetPassword = options.resetPassword ?? resetOntologyAdminUserPassword;
  const listSpaces = options.listSpaces ?? listUserManagementSpaces;
  const listRoles = options.listRoles ?? listRoleManagementRoles;
  const users = ref<UserPermissionUserItem[]>([]);
  const listStatus = ref<UserPermissionListStatus>("loading");
  const listError = ref("");
  const createStatus = ref<UserPermissionCreateStatus>("idle");
  const createError = ref("");
  const editStatus = ref<UserPermissionCreateStatus>("idle");
  const editError = ref("");
  const deleteStatus = ref<UserPermissionCreateStatus>("idle");
  const deleteError = ref("");
  let disposed = false;
  let listPending: Promise<void> | null = null;
  let currentUserType: OntologyAdminUserType | "" = "";
  let listRequestId = 0;
  let currentKeyword = "";

  onScopeDispose(() => {
    disposed = true;
  });

  /**
   * @description 仅用非空登录用户名识别本人，避免匹配无用户名的 OpenAPI 用户。
   * @param user 列表中的用户。
   * @returns 是否为当前登录用户。
   */
  function isCurrentUser(user: UserPermissionUserItem): boolean {
    return Boolean(currentUsername) && user.username === currentUsername;
  }

  /**
   * @description 保护 admin 账号，并限制空间管理员编辑本人。
   * @param user 待编辑用户。
   * @returns 禁止编辑的原因，允许时返回空字符串。
   */
  function getEditRestriction(user: UserPermissionUserItem): string {
    if (isUserPermissionAdmin(user.username)) return "管理员不可修改";
    return options.preventSelfEdit && isCurrentUser(user) ? "空间管理员不能编辑自己" : "";
  }

  /**
   * @description 加载用户列表并将命中的本人置顶，复用重复请求并忽略过期结果。
   * @param keyword 用户名查询关键词。
   * @param userType 用户类型，空字符串表示全部，省略时沿用当前条件。
   * @returns 列表加载完成后结束。
   */
  async function loadUserManagementUsers(keyword = currentKeyword, userType: OntologyAdminUserType | "" = currentUserType): Promise<void> {
    const normalizedKeyword = keyword.trim();
    if (listPending && normalizedKeyword === currentKeyword && userType === currentUserType) return listPending;
    currentKeyword = normalizedKeyword;
    currentUserType = userType;

    const requestId = ++listRequestId;
    listStatus.value = "loading";
    listError.value = "";

    listPending = (async () => {
      try {
        const nextUsers = await listUsers(currentKeyword, currentUserType || undefined);
        if (disposed || requestId !== listRequestId) return;
        const currentUser = nextUsers.find(isCurrentUser);
        users.value = currentUser && currentUser !== nextUsers[0] ? [currentUser, ...nextUsers.filter((user) => user !== currentUser)] : nextUsers;
        listStatus.value = nextUsers.length > 0 ? "success" : "empty";
      } catch (cause: unknown) {
        if (disposed || requestId !== listRequestId) return;
        users.value = [];
        listStatus.value = "error";
        listError.value = cause instanceof Error ? cause.message : "用户列表加载失败";
      } finally {
        if (requestId === listRequestId) {
          listPending = null;
        }
      }
    })();

    return listPending;
  }

  /**
   * @description 提交新增用户；校验失败或提交中时返回 false，成功后刷新列表。
   * @param draft 新增用户草稿。
   * @returns 新增成功返回 true。
   */
  async function submitCreateUserManagementUser(draft: UserPermissionCreateUserDraft): Promise<boolean> {
    if (createStatus.value === "submitting") return false;

    const validationError = validateUserManagementCreateDraft(draft, users.value, listSpaces(), listRoles());
    if (validationError) {
      createStatus.value = "error";
      createError.value = validationError;
      return false;
    }

    createStatus.value = "submitting";
    createError.value = "";

    try {
      const createdUser = await createUser({
        userKind: draft.userKind,
        username: draft.username,
        password: draft.password,
        picture: draft.picture,
        spaceRoles: draft.spaceRoles.map((assignment) => ({ spaceId: assignment.spaceId, roleId: assignment.roleId })),
      });
      if (disposed) return false;
      if (currentKeyword || currentUserType) {
        await loadUserManagementUsers();
        if (disposed) return false;
      } else {
        users.value = [...users.value, createdUser];
        listStatus.value = "success";
      }
      createStatus.value = "success";
      return true;
    } catch (cause: unknown) {
      if (disposed) return false;
      createStatus.value = "error";
      createError.value = cause instanceof Error ? cause.message : "新增用户失败";
      return false;
    }
  }

  /**
   * @description 提交用户空间角色变更，校验失败或提交中时返回 false。
   * @param rowKey 用户行主键。
   * @param spaceRoles 新的空间角色分配。
   * @returns 更新成功返回 true。
   */
  async function submitUpdateUserManagementUser(
    rowKey: string,
    spaceRoles: UserPermissionSpaceRoleAssignment[],
    picture: string,
    password: string,
  ): Promise<boolean> {
    if (editStatus.value === "submitting") return false;

    const target = users.value.find((user) => resolveUserManagementRowKey(user) === rowKey);
    if (!target) {
      editStatus.value = "error";
      editError.value = "用户不存在";
      return false;
    }

    const validationError =
      getEditRestriction(target) || validateUserManagementSpaceRoles(target.userKind, spaceRoles, listSpaces(), listRoles(), target.spaceRoles);
    if (validationError) {
      editStatus.value = "error";
      editError.value = validationError;
      return false;
    }

    editStatus.value = "submitting";
    editError.value = "";

    try {
      const managed = spaceRoles.map(({ spaceId, roleId, roleCode }) => (roleId ? { spaceId, roleId } : { spaceId, roleId, roleCode }));
      const preserved = target.spaceRoles.filter(({ spaceId }) => spaceId && options.canManageSpace?.(spaceId) === false);
      await updateUser(String(target.id), [...managed, ...preserved], picture, listRoles());
      if (password) await resetPassword(Number(target.id), password);
      if (disposed) return false;
      await loadUserManagementUsers();
      if (disposed) return false;
      editStatus.value = "success";
      return true;
    } catch (cause: unknown) {
      if (disposed) return false;
      editStatus.value = "error";
      editError.value = cause instanceof Error ? cause.message : "编辑用户失败";
      return false;
    }
  }

  /**
   * @description 删除用户，禁止删除 admin 和当前登录用户，拦截重复提交。
   * @param rowKey 用户行主键。
   * @returns 删除成功返回 true。
   */
  async function submitDeleteUserManagementUser(rowKey: string): Promise<boolean> {
    if (deleteStatus.value === "submitting") return false;

    const target = users.value.find((user) => resolveUserManagementRowKey(user) === rowKey);
    if (!target) {
      deleteStatus.value = "error";
      deleteError.value = "用户不存在";
      return false;
    }

    const protectedAdmin = isUserPermissionAdmin(target.username);
    if (protectedAdmin || isCurrentUser(target)) {
      deleteStatus.value = "error";
      deleteError.value = protectedAdmin ? "管理员不可删除" : "不能删除当前登录用户";
      return false;
    }

    deleteStatus.value = "submitting";
    deleteError.value = "";

    try {
      await deleteUser(String(target.id));
      if (disposed) return false;
      await loadUserManagementUsers();
      if (disposed) return false;
      deleteStatus.value = "success";
      return true;
    } catch (cause: unknown) {
      if (disposed) return false;
      deleteStatus.value = "error";
      deleteError.value = cause instanceof Error ? cause.message : "删除用户失败";
      return false;
    }
  }

  return {
    users,
    isCurrentUser,
    getEditRestriction,
    listStatus,
    listError,
    createStatus,
    createError,
    editStatus,
    editError,
    deleteStatus,
    deleteError,
    loadUserManagementUsers,
    submitCreateUserManagementUser,
    submitUpdateUserManagementUser,
    submitDeleteUserManagementUser,
  };
}
