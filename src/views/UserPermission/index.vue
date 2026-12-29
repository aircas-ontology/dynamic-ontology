<template>
  <div class="user-permission">
    <el-tabs v-model="activeTab" class="user-permission__tabs">
      <el-tab-pane v-for="tab in visibleTabs" :key="tab.name" :label="tab.label" :name="tab.name">
        <UserManagementPanel v-if="tab.name === 'user-management'" />
        <SpaceUserManagementPanel v-else-if="tab.name === 'space-user-management'" />
        <RoleManagementPanel v-else-if="tab.name === 'role-management'" />
        <div v-else class="user-permission__pane" :aria-label="tab.label"></div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { TabPaneName } from "element-plus";
import { getLoginPermissions, getLoginUsername } from "@/utils/authToken";
import RoleManagementPanel from "./components/RoleManagementPanel.vue";
import UserManagementPanel from "./components/UserManagementPanel.vue";
import SpaceUserManagementPanel from "./components/SpaceUserManagementPanel.vue";
import { resolveUserPermissionDefaultTab, resolveUserPermissionTabs } from "./utils/resolveUserPermissionTabs";

const loginUsername = getLoginUsername();
const loginPermissions = getLoginPermissions();
const visibleTabs = resolveUserPermissionTabs(loginUsername, loginPermissions.role, loginPermissions.spacePermissions);
const activeTab = ref<TabPaneName>(resolveUserPermissionDefaultTab(loginUsername));
</script>

<style scoped lang="scss">
.user-permission {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  min-height: 0;
  padding: 16px 20px;
}

.user-permission__tabs {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.user-permission__tabs :deep(.el-tabs__content),
.user-permission__tabs :deep(.el-tab-pane) {
  height: 100%;
  min-height: 0;
}

.user-permission__pane {
  min-height: 120px;
}
</style>
