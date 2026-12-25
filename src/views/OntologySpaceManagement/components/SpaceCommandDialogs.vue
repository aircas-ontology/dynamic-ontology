<template>
  <el-dialog
    v-model="deleteVisible"
    title="删除对象空间"
    width="min(460px, 94vw)"
    :close-on-click-modal="false"
    :close-on-press-escape="!busy"
    :show-close="!busy"
  >
    <p>确认删除「{{ space?.displayName }}」对象空间数据？</p>
    <p v-if="error" class="space-command-dialogs__error" role="alert">{{ error }}</p>
    <template #footer>
      <el-button :disabled="busy" @click="deleteVisible = false">取消</el-button>
      <el-button type="danger" :loading="busy" @click="emit('confirmDelete')">删除</el-button>
    </template>
  </el-dialog>

  <el-dialog
    v-model="exportVisible"
    title="导出对象空间"
    width="min(460px, 94vw)"
    :close-on-click-modal="!busy"
    :close-on-press-escape="!busy"
    :show-close="!busy"
  >
    <p>导出「{{ space?.displayName }}」。</p>
    <ul class="space-command-dialogs__export-types">
      <li>可仅导出结构数据也可导出结构+实例数据</li>
    </ul>
    <el-radio-group
      :model-value="exportType"
      class="space-command-dialogs__export-type"
      :disabled="busy"
      ariaLabel="导出类型"
      @update:model-value="setOntologySpaceExportType"
    >
      <el-radio value="SCHEMA">仅结构</el-radio>
      <el-radio value="INSTANCE">含实例数据</el-radio>
    </el-radio-group>
    <div class="space-command-dialogs__format">
      <span>文件格式</span>
      <el-radio-group :model-value="format" :disabled="busy" ariaLabel="文件格式" @update:model-value="setOntologySpaceExportFormat">
        <el-radio value="JSON">JSON</el-radio>
        <el-radio value="OWL">OWL</el-radio>
      </el-radio-group>
    </div>
    <p v-if="error" class="space-command-dialogs__error" role="alert">{{ error }}</p>
    <template #footer>
      <el-button :disabled="busy" @click="exportVisible = false">取消</el-button>
      <el-button type="primary" :loading="busy" @click="emit('confirmExport', exportType, format)">导出</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import type { OntologySpaceExportFormat, OntologySpaceExportType, OntologySpaceItem } from "@/types";

defineProps<{
  space: OntologySpaceItem | null;
  busy: boolean;
  error: string;
}>();

const deleteVisible = defineModel<boolean>("deleteVisible", { required: true });
const exportVisible = defineModel<boolean>("exportVisible", { required: true });
const exportType = ref<OntologySpaceExportType>("INSTANCE");
const format = ref<OntologySpaceExportFormat>("JSON");
const emit = defineEmits<{ confirmDelete: []; confirmExport: [exportType: OntologySpaceExportType, format: OntologySpaceExportFormat] }>();

/**
 * @description 切换对象空间导出文件格式。只接受 JSON 与 OWL。
 * @param value 单选组当前值。
 */
function setOntologySpaceExportFormat(value: string | number | boolean | undefined): void {
  if (value === "JSON" || value === "OWL") format.value = value;
}

/**
 * @description 切换对象空间导出类型。只接受 SCHEMA 与 INSTANCE。
 * @param value 单选组当前值。
 */
function setOntologySpaceExportType(value: string | number | boolean | undefined) {
  if (value === "SCHEMA" || value === "INSTANCE") {
    exportType.value = value;
  }
}

/**
 * @description 导出弹窗打开时把导出类型恢复为 INSTANCE（含实例数据）。
 * @param visible 导出弹窗是否可见。
 */
function resetOntologySpaceExportType(visible: boolean) {
  if (visible) {
    exportType.value = "INSTANCE";
    format.value = "JSON";
  }
}

watch(exportVisible, resetOntologySpaceExportType);
</script>

<style scoped lang="scss">
.space-command-dialogs__export-types {
  margin: 12px 0 0;
  padding-left: 18px;
  color: var(--aircas-color-text-secondary);
}

.space-command-dialogs__export-type {
  margin-top: 12px;
}

.space-command-dialogs__format {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 12px;
}

.space-command-dialogs__error {
  margin-top: 12px;
  color: var(--aircas-color-danger);
}
</style>
