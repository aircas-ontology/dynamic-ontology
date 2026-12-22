import { onScopeDispose, ref } from "vue";
import type {
  UserPermissionAccessLevel,
  UserPermissionCreateStatus,
  UserPermissionListStatus,
  UserPermissionResourceAccess,
  UserPermissionResourceKey,
  UserPermissionRoleItem,
} from "@/types";
import {
  createDefaultRoleResourceAccess,
  createRoleManagementRole,
  deleteRoleManagementRole,
  listRoleManagementRoles,
  updateRoleManagementAccess,
  updateRoleManagementRole,
  validateRoleManagementDisplayName,
} from "../utils/roleManagementMockStore.ts";
import { hasUserManagementRoleAssignment } from "../utils/userManagementMockStore.ts";

/** 角色管理可注入的列表与命令实现，便于测试替换。 */
export interface UseRoleManagementOptions {
  listRoles?: () => Promise<UserPermissionRoleItem[]>;
  createRole?: (displayName: string, permissions: UserPermissionResourceAccess) => Promise<UserPermissionRoleItem>;
  updateAccess?: (roleId: string, resourceKey: UserPermissionResourceKey, accessLevel: UserPermissionAccessLevel) => UserPermissionRoleItem;
  updateRole?: (roleId: string, displayName: string, permissions: UserPermissionResourceAccess) => Promise<UserPermissionRoleItem>;
  deleteRole?: (roleId: string) => Promise<void>;
  hasRoleAssignment?: (roleId: string) => boolean;
}

/**
 * @description 读取内存 mock 角色列表；后续接入真实接口后改为请求后台。
 * @returns 当前角色列表。
 */
async function listMockRoleManagementRoles(): Promise<UserPermissionRoleItem[]> {
  return listRoleManagementRoles();
}

/**
 * @description 向内存 mock 新增自定义角色；后续接入真实接口后改为请求后台。
 * @param displayName 角色名称。
 * @param permissions 六类资源权限。
 * @returns 新增后的角色项。
 */
async function createMockRoleManagementRole(displayName: string, permissions: UserPermissionResourceAccess): Promise<UserPermissionRoleItem> {
  return createRoleManagementRole(displayName, permissions);
}

/**
 * @description 向内存 mock 更新自定义角色；后续接入真实接口后改为请求后台。
 * @param roleId 目标角色 id。
 * @param displayName 角色名称。
 * @param permissions 六类资源权限。
 * @returns 更新后的角色项。
 */
async function updateMockRoleManagementRole(roleId: string, displayName: string, permissions: UserPermissionResourceAccess): Promise<UserPermissionRoleItem> {
  return updateRoleManagementRole(roleId, displayName, permissions);
}

/**
 * @description 从内存 mock 删除自定义角色；后续接入真实接口后改为请求后台。
 * @param roleId 目标角色 id。
 * @returns 删除完成后结束。
 */
async function deleteMockRoleManagementRole(roleId: string): Promise<void> {
  deleteRoleManagementRole(roleId);
}

/**
 * @description 管理角色列表、新建自定义角色、编辑、删除和权限切换。
 * @param options 可选实现；默认使用页面内存 mock。
 * @returns 角色管理页面状态与操作方法。
 */
export function useRoleManagement(options: UseRoleManagementOptions = {}) {
  const listRoles = options.listRoles ?? listMockRoleManagementRoles;
  const createRole = options.createRole ?? createMockRoleManagementRole;
  const updateAccess = options.updateAccess ?? updateRoleManagementAccess;
  const updateRole = options.updateRole ?? updateMockRoleManagementRole;
  const deleteRole = options.deleteRole ?? deleteMockRoleManagementRole;
  const hasRoleAssignment = options.hasRoleAssignment ?? hasUserManagementRoleAssignment;
  const roles = ref<UserPermissionRoleItem[]>([]);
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
   * @description 加载角色列表；进行中的重复调用复用同一请求。
   * @returns 列表加载完成后结束。
   */
  async function loadRoleManagementRoles(): Promise<void> {
    if (listPending) return listPending;

    const requestId = ++listRequestId;
    listStatus.value = "loading";
    listError.value = "";

    listPending = (async () => {
      try {
        const nextRoles = await listRoles();
        if (disposed || requestId !== listRequestId) return;
        roles.value = nextRoles;
        listStatus.value = nextRoles.length > 0 ? "success" : "empty";
      } catch (cause: unknown) {
        if (disposed || requestId !== listRequestId) return;
        roles.value = [];
        listStatus.value = "error";
        listError.value = cause instanceof Error ? cause.message : "角色列表加载失败";
      } finally {
        if (requestId === listRequestId) listPending = null;
      }
    })();

    return listPending;
  }

  /**
   * @description 提交新建自定义角色；校验失败或提交中时返回 false。
   * @param displayName 角色名称。
   * @param permissions 六类资源权限；缺省时全部为读。
   * @returns 新增成功返回 true。
   */
  async function submitCreateRoleManagementRole(
    displayName: string,
    permissions: UserPermissionResourceAccess = createDefaultRoleResourceAccess(),
  ): Promise<boolean> {
    if (createStatus.value === "submitting") return false;

    const validationError = validateRoleManagementDisplayName(displayName, roles.value);
    if (validationError) {
      createStatus.value = "error";
      createError.value = validationError;
      return false;
    }

    createStatus.value = "submitting";
    createError.value = "";

    try {
      await createRole(displayName.trim(), permissions);
      if (disposed) return false;
      await loadRoleManagementRoles();
      if (disposed) return false;
      createStatus.value = "success";
      return true;
    } catch (cause: unknown) {
      if (disposed) return false;
      createStatus.value = "error";
      createError.value = cause instanceof Error ? cause.message : "新建角色失败";
      return false;
    }
  }

  /**
   * @description 更新自定义角色某一类资源权限，并同步到当前列表状态。
   * @param roleId 目标角色 id。
   * @param resourceKey 资源键。
   * @param accessLevel 读或写。
   * @returns 无返回值。
   */
  function updateRoleAccess(roleId: string, resourceKey: UserPermissionResourceKey, accessLevel: UserPermissionAccessLevel): void {
    try {
      updateAccess(roleId, resourceKey, accessLevel);
      roles.value = listRoleManagementRoles();
    } catch (cause: unknown) {
      createError.value = cause instanceof Error ? cause.message : "更新权限失败";
    }
  }

  /**
   * @description 提交编辑自定义角色；校验失败、内置角色或提交中时返回 false。
   * @param roleId 目标角色 id。
   * @param displayName 角色名称。
   * @param permissions 六类资源权限。
   * @returns 更新成功返回 true。
   */
  async function submitUpdateRoleManagementRole(roleId: string, displayName: string, permissions: UserPermissionResourceAccess): Promise<boolean> {
    if (editStatus.value === "submitting") return false;

    const target = roles.value.find((role) => role.id === roleId);
    if (!target) {
      editStatus.value = "error";
      editError.value = "角色不存在";
      return false;
    }
    if (target.kind === "builtin") {
      editStatus.value = "error";
      editError.value = "内置角色不可修改";
      return false;
    }

    const validationError = validateRoleManagementDisplayName(displayName, roles.value, roleId);
    if (validationError) {
      editStatus.value = "error";
      editError.value = validationError;
      return false;
    }

    editStatus.value = "submitting";
    editError.value = "";

    try {
      await updateRole(roleId, displayName.trim(), permissions);
      if (disposed) return false;
      await loadRoleManagementRoles();
      if (disposed) return false;
      editStatus.value = "success";
      return true;
    } catch (cause: unknown) {
      if (disposed) return false;
      editStatus.value = "error";
      editError.value = cause instanceof Error ? cause.message : "编辑角色失败";
      return false;
    }
  }

  /**
   * @description 删除自定义角色；内置、占用中或提交中时返回 false。
   * @param roleId 目标角色 id。
   * @returns 删除成功返回 true。
   */
  async function submitDeleteRoleManagementRole(roleId: string): Promise<boolean> {
    if (deleteStatus.value === "submitting") return false;

    const target = roles.value.find((role) => role.id === roleId);
    if (!target) {
      deleteStatus.value = "error";
      deleteError.value = "角色不存在";
      return false;
    }
    if (target.kind === "builtin") {
      deleteStatus.value = "error";
      deleteError.value = "内置角色不可删除";
      return false;
    }
    if (hasRoleAssignment(roleId)) {
      deleteStatus.value = "error";
      deleteError.value = "角色使用中，无法删除";
      return false;
    }

    deleteStatus.value = "submitting";
    deleteError.value = "";

    try {
      await deleteRole(roleId);
      if (disposed) return false;
      await loadRoleManagementRoles();
      if (disposed) return false;
      deleteStatus.value = "success";
      return true;
    } catch (cause: unknown) {
      if (disposed) return false;
      deleteStatus.value = "error";
      deleteError.value = cause instanceof Error ? cause.message : "删除角色失败";
      return false;
    }
  }

  return {
    roles,
    listStatus,
    listError,
    createStatus,
    createError,
    editStatus,
    editError,
    deleteStatus,
    deleteError,
    loadRoleManagementRoles,
    submitCreateRoleManagementRole,
    submitUpdateRoleManagementRole,
    submitDeleteRoleManagementRole,
    updateRoleAccess,
  };
}
