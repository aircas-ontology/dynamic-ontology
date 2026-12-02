<template>
  <el-dialog
    :model-value="modelValue"
    :title="mode === 'create' ? '添加关系' : '编辑关系'"
    width="560px"
    :close-on-click-modal="false"
    append-to-body
    destroy-on-close
    @close="emit('update:modelValue', false)"
  >
    <el-form label-position="top" data-onboarding="relation-create-required">
      <el-form-item label="关系名称" required>
        <el-input v-model="displayName" maxlength="64" placeholder="请输入关系名称" />
      </el-form-item>
      <el-form-item label="API 名称" required>
        <el-input v-model="apiName" maxlength="64" placeholder="请输入 API 名称" :disabled="mode === 'edit'" />
        <ApiNameSuggestHint v-if="mode !== 'edit'" :api-name="suggestedApiName" :truncated="apiNameSuggestTruncated" @apply="applySuggestedApiName" />
      </el-form-item>
      <el-form-item v-if="categoryOptions.length" label="分类" required>
        <el-tree-select
          v-model="categoryId"
          :data="categoryOptions"
          check-strictly
          :render-after-expand="false"
          node-key="id"
          :props="{ label: 'label', children: 'children' }"
          placeholder="请选择关系分类"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="源对象" required>
        <el-select v-model="sourceName" filterable placeholder="请选择源对象" style="width: 100%" :disabled="mode === 'edit'">
          <el-option v-for="item in objectOptions" :key="`src-${item.value}`" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="目标对象" required>
        <el-select v-model="targetName" filterable placeholder="请选择目标对象" style="width: 100%" :disabled="mode === 'edit'">
          <el-option v-for="item in objectOptions" :key="`tgt-${item.value}`" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="描述" :required="mode === 'edit'">
        <el-input v-model="description" type="textarea" :rows="3" maxlength="300" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button data-onboarding="relation-create-cancel" @click="emit('update:modelValue', false)">取消</el-button>
      <el-button :loading="loading" data-onboarding="relation-create-confirm" @click="submitRelationForm">确认</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import type {
  OntologyRelationCardinality,
  OntologyRelationCategoryNode,
  OntologyRelationClass,
  RelationClassWritePayload,
  SpaceRelationObjectOption,
} from "@/types";
import { ROOT_RELATION_CATEGORY_ID } from "@/types";
import ApiNameSuggestHint from "@/components/ApiNameSuggestHint/ApiNameSuggestHint.vue";
import { useApiNameSuggest } from "@/composables/shared/useApiNameSuggest";
import { validateApiName } from "@/utils/validateApiName";
import { findRelationCategoryNode } from "../utils/relationOperations";

const props = defineProps<{
  modelValue: boolean;
  mode: "create" | "edit";
  spaceId: string;
  categoryOptions: OntologyRelationCategoryNode[];
  objectOptions: SpaceRelationObjectOption[];
  defaultCategoryId: string;
  relation: OntologyRelationClass | null;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  submit: [payload: RelationClassWritePayload];
}>();

const displayName = ref("");
const apiName = ref("");
const categoryId = ref("");
const sourceName = ref("");
const targetName = ref("");
const cardinality = ref<OntologyRelationCardinality>("一对多");
const description = ref("");
const loading = ref(false);
const allowRootCategory = computed(() => props.categoryOptions.length === 0);
const apiNameSuggestEnabled = computed(() => props.mode !== "edit");
const {
  suggestedApiName,
  truncated: apiNameSuggestTruncated,
  scheduleApiNameSuggest,
  resetApiNameSuggest,
} = useApiNameSuggest({
  kind: "LINK_GROUP",
  spaceId: () => props.spaceId,
  enabled: apiNameSuggestEnabled,
});

/**
 * @description 将建议的关系 apiName 写入表单。
 * @param value 建议值。
 */
function applySuggestedApiName(value: string): void {
  apiName.value = value;
}

/**
 * @description 创建模式下解析默认分类：仅当 defaultCategoryId 存在于完整分类树（含根）中时预填，不在选项中则留空以展示占位符。
 * @returns 可写入表单的分类 id，无可选项时回退根常量。
 */
function resolveCreateCategoryId(): string {
  if (allowRootCategory.value) return ROOT_RELATION_CATEGORY_ID;
  if (props.defaultCategoryId && findRelationCategoryNode(props.categoryOptions, props.defaultCategoryId)) {
    return props.defaultCategoryId;
  }
  return "";
}

watch(
  () => props.modelValue,
  (visible) => {
    if (!visible) {
      resetApiNameSuggest();
      return;
    }
    loading.value = false;
    if (props.mode === "edit" && props.relation) {
      displayName.value = props.relation.displayName;
      apiName.value = props.relation.apiName;
      categoryId.value = props.relation.categoryId;
      sourceName.value = props.relation.sourceName;
      targetName.value = props.relation.targetName;
      cardinality.value = props.relation.cardinality;
      description.value = props.relation.description;
      resetApiNameSuggest();
      return;
    }
    displayName.value = "";
    apiName.value = "";
    categoryId.value = resolveCreateCategoryId();
    sourceName.value = "";
    targetName.value = "";
    cardinality.value = "一对多";
    description.value = "";
    resetApiNameSuggest();
  },
);

watch(displayName, (value) => {
  scheduleApiNameSuggest(value);
});

/**
 * @description 提交关系表单：有分类选项时新增和编辑都必须选择分类。
 */
function submitRelationForm() {
  const src = sourceName.value.trim();
  const tgt = targetName.value.trim();
  const trimmedName = displayName.value.trim();
  const trimmedCategoryId = categoryId.value.trim();
  const trimmedDescription = description.value.trim();

  if (props.categoryOptions.length && !trimmedCategoryId) {
    ElMessage.warning("请选择关系分类");
    return;
  }
  if (props.mode === "edit") {
    if (!trimmedName || !trimmedDescription) {
      ElMessage.warning("请填写关系名称和描述");
      return;
    }
  } else if (!trimmedName || !apiName.value.trim() || !src || !tgt) {
    return;
  }

  if (!validateApiName(apiName.value)) {
    ElMessage.warning("API 名称须以字母或下划线开头，且只能包含字母、数字和下划线");
    return;
  }

  if (src && tgt && src === tgt) {
    ElMessage.warning("源对象与目标对象不能相同");
    return;
  }
  loading.value = true;
  emit("submit", {
    ...(trimmedCategoryId ? { categoryId: trimmedCategoryId } : {}),
    displayName: trimmedName,
    apiName: apiName.value.trim(),
    sourceName: src,
    targetName: tgt,
    cardinality: cardinality.value,
    description: trimmedDescription,
  });
}

defineExpose({
  setLoading(value: boolean) {
    loading.value = value;
  },
});
</script>
