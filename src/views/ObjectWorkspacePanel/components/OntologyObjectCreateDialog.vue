<template>
  <el-dialog
    v-model="visible"
    class="ontology-object-create-dialog"
    title="新建对象"
    width="min(860px, 94vw)"
    :close-on-click-modal="false"
    append-to-body
    destroy-on-close
  >
    <template #header>
      <span>{{ editingItem ? "编辑对象" : "新建对象" }}</span>
    </template>
    <div v-if="!editingItem && !lockInheritedParent" class="ontology-object-create-dialog__modes" role="tablist" aria-label="创建方式">
      <button
        v-for="mode in modes"
        :key="mode.value"
        type="button"
        class="ontology-object-create-dialog__mode"
        :class="{ 'is-active': createMode === mode.value }"
        :data-onboarding="`object-create-mode-${mode.value}`"
        role="tab"
        :aria-selected="createMode === mode.value"
        @click="selectCreateMode(mode.value)"
      >
        <el-icon><component :is="mode.icon" /></el-icon>
        <strong>{{ mode.label }}</strong>
        <span>{{ mode.hint }}</span>
      </button>
    </div>

    <div v-if="createMode === 'manual'" class="ontology-object-create-dialog__panel" data-onboarding="object-create-required">
      <el-form label-position="top">
        <div class="ontology-object-create-dialog__grid">
          <el-form-item label="显示名称" required :error="displayNameError">
            <el-input v-model="draft.displayName" maxlength="64" ariaLabel="显示名称" placeholder="请输入对象显示名称" :disabled="submitting" />
          </el-form-item>
          <el-form-item label="API 名称" required :error="apiNameError">
            <el-input
              v-model="draft.apiName"
              maxlength="64"
              ariaLabel="API 名称"
              placeholder="如 airplane"
              :disabled="submitting || apiNameChecking || (Boolean(editingItem) && apiNameLocked)"
            />
            <ApiNameSuggestHint
              v-if="!(Boolean(editingItem) && apiNameLocked)"
              :api-name="suggestedApiName"
              :truncated="apiNameSuggestTruncated"
              :interactive="Boolean(editingItem)"
              @apply="applySuggestedApiName"
            />
          </el-form-item>
        </div>
        <el-alert
          v-if="editingItem && apiNameLocked"
          class="ontology-object-create-dialog__api-name-lock"
          title="已关联数据源，API 名称不可修改"
          type="info"
          show-icon
          :closable="false"
        />
        <el-form-item label="描述">
          <el-input v-model="draft.description" type="textarea" :rows="2" maxlength="300" ariaLabel="描述" :disabled="submitting" />
        </el-form-item>
        <el-form-item label="对象图标">
          <div class="ontology-object-create-dialog__icon-field">
            <div v-if="draft.iconUrl" class="ontology-object-create-dialog__icon-preview">
              <img :src="draft.iconUrl" alt="对象图标预览" />
              <el-button :disabled="submitting || iconUploading" @click="clearIcon">清除</el-button>
            </div>
            <el-upload
              v-if="!draft.iconUrl"
              class="ontology-object-create-dialog__picture-upload"
              action="#"
              list-type="picture-card"
              :auto-upload="false"
              :show-file-list="false"
              :limit="1"
              accept="image/png,image/jpeg,.png,.jpg,.jpeg"
              :disabled="submitting || iconUploading"
              :on-change="handleIconChange"
              :on-exceed="handleIconExceed"
            >
              <el-icon><Plus /></el-icon>
            </el-upload>
            <span class="ontology-object-create-dialog__hint">可选，PNG / JPG，不超过 2MB</span>
            <p v-if="iconError" class="ontology-object-create-dialog__error" role="alert">{{ iconError }}</p>
          </div>
        </el-form-item>
        <div class="ontology-object-create-dialog__grid">
          <el-form-item v-if="!editingItem" label="继承对象">
            <el-select v-model="draft.parentId" :clearable="!lockInheritedParent" filterable placeholder="可选" :disabled="submitting || lockInheritedParent">
              <el-option v-for="item in parentOptions" :key="item.id" :label="`${item.displayName} (${item.apiName})`" :value="item.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="分类" required :error="categoryError">
            <el-tree-select
              v-model="draft.categoryId"
              :data="categoryTreeOptions"
              check-strictly
              filterable
              :render-after-expand="false"
              node-key="id"
              :props="{ label: 'label', children: 'children' }"
              placeholder="请选择分类"
              :disabled="submitting || Boolean(draft.parentId)"
              style="width: 100%"
            />
          </el-form-item>
        </div>
      </el-form>
    </div>

    <div v-else-if="createMode === 'import'" class="ontology-object-create-dialog__panel" data-onboarding="object-create-import-file">
      <div class="ontology-object-create-dialog__import-head">
        <p>上传 JSON 或 OWL 文件，可将多个对象导入当前分类。</p>
        <el-dropdown trigger="click" :disabled="submitting" @command="downloadTemplate">
          <el-button :disabled="submitting">
            下载模板
            <el-icon class="el-icon--right"><ArrowDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="json">JSON</el-dropdown-item>
              <el-dropdown-item command="owl">OWL</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
      <el-upload
        class="ontology-object-create-dialog__upload"
        drag
        :auto-upload="false"
        accept=".json,.owl,application/json"
        :limit="1"
        :disabled="submitting"
        :on-change="handleImportChange"
      >
        <el-icon><UploadFilled /></el-icon>
        <p>将文件拖到此处，或<em>点击上传</em></p>
        <span>支持 .json 和 .owl 文件</span>
      </el-upload>
      <p v-if="importError" class="ontology-object-create-dialog__error" role="alert">{{ importError }}</p>
    </div>

    <div v-else-if="createMode === 'datasource'" class="ontology-object-create-dialog__datasource-card">
      <div class="ontology-object-create-dialog__datasource-icon">
        <el-icon><Upload /></el-icon>
      </div>
      <div class="ontology-object-create-dialog__datasource-copy">
        <strong>数据源构建</strong>
        <p>选择已有连接或新建达梦 / SQLite / PostgreSQL 连接，选择主子表与字段映射后，按主表生成本体对象。</p>
      </div>
    </div>
    <div v-else-if="createMode === 'asset'" class="ontology-object-create-dialog__datasource-card">
      <div class="ontology-object-create-dialog__datasource-icon">
        <el-icon><Grid /></el-icon>
      </div>
      <div class="ontology-object-create-dialog__datasource-copy">
        <strong>资产构建</strong>
        <p>选择资产模型与属性，配置对象信息后创建对象。</p>
      </div>
    </div>
    <div v-else class="ontology-object-create-dialog__panel ontology-object-create-dialog__panel--llm">
      <el-icon><MagicStick /></el-icon>
      <div>
        <strong>大模型动态构建</strong>
        <p>进入智能管理助手构建流程，完成对象、属性、关系和行为等知识结构的配置。</p>
      </div>
    </div>

    <p v-if="validationError" class="ontology-object-create-dialog__error" role="alert">{{ validationError }}</p>
    <p v-if="error" class="ontology-object-create-dialog__error" role="alert">{{ error }}</p>
    <template #footer>
      <el-button :disabled="submitting" data-onboarding="object-create-cancel" @click="visible = false">取消</el-button>
      <el-button v-if="createMode === 'datasource'" type="primary" :disabled="submitting" @click="openDatasourceBuild">进入数据源构建</el-button>
      <el-button v-if="createMode === 'asset'" type="primary" :disabled="submitting" @click="openAssetBuild">进入资产构建</el-button>
      <el-button v-if="createMode === 'llm'" type="primary" :disabled="submitting" @click="emit('open-llm')">进入大模型构建</el-button>
      <el-button
        v-else-if="createMode !== 'datasource' && createMode !== 'asset'"
        type="primary"
        data-onboarding="object-create-confirm"
        :loading="submitting || apiNameChecking"
        :disabled="apiNameChecking"
        @click="submitCreate"
        >{{ editingItem ? "保存修改" : "确认创建" }}</el-button
      >
    </template>
  </el-dialog>
  <DatasourceBuildDialog :space-id="spaceId" :category-tree="categoryTreeOptions" v-model="datasourceVisible" @submit="handleDatasourceSubmit" />
  <AssetModelBuildDialog
    v-model="assetVisible"
    :space-id="spaceId"
    :category-tree="categoryTreeOptions"
    :initial-category-id="draft.categoryId"
    @created="emit('asset-created')"
  />
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { ArrowDown, MagicStick, UploadFilled, Plus, Upload, Grid } from "@element-plus/icons-vue";
import type { UploadFile } from "element-plus";

import { postUploadOntologyThumbnailInterface } from "@/apis";
import ApiNameSuggestHint from "@/components/ApiNameSuggestHint/ApiNameSuggestHint.vue";
import { useApiNameSuggest } from "@/composables/shared/useApiNameSuggest";
import { validateApiName } from "@/utils/validateApiName";
import jsonTemplateUrl from "@/assets/pages/ontologyObjectCreate/ontologyImportTemplate.json?url";
import owlTemplateUrl from "@/assets/pages/ontologyObjectCreate/ontologyImportTemplate.owl?url";
import type { OntologyConceptNode, OntologyObjectCreateDraft, OntologyObjectItem } from "@/types";
import type { DatasourceBuildSelection } from "@/types";
import DatasourceBuildDialog from "./DatasourceBuildDialog.vue";
import AssetModelBuildDialog from "./AssetModelBuildDialog.vue";

interface CategoryTreeOption {
  id: string;
  label: string;
  children: CategoryTreeOption[];
}
interface ParentOption {
  id: string;
  displayName: string;
  apiName: string;
  categoryId: string;
}
type CreateMode = "manual" | "import" | "datasource" | "llm" | "asset";

const visible = defineModel<boolean>({ required: true });
const props = withDefaults(
  defineProps<{
    spaceId: string;
    categoryTree: OntologyConceptNode[];
    parentOptions: ParentOption[];
    submitting: boolean;
    error: string;
    editingItem?: OntologyObjectItem | null;
    initialParentId?: string;
    apiNameLocked?: boolean;
    apiNameChecking?: boolean;
  }>(),
  {
    editingItem: null,
    initialParentId: undefined,
    apiNameLocked: false,
    apiNameChecking: false,
  },
);
const emit = defineEmits<{
  "submit-manual": [draft: OntologyObjectCreateDraft];
  "submit-import": [file: File];
  "submit-edit": [draft: OntologyObjectCreateDraft];
  "submit-datasource": [selection: DatasourceBuildSelection, draft: OntologyObjectCreateDraft];
  "asset-created": [];
  "open-llm": [];
}>();
const modes = [
  { value: "manual" as const, label: "手动创建", hint: "表单填写并可继承", icon: Plus },
  { value: "import" as const, label: "导入创建", hint: "JSON / OWL 批量导入", icon: Upload },
  { value: "datasource" as const, label: "数据源构建", hint: "从数据表构建对象", icon: Grid },
  { value: "asset" as const, label: "资产构建", hint: "从资产模型配置", icon: Grid },
];
const createMode = ref<CreateMode>("manual");
/** @description 继承树入口打开时锁定为手动创建，并禁止修改继承对象。 */
const lockInheritedParent = computed(() => Boolean(props.initialParentId) && !props.editingItem);
const datasourceVisible = ref(false);
const assetVisible = ref(false);
const draft = reactive<OntologyObjectCreateDraft>({ apiName: "", displayName: "", description: "", iconUrl: "", categoryId: "", parentId: undefined });
const importFile = ref<File | null>(null);
const importError = ref("");
const validationError = ref("");
const iconError = ref("");
const iconUploading = ref(false);
const apiNameError = ref("");
const displayNameError = ref("");
const categoryError = ref("");
let iconUploadSerial = 0;
const apiNameSuggestEnabled = computed(() => !(Boolean(props.editingItem) && props.apiNameLocked) && createMode.value === "manual");
const {
  suggestedApiName,
  truncated: apiNameSuggestTruncated,
  scheduleApiNameSuggest,
  resetApiNameSuggest,
} = useApiNameSuggest({
  kind: "META",
  spaceId: () => props.spaceId,
  enabled: apiNameSuggestEnabled,
  onSuggestSuccess: (value) => {
    if (!props.editingItem) draft.apiName = value;
  },
});

/**
 * @description 将建议的对象 apiName 写入草稿（编辑且可改时点选填入）。
 * @param value 建议值。
 */
function applySuggestedApiName(value: string): void {
  draft.apiName = value;
}

/**
 * @description 将概念层级树映射为分类树选择数据，节点 id 使用分类提交 id。
 * @param nodes 概念层级树节点。
 * @returns 树选择选项。
 */
function mapCategoryTreeOptions(nodes: OntologyConceptNode[]): CategoryTreeOption[] {
  return nodes.map((node) => ({
    id: node.targetCategoryId ?? node.id,
    label: node.label || `分类 ${node.id}`,
    children: mapCategoryTreeOptions(node.children),
  }));
}

const categoryTreeOptions = computed(() => mapCategoryTreeOptions(props.categoryTree));

watch(
  () => draft.parentId,
  (parentId) => {
    if (!parentId) return;
    const parentOption = props.parentOptions.find((item) => item.id === parentId);
    if (parentOption) draft.categoryId = parentOption.categoryId;
  },
);

watch(
  () => draft.displayName,
  (displayName) => {
    scheduleApiNameSuggest(displayName);
  },
);

watch([visible, () => props.editingItem], ([opened, editingItem]) => {
  if (!opened) {
    resetApiNameSuggest();
    return;
  }
  createMode.value = "manual";
  datasourceVisible.value = false;
  draft.apiName = editingItem?.apiName ?? "";
  draft.displayName = editingItem?.displayName ?? "";
  draft.description = editingItem?.description ?? "";
  draft.iconUrl = editingItem?.iconUrl ?? "";
  draft.parentId = editingItem ? undefined : props.initialParentId;
  const initialParent = props.parentOptions.find((item) => item.id === draft.parentId);
  draft.categoryId = editingItem?.categoryId ?? initialParent?.categoryId ?? categoryTreeOptions.value[0]?.id ?? "";
  importFile.value = null;
  importError.value = "";
  validationError.value = "";
  iconError.value = "";
  apiNameError.value = "";
  resetApiNameSuggest();
  if (apiNameSuggestEnabled.value) scheduleApiNameSuggest(draft.displayName);
  displayNameError.value = "";
  categoryError.value = "";
  iconUploading.value = false;
  iconUploadSerial += 1;
});

/**
 * @description 切换创建模式并清理上次表单校验提示；继承树锁定时保持手动创建。
 * @param mode 目标创建模式。
 */
function selectCreateMode(mode: CreateMode) {
  if (lockInheritedParent.value && mode !== "manual") return;
  createMode.value = mode;
  categoryError.value = "";
  validationError.value = "";
  importFile.value = null;
  importError.value = "";
  if (mode !== "datasource") datasourceVisible.value = false;
}

/** @description 关闭创建弹窗并进入数据源构建向导，在向导中填写对象信息。 */
function openDatasourceBuild(): void {
  if (props.submitting || datasourceVisible.value) return;
  visible.value = false;
  datasourceVisible.value = true;
}

/** @description 关闭创建面板并打开资产构建弹窗。 */
function openAssetBuild(): void {
  if (props.submitting) return;
  visible.value = false;
  assetVisible.value = true;
}

/**
 * @description 将数据源构建结果及向导填写的名称分类转换为对象创建草稿。
 * @param selection 数据源表与字段选择。
 * @param objectInfo 向导填写的对象名称和分类。
 */
function handleDatasourceSubmit(selection: DatasourceBuildSelection, objectInfo: { displayName: string; categoryId: string }): void {
  const primaryTable = selection.selectedTables.find((table) => table.id === selection.primaryTableId);
  const name = (primaryTable?.storageName || primaryTable?.name || selection.primaryTableId).replace(/-/g, "_");
  draft.apiName = name;
  draft.displayName = objectInfo.displayName;
  draft.categoryId = objectInfo.categoryId;
  draft.description = primaryTable?.comment ?? "";
  emit("submit-datasource", selection, { ...draft });
}

/**
 * @description 校验并上传对象图标，写入缩略图 URL（与空间图标上传一致）。
 * @param file Element Plus 上传文件。
 */
async function handleIconChange(file: UploadFile): Promise<void> {
  const raw = file.raw;
  iconError.value = "";
  if (!raw || iconUploading.value || props.submitting) {
    return;
  }
  if (raw.size > 2 * 1024 * 1024 || (!/^(image\/(png|jpeg))$/i.test(raw.type) && !/\.(png|jpe?g)$/i.test(raw.name))) {
    iconError.value = "仅支持不超过 2MB 的 PNG / JPG 图片";
    return;
  }
  const serial = ++iconUploadSerial;
  iconUploading.value = true;
  try {
    const response = await postUploadOntologyThumbnailInterface({ image: raw });
    if (serial !== iconUploadSerial) {
      return;
    }
    if (response.code !== 200) {
      iconError.value = typeof response.message === "string" && response.message.trim() ? response.message : "图标上传失败";
      return;
    }
    draft.iconUrl = typeof response.data === "string" ? response.data : "";
    if (!draft.iconUrl) {
      iconError.value = "图标上传失败";
    }
  } catch (cause: unknown) {
    if (serial === iconUploadSerial) {
      iconError.value = cause instanceof Error && cause.message.trim() ? cause.message : "图标上传失败";
    }
  } finally {
    if (serial === iconUploadSerial) {
      iconUploading.value = false;
    }
  }
}

/** @description 提示对象图标仅允许选择一张图片。 */
function handleIconExceed(): void {
  iconError.value = "对象图标仅支持上传一张图片，请先清除当前图片。";
}

/** @description 清除当前对象图标预览。 */
function clearIcon() {
  iconUploadSerial += 1;
  iconUploading.value = false;
  draft.iconUrl = "";
  iconError.value = "";
}

/**
 * @description 记录导入创建所选文件，确认时再提交给导入接口。
 * @param file Element Plus 上传文件。
 */
function handleImportChange(file: UploadFile) {
  importError.value = "";
  importFile.value = file.raw ?? null;
}

/**
 * @description 根据菜单选择下载对应格式的对象导入模板。
 * @param format 选中的模板文件格式。
 */
function downloadTemplate(format: unknown) {
  if (props.submitting || (format !== "json" && format !== "owl")) return;
  const anchor = document.createElement("a");
  anchor.href = format === "json" ? jsonTemplateUrl : owlTemplateUrl;
  anchor.download = `create_ontology_template.${format}`;
  anchor.click();
}

/** @description 校验当前创建模式并向父组件提交一个或多个对象草稿。 */
function submitCreate() {
  if (props.submitting || props.apiNameChecking || iconError.value || iconUploading.value) return;
  if (createMode.value === "import") {
    if (!importFile.value) {
      importError.value = "请先选择文件。";
      return;
    }
    emit("submit-import", importFile.value);
    return;
  }
  validationError.value = "";
  apiNameError.value = !draft.apiName.trim()
    ? "请输入 API 名称。"
    : !validateApiName(draft.apiName)
      ? "API 名称须以字母或下划线开头，且只能包含字母、数字和下划线。"
      : "";
  displayNameError.value = draft.displayName.trim() ? "" : "请输入显示名称。";
  categoryError.value = draft.categoryId ? "" : "请选择分类。";
  if (apiNameError.value || displayNameError.value || categoryError.value) return;
  const payload: OntologyObjectCreateDraft = { ...draft };
  if (props.editingItem) emit("submit-edit", payload);
  else emit("submit-manual", payload);
}
</script>

<style scoped lang="scss">
.ontology-object-create-dialog__modes {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}
.ontology-object-create-dialog__api-name-lock {
  margin-bottom: 12px;
}
.ontology-object-create-dialog__datasource-card {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 132px;
  padding: 22px;
  border: 1px solid var(--aircas-color-effect-primary-border);
  border-radius: 8px;
  background: linear-gradient(135deg, var(--aircas-color-panel-background-deep), var(--aircas-color-card-background));
}
.ontology-object-create-dialog__datasource-icon {
  display: grid;
  width: 52px;
  height: 52px;
  flex: 0 0 52px;
  place-items: center;
  border: 1px solid var(--aircas-color-primary);
  border-radius: 8px;
  color: var(--aircas-color-primary);
  font-size: 28px;
}
.ontology-object-create-dialog__datasource-copy {
  flex: 1;
  min-width: 0;
}
.ontology-object-create-dialog__datasource-copy strong {
  color: var(--aircas-color-primary);
  font-size: 16px;
}
.ontology-object-create-dialog__datasource-copy p {
  margin: 8px 0 0;
  color: var(--aircas-color-text-secondary);
  font-size: 13px;
  line-height: 1.6;
}
.ontology-object-create-dialog__mode {
  display: flex;
  min-height: 92px;
  padding: 12px;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  border: 1px solid var(--aircas-color-border-light);
  border-radius: 8px;
  color: var(--aircas-color-text-secondary);
  background: var(--aircas-color-panel-background-deep);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}
.ontology-object-create-dialog__mode .el-icon {
  margin-bottom: 4px;
  color: var(--aircas-color-primary);
  font-size: 20px;
}
.ontology-object-create-dialog__mode strong {
  color: var(--aircas-color-text-primary);
  font-size: 14px;
}
.ontology-object-create-dialog__mode span,
.ontology-object-create-dialog__hint {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}
.ontology-object-create-dialog__mode.is-active {
  border-color: var(--aircas-color-primary);
  box-shadow: 0 0 12px var(--aircas-color-effect-primary-soft);
}
.ontology-object-create-dialog__panel {
  padding: 14px;
  border: 1px solid var(--aircas-color-border-light);
  border-radius: 8px;
  background: var(--aircas-color-panel-background-deep);
}
.ontology-object-create-dialog__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
}
.ontology-object-create-dialog__icon-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ontology-object-create-dialog__icon-preview {
  display: flex;
  align-items: center;
  gap: 12px;
}
.ontology-object-create-dialog__icon-preview img {
  width: 64px;
  height: 64px;
  object-fit: contain;
  border: 1px solid var(--aircas-color-border-light);
  border-radius: 8px;
}
.ontology-object-create-dialog__picture-upload :deep(.el-upload--picture-card) {
  width: 64px;
  height: 64px;
  margin: 0;
  border-color: var(--aircas-color-border-light);
  background: var(--aircas-color-input-background);
}
.ontology-object-create-dialog__picture-upload :deep(.el-upload--picture-card:hover) {
  border-color: var(--aircas-color-primary);
  color: var(--aircas-color-primary);
}
.ontology-object-create-dialog__import-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.ontology-object-create-dialog__import-head p,
.ontology-object-create-dialog__panel--llm p {
  margin: 0;
  color: var(--aircas-color-text-secondary);
  font-size: 13px;
}
.ontology-object-create-dialog__upload {
  margin-top: 14px;
  text-align: center;
}
.ontology-object-create-dialog__upload :deep(.el-upload-dragger) {
  width: 100%;
}
.ontology-object-create-dialog__upload p {
  margin: 8px 0 4px;
  color: var(--aircas-color-text-secondary);
}
.ontology-object-create-dialog__upload em {
  color: var(--aircas-color-primary);
  font-style: normal;
}
.ontology-object-create-dialog__upload span {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}
.ontology-object-create-dialog__panel--llm {
  display: flex;
  min-height: 120px;
  align-items: center;
  gap: 14px;
}
.ontology-object-create-dialog__panel--llm > .el-icon {
  color: var(--aircas-color-primary);
  font-size: 40px;
}
.ontology-object-create-dialog__panel--llm strong {
  display: block;
  margin-bottom: 6px;
  color: var(--aircas-color-primary);
  font-size: 15px;
}
.ontology-object-create-dialog__error {
  margin: 10px 0 0;
  color: var(--aircas-color-danger);
  font-size: 12px;
}
@media (max-width: 640px) {
  .ontology-object-create-dialog__modes,
  .ontology-object-create-dialog__grid {
    grid-template-columns: 1fr;
  }
  .ontology-object-create-dialog__datasource-card {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
