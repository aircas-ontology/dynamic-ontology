<template>
  <div class="space-actions">
    <el-button
      data-onboarding="space-enter"
      :class="{ 'aircas-button--gradient': gradient }"
      type="primary"
      plain
      size="small"
      :disabled="!canEnterSpace(space.id, login)"
      :icon="Right"
      @click="$emit('action', 'enter', space)"
    >
      进入
    </el-button>
    <el-button v-if="!browseOnly" type="primary" plain size="small" :disabled="!access.write" :icon="Edit" @click="$emit('action', 'edit', space)">
      编辑
    </el-button>
    <el-dropdown v-if="!browseOnly" trigger="click" @command="command">
      <el-button type="primary" plain size="small">
        更多
        <el-icon>
          <ArrowDown />
        </el-icon>
      </el-button>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item command="conceptual-model" :disabled="!platformAdminAllowed">概念构建</el-dropdown-item>
          <el-dropdown-item command="export" :disabled="!platformAdminAllowed">导出</el-dropdown-item>
          <el-dropdown-item command="delete" :disabled="!access.write" divided>删除</el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>
</template>
<script setup lang="ts">
import { computed } from "vue";
import { getLoginPermissions } from "@/utils/authToken";
import { canEnterSpace, resolveSpaceAccess, resolveSpaceMembership } from "@/utils/spacePermissions";

import { ArrowDown, Edit, Right } from "@element-plus/icons-vue";
import type { OntologySpaceAction, OntologySpaceItem } from "@/types";
const props = defineProps<{ space: OntologySpaceItem; browseOnly?: boolean; gradient?: boolean }>();
const login = getLoginPermissions();
const platformAdminAllowed = computed(() => resolveSpaceMembership(props.space.id, login).isAdmin);
const access = computed(() => resolveSpaceAccess(props.space.id, "SPACE", login));
const emit = defineEmits<{ action: [action: OntologySpaceAction, space: OntologySpaceItem] }>();
/**
 * @description 将下拉命令转成空间运维动作。
 * @param value 下拉菜单提交的未知命令。
 */
function command(value: unknown) {
  if (!platformAdminAllowed.value && (value === "conceptual-model" || value === "export")) return;
  if (value === "conceptual-model") {
    emit("action", value, props.space);
    return;
  }
  if (value === "export" || value === "delete") emit("action", value, props.space);
}
</script>
<style scoped lang="scss">
.space-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.space-actions .el-button + .el-button {
  margin-left: 0;
}
</style>
