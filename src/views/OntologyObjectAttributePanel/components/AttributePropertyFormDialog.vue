<template>
  <el-dialog
    :title="editingAttributeId === null ? '添加属性' : '编辑属性'"
    width="min(760px, 94vw)"
    :close-on-click-modal="false"
    append-to-body
    destroy-on-close
    :model-value="visible"
    @update:model-value="$emit('update:visible', $event)"
  >
    <el-alert v-if="datasourceLocked" title="该属性已绑定数据源，仅支持修改属性名称、属性分类和描述" type="info" show-icon :closable="false" />
    <el-form ref="formRef" :model="draft" :rules="rules" label-position="top" data-onboarding="attribute-create-required">
      <div class="ontology-object-attribute-panel__form-grid">
        <el-form-item label="属性名称" prop="displayName">
          <el-input v-model="draft.displayName" placeholder="例如：任务优先级" />
        </el-form-item>
        <el-form-item label="API" prop="apiName">
          <el-input v-model="draft.apiName" placeholder="例如：priority" :disabled="datasourceLocked || draft.isPrimary" />
          <ApiNameSuggestHint
            v-if="!(datasourceLocked || draft.isPrimary)"
            :api-name="suggestedApiName"
            :truncated="apiNameSuggestTruncated"
            :interactive="editingAttributeId !== null"
            @apply="applySuggestedApiName"
          />
        </el-form-item>
        <el-form-item label="属性分类" prop="categoryId" class="ontology-object-attribute-panel__form-full">
          <el-tree-select
            v-model="draft.categoryId"
            :data="categoryOptions"
            check-strictly
            default-expand-all
            :render-after-expand="false"
            node-key="id"
            :props="{ label: 'label', children: 'children' }"
            placeholder="请选择属性分类"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="数据类型" prop="dataType" class="ontology-object-attribute-panel__aligned-item">
          <el-select v-model="draft.dataType" placeholder="请选择数据类型" :disabled="datasourceLocked || draft.isPrimary">
            <el-option v-for="type in dataTypes" :key="type" :label="type" :value="type" />
          </el-select>
        </el-form-item>
        <el-form-item prop="storageGroup" class="ontology-object-attribute-panel__aligned-item">
          <template #label>
            <span>存储分组</span>
            <el-tooltip
              content="支持输入分组名称，回车后创建新的存储分组。存储分组用于创建子表，除main分组外，其他分组均会构建相应的子表"
              placement="top"
              :show-after="200"
            >
              <button type="button" class="el-button is-text is-circle" aria-label="存储分组帮助">
                <el-icon><QuestionFilled /></el-icon>
              </button>
            </el-tooltip>
          </template>
          <el-select v-model="draft.storageGroup" placeholder="请输入或选择存储分组" filterable allow-create default-first-option :disabled="datasourceLocked">
            <el-option v-for="group in storageGroups" :key="group.value" :label="group.label" :value="group.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="元数据" class="ontology-object-attribute-panel__form-full">
          <el-button @click="metadataSelectVisible = true">选择元数据</el-button>
        </el-form-item>
        <el-form-item label="默认值" prop="defaultValue" class="ontology-object-attribute-panel__form-full">
          <el-input v-model="draft.defaultValue" placeholder="可选" :disabled="datasourceLocked" />
        </el-form-item>
      </div>
      <el-form-item label="属性描述" class="ontology-object-attribute-panel__form-full">
        <el-input v-model="draft.description" type="textarea" :rows="3" placeholder="请输入属性描述" />
      </el-form-item>
      <div class="ontology-object-attribute-panel__switches">
        <div class="ontology-object-attribute-panel__switch-field">
          <span>主键</span>
          <el-switch
            :model-value="draft.isPrimary"
            inline-prompt
            active-text="是"
            inactive-text="否"
            :disabled="datasourceLocked"
            @update:model-value="$emit('update-primary', $event === true)"
          />
        </div>
        <div class="ontology-object-attribute-panel__switch-field">
          <span>名称键</span>
          <el-switch
            :model-value="draft.isNameKey"
            inline-prompt
            active-text="是"
            inactive-text="否"
            :disabled="datasourceLocked"
            @update:model-value="$emit('update-name-key', $event === true)"
          />
        </div>
      </div>
    </el-form>
    <p v-if="commandError" class="ontology-object-attribute-panel__dialog-error" role="alert">{{ commandError }}</p>
    <template #footer>
      <el-button data-onboarding="attribute-create-cancel" @click="$emit('update:visible', false)">取消</el-button>
      <el-button :loading="saving" data-onboarding="attribute-create-save" @click="confirmSave">保存</el-button>
    </template>
  </el-dialog>
  <AttributeMetadataSelectDialog
    v-model:visible="metadataSelectVisible"
    :ontology-identifier="ontologyIdentifier"
    :metadata-source="draft.metadata"
    @confirm="applySelectedMetadataRecords"
  />
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { QuestionFilled } from "@element-plus/icons-vue";
import type { FormInstance, FormRules } from "element-plus";
import type { OntologyAttributeCategoryNode, OntologyAttributeDraft, OntologyAttributeStorageGroupOption } from "@/types";
import ApiNameSuggestHint from "@/components/ApiNameSuggestHint/ApiNameSuggestHint.vue";
import { useApiNameSuggest } from "@/composables/shared/useApiNameSuggest";
import { isAttributeMetadataDraftState, type AttributeMetadataDraftState } from "../utils/attributeMetadataSelection";
import AttributeMetadataSelectDialog from "./AttributeMetadataSelectDialog.vue";

const props = defineProps<{
  visible: boolean;
  ontologyIdentifier: string;
  editingAttributeId: string | null;
  /** 属性是否已绑定数据源；绑定时仅属性名称、属性分类和描述可修改。 */
  datasourceLocked: boolean;
  draft: OntologyAttributeDraft;
  rules: FormRules<OntologyAttributeDraft>;
  categoryOptions: OntologyAttributeCategoryNode[];
  dataTypes: string[];
  storageGroups: OntologyAttributeStorageGroupOption[];
  commandError: string;
  saving: boolean;
}>();

const emit = defineEmits<{
  "update:visible": [value: boolean];
  "update-primary": [enabled: boolean];
  "update-name-key": [enabled: boolean];
  "update-metadata": [state: AttributeMetadataDraftState];
  confirm: [];
}>();

const formRef = ref<FormInstance>();
const metadataSelectVisible = ref(false);
const apiNameSuggestEnabled = computed(() => !(props.datasourceLocked || props.draft.isPrimary));
const {
  suggestedApiName,
  truncated: apiNameSuggestTruncated,
  scheduleApiNameSuggest,
  resetApiNameSuggest,
} = useApiNameSuggest({
  kind: "PROPERTY",
  ontologyId: () => props.ontologyIdentifier,
  enabled: apiNameSuggestEnabled,
  onSuggestSuccess: (value) => {
    if (props.editingAttributeId === null) props.draft.apiName = value;
  },
});

/**
 * @description 将建议的属性 apiName 写入草稿（编辑且可改时点选填入）。
 * @param value 建议值。
 */
function applySuggestedApiName(value: string): void {
  props.draft.apiName = value;
}

watch(
  () => props.draft.displayName,
  (displayName) => {
    scheduleApiNameSuggest(displayName);
  },
);

watch(
  () => props.visible,
  (opened) => {
    if (!opened) {
      resetApiNameSuggest();
      return;
    }
    if (apiNameSuggestEnabled.value) scheduleApiNameSuggest(props.draft.displayName);
  },
);

/**
 * @description 将弹窗确认的元数据选择写回属性草稿。
 * @param state 含 selectedRecords 与 nested 的草稿状态。
 */
function applySelectedMetadataRecords(state: AttributeMetadataDraftState): void {
  if (!isAttributeMetadataDraftState(state)) return;
  emit("update-metadata", state);
}

/**
 * @description 校验属性表单后向父组件发出确认保存事件。
 */
async function confirmSave() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  emit("confirm");
}
</script>

<style scoped lang="scss">
.ontology-object-attribute-panel__dialog-error {
  margin: 8px 0 0;
  color: var(--aircas-color-danger);
  font-size: 12px;
}

.ontology-object-attribute-panel__form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}

.ontology-object-attribute-panel__form-full {
  grid-column: 1 / -1;
}

.ontology-object-attribute-panel__aligned-item {
  align-self: stretch;
}

.ontology-object-attribute-panel__aligned-item :deep(.el-form-item__label) {
  height: var(--aircas-size-button);
  align-items: center;
}

.ontology-object-attribute-panel__switches {
  display: flex;
  align-items: center;
  gap: 16px;
  padding-top: 4px;
}

.ontology-object-attribute-panel__switch-field {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--aircas-color-text-secondary);
  font-size: 13px;
}

@media (max-width: 720px) {
  .ontology-object-attribute-panel__form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
