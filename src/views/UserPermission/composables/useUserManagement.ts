import { onScopeDispose, ref } from "vue";
import type {
  UserPermissionCreateStatus,
  UserPermissionCreateUserDraft,
  UserPermissionListStatus,
  UserPermissionSpaceRoleAssignment,
  UserPermissionUserItem,
} from "@/types";
import { isUserPermissionAdmin } from "../../../utils/userPermissionAdmin.ts";
import { listRoleManagementRoles } from "../utils/roleManagementMockStore.ts";
import {
  createUserManagementUser,
  deleteUserManagementUser,
  filterVisibleUserManagementUsers,
  listUserManagementSpaces,
  listUserManagementUsers,
  resolveUserManagementRowKey,
  updateUserManagementUser,
  validateUserManagementCreateDraft,
  validateUserManagementSpaceRoles,
} from "../utils/userManagementMockStore.ts";

/** 用户管理可注入的列表查询与命令实现，便于测试替换。 */
export interface UseUserManagementOptions {
  listUsers?: () => Promise<UserPermissionUserItem[]>;
  createUser?: (draft: UserPermissionCreateUserDraft) => Promise<UserPermissionUserItem>;
  updateUser?: (rowKey: string, spaceRoles: UserPermissionSpaceRoleAssignment[]) => Promise<UserPermissionUserItem>;
  deleteUser?: (rowKey: string) => Promise<void>;
}

/**
 * @description 读取内存 mock 用户列表；后续接入真实接口后改为请求后台。
 * @returns 当前用户列表。
 */
async function listMockUserManagementUsers(): Promise<UserPermissionUserItem[]> {
  return listUserManagementUsers();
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
async function updateMockUserManagementUser(rowKey: string, spaceRoles: UserPermissionSpaceRoleAssignment[]): Promise<UserPermissionUserItem> {
  return updateUserManagementUser(rowKey, spaceRoles);
}

/**
 * @description 从内存 mock 删除用户；后续接入真实接口后改为请求后台。
 * @param rowKey 用户行主键。
 * @returns 删除完成后结束。
 */
async function deleteMockUserManagementUser(rowKey: string): Promise<void> {
  deleteUserManagementUser(rowKey);
}

/**
 * @description 管理用户列表查询、新增、编辑空间角色和删除，处理加载、空态、错误与重复提交。
 * @param options 可选实现；默认使用页面内存 mock。
 * @returns 用户管理页面状态与操作方法。
 */
export function useUserManagement(options: UseUserManagementOptions = {}) {
  const listUsers = options.listUsers ?? listMockUserManagementUsers;
  const createUser = options.createUser ?? createMockUserManagementUser;
  const updateUser = options.updateUser ?? updateMockUserManagementUser;
  const deleteUser = options.deleteUser ?? deleteMockUserManagementUser;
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
  let listRequestId = 0;

  onScopeDispose(() => {
    disposed = true;
  });

  /**
   * @description 加载用户列表并隐藏管理员；进行中的重复调用复用同一请求，过期结果不会覆盖新状态。
   * @returns 列表加载完成后结束。
   */
  async function loadUserManagementUsers(): Promise<void> {
    if (listPending) return listPending;

    const requestId = ++listRequestId;
    listStatus.value = "loading";
    listError.value = "";

    listPending = (async () => {
      try {
        const nextUsers = filterVisibleUserManagementUsers(await listUsers());
        if (disposed || requestId !== listRequestId) return;
        users.value = nextUsers;
        listStatus.value = nextUsers.length > 0 ? "success" : "empty";
      } catch (cause: unknown) {
        if (disposed || requestId !== listRequestId) return;
        users.value = [];
        listStatus.value = "error";
        listError.value = cause instanceof Error ? cause.message : "用户列表加载失败";
      } finally {
        if (requestId === listRequestId) listPending = null;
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

    const validationError = validateUserManagementCreateDraft(draft, users.value, listUserManagementSpaces(), listRoleManagementRoles());
    if (validationError) {
      createStatus.value = "error";
      createError.value = validationError;
      return false;
    }

    createStatus.value = "submitting";
    createError.value = "";

    try {
      await createUser({
        userKind: draft.userKind,
        username: draft.username,
        password: draft.password,
        spaceRoles: draft.spaceRoles.map((assignment) => ({ spaceId: assignment.spaceId, roleId: assignment.roleId })),
      });
      if (disposed) return false;
      await loadUserManagementUsers();
      if (disposed) return false;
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
   * @description 提交更新用户空间角色；管理员、校验失败或提交中时返回 false。
   * @param rowKey 用户行主键。
   * @param spaceRoles 新的空间角色分配。
   * @returns 更新成功返回 true。
   */
  async function submitUpdateUserManagementUser(rowKey: string, spaceRoles: UserPermissionSpaceRoleAssignment[]): Promise<boolean> {
    if (editStatus.value === "submitting") return false;

    if (isUserPermissionAdmin(rowKey)) {
      editStatus.value = "error";
      editError.value = "管理员不可修改";
      return false;
    }

    const target = users.value.find((user) => resolveUserManagementRowKey(user) === rowKey);
    if (!target) {
      editStatus.value = "error";
      editError.value = "用户不存在";
      return false;
    }

    const validationError = validateUserManagementSpaceRoles(target.userKind, spaceRoles, listUserManagementSpaces(), listRoleManagementRoles());
    if (validationError) {
      editStatus.value = "error";
      editError.value = validationError;
      return false;
    }

    editStatus.value = "submitting";
    editError.value = "";

    try {
      await updateUser(
        rowKey,
        spaceRoles.map((assignment) => ({ spaceId: assignment.spaceId, roleId: assignment.roleId })),
      );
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
   * @description 删除用户；管理员、不存在或提交中时返回 false。
   * @param rowKey 用户行主键。
   * @returns 删除成功返回 true。
   */
  async function submitDeleteUserManagementUser(rowKey: string): Promise<boolean> {
    if (deleteStatus.value === "submitting") return false;

    if (isUserPermissionAdmin(rowKey)) {
      deleteStatus.value = "error";
      deleteError.value = "管理员不可删除";
      return false;
    }

    const target = users.value.find((user) => resolveUserManagementRowKey(user) === rowKey);
    if (!target) {
      deleteStatus.value = "error";
      deleteError.value = "用户不存在";
      return false;
    }

    deleteStatus.value = "submitting";
    deleteError.value = "";

    try {
      await deleteUser(rowKey);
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
