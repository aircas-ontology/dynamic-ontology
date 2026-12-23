<template>
  <section class="user-management-panel" aria-label="用户管理">
    <div class="user-management-panel__toolbar">
      <div class="user-management-panel__search">
        <el-input v-model="keywordDraft" clearable placeholder="请输入用户名" @keyup.enter="handleUserSearch" @clear="handleUserSearch" />
        <el-button type="primary" @click="handleUserSearch">查询</el-button>
      </div>
      <el-button type="primary" @click="openCreateUserDialog">新增用户</el-button>
    </div>
    <div v-if="listStatus === 'loading'" class="user-management-panel__state" role="status">
      <AircasLoading>正在加载用户列表…</AircasLoading>
    </div>
    <div v-else-if="listStatus === 'error'" class="user-management-panel__state" role="alert">
      <span>{{ listError }}</span>
      <el-button type="primary" @click="handleRetryUserList">重试</el-button>
    </div>
    <div v-else-if="listStatus === 'empty'" class="user-management-panel__state">暂无用户</div>
    <el-table v-else class="aircas-table--accent-header user-management-panel__table" :data="users" stripe :row-key="resolveUserManagementRowKey" height="100%">
      <el-table-column prop="username" label="用户名" min-width="180" show-overflow-tooltip>
        <template #default="{ row }">
          <div class="user-management-panel__username">
            <img v-if="asUserItem(row).picture" :src="asUserItem(row).picture" alt="用户头像" class="user-management-panel__avatar" />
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
          <el-button link type="primary" @click.stop="openPermissionDialog(asUserItem(row))">查看权限</el-button>
          <el-button link type="primary" @click.stop="openEditUserDialog(asUserItem(row))">编辑</el-button>
          <el-button link type="danger" :disabled="deleteStatus === 'submitting'" @click.stop="confirmDeleteUser(asUserItem(row))">删除</el-button>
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
      @submit="submitUserForm"
    />
    <UserManagementPermissionDialog v-model="permissionDialogVisible" :user="permissionUser" />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import AircasLoading from "@/components/AircasLoading.vue";
import { getOntologyAdminRolesInterface, getOntologySpaceListInterface } from "@/apis";
import type { UserPermissionCreateUserDraft, UserPermissionRoleItem, UserPermissionSpaceOption, UserPermissionUserItem } from "@/types";
import UserManagementCreateDialog from "./UserManagementCreateDialog.vue";
import UserManagementPermissionDialog from "./UserManagementPermissionDialog.vue";
import { useUserManagement } from "../composables/useUserManagement";
import { formatUserManagementUserKindLabel, resolveUserManagementRowKey } from "../utils/userManagementMockStore";
import { createOntologyAdminUser } from "../utils/createOntologyAdminUser";
import { mapOntologyAdminRoleVoToRoleItem } from "../utils/roleManagementMockStore";

const spaceOptions = ref<UserPermissionSpaceOption[]>([]);
const roleOptions = ref<UserPermissionRoleItem[]>([]);
const {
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
} = useUserManagement({
  createUser: (draft) => createOntologyAdminUser(draft, roleOptions.value),
  listSpaces: () => spaceOptions.value,
  listRoles: () => roleOptions.value,
});
const userDialogVisible = ref(false);
const permissionDialogVisible = ref(false);
const editingUser = ref<UserPermissionUserItem | null>(null);
const permissionUser = ref<UserPermissionUserItem | null>(null);
const keywordDraft = ref("");
const userDialogBusy = computed(() => (editingUser.value ? editStatus.value === "submitting" : createStatus.value === "submitting"));
const userDialogError = computed(() => (editingUser.value ? editError.value : createError.value));

onMounted(() => {
  void loadUserManagementUsers();
  void loadUserCreationOptions();
});

/**
 * @description 按用户名查询用户列表。
 * @returns 列表查询完成后结束。
 */
function handleUserSearch(): void {
  void loadUserManagementUsers(keywordDraft.value);
}

/**
 * @description 使用当前用户名关键词重试用户列表。
 * @returns 无返回值。
 */
function handleRetryUserList(): void {
  void loadUserManagementUsers(keywordDraft.value);
}

/**
 * @description 加载新增用户所需的空间与角色下拉数据。
 * @returns 下拉数据加载完成后结束。
 */
async function loadUserCreationOptions(): Promise<void> {
  try {
    const [spacesResponse, rolesResponse] = await Promise.all([getOntologySpaceListInterface({ type: 2 }), getOntologyAdminRolesInterface()]);
    spaceOptions.value = spacesResponse.data.map((space) => ({ spaceId: String(space.spaceId), displayName: space.displayName }));
    roleOptions.value = rolesResponse.data.filter((role) => role.roleCode !== "PLATFORM_ADMIN").map(mapOntologyAdminRoleVoToRoleItem);
  } catch (cause) {
    createError.value = cause instanceof Error ? cause.message : "空间或角色列表加载失败";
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
  permissionUser.value = user;
  permissionDialogVisible.value = true;
}

/**
 * @description 打开编辑用户对话框并回填当前空间角色。
 * @param user 待编辑用户。
 * @returns 无返回值。
 */
function openEditUserDialog(user: UserPermissionUserItem): void {
  editingUser.value = user;
  editError.value = "";
  editStatus.value = "idle";
  void loadUserCreationOptions();
  userDialogVisible.value = true;
}

/**
 * @description 二次确认后删除用户；失败时提示原因。
 * @param user 待删除用户。
 * @returns 确认并删除完成后结束。
 */
async function confirmDeleteUser(user: UserPermissionUserItem): Promise<void> {
  if (deleteStatus.value === "submitting") return;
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
  max-width: 420px;
  gap: 8px;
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
</style>
