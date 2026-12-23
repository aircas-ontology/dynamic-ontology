<template>
  <el-dialog
    v-model="visible"
    :title="editingRole ? '编辑角色' : '新建角色'"
    width="min(520px, 94vw)"
    :close-on-click-modal="false"
    :close-on-press-escape="!busy"
    :show-close="!busy"
    destroy-on-close
    @closed="resetCreateRoleForm"
  >
    <el-form label-position="top" :disabled="busy">
      <el-form-item label="角色名称" :error="displayNameError">
        <el-input v-model="displayName" ariaLabel="角色名称" maxlength="64" placeholder="请输入角色名称" />
      </el-form-item>
      <el-form-item v-if="!editingRole" label="角色编码" :error="roleCodeError">
        <el-input v-model="roleCode" ariaLabel="角色编码" maxlength="64" placeholder="请输入角色编码" />
      </el-form-item>
      <el-form-item v-for="resource in resourceOptions" :key="resource.key" :label="resource.label">
        <el-radio-group :model-value="permissions[resource.key]" @update:model-value="(value) => updateResourceAccess(resource.key, value)">
          <el-radio-button value="read">读</el-radio-button>
          <el-radio-button value="write">写</el-radio-button>
          <el-radio-button value="none">不可查看</el-radio-button>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <p v-if="error" class="role-create-dialog__error" role="alert">{{ error }}</p>
    <template #footer>
      <el-button :disabled="busy" @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="busy" @click="submitCreateRoleForm">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import type { UserPermissionResourceAccess, UserPermissionResourceKey, UserPermissionRoleItem } from "@/types";
import { createDefaultRoleResourceAccess, USER_PERMISSION_RESOURCE_OPTIONS } from "../utils/roleManagementMockStore";

const visible = defineModel<boolean>({ required: true });
const props = defineProps<{ busy: boolean; error: string; editingRole?: UserPermissionRoleItem | null }>();
const emit = defineEmits<{ submit: [displayName: string, permissions: UserPermissionResourceAccess, roleCode: string] }>();
const displayName = ref("");
const displayNameError = ref("");
const roleCode = ref("");
const roleCodeError = ref("");
const permissions = ref<UserPermissionResourceAccess>(createDefaultRoleResourceAccess());
const resourceOptions = USER_PERMISSION_RESOURCE_OPTIONS;

watch(
  () => props.error,
  (value) => {
    if (value) {
      displayNameError.value = "";
      roleCodeError.value = "";
    }
  },
);

watch(visible, (open) => {
  if (open) applyEditingRole();
});

watch(
  () => props.editingRole,
  () => {
    if (visible.value) applyEditingRole();
  },
);

/**
 * @description 关闭弹窗后清空角色名、角色编码并恢复默认不可查看权限。
 * @returns 无返回值。
 */
function resetCreateRoleForm(): void {
  displayName.value = "";
  displayNameError.value = "";
  roleCode.value = "";
  roleCodeError.value = "";
  permissions.value = createDefaultRoleResourceAccess();
}

/**
 * @description 编辑模式打开时回填角色名称和权限；新建模式保持空白默认值。
 * @returns 无返回值。
 */
function applyEditingRole(): void {
  if (!props.editingRole) return;
  displayName.value = props.editingRole.displayName;
  displayNameError.value = "";
  roleCode.value = props.editingRole.roleCode ?? "";
  roleCodeError.value = "";
  permissions.value = { ...props.editingRole.permissions };
}

/**
 * @description 仅在单选值为读、写或不可查看时更新某一类资源权限。
 * @param resourceKey 资源键。
 * @param value 单选组件返回值。
 * @returns 无返回值。
 */
function updateResourceAccess(resourceKey: UserPermissionResourceKey, value: string | number | boolean | undefined): void {
  if (value !== "read" && value !== "write" && value !== "none") return;
  permissions.value = { ...permissions.value, [resourceKey]: value };
}

/**
 * @description 校验角色名和角色编码后提交角色表单。
 * @returns 无返回值。
 */
function submitCreateRoleForm(): void {
  if (props.busy) return;
  if (!displayName.value.trim()) {
    displayNameError.value = "请输入角色名称";
    return;
  }
  displayNameError.value = "";
  if (!props.editingRole && !roleCode.value.trim()) {
    roleCodeError.value = "请输入角色编码";
    return;
  }
  roleCodeError.value = "";
  emit("submit", displayName.value, { ...permissions.value }, roleCode.value);
}
</script>

<style scoped lang="scss">
.role-create-dialog__error {
  margin: 0;
  color: var(--aircas-color-danger);
  font-size: 12px;
}
</style>
