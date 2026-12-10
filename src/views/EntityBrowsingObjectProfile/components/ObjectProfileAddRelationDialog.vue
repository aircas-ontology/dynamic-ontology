<template>
  <el-button type="primary" @click="openRelationDialog">添加</el-button>
  <el-dialog
    :model-value="visible"
    :title="isEditing ? '编辑实体关系' : '添加实体关系'"
    width="min(640px, 94vw)"
    append-to-body
    destroy-on-close
    :close-on-click-modal="!isSubmitting"
    :close-on-press-escape="!isSubmitting"
    :show-close="!isSubmitting"
    @update:model-value="closeRelationForm"
  >
    <el-form label-width="90px" :disabled="isSubmitting">
      <el-form-item label="关系名称" required>
        <el-select
          v-model="relationId"
          placeholder="请选择关系名称"
          filterable
          clearable
          :loading="!isEditing && status === 'loading'"
          :disabled="isSubmitting || isEditing || status !== 'ready'"
          style="width: 100%"
        >
          <el-option v-for="option in options" :key="option.value" :label="option.label" :value="option.value" />
        </el-select>
      </el-form-item>
      <el-alert v-if="!isEditing && status === 'error'" :title="error" type="error" :closable="false" show-icon>
        <el-button link type="primary" @click="fetchRelationOptions">重试</el-button>
      </el-alert>
      <p v-else-if="!isEditing && status === 'loading'" role="status">正在加载关系名称…</p>
      <el-empty v-else-if="!isEditing && status === 'empty'" description="暂无可选关系" :image-size="48" />
      <el-form-item v-for="side in entitySides" :key="side.value" :label="side.label" required>
        <el-select
          :model-value="fixedSide === side.value ? fixedOption?.value : selectedOption?.value"
          :placeholder="relationId ? '请选择实体' : '请先选择关系名称'"
          :disabled="isSubmitting || isEditing || !fixedSide || fixedSide === side.value"
          :loading="!isEditing && entityStatus === 'loading' && fixedSide !== side.value"
          filterable
          remote
          clearable
          :remote-method="searchEntityOptions"
          style="width: 100%"
          @update:model-value="selectOtherEntity"
        >
          <template v-if="fixedSide === side.value">
            <el-option v-if="fixedOption" :label="fixedOption.label" :value="fixedOption.value" />
          </template>
          <template v-else>
            <el-option
              v-if="selectedOption && !entityOptions.some((item) => item.token === selectedOption?.token)"
              :label="selectedOption.label"
              :value="selectedOption.value"
            />
            <el-option v-for="option in entityOptions" :key="option.token" :label="option.label" :value="option.value" />
          </template>
        </el-select>
      </el-form-item>
      <p v-if="!isEditing && entityStatus === 'loading'" role="status">正在加载实体…</p>
      <el-alert v-else-if="!isEditing && entityStatus === 'error'" :title="entityError" type="error" :closable="false" show-icon>
        <el-button link type="primary" :disabled="isSubmitting" @click="fetchEntityOptions()">重试</el-button>
      </el-alert>
      <p v-else-if="!isEditing && entityStatus === 'empty'" role="status">暂无可选实体</p>
      <el-pagination
        v-if="!isEditing && entityTotal > entityPageSize"
        small
        layout="total, prev, pager, next"
        :total="entityTotal"
        :page-size="entityPageSize"
        :current-page="entityPage"
        :disabled="isSubmitting"
        @current-change="fetchEntityOptions"
      />
      <el-form-item label="时间段">
        <div class="relation-time-windows">
          <div v-for="(item, index) in timeWindows" :key="item.id" class="relation-time-windows__row" role="group" :aria-label="`第 ${index + 1} 段时间`">
            <el-date-picker
              v-model="item.range"
              type="datetimerange"
              value-format="x"
              format="YYYY-MM-DD HH:mm:ss"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              :disabled="isSubmitting"
            />
            <el-button :disabled="isSubmitting" @click="removeVisibilityWindow(item.id)">删除</el-button>
          </div>
          <el-button :disabled="isSubmitting" @click="addVisibilityWindow">添加时间段</el-button>
        </div>
      </el-form-item>
    </el-form>
    <el-alert v-if="submissionError" :title="submissionError" type="error" :closable="false" show-icon />
    <template #footer>
      <el-button :disabled="isSubmitting" @click="closeRelationForm">取消</el-button>
      <el-button type="primary" :loading="isSubmitting" @click="submitEntityRelation">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, watch } from "vue";
import { ElMessage } from "element-plus";
import type { EntityRelationEditParams, GetOntologyEntityRowDetailParams } from "@/types";
import { useAddEntityRelation } from "../composables/useAddEntityRelation";
import { useRelationEntityOptions } from "../composables/useRelationEntityOptions";
import { useSubmitEntityRelation } from "../composables/useSubmitEntityRelation";

const props = defineProps<{
  objectId: string;
  identityKey: string;
  entityName: string;
  entityPrimaryKey: GetOntologyEntityRowDetailParams["entityPrimaryKey"];
}>();
const emit = defineEmits<{ success: [] }>();
const {
  visible,
  isEditing,
  relationId,
  relationRecords,
  options,
  status,
  error,
  openRelationDialog,
  openRelationEditDialog,
  closeRelationDialog,
  fetchRelationOptions,
} = useAddEntityRelation(() => props.objectId);
const entitySides = [
  { value: "source", label: "源实体" },
  { value: "target", label: "目标实体" },
];
const {
  fixedSide,
  sourceKey,
  targetKey,
  fixedOption,
  entityOptions,
  selectedOption,
  status: entityStatus,
  error: entityError,
  page: entityPage,
  total: entityTotal,
  pageSize: entityPageSize,
  selectEntityRelation,
  applyLockedEntityEndpoints,
  resetEntityOptions,
  fetchEntityOptions,
  searchEntityOptions,
  selectOtherEntity,
} = useRelationEntityOptions(() => ({ objectId: props.objectId, entityName: props.entityName, entityPrimaryKey: props.entityPrimaryKey }));
const {
  timeWindows,
  status: submissionStatus,
  error: submissionError,
  addVisibilityWindow,
  removeVisibilityWindow,
  resetRelationSubmission,
  hydrateVisibilityWindows,
  submitEntityRelation,
} = useSubmitEntityRelation(
  () => ({ relationId: relationId.value, sourceKey: sourceKey.value, targetKey: targetKey.value }),
  () => {
    ElMessage.success(isEditing.value ? "编辑实体关系成功" : "添加实体关系成功");
    closeRelationDialog();
    emit("success");
  },
);
const isSubmitting = computed(() => submissionStatus.value === "submitting");

/** @description 非提交状态下关闭弹窗，避免请求期间误操作。 */
function closeRelationForm(): void {
  if (!isSubmitting.value) closeRelationDialog();
}

/**
 * @description 打开编辑弹窗并回显列表行关系、实体与时间段。
 * @param seed 列表行编辑种子。
 */
function openEdit(seed: EntityRelationEditParams): void {
  if (isSubmitting.value || !seed.linkUniqIdentifier.trim()) return;
  openRelationEditDialog({ linkUniqIdentifier: seed.linkUniqIdentifier, linkName: seed.linkName });
  applyLockedEntityEndpoints(seed);
  hydrateVisibilityWindows(seed.visibilityWindows);
}

watch(relationId, (value) => {
  if (isEditing.value) return;
  void selectEntityRelation(relationRecords.value.find((item) => item.uniqueIdentifier === value));
});
watch(visible, (value) => {
  if (!value) {
    resetRelationSubmission();
    resetEntityOptions();
  }
});
watch(() => props.identityKey, closeRelationDialog);

defineExpose({ openEdit });
</script>

<style scoped lang="scss">
.relation-time-windows {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  min-width: 0;
}
.relation-time-windows__row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
}
.relation-time-windows__row .el-date-editor {
  flex: 1;
  width: 0;
  min-width: 0;
}
</style>
