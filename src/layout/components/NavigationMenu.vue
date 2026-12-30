<template>
  <aside class="navigation-menu" aria-label="主导航">
    <div class="navigation-menu__control">
      <button
        class="navigation-menu__toggle"
        type="button"
        :aria-label="collapsed ? '展开导航菜单' : '收起导航菜单'"
        :aria-expanded="!collapsed"
        @click="collapsed = !collapsed"
      >
        <el-icon><Expand v-if="collapsed" /><Fold v-else /></el-icon>
        <span v-if="!collapsed">收起菜单</span>
      </button>
    </div>
    <el-menu class="navigation-menu__list" :default-active="route.path" :collapse="collapsed" :collapse-transition="false" router>
      <el-menu-item index="/workspace/ontology-space-browse" :route="{ name: 'OntologySpaceBrowse' }">
        <el-icon><Monitor /></el-icon>
        <template #title>空间浏览</template>
      </el-menu-item>
      <el-menu-item index="/workspace/ontology-space-management" :route="{ name: 'OntologySpaceManagement' }">
        <el-icon><Box /></el-icon>
        <template #title>空间管理</template>
      </el-menu-item>
      <el-menu-item index="/workspace/theme-space-browse" :route="{ name: 'ThemeSpaceBrowse' }">
        <el-icon><Files /></el-icon>
        <template #title>主题浏览</template>
      </el-menu-item>
      <el-menu-item index="/workspace/theme-space-management" :route="{ name: 'ThemeSpaceManagement' }">
        <el-icon><Collection /></el-icon>
        <template #title>主题管理</template>
      </el-menu-item>
      <el-menu-item index="/workspace/full-text-search" :route="{ name: 'FullTextSearch' }">
        <el-icon><Search /></el-icon>
        <template #title>全文检索</template>
      </el-menu-item>
      <el-menu-item index="/workspace/application-management" :route="{ name: 'ApplicationManagement' }">
        <el-icon><Document /></el-icon>
        <template #title>应用管理</template>
      </el-menu-item>
      <el-menu-item v-if="showUserPermissionMenu" index="/workspace/user-permission" :route="{ name: 'UserPermission' }">
        <el-icon><User /></el-icon>
        <template #title>用户权限</template>
      </el-menu-item>
      <el-menu-item v-if="showSystemLogMenu" index="/workspace/system-log" :route="{ name: 'SystemLog' }">
        <el-icon><Notebook /></el-icon>
        <template #title>系统日志</template>
      </el-menu-item>
    </el-menu>
  </aside>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import { Box, Collection, Document, Expand, Files, Fold, Monitor, Notebook, Search, User } from "@element-plus/icons-vue";
import { getLoginPermissions } from "@/utils/authToken";
import { canShowSystemLogMenu, canShowUserPermissionMenu } from "@/utils/spacePermissions";

const collapsed = defineModel<boolean>("collapsed", { default: true });
const route = useRoute();
const loginPermissions = getLoginPermissions();
const showUserPermissionMenu = canShowUserPermissionMenu(loginPermissions);
const showSystemLogMenu = canShowSystemLogMenu(loginPermissions);
</script>

<style scoped lang="scss">
.navigation-menu {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  border-right: 1px solid var(--aircas-color-border-light);
  background-color: var(--aircas-color-background);
}
.navigation-menu__control {
  padding: 6px;
  border-bottom: 1px solid var(--aircas-color-border-light);
  background: var(--aircas-color-panel-background-deep);
}
.navigation-menu__toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 28px;
  border: 0;
  background: transparent;
  color: var(--aircas-color-text-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.navigation-menu__toggle:hover {
  background: var(--aircas-color-hover);
}
.navigation-menu__toggle:focus-visible {
  outline: 2px solid var(--aircas-color-primary);
  outline-offset: -2px;
}
.navigation-menu__list {
  flex: 1;
  width: 100%;
  min-height: 0;
  overflow-y: auto;
  border-right: 0;
}
:deep(.el-menu-item) {
  font-size: 13px;
}
:deep(.el-menu-item:focus-visible) {
  outline-offset: -2px;
}
</style>
