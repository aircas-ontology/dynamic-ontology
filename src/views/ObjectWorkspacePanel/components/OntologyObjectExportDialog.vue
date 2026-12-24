<template>
  <el-dialog v-model="visible" title="导出对象" width="min(440px, 94vw)" append-to-body destroy-on-close>
    <p v-if="selectedCount > 0">导出已选的 {{ selectedCount }} 个对象。</p>
    <p v-else>导出「{{ objectName }}」。</p>
    <ul class="ontology-object-export-dialog__export-types">
      <li>可仅导出结构数据也可导出结构+实例数据</li>
    </ul>
    <el-radio-group
      :model-value="exportType"
      class="ontology-object-export-dialog__export-type"
      :disabled="submitting"
      ariaLabel="导出类型"
      @update:model-value="setOntologyExportType"
    >
      <el-radio value="SCHEMA">仅结构</el-radio>
      <el-radio value="INSTANCE">含实例数据</el-radio>
    </el-radio-group>
    <div class="ontology-object-export-dialog__format">
      <span>文件格式</span>
      <el-radio-group :model-value="format" :disabled="submitting" ariaLabel="文件格式" @update:model-value="setOntologyExportFormat">
        <el-radio value="JSON">JSON</el-radio>
        <el-radio value="OWL">OWL</el-radio>
      </el-radio-group>
    </div>
    <p v-if="error" class="ontology-object-export-dialog__error" role="alert">{{ error }}</p>
    <template #footer>
      <el-button :disabled="submitting" @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="emit('confirm', exportType, format)">导出</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import type { ExportOntologyParams, OntologyExportType } from "@/types";

const visible = defineModel<boolean>({ required: true });
withDefaults(defineProps<{ objectName: string; selectedCount?: number; submitting: boolean; error: string }>(), {
  selectedCount: 0,
});
const exportType = ref<OntologyExportType>("INSTANCE");
const format = ref<ExportOntologyParams["format"]>("JSON");
const emit = defineEmits<{ confirm: [exportType: OntologyExportType, format: ExportOntologyParams["format"]] }>();

/**
 * @description 仅接受对象导出支持的文件格式。
 * @param value 单选组当前值。
 */
function setOntologyExportFormat(value: string | number | boolean | undefined) {
  if (value === "JSON" || value === "OWL") format.value = value;
}

/**
 * @description 切换对象导出类型。只接受 SCHEMA 与 INSTANCE。
 * @param value 单选组当前值。
 */
function setOntologyExportType(value: string | number | boolean | undefined) {
  if (value === "SCHEMA" || value === "INSTANCE") {
    exportType.value = value;
  }
}

/**
 * @description 每次打开弹窗时默认导出含实例数据的 JSON 文件。
 * @param opened 导出弹窗是否可见。
 */
function resetOntologyExportType(opened: boolean) {
  if (opened) {
    exportType.value = "INSTANCE";
    format.value = "JSON";
  }
}

watch(visible, resetOntologyExportType);
</script>

<style scoped lang="scss">
.ontology-object-export-dialog__export-types {
  margin: 12px 0 0;
  padding-left: 18px;
  color: var(--aircas-color-text-secondary);
}

.ontology-object-export-dialog__export-type {
  margin-top: 12px;
}

.ontology-object-export-dialog__format {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 8px;
}

.ontology-object-export-dialog__error {
  margin-top: 8px;
  color: var(--aircas-color-danger);
  font-size: 12px;
}
</style>
