<template>
  <el-dialog v-model="visible" title="查看权限" width="min(480px, 94vw)" :close-on-click-modal="true" destroy-on-close>
    <dl v-if="user" class="user-management-permission-dialog__fields">
      <div class="user-management-permission-dialog__field">
        <dt>用户名</dt>
        <dd>{{ user.username.trim() || "—" }}</dd>
      </div>
      <div v-if="user.apiKey.trim()" class="user-management-permission-dialog__field">
        <dt>OpenAPI apiKey</dt>
        <dd class="user-management-permission-dialog__api-key">{{ user.apiKey.trim() }}</dd>
      </div>
      <div class="user-management-permission-dialog__field">
        <dt>空间角色</dt>
        <dd v-if="user.spaceRoles.length" class="user-management-permission-dialog__space-roles">
          <div
            v-for="(assignment, index) in user.spaceRoles"
            :key="`${assignment.spaceId}-${assignment.roleId}-${index}`"
            class="user-management-permission-dialog__space-role"
          >
            <div class="user-management-permission-dialog__space-role-item">
              <span class="user-management-permission-dialog__label">空间</span>
              <span class="user-management-permission-dialog__value">{{ assignment.spaceDisplayName || assignment.spaceId || "全局" }}</span>
            </div>
            <div class="user-management-permission-dialog__space-role-item">
              <span class="user-management-permission-dialog__label">角色</span>
              <span class="user-management-permission-dialog__value">{{ assignment.roleName || assignment.roleId }}</span>
            </div>
          </div>
        </dd>
        <dd v-else class="user-management-permission-dialog__empty">暂无空间角色</dd>
      </div>
    </dl>
    <template #footer>
      <el-button type="primary" @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import type { UserPermissionUserItem } from "@/types";

const visible = defineModel<boolean>({ required: true });
defineProps<{ user: UserPermissionUserItem | null }>();
</script>

<style scoped lang="scss">
.user-management-permission-dialog__fields {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 0;
}

.user-management-permission-dialog__field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.user-management-permission-dialog__field dt {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}

.user-management-permission-dialog__field dd {
  margin: 0;
  color: var(--aircas-color-text-primary);
  font-size: 14px;
  word-break: break-all;
  white-space: pre-wrap;
}

.user-management-permission-dialog__api-key {
  padding: 8px 10px;
  border: 1px solid var(--aircas-color-border);
  border-radius: 4px;
  background: var(--aircas-color-section-background);
  font-family: monospace;
}

.user-management-permission-dialog__space-roles {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.user-management-permission-dialog__space-role {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--aircas-color-border);
  border-radius: 6px;
  background: var(--aircas-color-section-background);
}

.user-management-permission-dialog__space-role-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.user-management-permission-dialog__label {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}

.user-management-permission-dialog__value {
  overflow: hidden;
  color: var(--aircas-color-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-management-permission-dialog__empty {
  color: var(--aircas-color-text-secondary);
}
</style>
