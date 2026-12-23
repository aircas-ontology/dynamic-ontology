<template>
  <section class="space-user-management-panel" aria-label="空间用户">
    <div v-if="spaceStatus === 'loading'" class="space-user-management-panel__state" role="status"><AircasLoading>正在加载空间列表…</AircasLoading></div>
    <div v-else-if="spaceStatus === 'error'" class="space-user-management-panel__state" role="alert">
      {{ spaceError }}<el-button type="primary" @click="loadSpaces">重试</el-button>
    </div>
    <div v-else-if="spaceStatus === 'empty'" class="space-user-management-panel__state">暂无可管理空间</div>
    <el-table
      v-else
      class="aircas-table--accent-header space-user-management-panel__table"
      :data="spaces"
      row-key="spaceId"
      stripe
      height="100%"
      @expand-change="handleExpandChange"
    >
      <el-table-column label="空间" min-width="220"
        ><template #default="{ row }"
          ><div class="space-user-management-panel__space-name">
            <img v-if="row.iconUrl" :src="row.iconUrl" alt="空间图标" /><span>{{ row.displayName }}</span>
          </div></template
        ></el-table-column
      >
      <el-table-column prop="apiName" label="API 名称" min-width="180" />
      <el-table-column label="更新时间" width="180"
        ><template #default="{ row }">{{ formatSpaceUserUpdateTime(row.updateTime) }}</template></el-table-column
      >
      <el-table-column type="expand" width="56"
        ><template #default="{ row }"
          ><div class="space-user-management-panel__users">
            <div v-if="userStates[row.spaceId]?.status === 'loading'" class="space-user-management-panel__substate">正在加载空间用户…</div>
            <div v-else-if="userStates[row.spaceId]?.status === 'error'" class="space-user-management-panel__substate" role="alert">
              {{ userStates[row.spaceId]?.error }}<el-button link type="primary" @click="loadSpaceUsers(row.spaceId)">重试</el-button>
            </div>
            <div v-else-if="userStates[row.spaceId]?.status === 'empty'" class="space-user-management-panel__substate">暂无用户</div>
            <el-table v-else :data="userStates[row.spaceId]?.users ?? []" size="small" stripe
              ><el-table-column prop="username" label="用户名" min-width="160" /><el-table-column label="用户类型" width="130"
                ><template #default="{ row: user }">{{ formatUserType(user.userType) }}</template></el-table-column
              ><el-table-column label="角色" min-width="140"
                ><template #default="{ row: user }">{{ user.roleName || "未绑定" }}</template></el-table-column
              ><el-table-column label="更新时间" width="180"
                ><template #default="{ row: user }">{{ formatSpaceUserUpdateTime(user.updateTime) }}</template></el-table-column
              ></el-table
            >
          </div></template
        ></el-table-column
      >
    </el-table>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { getOntologyPermissionSpaceUsersInterface, getOntologyPermissionSpacesInterface } from "@/apis";
import type { GetOntologyPermissionSpaceItem, GetOntologyPermissionSpaceUserItem } from "@/types";
import AircasLoading from "@/components/AircasLoading.vue";
type LoadStatus = "loading" | "success" | "empty" | "error";
interface SpaceUserState {
  status: LoadStatus;
  users: GetOntologyPermissionSpaceUserItem[];
  error: string;
  requestId: number;
}
const spaces = ref<GetOntologyPermissionSpaceItem[]>([]);
const spaceStatus = ref<LoadStatus>("loading");
const spaceError = ref("");
const userStates = reactive<Record<number, SpaceUserState>>({});
onMounted(() => {
  void loadSpaces();
});
/** @description 加载可管理空间列表。 */
async function loadSpaces(): Promise<void> {
  spaceStatus.value = "loading";
  spaceError.value = "";
  try {
    const response = await getOntologyPermissionSpacesInterface();
    spaces.value = response.data;
    spaceStatus.value = spaces.value.length ? "success" : "empty";
  } catch (cause) {
    spaces.value = [];
    spaceStatus.value = "error";
    spaceError.value = cause instanceof Error ? cause.message : "空间列表加载失败";
  }
}
/** @description 加载指定空间用户权限列表。 */
async function loadSpaceUsers(spaceId: number): Promise<void> {
  if (!userStates[spaceId]) {
    userStates[spaceId] = { status: "loading", users: [], error: "", requestId: 0 };
  }
  const state = userStates[spaceId];
  if (!state) return;
  state.status = "loading";
  state.error = "";
  const requestId = ++state.requestId;
  try {
    const response = await getOntologyPermissionSpaceUsersInterface(spaceId);
    if (requestId !== state.requestId) return;
    state.users = response.data.filter((user) => Array.isArray(user.permissions) && user.permissions.length > 0);
    state.status = state.users.length ? "success" : "empty";
  } catch (cause) {
    if (requestId !== state.requestId) return;
    state.users = [];
    state.status = "error";
    state.error = cause instanceof Error ? cause.message : "空间用户加载失败";
  }
}
/** @description 格式化用户类型。 */
function formatUserType(userType: GetOntologyPermissionSpaceUserItem["userType"]): string {
  return userType === "OPENAPI_USER" ? "OpenAPI 用户" : "界面用户";
}

/**
 * @description 格式化空间及空间用户的更新时间，不转换接口提供的时区。
 * @param value 接口更新时间。
 * @returns `YYYY-MM-DD HH-MM-SS` 文本，无法解析时返回空字符串。
 */
function formatSpaceUserUpdateTime(value?: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(value?.trim() ?? "");
  if (!match) return "";
  return `${match[1]} ${match[2]}-${match[3]}-${match[4] ?? "00"}`;
}

/** @description 展开空间行时加载对应用户权限。 */
function handleExpandChange(row: GetOntologyPermissionSpaceItem): void {
  const state = userStates[row.spaceId];
  if (!state || state.status === "error") void loadSpaceUsers(row.spaceId);
}
</script>

<style scoped lang="scss">
.space-user-management-panel {
  height: 100%;
  min-height: 0;
}
.space-user-management-panel__table {
  height: 100%;
}
.space-user-management-panel__state,
.space-user-management-panel__substate {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 100px;
  color: var(--aircas-color-text-secondary);
}
.space-user-management-panel__users {
  padding: 12px 24px;
  background: var(--aircas-color-section-background);
}
.space-user-management-panel__space-name {
  display: flex;
  align-items: center;
  gap: 8px;
}
.space-user-management-panel__space-name img {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  object-fit: cover;
}
</style>
