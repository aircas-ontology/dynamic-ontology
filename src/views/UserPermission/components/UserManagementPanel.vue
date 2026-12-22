<template>
  <section class="user-management-panel" aria-label="用户管理">
    <div class="user-management-panel__toolbar">
      <el-button type="primary" @click="openCreateUserDialog">新增用户</el-button>
    </div>
    <div v-if="listStatus === 'loading'" class="user-management-panel__state" role="status">
      <AircasLoading>正在加载用户列表…</AircasLoading>
    </div>
    <div v-else-if="listStatus === 'error'" class="user-management-panel__state" role="alert">
      <span>{{ listError }}</span>
      <el-button type="primary" @click="loadUserManagementUsers">重试</el-button>
    </div>
    <div v-else-if="listStatus === 'empty'" class="user-management-panel__state">暂无用户</div>
    <el-table v-else class="aircas-table--accent-header user-management-panel__table" :data="users" stripe :row-key="resolveUserManagementRowKey" height="100%">
      <el-table-column prop="username" label="用户名" min-width="160" show-overflow-tooltip />
      <el-table-column prop="apiKey" label="apiKey" min-width="180" show-overflow-tooltip />
      <el-table-column label="用户类型" width="140">
        <template #default="{ row }">{{ formatUserManagementUserKindLabel(asUserItem(row).userKind) }}</template>
      </el-table-column>
      <el-table-column label="空间角色" min-width="240" show-overflow-tooltip>
        <template #default="{ row }">{{ formatUserManagementSpaceRoleSummary(asUserItem(row).spaceRoles) }}</template>
      </el-table-column>
      <el-table-column prop="createdTime" label="创建时间" width="180" />
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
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
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import AircasLoading from "@/components/AircasLoading.vue";
import type { UserPermissionCreateUserDraft, UserPermissionRoleItem, UserPermissionUserItem } from "@/types";
import UserManagementCreateDialog from "./UserManagementCreateDialog.vue";
import { useUserManagement } from "../composables/useUserManagement";
import { listRoleManagementRoles } from "../utils/roleManagementMockStore";
import {
  formatUserManagementSpaceRoleSummary,
  formatUserManagementUserKindLabel,
  listUserManagementSpaces,
  resolveUserManagementRowKey,
} from "../utils/userManagementMockStore";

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
} = useUserManagement();
const userDialogVisible = ref(false);
const editingUser = ref<UserPermissionUserItem | null>(null);
const spaceOptions = listUserManagementSpaces();
const roleOptions = ref<UserPermissionRoleItem[]>(listRoleManagementRoles());
const userDialogBusy = computed(() => (editingUser.value ? editStatus.value === "submitting" : createStatus.value === "submitting"));
const userDialogError = computed(() => (editingUser.value ? editError.value : createError.value));

onMounted(() => {
  void loadUserManagementUsers();
});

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
  roleOptions.value = listRoleManagementRoles();
  userDialogVisible.value = true;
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
  roleOptions.value = listRoleManagementRoles();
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
    const updated = await submitUpdateUserManagementUser(resolveUserManagementRowKey(editingUser.value), draft.spaceRoles);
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
  justify-content: flex-end;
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
</style>
