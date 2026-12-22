<template>
  <section class="role-management-panel" aria-label="角色管理">
    <div class="role-management-panel__toolbar">
      <el-button type="primary" @click="openCreateRoleDialog">新建角色</el-button>
    </div>
    <div v-if="listStatus === 'loading'" class="role-management-panel__state" role="status">
      <AircasLoading>正在加载角色列表…</AircasLoading>
    </div>
    <div v-else-if="listStatus === 'error'" class="role-management-panel__state" role="alert">
      <span>{{ listError }}</span>
      <el-button type="primary" @click="loadRoleManagementRoles">重试</el-button>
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
      <el-table-column v-for="resource in resourceOptions" :key="resource.key" :label="resource.label" min-width="150">
        <template #default="{ row }">
          <el-radio-group
            :model-value="asRoleItem(row).permissions[resource.key]"
            size="small"
            :disabled="asRoleItem(row).kind === 'builtin'"
            @update:model-value="(value) => updateAccessLevel(asRoleItem(row).id, resource.key, value)"
          >
            <el-radio-button value="read">读</el-radio-button>
            <el-radio-button value="write">写</el-radio-button>
          </el-radio-group>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <template v-if="asRoleItem(row).kind === 'custom'">
            <el-button link type="primary" @click.stop="openEditRoleDialog(asRoleItem(row))">编辑</el-button>
            <el-button link type="danger" :disabled="deleteStatus === 'submitting'" @click.stop="confirmDeleteRole(asRoleItem(row))">删除</el-button>
          </template>
        </template>
      </el-table-column>
    </el-table>
    <RoleCreateDialog v-model="roleDialogVisible" :busy="roleDialogBusy" :error="roleDialogError" :editing-role="editingRole" @submit="submitRoleForm" />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import AircasLoading from "@/components/AircasLoading.vue";
import type { UserPermissionResourceAccess, UserPermissionResourceKey, UserPermissionRoleItem } from "@/types";
import RoleCreateDialog from "./RoleCreateDialog.vue";
import { useRoleManagement } from "../composables/useRoleManagement";
import { formatRoleManagementAudienceLabel, formatRoleManagementKindLabel, USER_PERMISSION_RESOURCE_OPTIONS } from "../utils/roleManagementMockStore";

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
  updateRoleAccess,
} = useRoleManagement();
const roleDialogVisible = ref(false);
const editingRole = ref<UserPermissionRoleItem | null>(null);
const resourceOptions = USER_PERMISSION_RESOURCE_OPTIONS;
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
  editingRole.value = null;
  createError.value = "";
  createStatus.value = "idle";
  roleDialogVisible.value = true;
}

/**
 * @description 打开编辑自定义角色对话框并回填当前角色。
 * @param role 待编辑角色。
 * @returns 无返回值。
 */
function openEditRoleDialog(role: UserPermissionRoleItem): void {
  if (role.kind !== "custom") return;
  editingRole.value = role;
  editError.value = "";
  editStatus.value = "idle";
  roleDialogVisible.value = true;
}

/**
 * @description 二次确认后删除自定义角色；占用中或失败时提示原因。
 * @param role 待删除角色。
 * @returns 确认并删除完成后结束。
 */
async function confirmDeleteRole(role: UserPermissionRoleItem): Promise<void> {
  if (role.kind !== "custom" || deleteStatus.value === "submitting") return;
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
 * @returns 提交完成后结束。
 */
async function submitRoleForm(displayName: string, permissions: UserPermissionResourceAccess): Promise<void> {
  if (editingRole.value) {
    const updated = await submitUpdateRoleManagementRole(editingRole.value.id, displayName, permissions);
    if (updated) {
      roleDialogVisible.value = false;
      editingRole.value = null;
    }
    return;
  }
  const created = await submitCreateRoleManagementRole(displayName, permissions);
  if (created) roleDialogVisible.value = false;
}

/**
 * @description 切换自定义角色某一类资源的读/写权限。
 * @param roleId 目标角色 id。
 * @param resourceKey 资源键。
 * @param value 单选值。
 * @returns 无返回值。
 */
function updateAccessLevel(roleId: string, resourceKey: UserPermissionResourceKey, value: string | number | boolean | undefined): void {
  if (value !== "read" && value !== "write") return;
  updateRoleAccess(roleId, resourceKey, value);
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
  justify-content: flex-end;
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
