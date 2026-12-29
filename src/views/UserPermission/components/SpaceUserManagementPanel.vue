<template>
  <section class="space-user-management-panel" aria-label="空间用户">
    <form class="space-user-management-panel__filters" @submit.prevent="loadSpaces">
      <el-input v-model="spaceNameDraft" clearable placeholder="请输入空间名称" @clear="loadSpaces" />
      <el-select v-model="spaceType" ariaLabel="空间类型" placeholder="全部" class="space-user-management-panel__type" @change="loadSpaces">
        <el-option label="全部" value="" />
        <el-option label="空间" :value="0" />
        <el-option label="主题" :value="1" />
      </el-select>
      <el-button type="primary" native-type="submit">查询</el-button>
    </form>
    <div v-if="spaceStatus === 'loading'" class="space-user-management-panel__state" role="status"><AircasLoading>正在加载空间列表…</AircasLoading></div>
    <div v-else-if="spaceStatus === 'error'" class="space-user-management-panel__state" role="alert">
      {{ spaceError }}<el-button type="primary" @click="loadSpaces">重试</el-button>
    </div>
    <div v-else-if="spaceStatus === 'empty'" class="space-user-management-panel__state">{{ hasSpaceFilters ? "暂无匹配的空间" : "暂无可管理空间" }}</div>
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
      <el-table-column label="类型" width="120">
        <template #default="{ row }">{{ formatSpaceType(row.type) }}</template>
      </el-table-column>
      <el-table-column label="更新时间" width="180"
        ><template #default="{ row }">{{ formatSpaceUserUpdateTime(row.updateTime) }}</template></el-table-column
      >
      <el-table-column type="expand" width="56" align="center">
        <template #expand="{ expanded }">
          <el-icon class="space-user-management-panel__expand-icon" :size="18">
            <ArrowDownBold v-if="expanded" />
            <ArrowRightBold v-else />
          </el-icon>
        </template>
        <template #default="{ row }"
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
              ><el-table-column label="操作" width="80"
                ><template #default="{ row: user }"
                  ><el-button link type="primary" :disabled="isSpaceUserEditDisabled(user)" @click="openSpaceUserRoleDialog(row.spaceId, user)"
                    >编辑</el-button
                  ></template
                ></el-table-column
              ></el-table
            >
          </div></template
        ></el-table-column
      >
    </el-table>
    <el-dialog v-model="roleDialogVisible" title="编辑空间用户角色" width="420px" :close-on-click-modal="false">
      <div v-if="roleDialogStatus === 'loading'" class="space-user-management-panel__dialog-state">正在加载角色…</div>
      <div v-else-if="roleDialogStatus === 'error'" class="space-user-management-panel__dialog-state" role="alert">
        {{ roleDialogError }}
        <el-button link type="primary" @click="reloadSpaceUserRoles">重试</el-button>
      </div>
      <el-form v-else label-position="top">
        <el-form-item label="用户">
          <span>{{ editingSpaceUser?.username }}</span>
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="selectedRoleCode" :placeholder="rolePlaceholder" :disabled="roleSubmitting || !roleOptions.length" style="width: 100%">
            <el-option v-for="role in roleOptions" :key="role.id" :label="role.roleName" :value="role.roleCode" />
          </el-select>
        </el-form-item>
      </el-form>
      <p v-if="roleDialogError && roleDialogStatus === 'success'" class="space-user-management-panel__dialog-error" role="alert">{{ roleDialogError }}</p>
      <template #footer>
        <el-button :disabled="roleSubmitting" @click="roleDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="roleSubmitting" :disabled="!canSubmitRole" @click="submitSpaceUserRole">确定</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { ArrowDownBold, ArrowRightBold } from "@element-plus/icons-vue";
import { computed, onMounted, onUnmounted, reactive, ref } from "vue";
import {
  getOntologyAdminRolesInterface,
  getOntologyPermissionSpaceUsersInterface,
  getOntologyPermissionSpacesInterface,
  putOntologyPermissionSpaceUserInterface,
} from "@/apis";
import type { GetOntologyPermissionSpaceItem, GetOntologyPermissionSpacesParams, GetOntologyPermissionSpaceUserItem, OntologyAdminRoleVo } from "@/types";
import { getLoginUsername } from "@/utils/authToken";
import { isUserPermissionAdmin } from "@/utils/userPermissionAdmin";
import AircasLoading from "@/components/AircasLoading.vue";
type LoadStatus = "loading" | "success" | "empty" | "error";
interface SpaceUserState {
  status: LoadStatus;
  users: GetOntologyPermissionSpaceUserItem[];
  error: string;
  requestId: number;
}
const spaces = ref<GetOntologyPermissionSpaceItem[]>([]);
const spaceNameDraft = ref("");
const spaceType = ref<NonNullable<GetOntologyPermissionSpacesParams["type"]> | "">("");
const hasSpaceFilters = ref(false);
let spaceRequestId = 0;
let pendingSpaceQuery: GetOntologyPermissionSpacesParams | undefined;
const spaceStatus = ref<LoadStatus>("loading");
const spaceError = ref("");
const userStates = reactive<Record<number, SpaceUserState>>({});
type RoleDialogStatus = "loading" | "success" | "error";
const roleDialogVisible = ref(false);
const roleDialogStatus = ref<RoleDialogStatus>("success");
const roleDialogError = ref("");
const roleSubmitting = ref(false);
const roleOptions = ref<OntologyAdminRoleVo[]>([]);
const selectedRoleCode = ref("");
const editingSpaceId = ref<number | null>(null);
const editingSpaceUser = ref<GetOntologyPermissionSpaceUserItem | null>(null);
const rolePlaceholder = computed(() => {
  const name = editingSpaceUser.value?.roleName?.trim();
  if (!roleOptions.value.length) return name ? name + "（暂无可选角色）" : "暂无可选角色";
  return name ? name + "（请重新选择）" : "请选择角色";
});
const canSubmitRole = computed(
  () => roleDialogStatus.value === "success" && !!selectedRoleCode.value && roleOptions.value.some((role) => role.roleCode === selectedRoleCode.value),
);
let roleRequestId = 0;
onMounted(() => {
  void loadSpaces();
});
onUnmounted(() => {
  spaceRequestId++;
});

/**
 * @description 按空间名称和类型加载可管理空间，忽略重复查询和过期响应。
 * @returns 当前查询处理结束。
 */
async function loadSpaces(): Promise<void> {
  const params: GetOntologyPermissionSpacesParams = {};
  const name = spaceNameDraft.value.trim();
  if (spaceType.value !== "") params.type = spaceType.value;
  if (name) params.displayName = name;
  if (pendingSpaceQuery && pendingSpaceQuery.type === params.type && pendingSpaceQuery.displayName === params.displayName) return;
  const requestId = ++spaceRequestId;
  pendingSpaceQuery = params;
  hasSpaceFilters.value = params.type !== undefined || !!name;
  spaceStatus.value = "loading";
  spaceError.value = "";
  try {
    const response = await getOntologyPermissionSpacesInterface(params);
    if (requestId !== spaceRequestId) return;
    spaces.value = response.data;
    spaceStatus.value = spaces.value.length ? "success" : "empty";
  } catch (cause) {
    if (requestId !== spaceRequestId) return;
    spaces.value = [];
    spaceStatus.value = "error";
    spaceError.value = cause instanceof Error ? cause.message : "空间列表加载失败";
  } finally {
    if (requestId === spaceRequestId) pendingSpaceQuery = undefined;
  }
}
/**
 * @description 加载空间成员，包含无权限和未绑定用户后确定列表状态。
 * @param spaceId 待查询的空间标识。
 * @returns 空间用户列表加载结束。
 */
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
    state.users = response.data;
    state.status = state.users.length ? "success" : "empty";
  } catch (cause) {
    if (requestId !== state.requestId) return;
    state.users = [];
    state.status = "error";
    state.error = cause instanceof Error ? cause.message : "空间用户加载失败";
  }
}
/**
 * @description 将空间类型转换为列表文案，未知类型显示占位符。
 * @param type 空间类型编码。
 * @returns 空间类型名称。
 */
function formatSpaceType(type: GetOntologyPermissionSpaceItem["type"]): string {
  if (type === 0) return "空间";
  if (type === 1) return "主题";
  return "—";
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

/**
 * @description 打开角色编辑弹窗，按被编辑用户类型加载角色。
 * @param spaceId 当前空间标识。
 * @param user 待编辑用户行。
 */
function openSpaceUserRoleDialog(spaceId: number, user: unknown): void {
  if (!isSpaceUserItem(user) || isSpaceUserEditDisabled(user)) return;
  editingSpaceId.value = spaceId;
  editingSpaceUser.value = user;
  roleDialogVisible.value = true;
  void loadSpaceUserRoles();
}

/**
 * @description 当前登录用户和平台管理员不可编辑空间角色。
 * @param user 空间用户行。
 * @returns 需要禁用编辑时返回 true。
 */
function isSpaceUserEditDisabled(user: unknown): boolean {
  if (!isSpaceUserItem(user)) return true;
  const currentUsername = getLoginUsername();
  return Boolean(currentUsername && user.username === currentUsername) || user.roleCode === "PLATFORM_ADMIN" || isUserPermissionAdmin(user.username);
}

/**
 * @description 判断表格行是否为支持的空间用户。
 * @param value 表格行。
 * @returns 是否可以编辑其角色。
 */
function isSpaceUserItem(value: unknown): value is GetOntologyPermissionSpaceUserItem {
  return (
    typeof value === "object" &&
    value !== null &&
    "userType" in value &&
    (value.userType === "SYSTEM_USER" || value.userType === "OPENAPI_USER") &&
    "userId" in value &&
    typeof value.userId === "number" &&
    "username" in value &&
    typeof value.username === "string" &&
    "permissions" in value &&
    Array.isArray(value.permissions)
  );
}

/**
 * @description 仅加载同类型角色，按编码匹配，缺少编码时按角色 ID 回显。
 * @returns 角色选项及回显处理结束。
 */
async function loadSpaceUserRoles(): Promise<void> {
  const user = editingSpaceUser.value;
  if (!user) return;
  const roleType = user.userType === "OPENAPI_USER" ? "OPENAPI" : "USER";
  const requestId = ++roleRequestId;
  selectedRoleCode.value = "";
  roleOptions.value = [];
  roleDialogStatus.value = "loading";
  roleDialogError.value = "";
  try {
    const response = await getOntologyAdminRolesInterface({ roleType });
    if (requestId !== roleRequestId) return;
    roleOptions.value = response.data.filter((role) => role.roleType === roleType && role.roleCode?.trim() && role.roleName?.trim());
    const code = user.roleCode?.trim();
    const match = roleOptions.value.find((role) => (code ? role.roleCode === code : role.id === user.roleId));
    selectedRoleCode.value = match?.roleCode ?? "";
    roleDialogStatus.value = "success";
  } catch (cause) {
    if (requestId !== roleRequestId) return;
    roleOptions.value = [];
    roleDialogStatus.value = "error";
    roleDialogError.value = cause instanceof Error ? cause.message : "角色列表加载失败";
  }
}

/** @description 重试空间用户角色列表请求。 */
function reloadSpaceUserRoles(): void {
  void loadSpaceUserRoles();
}

/**
 * @description 仅提交可选角色并刷新当前空间用户列表。
 * @returns 本次更新及刷新处理结束。
 */
async function submitSpaceUserRole(): Promise<void> {
  if (roleSubmitting.value || editingSpaceId.value === null || !editingSpaceUser.value || !canSubmitRole.value) return;
  if (isSpaceUserEditDisabled(editingSpaceUser.value)) return;
  roleSubmitting.value = true;
  roleDialogError.value = "";
  try {
    const response = await putOntologyPermissionSpaceUserInterface(editingSpaceId.value, editingSpaceUser.value.userId, {
      roleCode: selectedRoleCode.value,
    });
    if (response.code !== 200 && response.code !== 0) throw new Error(response.message || "空间用户角色更新失败");
    roleDialogVisible.value = false;
    await loadSpaceUsers(editingSpaceId.value);
  } catch (cause) {
    roleDialogError.value = cause instanceof Error ? cause.message : "空间用户角色更新失败";
  } finally {
    roleSubmitting.value = false;
  }
}

/** @description 展开空间行时加载对应用户权限。 */
function handleExpandChange(row: GetOntologyPermissionSpaceItem): void {
  const state = userStates[row.spaceId];
  if (!state || state.status === "error") void loadSpaceUsers(row.spaceId);
}
</script>

<style scoped lang="scss">
.space-user-management-panel {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  height: 100%;
  min-height: 0;
}
.space-user-management-panel__filters {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 608px;
  min-width: 0;
}
.space-user-management-panel__type {
  flex: 0 0 180px;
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
.space-user-management-panel__expand-icon {
  width: 22px;
  height: 22px;
  vertical-align: middle;
  border-radius: 4px;
  color: var(--aircas-color-primary);
  background: var(--aircas-color-hover);
}
.space-user-management-panel__expand-icon:hover,
:focus-visible .space-user-management-panel__expand-icon {
  background: var(--aircas-color-active);
  box-shadow: inset 0 0 0 1px currentColor;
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
.space-user-management-panel__dialog-state,
.space-user-management-panel__dialog-error {
  color: var(--aircas-color-text-secondary);
}
.space-user-management-panel__dialog-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 80px;
}
.space-user-management-panel__dialog-error {
  margin: 0 0 12px;
  color: var(--aircas-color-danger);
}
</style>
