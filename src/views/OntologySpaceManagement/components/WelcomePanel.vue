<template>
  <el-card class="welcome-panel" shadow="never" body-class="welcome-panel__body">
    <h1>
      欢迎回来，<span>{{ displayUsername }}</span>
    </h1>
    <p v-if="browseOnly">在这里浏览{{ spaceLabel }}，支持搜索、排序与进入空间。</p>
    <p v-else>在这里统一管理{{ spaceLabel }}，支持创建、编辑、导入导出与空间运维。</p>
    <el-button v-if="showCreate" class="welcome-panel__create" type="primary" :icon="Plus" :disabled="createDisabled" @click="$emit('create')"
      >新建{{ spaceLabel }}</el-button
    >
  </el-card>
</template>
<script setup lang="ts">
import { Plus } from "@element-plus/icons-vue";
import { getLoginUsername } from "@/utils/authToken";

withDefaults(defineProps<{ browseOnly?: boolean; showCreate?: boolean; createDisabled?: boolean; spaceLabel?: string }>(), {
  showCreate: true,
  createDisabled: false,
  spaceLabel: "空间",
});
defineEmits<{ create: [] }>();

/**
 * @description 读取当前登录用户名用于欢迎区展示；会话中无用户名时回退为访客。
 * @returns 展示用用户名。
 */
function resolveWelcomeDisplayUsername(): string {
  return getLoginUsername() ?? "访客";
}

const displayUsername = resolveWelcomeDisplayUsername();
</script>
<style scoped lang="scss">
.welcome-panel {
  position: relative;
  min-width: 0;
  height: 100%;
  min-height: 150px;
  border-radius: 8px;
  background: linear-gradient(160deg, var(--aircas-color-panel-background), var(--aircas-color-panel-background-deep));
  box-shadow: inset 0 0 28px var(--aircas-color-effect-page-glow);
}

:root:not(.dark) .welcome-panel {
  background: linear-gradient(160deg, var(--aircas-color-card-background), var(--aircas-color-panel-background-deep));
}

.welcome-panel::before {
  position: absolute;
  top: 0;
  left: 0;
  width: 26%;
  height: 2px;
  background: var(--aircas-color-primary);
  content: "";
}

:deep(.welcome-panel__body) {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 8px;
  padding: 16px 20px;
}

h1 {
  font-size: 24px;
  font-weight: 500;
}

h1 span {
  display: inline-block;
  max-width: 16em;
  margin-left: 20px;
  overflow: hidden;
  color: var(--aircas-color-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}

p {
  color: var(--aircas-color-text-secondary);
  font-size: 14px;
  line-height: 1.6;
}
</style>
