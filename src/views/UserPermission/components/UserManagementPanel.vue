<template>
  <section class="user-management-panel" aria-label="用户管理">
    <div class="user-management-panel__toolbar">
      <form class="user-management-panel__search" @submit.prevent="handleUserSearch">
        <el-input v-model="keywordDraft" clearable placeholder="请输入用户名" @clear="handleUserSearch" />
        <el-select
          v-if="isPlatformAdmin"
          v-model="selectedUserType"
          class="user-management-panel__user-type-filter"
          ariaLabel="用户类型"
          placeholder="用户类型"
          @change="handleUserSearch"
        >
          <el-option label="全部用户" value="" />
          <el-option label="界面用户" value="SYSTEM_USER" />
          <el-option label="openApi用户" value="OPENAPI_USER" />
        </el-select>
        <el-button type="primary" native-type="submit">查询</el-button>
      </form>
      <el-button type="primary" @click="openCreateUserDialog">新增用户</el-button>
    </div>
    <div v-if="listStatus === 'loading'" class="user-management-panel__state" role="status">
      <AircasLoading>正在加载用户列表…</AircasLoading>
    </div>
    <div v-else-if="listStatus === 'error'" class="user-management-panel__state" role="alert">
      <span>{{ listError }}</span>
      <el-button type="primary" @click="handleUserSearch">重试</el-button>
    </div>
    <div v-else-if="listStatus === 'empty'" class="user-management-panel__state">暂无用户</div>
    <el-table v-else class="aircas-table--accent-header user-management-panel__table" :data="users" stripe :row-key="resolveUserManagementRowKey" height="100%">
      <el-table-column prop="username" label="用户名" min-width="180" show-overflow-tooltip>
        <template #default="{ row }">
          <div class="user-management-panel__username">
            <img
              v-if="asUserItem(row).picture && !isUserAvatarLoadFailed(asUserItem(row).picture ?? '')"
              :src="asUserItem(row).picture"
              alt=""
              class="user-management-panel__avatar"
              @error="markUserAvatarLoadFailed(asUserItem(row).picture ?? '')"
            />
            <span
              v-else-if="asUserItem(row).picture"
              class="user-management-panel__avatar user-management-panel__avatar--failed"
              role="img"
              aria-label="头像无法访问"
            >
              <el-icon :size="16"><Picture /></el-icon>
            </span>
            <span v-else class="user-management-panel__avatar user-management-panel__avatar--empty" aria-hidden="true"></span>
            <span class="user-management-panel__username-text">{{ asUserItem(row).username }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="用户类型" width="140">
        <template #default="{ row }">{{ formatUserManagementUserKindLabel(asUserItem(row).userKind) }}</template>
      </el-table-column>
      <el-table-column prop="createdTime" label="创建时间" width="180" />
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :disabled="isUserPermissionAdmin(asUserItem(row).username)" @click.stop="openPermissionDialog(asUserItem(row))"
            >查看权限</el-button
          >
          <el-button link type="primary" :disabled="!!getEditRestriction(asUserItem(row))" @click.stop="openEditUserDialog(asUserItem(row))">编辑</el-button>
          <el-button link type="danger" :disabled="isDeleteDisabled(asUserItem(row))" @click.stop="confirmDeleteUser(asUserItem(row))">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <UserManagementCreateDialog
      v-model="userDialogVisible"
      :busy="userDialogBusy"
      :error="userDialogError"
      :space-options="spaceOptions"
      :role-options="roleOptions"
      :editing-user="editingUser"
      :allow-open-api-user="isPlatformAdmin"
      @submit="submitUserForm"
    />
    <UserManagementPermissionDialog v-model="permissionDialogVisible" :user="permissionUser" />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Picture } from "@element-plus/icons-vue";
import AircasLoading from "@/components/AircasLoading.vue";
import { getOntologyAdminRolesInterface, getOntologySpaceListInterface } from "@/apis";
import type { OntologyAdminUserType, UserPermissionCreateUserDraft, UserPermissionRoleItem, UserPermissionSpaceOption, UserPermissionUserItem } from "@/types";
import UserManagementCreateDialog from "./UserManagementCreateDialog.vue";
import UserManagementPermissionDialog from "./UserManagementPermissionDialog.vue";
import { useUserManagement } from "../composables/useUserManagement";
import { formatUserManagementUserKindLabel, resolveUserManagementRowKey } from "../utils/userManagementMockStore";
import { createOntologyAdminUser } from "../utils/createOntologyAdminUser";
import { mapOntologyAdminRoleVoToRoleItem } from "../utils/roleManagementMockStore";
import { isUserPermissionAdmin } from "@/utils/userPermissionAdmin";
import { getLoginPermissions, getLoginUsername } from "@/utils/authToken";
import { resolveSpaceMembership } from "@/utils/spacePermissions";

const loginPermissions = getLoginPermissions();
const isPlatformAdmin = loginPermissions.role === "PLATFORM_ADMIN";
const editingUser = ref<UserPermissionUserItem | null>(null);
const allSpaceOptions = ref<UserPermissionSpaceOption[]>([]);
/**
 * @description 按登录授权判断空间是否允许分配，独立于异步加载的下拉列表。
 * @param spaceId 空间标识。
 * @returns 是否可管理该空间。
 */
function canManageSpace(spaceId: string): boolean {
  return resolveSpaceMembership(spaceId, loginPermissions).isAdmin;
}
const spaceOptions = computed(() => allSpaceOptions.value.filter((space) => canManageSpace(space.spaceId)));
const roleOptions = ref<UserPermissionRoleItem[]>([]);
let loadingOptions = false;
const {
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
} = useUserManagement({
  currentUsername: getLoginUsername(),
  preventSelfEdit: loginPermissions.role !== "PLATFORM_ADMIN" && loginPermissions.spacePermissions?.some((entry) => entry.role === "SPACE_ADMIN") === true,
  createUser: (draft) => createOntologyAdminUser(draft, roleOptions.value),
  canManageSpace,
  listSpaces: () => spaceOptions.value,
  listRoles: () => roleOptions.value,
});
const userDialogVisible = ref(false);
const permissionDialogVisible = ref(false);
const permissionUser = ref<UserPermissionUserItem | null>(null);
const keywordDraft = ref("");
const selectedUserType = ref<OntologyAdminUserType | "">("");
const failedUserAvatarUrls = reactive(new Set<string>());

/**
 * @description 判断用户头像链接是否已经加载失败。
 * @param pictureUrl 头像链接。
 * @returns 已失败时返回 true。
 */
function isUserAvatarLoadFailed(pictureUrl: string): boolean {
  return failedUserAvatarUrls.has(pictureUrl);
}

/**
 * @description 记录加载失败的用户头像链接，避免列表继续展示破图文案。
 * @param pictureUrl 头像链接。
 * @returns 无返回值。
 */
function markUserAvatarLoadFailed(pictureUrl: string): void {
  if (!pictureUrl) return;
  failedUserAvatarUrls.add(pictureUrl);
}

const userDialogBusy = computed(() => (editingUser.value ? editStatus.value === "submitting" : createStatus.value === "submitting"));
const userDialogError = computed(() => (editingUser.value ? editError.value : createError.value));

onMounted(() => {
  void loadUserManagementUsers();
  void loadUserCreationOptions();
});

/**
 * @description 按当前用户名和用户类型查询或重试。
 * @returns 无返回值。
 */
function handleUserSearch(): void {
  void loadUserManagementUsers(keywordDraft.value, selectedUserType.value);
}

/**
 * @description 加载新增与编辑共用的完整空间和角色选项，仅提供可管理的空间。
 * @returns 下拉数据加载完成后结束。
 */
async function loadUserCreationOptions(): Promise<void> {
  if (loadingOptions) return;
  loadingOptions = true;
  try {
    const [spacesResponse, rolesResponse] = await Promise.all([getOntologySpaceListInterface({ type: 2 }), getOntologyAdminRolesInterface()]);
    allSpaceOptions.value = spacesResponse.data.map((space) => ({ spaceId: String(space.spaceId), displayName: space.displayName }));
    roleOptions.value = rolesResponse.data.filter((role) => role.roleCode !== "PLATFORM_ADMIN").map(mapOntologyAdminRoleVoToRoleItem);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "空间或角色列表加载失败";
    if (editingUser.value) editError.value = message;
    else createError.value = message;
  } finally {
    loadingOptions = false;
  }
}

/**
 * @description 将表格行还原为用户列表项。
 * @param row 表格当前行。
 * @returns 匹配到的用户项。
 */
function asUserItem(row: unknown): UserPermissionUserItem {
  if (row && typeof row === "object" && "username" in row && "apiKey" in row) {
    const username = typeof row.username === "string" ? row.username : "";
    const apiKey = typeof row.apiKey === "string" ? row.apiKey : "";
    const user = users.value.find((item) => item.username === username && item.apiKey === apiKey);
    if (user) return user;
  }
  throw new Error("无效的用户数据行。");
}

/**
 * @description 打开新增用户对话框，并刷新当前可选角色。
 * @returns 无返回值。
 */
function openCreateUserDialog(): void {
  editingUser.value = null;
  createError.value = "";
  createStatus.value = "idle";
  void loadUserCreationOptions();
  userDialogVisible.value = true;
}

/**
 * @description 打开只读弹窗查看当前用户的 apiKey 和空间角色。
 * @param user 待查看用户。
 * @returns 无返回值。
 */
function openPermissionDialog(user: UserPermissionUserItem): void {
  if (isUserPermissionAdmin(user.username)) return;
  permissionUser.value = user;
  permissionDialogVisible.value = true;
}

/**
 * @description 打开编辑用户对话框并仅回填可管理的空间角色。
 * @param user 待编辑用户。
 * @returns 无返回值。
 */
function openEditUserDialog(user: UserPermissionUserItem): void {
  if (getEditRestriction(user)) return;
  editingUser.value = { ...user, spaceRoles: user.spaceRoles.filter((assignment) => assignment.spaceId && canManageSpace(assignment.spaceId)) };
  editError.value = "";
  editStatus.value = "idle";
  void loadUserCreationOptions();
  userDialogVisible.value = true;
}

/**
 * @description 正在删除时禁用删除入口，禁止删除 admin 和当前登录用户。
 * @param user 待操作的用户。
 * @returns 是否禁用删除。
 */
function isDeleteDisabled(user: UserPermissionUserItem): boolean {
  return deleteStatus.value === "submitting" || isUserPermissionAdmin(user.username) || isCurrentUser(user);
}

/**
 * @description 仅对允许删除的用户弹出二次确认，失败时提示原因。
 * @param user 待删除用户。
 * @returns 确认并删除完成后结束。
 */
async function confirmDeleteUser(user: UserPermissionUserItem): Promise<void> {
  if (isDeleteDisabled(user)) return;
  const displayName = user.username || user.apiKey;
  try {
    await ElMessageBox.confirm(`确认删除用户「${displayName}」吗？`, "删除用户", {
      type: "warning",
      confirmButtonText: "删除",
      cancelButtonText: "取消",
    });
  } catch {
    return;
  }
  const deleted = await submitDeleteUserManagementUser(resolveUserManagementRowKey(user));
  if (!deleted && deleteError.value) ElMessage.error(deleteError.value);
}

/**
 * @description 提交新增或编辑用户；成功后关闭对话框。
 * @param draft 用户表单草稿。
 * @returns 提交完成后结束。
 */
async function submitUserForm(draft: UserPermissionCreateUserDraft): Promise<void> {
  if (editingUser.value) {
    const updated = await submitUpdateUserManagementUser(resolveUserManagementRowKey(editingUser.value), draft.spaceRoles, draft.picture, draft.password);
    if (updated) {
      userDialogVisible.value = false;
      editingUser.value = null;
    }
    return;
  }
  if (!isPlatformAdmin && draft.userKind === "openapi") {
    createError.value = "空间管理员不能创建 OpenAPI 用户。";
    createStatus.value = "error";
    return;
  }
  const created = await submitCreateUserManagementUser(draft);
  if (created) userDialogVisible.value = false;
}
</script>

<style scoped lang="scss">
.user-management-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  min-height: 0;
  gap: 12px;
}

.user-management-panel__toolbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.user-management-panel__search {
  display: flex;
  flex: 1;
  min-width: 0;
  max-width: 608px;
  gap: 8px;
}

.user-management-panel__user-type-filter {
  flex: 0 0 180px;
}

.user-management-panel__state {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 120px;
  color: var(--aircas-color-text-secondary);
}

.user-management-panel__table {
  flex: 1;
  min-width: 0;
  min-height: 0;
}

.user-management-panel__username {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.user-management-panel__username-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-management-panel__avatar {
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
}

.user-management-panel__avatar--empty {
  background: var(--aircas-color-section-background);
}

.user-management-panel__avatar--failed {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--aircas-color-section-background);
  color: var(--aircas-color-text-secondary);
}
</style>
