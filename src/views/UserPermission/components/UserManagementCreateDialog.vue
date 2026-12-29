<template>
  <el-dialog
    v-model="visible"
    :title="editingUser ? '编辑用户' : '新增用户'"
    width="min(560px, 94vw)"
    :close-on-click-modal="false"
    :close-on-press-escape="!busy"
    :show-close="!busy"
    destroy-on-close
    @closed="resetCreateUserForm"
  >
    <el-form label-position="top" :disabled="busy">
      <el-form-item label="用户类型">
        <el-radio-group :model-value="userKind" :disabled="Boolean(editingUser)" @update:model-value="updateUserKind">
          <el-radio-button value="ui">界面用户</el-radio-button>
          <el-radio-button v-if="allowOpenApiUser" value="openapi">openApi用户</el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="用户名" :error="usernameError">
        <el-input v-model="username" ariaLabel="用户名" maxlength="64" placeholder="请输入用户名" :disabled="Boolean(editingUser)" />
      </el-form-item>
      <el-form-item v-if="userKind === 'ui'" :label="editingUser ? '新密码（可选）' : '密码'" :error="passwordError">
        <el-input
          v-model="password"
          type="password"
          show-password
          autocomplete="new-password"
          ariaLabel="密码"
          maxlength="64"
          :placeholder="editingUser ? '不修改请留空' : '请输入密码'"
        />
      </el-form-item>
      <el-form-item label="用户头像">
        <div class="user-management-create-dialog__picture-upload">
          <img
            v-if="picture && !pictureLoadFailed"
            :src="picture"
            alt=""
            class="user-management-create-dialog__picture-preview"
            @error="markPictureLoadFailed"
          />
          <span
            v-else-if="picture"
            class="user-management-create-dialog__picture-preview user-management-create-dialog__picture-preview--failed"
            role="img"
            aria-label="头像无法访问"
          >
            <el-icon :size="20"><Picture /></el-icon>
          </span>
          <el-upload
            action="#"
            :auto-upload="false"
            :show-file-list="false"
            accept="image/png,image/jpeg,.png,.jpg,.jpeg"
            :disabled="busy || uploadingPicture"
            :on-change="handlePictureChange"
          >
            <el-button :loading="uploadingPicture">{{ picture ? "重新上传" : "上传头像" }}</el-button>
          </el-upload>
          <el-button v-if="picture" link :disabled="busy || uploadingPicture" @click="picture = ''">清除</el-button>
        </div>
      </el-form-item>
      <el-form-item label="空间与角色" :error="spaceError">
        <div class="user-management-create-dialog__space-role-list">
          <div v-for="(row, index) in resolvedSpaceRows" :key="row.rowKey" class="user-management-create-dialog__space-role-row">
            <div class="user-management-create-dialog__space-select">
              <el-select
                :model-value="row.spaceId"
                :ariaLabel="`空间 ${index + 1}`"
                filterable
                placeholder="请选择空间"
                style="width: 100%"
                @update:model-value="(value) => updateSpaceRoleRowSpace(row.rowKey, value)"
              >
                <el-option
                  v-for="space in spaceOptions"
                  :key="space.spaceId"
                  :label="space.displayName"
                  :value="space.spaceId"
                  :disabled="isSpaceOptionDisabled(space.spaceId, row.rowKey)"
                />
              </el-select>
            </div>
            <div class="user-management-create-dialog__role-select">
              <el-select
                :model-value="row.originalLabel ? row.rowKey : row.roleId"
                :ariaLabel="`角色 ${index + 1}`"
                filterable
                placeholder="请选择角色"
                style="width: 100%"
                @update:model-value="(value) => updateSpaceRoleRowRole(row.rowKey, value)"
              >
                <el-option v-if="row.originalLabel" :value="row.rowKey" :label="row.originalLabel" disabled />
                <el-option v-for="role in visibleRoleOptions" :key="role.id" :label="role.displayName" :value="role.id" />
              </el-select>
            </div>
            <el-button link type="danger" :disabled="busy" @click="removeSpaceRoleRow(row.rowKey)">删除</el-button>
          </div>
          <el-button link type="primary" :disabled="busy || !canAddSpaceRoleRow" @click="addSpaceRoleRow">添加空间</el-button>
        </div>
      </el-form-item>
    </el-form>
    <p v-if="error" class="user-management-create-dialog__error" role="alert">{{ error }}</p>
    <template #footer>
      <el-button :disabled="busy" @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="busy" @click="submitCreateUserForm">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Picture } from "@element-plus/icons-vue";
import type { UploadFile } from "element-plus";
import type { UserPermissionCreateUserDraft, UserPermissionRoleItem, UserPermissionSpaceOption, UserPermissionUserItem, UserPermissionUserKind } from "@/types";
import { postUploadOntologyThumbnailInterface } from "@/apis";
import { isUserPermissionUserKind } from "../utils/userManagementMockStore";

/** 新增用户弹窗中的空间角色行。 */
interface UserManagementSpaceRoleFormRow {
  rowKey: string;
  spaceId: string;
  roleId: string;
  original?: UserPermissionUserItem["spaceRoles"][number];
}

const visible = defineModel<boolean>({ required: true });
const props = defineProps<{
  busy: boolean;
  error: string;
  spaceOptions: UserPermissionSpaceOption[];
  roleOptions: UserPermissionRoleItem[];
  editingUser?: UserPermissionUserItem | null;
  allowOpenApiUser?: boolean;
}>();
const emit = defineEmits<{ submit: [draft: UserPermissionCreateUserDraft] }>();
let nextSpaceRoleRowSequence = 1;

/**
 * @description 创建一行空白的空间角色选择。
 * @returns 新的空白行。
 */
function createEmptySpaceRoleRow(): UserManagementSpaceRoleFormRow {
  const rowKey = `space-role-${nextSpaceRoleRowSequence}`;
  nextSpaceRoleRowSequence += 1;
  return { rowKey, spaceId: "", roleId: "" };
}

const userKind = ref<UserPermissionUserKind>("ui");
const username = ref("");
const password = ref("");
const picture = ref("");
const pictureLoadFailed = ref(false);
const uploadingPicture = ref(false);
const spaceRoleRows = ref<UserManagementSpaceRoleFormRow[]>([createEmptySpaceRoleRow()]);
const usernameError = ref("");
const passwordError = ref("");
const spaceError = ref("");
const missingRoleRowKeys = ref<string[]>([]);
const canAddSpaceRoleRow = computed(() => spaceRoleRows.value.length < props.spaceOptions.length);
const visibleRoleOptions = computed(() => props.roleOptions.filter((role) => role.audience === userKind.value));

// 仅解析未改动的原绑定，角色选项晚到时无需重置表单。
const resolvedSpaceRows = computed(() =>
  spaceRoleRows.value.map((row) => {
    const original = row.original;
    const match = original && visibleRoleOptions.value.find((role) => (original.roleCode ? role.roleCode === original.roleCode : role.id === original.roleId));
    return {
      ...row,
      roleId: match?.id ?? row.roleId,
      originalLabel: original && !match ? original.roleName || "原角色不可用，请重新选择" : "",
    };
  }),
);

watch(
  () => props.error,
  (value) => {
    if (value) {
      usernameError.value = "";
      passwordError.value = "";
      spaceError.value = "";
      missingRoleRowKeys.value = [];
    }
  },
);

watch(visible, (open) => {
  if (open) applyEditingUser();
});

watch(picture, () => {
  pictureLoadFailed.value = false;
});

/**
 * @description 头像预览加载失败后改为展示无法访问图标。
 * @returns 无返回值。
 */
function markPictureLoadFailed(): void {
  pictureLoadFailed.value = true;
}

watch(
  () => props.editingUser,
  () => {
    if (visible.value) applyEditingUser();
  },
);

/**
 * @description 关闭弹窗后清空新增用户表单。
 * @returns 无返回值。
 */
function resetCreateUserForm(): void {
  userKind.value = "ui";
  username.value = "";
  password.value = "";
  picture.value = "";
  pictureLoadFailed.value = false;
  uploadingPicture.value = false;
  nextSpaceRoleRowSequence = 1;
  spaceRoleRows.value = [createEmptySpaceRoleRow()];
  usernameError.value = "";
  passwordError.value = "";
  spaceError.value = "";
  missingRoleRowKeys.value = [];
}

/**
 * @description 编辑模式打开时回填用户类型、用户名和空间角色。
 * @returns 无返回值。
 */
function applyEditingUser(): void {
  if (!props.editingUser) return;
  userKind.value = props.editingUser.userKind;
  username.value = props.editingUser.username;
  password.value = "";
  picture.value = props.editingUser.picture ?? "";
  usernameError.value = "";
  passwordError.value = "";
  spaceError.value = "";
  missingRoleRowKeys.value = [];
  nextSpaceRoleRowSequence = 1;
  spaceRoleRows.value = props.editingUser.spaceRoles.map((assignment) => {
    const rowKey = `space-role-${nextSpaceRoleRowSequence}`;
    nextSpaceRoleRowSequence += 1;
    return { rowKey, spaceId: assignment.spaceId, roleId: "", original: assignment };
  });
}

/**
 * @description 仅在单选值为界面用户或 openApi 用户时更新用户类型，并清空已选角色以免跨类型复用。
 * @param value 单选组件返回值。
 * @returns 无返回值。
 */
function updateUserKind(value: string | number | boolean | undefined): void {
  if (!isUserPermissionUserKind(value)) return;
  if (value === "openapi" && !props.allowOpenApiUser) return;
  userKind.value = value;
  usernameError.value = "";
  passwordError.value = "";
  spaceRoleRows.value = spaceRoleRows.value.map((row) => ({ ...row, roleId: "", original: undefined }));
  missingRoleRowKeys.value = [];
  spaceError.value = "";
}

/**
 * @description 上传用户头像并保存后台返回的图片 URL。
 * @param upload Element Plus 上传文件。
 * @returns 上传完成后结束。
 */
async function handlePictureChange(upload: UploadFile): Promise<void> {
  const file = upload.raw;
  if (!file || props.busy || uploadingPicture.value) return;
  if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 2 * 1024 * 1024) {
    spaceError.value = "请选择不超过 2MB 的 PNG 或 JPEG 图片。";
    return;
  }
  uploadingPicture.value = true;
  try {
    const response = await postUploadOntologyThumbnailInterface({ image: file });
    if (response.code !== 200) throw new Error(response.message || "头像上传失败");
    picture.value = response.data;
    pictureLoadFailed.value = false;
  } catch (cause) {
    spaceError.value = cause instanceof Error ? cause.message : "头像上传失败";
  } finally {
    uploadingPicture.value = false;
  }
}

/**
 * @description 判断空间选项是否已被其他行选中。
 * @param spaceId 空间标识。
 * @param rowKey 当前行标识。
 * @returns 已被其他行占用时返回 true。
 */
function isSpaceOptionDisabled(spaceId: string, rowKey: string): boolean {
  return spaceRoleRows.value.some((row) => row.rowKey !== rowKey && row.spaceId === spaceId);
}

/**
 * @description 更新指定行的空间选择。
 * @param rowKey 行标识。
 * @param value 下拉返回值。
 * @returns 无返回值。
 */
function updateSpaceRoleRowSpace(rowKey: string, value: string | number | boolean | undefined): void {
  if (typeof value !== "string") return;
  const current = resolvedSpaceRows.value.find((row) => row.rowKey === rowKey);
  if (!current || current.spaceId === value) return;
  spaceRoleRows.value = spaceRoleRows.value.map((row) => (row.rowKey === rowKey ? { rowKey, spaceId: value, roleId: current.roleId } : row));
  spaceError.value = "";
}

/**
 * @description 更新指定行的角色选择。
 * @param rowKey 行标识。
 * @param value 下拉返回值。
 * @returns 无返回值。
 */
function updateSpaceRoleRowRole(rowKey: string, value: string | number | boolean | undefined): void {
  if (typeof value !== "string") return;
  spaceRoleRows.value = spaceRoleRows.value.map((row) => (row.rowKey === rowKey ? { ...row, roleId: value, original: undefined } : row));
  missingRoleRowKeys.value = missingRoleRowKeys.value.filter((currentKey) => currentKey !== rowKey);
  spaceError.value = "";
}

/**
 * @description 增加一行空间角色选择，已选空间数量不超过可选空间数。
 * @returns 无返回值。
 */
function addSpaceRoleRow(): void {
  if (props.busy || !canAddSpaceRoleRow.value) return;
  spaceRoleRows.value = [...spaceRoleRows.value, createEmptySpaceRoleRow()];
}

/**
 * @description 删除指定空间角色行，允许移除最后一行。
 * @param rowKey 要删除的行标识。
 * @returns 无返回值。
 */
function removeSpaceRoleRow(rowKey: string): void {
  if (props.busy) return;
  spaceRoleRows.value = spaceRoleRows.value.filter((row) => row.rowKey !== rowKey);
  missingRoleRowKeys.value = missingRoleRowKeys.value.filter((currentKey) => currentKey !== rowKey);
  spaceError.value = "";
}

/**
 * @description 校验类型、身份和空间角色后提交用户表单。
 * @returns 无返回值。
 */
function submitCreateUserForm(): void {
  if (props.busy) return;
  usernameError.value = "";
  passwordError.value = "";
  spaceError.value = "";
  missingRoleRowKeys.value = [];

  if (!props.editingUser && userKind.value === "openapi" && !props.allowOpenApiUser) {
    spaceError.value = "空间管理员不能创建 OpenAPI 用户。";
    return;
  }

  if (!props.editingUser) {
    if (!username.value.trim()) {
      usernameError.value = "请输入用户名";
      return;
    }
    if (userKind.value === "ui" && !password.value) {
      passwordError.value = "请输入密码";
      return;
    }
  }

  const filledRows = resolvedSpaceRows.value.filter((row) => row.spaceId || row.roleId);
  if (filledRows.length > 0) {
    if (filledRows.some((row) => !row.spaceId)) {
      spaceError.value = "请至少选择一个空间";
      return;
    }
    const chosenSpaceIds = filledRows.map((row) => row.spaceId);
    if (new Set(chosenSpaceIds).size !== chosenSpaceIds.length) {
      spaceError.value = "同一空间不能重复选择";
      return;
    }
    const missingRoles = filledRows.filter((row) => !row.roleId && !row.original?.roleCode);
    if (missingRoles.length > 0) {
      missingRoleRowKeys.value = missingRoles.map((row) => row.rowKey);
      spaceError.value = "请为每个空间选择角色";
      return;
    }
  }

  emit("submit", {
    userKind: userKind.value,
    username: username.value,
    password: password.value,
    picture: picture.value,
    spaceRoles: filledRows.map((row) => ({
      spaceId: row.spaceId,
      roleId: row.roleId,
      ...(!row.roleId && row.original?.roleCode ? { roleCode: row.original.roleCode } : {}),
    })),
  });
}
</script>

<style scoped lang="scss">
.user-management-create-dialog__error {
  margin: 0;
  color: var(--aircas-color-danger);
  font-size: 12px;
}

.user-management-create-dialog__space-role-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.user-management-create-dialog__space-role-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.user-management-create-dialog__space-select,
.user-management-create-dialog__role-select {
  flex: 1;
  min-width: 0;
}

.user-management-create-dialog__picture-upload {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-management-create-dialog__picture-preview {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
}

.user-management-create-dialog__picture-preview--failed {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--aircas-color-section-background);
  color: var(--aircas-color-text-secondary);
}
</style>
