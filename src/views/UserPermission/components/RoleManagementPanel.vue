<template>
  <section class="role-management-panel" aria-label="角色管理">
    <div class="role-management-panel__toolbar">
      <form class="role-management-panel__filters" @submit.prevent="handleRoleSearch">
        <el-input v-model="roleNameDraft" clearable placeholder="请输入角色名称" @clear="handleRoleSearch" />
        <el-select v-model="selectedRoleType" class="role-management-panel__role-type-filter" placeholder="角色类型" @change="handleRoleSearch">
          <el-option label="全部角色" value="" />
          <el-option label="界面用户角色" value="USER" />
          <el-option label="OpenAPI 用户角色" value="OPENAPI" />
        </el-select>
        <el-button type="primary" native-type="submit">查询</el-button>
      </form>
      <el-button v-if="canManageRoles" type="primary" @click="openCreateRoleDialog">新建角色</el-button>
    </div>
    <div v-if="listStatus === 'loading'" class="role-management-panel__state" role="status">
      <AircasLoading>正在加载角色列表…</AircasLoading>
    </div>
    <div v-else-if="listStatus === 'error'" class="role-management-panel__state" role="alert">
      <span>{{ listError }}</span>
      <el-button type="primary" @click="handleRoleSearch">重试</el-button>
    </div>
    <div v-else-if="listStatus === 'empty'" class="role-management-panel__state">暂无角色</div>
    <el-table v-else class="aircas-table--accent-header role-management-panel__table" :data="roles" stripe row-key="id" height="100%">
      <el-table-column prop="displayName" label="角色名称" min-width="140" show-overflow-tooltip />
      <el-table-column label="类型" width="140">
        <template #default="{ row }">{{ formatRoleManagementAudienceLabel(asRoleItem(row).audience) }}</template>
      </el-table-column>
      <el-table-column label="标识" width="100">
        <template #default="{ row }">{{ formatRoleManagementKindLabel(asRoleItem(row).kind) }}</template>
      </el-table-column>
      <el-table-column label="更新时间" width="180" show-overflow-tooltip>
        <template #default="{ row }">{{ formatRoleManagementUpdateTime(asRoleItem(row).updateTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="180" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click.stop="openPermissionDialog(asRoleItem(row))">查看权限</el-button>
          <template v-if="canManageRoles && asRoleItem(row).kind === 'custom'">
            <el-button link type="primary" @click.stop="openEditRoleDialog(asRoleItem(row))">编辑</el-button>
            <el-button link type="danger" :disabled="deleteStatus === 'submitting'" @click.stop="confirmDeleteRole(asRoleItem(row))">删除</el-button>
          </template>
        </template>
      </el-table-column>
    </el-table>
    <RoleCreateDialog v-model="roleDialogVisible" :busy="roleDialogBusy" :error="roleDialogError" :editing-role="editingRole" @submit="submitRoleForm" />
    <el-dialog v-model="permissionDialogVisible" title="查看权限" width="min(720px, 94vw)">
      <el-table :data="permissionDialogRole?.permissionDetails ?? []" row-key="permissionCode" max-height="480">
        <el-table-column prop="permissionName" label="权限" min-width="120" />
        <el-table-column prop="resourceName" label="资源" min-width="110" />
        <el-table-column prop="operationName" label="操作" width="80" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.selected ? 'success' : 'info'">{{ row.selected ? "已启用" : "未启用" }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!permissionDialogRole?.permissionDetails?.length" description="暂无权限信息" />
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import AircasLoading from "@/components/AircasLoading.vue";
import type { OntologyAdminRoleType, UserPermissionResourceAccess, UserPermissionRoleItem } from "@/types";
import { getLoginPermissions } from "@/utils/authToken";
import RoleCreateDialog from "./RoleCreateDialog.vue";
import { useRoleManagement } from "../composables/useRoleManagement";
import { createOntologyAdminRole } from "../utils/createOntologyAdminRole";
import { formatRoleManagementAudienceLabel, formatRoleManagementKindLabel, formatRoleManagementUpdateTime } from "../utils/roleManagementMockStore";

const {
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
} = useRoleManagement({
  createRole: createOntologyAdminRole,
});
const roleDialogVisible = ref(false);
const editingRole = ref<UserPermissionRoleItem | null>(null);
const permissionDialogVisible = ref(false);
const permissionDialogRole = ref<UserPermissionRoleItem | null>(null);
const roleNameDraft = ref("");
const selectedRoleType = ref<"" | OntologyAdminRoleType>("");
const canManageRoles = getLoginPermissions().role === "PLATFORM_ADMIN";
const roleDialogBusy = computed(() => (editingRole.value ? editStatus.value === "submitting" : createStatus.value === "submitting"));
const roleDialogError = computed(() => (editingRole.value ? editError.value : createError.value));

onMounted(() => {
  void loadRoleManagementRoles();
});

/**
 * @description 将表格行还原为角色列表项。
 * @param row 表格当前行。
 * @returns 匹配到的角色项。
 */
function asRoleItem(row: unknown): UserPermissionRoleItem {
  if (row && typeof row === "object" && "id" in row) {
    const role = roles.value.find((item) => item.id === row.id);
    if (role) return role;
  }
  throw new Error("无效的角色数据行。");
}

/**
 * @description 打开新建角色对话框。
 * @returns 无返回值。
 */
function openCreateRoleDialog(): void {
  if (!canManageRoles) return;
  editingRole.value = null;
  createError.value = "";
  createStatus.value = "idle";
  roleDialogVisible.value = true;
}

/**
 * @description 按角色类型和名称查询或重试角色列表。
 * @returns 无返回值。
 */
function handleRoleSearch(): void {
  void loadRoleManagementRoles(selectedRoleType.value || undefined, roleNameDraft.value);
}

/**
 * @description 打开编辑自定义角色对话框并回填当前角色。
 * @param role 待编辑角色。
 * @returns 无返回值。
 */
function openEditRoleDialog(role: UserPermissionRoleItem): void {
  if (!canManageRoles || role.kind !== "custom") return;
  editingRole.value = role;
  editError.value = "";
  editStatus.value = "idle";
  roleDialogVisible.value = true;
}

/**
 * @description 打开角色权限只读弹窗。
 * @param role 待查看权限的角色。
 * @returns 无返回值。
 */
function openPermissionDialog(role: UserPermissionRoleItem): void {
  permissionDialogRole.value = role;
  permissionDialogVisible.value = true;
}

/**
 * @description 二次确认后删除自定义角色；占用中或失败时提示原因。
 * @param role 待删除角色。
 * @returns 确认并删除完成后结束。
 */
async function confirmDeleteRole(role: UserPermissionRoleItem): Promise<void> {
  if (!canManageRoles || role.kind !== "custom" || deleteStatus.value === "submitting") return;
  try {
    await ElMessageBox.confirm(`确认删除角色「${role.displayName}」吗？`, "删除角色", {
      type: "warning",
      confirmButtonText: "删除",
      cancelButtonText: "取消",
    });
  } catch {
    return;
  }
  const deleted = await submitDeleteRoleManagementRole(role.id);
  if (!deleted && deleteError.value) ElMessage.error(deleteError.value);
}

/**
 * @description 提交新建或编辑自定义角色；成功后关闭对话框。
 * @param displayName 角色名称。
 * @param permissions 六类资源权限。
 * @param roleCode 角色编码；编辑时忽略。
 * @returns 提交完成后结束。
 */
async function submitRoleForm(displayName: string, permissions: UserPermissionResourceAccess, roleCode: string): Promise<void> {
  if (!canManageRoles) return;
  if (editingRole.value) {
    const updated = await submitUpdateRoleManagementRole(editingRole.value.id, displayName, permissions);
    if (updated) {
      roleDialogVisible.value = false;
      editingRole.value = null;
    }
    return;
  }
  const created = await submitCreateRoleManagementRole(displayName, permissions, roleCode);
  if (created) roleDialogVisible.value = false;
}
</script>

<style scoped lang="scss">
.role-management-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  min-height: 0;
  gap: 12px;
}

.role-management-panel__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.role-management-panel__filters {
  display: flex;
  flex: 1;
  min-width: 0;
  max-width: 608px;
  gap: 8px;
}

.role-management-panel__role-type-filter {
  flex: 0 0 180px;
}

.role-management-panel__state {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 120px;
  color: var(--aircas-color-text-secondary);
}

.role-management-panel__table {
  flex: 1;
  min-width: 0;
  min-height: 0;
}
</style>
