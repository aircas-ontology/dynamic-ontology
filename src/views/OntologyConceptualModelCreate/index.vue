<template>
  <div class="conceptual-model-create">
    <header class="conceptual-model-create__topbar">
      <el-button @click="goBack">返回</el-button>
      <div class="conceptual-model-create__identity">
        <span class="conceptual-model-create__eyebrow">空间概念模型</span>
        <h1>概念模型画布</h1>
        <p>拖拽 UML 对象构建空间骨架，保存后自动写入默认「全部」分类</p>
      </div>
      <div class="conceptual-model-create__space-fields">
        <label class="conceptual-model-create__space-field">
          <span>空间名称</span>
          <el-input v-model="spaceDisplayName" ariaLabel="空间名称" placeholder="空间名称" :readonly="hasRouteSpaceContext" />
        </label>
        <label class="conceptual-model-create__space-field">
          <span>API 名称</span>
          <el-input v-model="spaceApiName" ariaLabel="空间 API 名称" placeholder="空间 API 名称" :readonly="hasRouteSpaceContext" />
          <ApiNameSuggestHint v-if="!hasRouteSpaceContext" :api-name="spaceSuggestedApiName" :truncated="spaceApiNameSuggestTruncated" :interactive="false" />
        </label>
      </div>
      <div class="conceptual-model-create__actions">
        <span>{{ zoom }}%</span><el-button size="small" @click="zoomOut">缩小</el-button>
        <el-button size="small" @click="zoomIn">放大</el-button>
        <el-button size="small" @click="fitCanvas">适应画布</el-button>
        <el-button type="danger" size="small" :disabled="!selected" @click="deleteSelected">删除选中</el-button>
        <el-button type="primary" size="small" :loading="saving" :disabled="canvasLoading || !!canvasLoadError" @click="saveConceptualModel">保存</el-button>
      </div>
    </header>
    <p v-if="canvasLoading" class="conceptual-model-create__save-error" role="status">正在加载空间画布...</p>
    <p v-else-if="canvasLoadError" class="conceptual-model-create__save-error" role="alert">{{ canvasLoadError }}</p>
    <p v-else-if="saveError" class="conceptual-model-create__save-error" role="alert">{{ saveError }}</p>
    <div class="conceptual-model-create__workspace" :inert="saving || canvasLoading || !!canvasLoadError">
      <aside class="conceptual-model-create__palette" aria-label="UML 组件">
        <span class="conceptual-model-create__eyebrow">UML COMPONENTS</span>
        <h2>UML 组件</h2>
        <p>拖入画布，或点击添加</p>
        <button
          v-for="item in palette"
          :key="item.type"
          type="button"
          class="conceptual-model-create__palette-item"
          draggable="true"
          @click="addPalette(item.type)"
          @dragstart="startDrag(item.type, $event)"
        >
          <span class="conceptual-model-create__glyph" :class="`is-${item.type}`">{{ item.glyph }}</span
          ><span
            ><strong>{{ item.label }}</strong
            ><small>{{ item.hint }}</small></span
          >
        </button>
        <p class="conceptual-model-create__palette-note">
          将对象关系拖入画布会生成一条可伸缩的实线。青色圆点是源端，紫色圆点是目标端，分别拖到对象四边圆点后才算连接。
        </p>
      </aside>
      <section class="conceptual-model-create__canvas-panel" aria-label="概念模型画布">
        <ConceptualModelGraphCanvas
          ref="graphCanvasRef"
          :objects="objects"
          :relations="relations"
          :selected="selected"
          @select="select"
          @clear-selection="clearSelection"
          @move-object="moveObjectPosition"
          @connect="addConnectedRelation"
          @update-relation-ends="updateRelationEnds"
          @add-object-at="addObject"
          @add-attribute-to="addAttribute"
          @add-relation-at="addRelation"
          @zoom-change="zoom = $event"
          @remove-selected="deleteSelected"
        />
      </section>
      <aside class="conceptual-model-create__inspector" aria-label="模型检查器">
        <template v-if="selectedObject"
          ><h2>对象检查器</h2>
          <small>对齐对象创建表单的核心字段</small
          ><el-form label-position="top"
            ><el-form-item label="显示名称" required :error="fieldError('object', selectedObject.id, 'displayName')"
              ><el-input :model-value="selectedObject.displayName" maxlength="64" @update:model-value="updateObject('displayName', $event)" /></el-form-item
            ><el-form-item label="API 名称" required :error="fieldError('object', selectedObject.id, 'apiName')"
              ><el-input
                :model-value="selectedObject.apiName"
                maxlength="64"
                :disabled="Boolean(selectedObject.uniqueIdentifier)"
                @update:model-value="updateObject('apiName', $event)" />
              <ApiNameSuggestHint
                v-if="!selectedObject.uniqueIdentifier"
                :api-name="objectSuggestedApiName"
                :truncated="objectApiNameSuggestTruncated"
                :interactive="false" /></el-form-item
            ><el-form-item label="描述" :error="fieldError('object', selectedObject.id, 'description')"
              ><el-input
                type="textarea"
                :rows="3"
                maxlength="300"
                :model-value="selectedObject.description"
                @update:model-value="updateObject('description', $event)" /></el-form-item></el-form
          ><el-button type="primary" @click="addAttribute(selectedObject.id)">添加属性</el-button></template
        ><template v-else-if="selectedAttribute"
          ><h2>属性检查器</h2>
          <small>所属对象：{{ selectedAttribute.owner }}</small>
          <el-alert v-if="bindingStatus === 'loading'" title="正在查询数据源绑定状态" type="info" :closable="false" />
          <el-alert v-else-if="bindingStatus === 'error'" :title="bindingError" type="error" :closable="false" />
          <el-button v-if="bindingStatus === 'error'" size="small" @click="refreshSelectedAttributeBinding">重试</el-button>
          <el-alert v-else-if="bindingStatus === 'bound'" title="该属性已绑定数据源，仅支持修改属性名称和描述" type="info" :closable="false" />
          <el-form label-position="top"
            ><el-form-item label="属性名称" required :error="fieldError('attribute', selectedAttribute.id, 'displayName')"
              ><el-input
                :model-value="selectedAttribute.displayName"
                :disabled="bindingStatus === 'loading' || bindingStatus === 'error'"
                @update:model-value="updateAttribute('displayName', $event)" /></el-form-item
            ><el-form-item label="API" required :error="fieldError('attribute', selectedAttribute.id, 'apiName')"
              ><el-input
                :model-value="selectedAttribute.apiName"
                :disabled="selectedAttribute.isPrimary || bindingStatus !== 'unbound'"
                @update:model-value="updateAttribute('apiName', $event)" />
              <ApiNameSuggestHint
                v-if="!(selectedAttribute.isPrimary || bindingStatus !== 'unbound')"
                :api-name="attributeSuggestedApiName"
                :truncated="attributeApiNameSuggestTruncated"
                :interactive="Boolean(selectedAttribute.uniqueIdentifier)"
                @apply="applyAttributeSuggestedApiName" /></el-form-item
            ><el-form-item label="数据类型" required :error="fieldError('attribute', selectedAttribute.id, 'dataType')"
              ><el-select
                :model-value="selectedAttribute.dataType"
                :disabled="bindingStatus !== 'unbound'"
                @update:model-value="updateAttribute('dataType', $event)"
                ><el-option v-for="type in dataTypes" :key="type" :label="type" :value="type" /></el-select></el-form-item
            ><el-form-item required :error="fieldError('attribute', selectedAttribute.id, 'storageGroup')"
              ><template #label
                ><span>存储分组</span
                ><el-tooltip
                  content="支持输入分组名称，回车后创建新的存储分组。存储分组用于创建子表，除main分组外，其他分组均会构建相应的子表"
                  placement="top"
                  :show-after="200"
                  ><button type="button" class="el-button is-text is-circle" aria-label="存储分组帮助">
                    <el-icon><QuestionFilled /></el-icon></button></el-tooltip></template
              ><el-select
                :model-value="selectedAttribute.storageGroup"
                :disabled="bindingStatus !== 'unbound'"
                filterable
                allow-create
                default-first-option
                @update:model-value="updateAttribute('storageGroup', $event)"
                @change="registerStorageGroup"
                ><el-option v-for="group in storageGroupOptions" :key="group" :label="group" :value="group" /></el-select></el-form-item
            ><el-form-item label="默认值" :error="fieldError('attribute', selectedAttribute.id, 'defaultValue')"
              ><el-input
                :model-value="selectedAttribute.defaultValue"
                :disabled="bindingStatus !== 'unbound'"
                @update:model-value="updateAttribute('defaultValue', $event)" /></el-form-item
            ><el-form-item label="属性描述"
              ><el-input
                type="textarea"
                :rows="2"
                :model-value="selectedAttribute.description"
                :disabled="bindingStatus === 'loading' || bindingStatus === 'error'"
                @update:model-value="updateAttribute('description', $event)" /></el-form-item></el-form
          ><el-checkbox
            :model-value="selectedAttribute.isPrimary"
            :disabled="bindingStatus !== 'unbound'"
            @update:model-value="updateAttribute('isPrimary', $event)"
            >主键</el-checkbox
          ><el-checkbox
            :model-value="selectedAttribute.isNameKey"
            :disabled="bindingStatus !== 'unbound'"
            @update:model-value="updateAttribute('isNameKey', $event)"
            >名称键</el-checkbox
          ></template
        ><template v-else-if="selectedRelation"
          ><h2>关系检查器</h2>
          <small>拖动两端连到对象四边圆点，或在此选择源/目标</small
          ><el-form label-position="top"
            ><el-form-item label="关系名称" required :error="fieldError('relation', selectedRelation.id, 'displayName')"
              ><el-input :model-value="selectedRelation.displayName" maxlength="64" @update:model-value="updateRelation('displayName', $event)" /></el-form-item
            ><el-form-item label="API 名称" required :error="fieldError('relation', selectedRelation.id, 'apiName')"
              ><el-input :model-value="selectedRelation.apiName" maxlength="64" @update:model-value="updateRelation('apiName', $event)" />
              <ApiNameSuggestHint
                :api-name="relationSuggestedApiName"
                :truncated="relationApiNameSuggestTruncated"
                :interactive="Boolean(selectedRelation.uniqueIdentifier)"
                @apply="applyRelationSuggestedApiName" /></el-form-item
            ><el-form-item label="源对象" required :error="fieldError('relation', selectedRelation.id, 'sourceId')"
              ><el-select clearable :model-value="selectedRelation.sourceId" @update:model-value="updateRelation('sourceId', $event)"
                ><el-option v-for="object in objects" :key="object.id" :label="object.displayName" :value="object.id" /></el-select></el-form-item
            ><el-form-item label="目标对象" required :error="fieldError('relation', selectedRelation.id, 'targetId')"
              ><el-select clearable :model-value="selectedRelation.targetId" @update:model-value="updateRelation('targetId', $event)"
                ><el-option v-for="object in objects" :key="object.id" :label="object.displayName" :value="object.id" /></el-select></el-form-item
            ><el-form-item label="描述" :error="fieldError('relation', selectedRelation.id, 'description')"
              ><el-input
                type="textarea"
                :rows="3"
                maxlength="300"
                :model-value="selectedRelation.description"
                @update:model-value="updateRelation('description', $event)" /></el-form-item></el-form
        ></template>
        <div v-else class="conceptual-model-create__inspector-empty">选择画布中的对象、属性或关系进行编辑</div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { QuestionFilled } from "@element-plus/icons-vue";
import { useRoute, useRouter } from "vue-router";
import { getLoginPermissions } from "@/utils/authToken";
import { resolveSpaceMembership } from "@/utils/spacePermissions";
import { createOntologySpaceWithCanvasContentInterface, getOntologySpaceCanvasContentInterface, getOntologyPropertyDetailByOntologyIdInterface } from "@/apis";
import ApiNameSuggestHint from "@/components/ApiNameSuggestHint/ApiNameSuggestHint.vue";
import { useApiNameSuggest } from "@/composables/shared/useApiNameSuggest";
import type { CanvasLink, CanvasOntology, CanvasProperty, CreateOntologySpaceWithCanvasContentParams } from "@/types";
import ConceptualModelGraphCanvas from "./components/ConceptualModelGraphCanvas.vue";
import { findConflictingConceptualAttributeKey, formatConceptualAttributeKeyConflictMessage } from "./utils/groupConceptualAttributes";
import { removeRelationsConnectedToObject } from "./utils/removeRelationsConnectedToObject";
import { mapCanvasContentToConceptualModel } from "./utils/mapCanvasContentToConceptualModel";
import { findInvalidCanvasModel, type CanvasValidationError } from "./utils/validateCanvasModel";
import { createCanvasAttributeBindingLookup } from "./utils/canvasAttributeBinding";
type PaletteType = "object" | "attribute" | "relation";
type Port = "top" | "right" | "bottom" | "left";
type Selection = { kind: "object" | "attribute" | "relation"; id: number };
interface Attribute {
  uniqueIdentifier?: string;
  id: number;
  displayName: string;
  apiName: string;
  dataType: string;
  defaultValue: string;
  description: string;
  isPrimary: boolean;
  isNameKey: boolean;
  storageGroup: string;
}
interface ModelObject {
  uniqueIdentifier?: string;
  iconUrl?: string;
  id: number;
  displayName: string;
  apiName: string;
  description: string;
  x: number;
  y: number;
  attributes: Attribute[];
}
interface Relation {
  uniqueIdentifier?: string;
  id: number;
  displayName: string;
  apiName: string;
  description: string;
  sourceId: number | null;
  targetId: number | null;
  sourcePort: Port | null;
  targetPort: Port | null;
  sourcePoint: { x: number; y: number };
  targetPoint: { x: number; y: number };
}
const router = useRouter();
const route = useRoute();
const loginPermissions = getLoginPermissions();
const graphCanvasRef = ref<{ zoomBy: (delta: number) => void; fit: () => void } | null>(null);
const spaceDisplayName = ref("新建空间");
const spaceApiName = ref("");
const routeSpaceId = computed(() => {
  const parsed = Number(route.query.spaceId);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
});
const hasRouteSpaceContext = computed(
  () => routeSpaceId.value !== undefined || typeof route.query.spaceName === "string" || typeof route.query.spaceApiName === "string",
);
const saving = ref(false);
const saveError = ref("");
const validationError = ref<CanvasValidationError | null>(null);

/** @description 获取当前节点字段的校验错误。 @param kind 节点类型。 @param id 节点标识。 @param field 字段名称。 @returns 对应错误或空字符串。 */
function fieldError(kind: Selection["kind"], id: number, field: string): string {
  const error = validationError.value;
  return error?.kind === kind && error.id === id && error.field === field ? error.message : "";
}

/** @description 清除已编辑字段的错误。 @param kind 节点类型。 @param id 节点标识。 @param field 字段名称。 */
function clearFieldError(kind: Selection["kind"], id: number, field: string): void {
  if (fieldError(kind, id, field)) validationError.value = null;
}
const canvasLoading = ref(false);
const canvasLoadError = ref("");
const canUseConceptualModel = computed(() => (routeSpaceId.value === undefined ? false : resolveSpaceMembership(routeSpaceId.value, loginPermissions).isAdmin));
const zoom = ref(100);
const selected = ref<Selection | null>({ kind: "object", id: 1 });
const objects = ref<ModelObject[]>([{ id: 1, displayName: "Object_1", apiName: "Object_1", description: "", x: 120, y: 100, attributes: [] }]);
const relations = ref<Relation[]>([]);
const dataTypes = ["Boolean", "Int", "Long", "Float", "Short", "Byte", "Double", "Decimal", "String", "Date", "Array", "Timestamp"];
const storageGroupOptions = ref(["main"]);
const dataTypeMap: Record<string, string> = {
  字符串: "String",
  整数: "Int",
  小数: "Double",
  布尔: "Boolean",
  日期时间: "DateTime",
};
let sequence = 1;
const palette = [
  { type: "object" as const, label: "对象", hint: "UML Class · 可编辑名称与描述", glyph: "<<object>>" },
  { type: "attribute" as const, label: "对象属性", hint: "拖到对象上，或选中对象后点击", glyph: "+ attr: String" },
  { type: "relation" as const, label: "对象关系", hint: "实线单向箭头：连接两个对象", glyph: "→" },
];
const selectedObject = computed(() => (selected.value?.kind === "object" ? objects.value.find((item) => item.id === selected.value?.id) : undefined));
const selectedAttribute = computed(() => {
  if (selected.value?.kind !== "attribute") return undefined;
  for (const object of objects.value) {
    const attribute = object.attributes.find((item) => item.id === selected.value?.id);
    if (attribute) return { ...attribute, owner: object.displayName };
  }
  return undefined;
});
const selectedRelation = computed(() => (selected.value?.kind === "relation" ? relations.value.find((item) => item.id === selected.value?.id) : undefined));
const selectedAttributeOwnerOntologyId = computed(() => {
  if (selected.value?.kind !== "attribute") return "";
  for (const object of objects.value) {
    if (object.attributes.some((item) => item.id === selected.value?.id)) {
      return object.uniqueIdentifier?.trim() ?? "";
    }
  }
  return "";
});

const {
  suggestedApiName: spaceSuggestedApiName,
  truncated: spaceApiNameSuggestTruncated,
  scheduleApiNameSuggest: scheduleSpaceApiNameSuggest,
} = useApiNameSuggest({
  kind: "SPACE",
  enabled: () => !hasRouteSpaceContext.value,
  onSuggestSuccess: (value) => {
    spaceApiName.value = value;
  },
});
const {
  suggestedApiName: objectSuggestedApiName,
  truncated: objectApiNameSuggestTruncated,
  scheduleApiNameSuggest: scheduleObjectApiNameSuggest,
  resetApiNameSuggest: resetObjectApiNameSuggest,
} = useApiNameSuggest({
  kind: "META",
  spaceId: () => routeSpaceId.value,
  enabled: () => Boolean(selectedObject.value) && !selectedObject.value?.uniqueIdentifier,
  onSuggestSuccess: (value) => {
    updateObject("apiName", value);
  },
});
const {
  suggestedApiName: attributeSuggestedApiName,
  truncated: attributeApiNameSuggestTruncated,
  scheduleApiNameSuggest: scheduleAttributeApiNameSuggest,
  resetApiNameSuggest: resetAttributeApiNameSuggest,
} = useApiNameSuggest({
  kind: "PROPERTY",
  ontologyId: () => selectedAttributeOwnerOntologyId.value,
  enabled: () =>
    Boolean(selectedAttribute.value) &&
    !selectedAttribute.value?.isPrimary &&
    bindingStatus.value === "unbound" &&
    Boolean(selectedAttributeOwnerOntologyId.value),
  onSuggestSuccess: (value) => {
    if (!selectedAttribute.value?.uniqueIdentifier) updateAttribute("apiName", value);
  },
});
const {
  suggestedApiName: relationSuggestedApiName,
  truncated: relationApiNameSuggestTruncated,
  scheduleApiNameSuggest: scheduleRelationApiNameSuggest,
  resetApiNameSuggest: resetRelationApiNameSuggest,
} = useApiNameSuggest({
  kind: "LINK_GROUP",
  spaceId: () => routeSpaceId.value,
  enabled: () => Boolean(selectedRelation.value) && routeSpaceId.value !== undefined,
  onSuggestSuccess: (value) => {
    if (!selectedRelation.value?.uniqueIdentifier) updateRelation("apiName", value);
  },
});

/**
 * @description 将属性 apiName 建议写入当前选中属性（已持久化属性点选填入）。
 * @param value 建议值。
 */
function applyAttributeSuggestedApiName(value: string): void {
  updateAttribute("apiName", value);
}

/**
 * @description 将关系 apiName 建议写入当前选中关系（已持久化关系点选填入）。
 * @param value 建议值。
 */
function applyRelationSuggestedApiName(value: string): void {
  updateRelation("apiName", value);
}

watch(spaceDisplayName, (value) => {
  scheduleSpaceApiNameSuggest(value);
});

watch(
  () => selectedObject.value?.displayName,
  (value) => {
    if (!selectedObject.value) {
      resetObjectApiNameSuggest();
      return;
    }
    scheduleObjectApiNameSuggest(value ?? "");
  },
);

watch(
  () => selectedAttribute.value?.displayName,
  (value) => {
    if (!selectedAttribute.value) {
      resetAttributeApiNameSuggest();
      return;
    }
    scheduleAttributeApiNameSuggest(value ?? "");
  },
);

watch(
  () => selectedRelation.value?.displayName,
  (value) => {
    if (!selectedRelation.value) {
      resetRelationApiNameSuggest();
      return;
    }
    scheduleRelationApiNameSuggest(value ?? "");
  },
);

/**
 * @description 从列表入口传入的路由上下文初始化空间信息。
 */
function initializeRouteSpaceContext() {
  if (typeof route.query.spaceName === "string" && route.query.spaceName.trim()) spaceDisplayName.value = route.query.spaceName;
  if (typeof route.query.spaceApiName === "string" && route.query.spaceApiName.trim()) spaceApiName.value = route.query.spaceApiName;
}

initializeRouteSpaceContext();
scheduleSpaceApiNameSuggest(spaceDisplayName.value);

let canvasLoadRequestId = 0;
let bindingRequestId = 0;
const bindingStatus = ref<"unbound" | "bound" | "loading" | "error">("unbound");
const bindingError = ref("");
let initialAttributes = new Map<number, { ownerId: string; attribute: Attribute }>();
let lookupAttributeBinding = createCanvasAttributeBindingLookup(fetchCanvasAttributeDetails);

/** @description 查询对象的属性详情。 @param objectId 对象标识。 @returns 属性详情列表。 */
async function fetchCanvasAttributeDetails(objectId: string) {
  const response = await getOntologyPropertyDetailByOntologyIdInterface({ ontologyUniqueIdentifier: objectId });
  if (response.code !== 200) throw new Error(response.message || "属性绑定状态查询失败");
  return response.data;
}

/** @description 查询当前已有属性的绑定状态，丢弃选择变化后的过期结果。 */
async function refreshSelectedAttributeBinding() {
  const requestId = ++bindingRequestId;
  const attribute = selectedAttribute.value;
  const initial = attribute ? initialAttributes.get(attribute.id) : undefined;
  bindingError.value = "";
  if (!initial) {
    bindingStatus.value = "unbound";
    return;
  }
  if (!initial.ownerId || !initial.attribute.uniqueIdentifier?.trim()) {
    bindingStatus.value = "error";
    bindingError.value = "已有对象或属性缺少唯一标识，无法查询绑定状态";
    return;
  }
  bindingStatus.value = "loading";
  try {
    const bound = await lookupAttributeBinding(initial.ownerId, initial.attribute.uniqueIdentifier);
    if (requestId === bindingRequestId) bindingStatus.value = bound ? "bound" : "unbound";
  } catch (cause) {
    if (requestId !== bindingRequestId) return;
    bindingStatus.value = "error";
    bindingError.value = cause instanceof Error && cause.message.trim() ? cause.message : "属性绑定状态查询失败";
  }
}
let initialCanvasContent: CreateOntologySpaceWithCanvasContentParams["base"];

/**
 * @description 查询已有空间的画布内容并回显到概念模型页面。
 */
async function loadConceptualModelCanvas() {
  if (!canUseConceptualModel.value) {
    canvasLoadError.value = "仅平台管理员或空间管理员可以使用概念构建。";
    await router.replace({ name: "OntologySpaceManagement" });
    return;
  }
  const spaceId = routeSpaceId.value;
  if (spaceId === undefined) return;
  const requestId = ++canvasLoadRequestId;
  bindingRequestId++;
  initialAttributes.clear();
  lookupAttributeBinding = createCanvasAttributeBindingLookup(fetchCanvasAttributeDetails);
  canvasLoading.value = true;
  canvasLoadError.value = "";
  initialCanvasContent = undefined;
  objects.value = [];
  relations.value = [];
  selected.value = null;
  try {
    const response = await getOntologySpaceCanvasContentInterface({ spaceId });
    if (requestId !== canvasLoadRequestId) return;
    if (response.code !== 200) throw new Error(response.message || "画布内容加载失败");
    const mapped = mapCanvasContentToConceptualModel(response.data);
    if (mapped.relations.some((relation) => relation.sourceId === null || relation.targetId === null)) {
      throw new Error("画布关系引用了不存在的对象，无法完整回显。");
    }
    objects.value = mapped.objects;
    initialAttributes = new Map(
      mapped.objects.flatMap((object) =>
        object.attributes.map((attribute) => [attribute.id, { ownerId: object.uniqueIdentifier?.trim() ?? "", attribute: { ...attribute } }] as const),
      ),
    );
    initialCanvasContent = structuredClone({ ontologies: response.data?.ontologies ?? [], links: response.data?.links ?? [] });
    relations.value = mapped.relations;
    sequence = mapped.nextSequence;
    selected.value = mapped.objects[0] ? { kind: "object", id: mapped.objects[0].id } : null;
    storageGroupOptions.value = [...new Set(["main", ...mapped.objects.flatMap((object) => object.attributes.map((attribute) => attribute.storageGroup))])];
    await nextTick();
    if (requestId === canvasLoadRequestId) graphCanvasRef.value?.fit();
  } catch (cause) {
    if (requestId !== canvasLoadRequestId) return;
    canvasLoadError.value = cause instanceof Error && cause.message.trim() ? cause.message : "画布内容加载失败，请重试。";
    ElMessage.error(canvasLoadError.value);
  } finally {
    if (requestId === canvasLoadRequestId) canvasLoading.value = false;
  }
}

watch(
  routeSpaceId,
  () => {
    void loadConceptualModelCanvas();
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  canvasLoadRequestId += 1;
  bindingRequestId += 1;
});
/** @description 返回空间管理页。 */
function goBack() {
  void router.push({ name: "OntologySpaceManagement" });
}
/** @description 选择画布元素。 */
function select(selection: Selection) {
  selected.value = selection;
  void refreshSelectedAttributeBinding();
}
/** @description 开始组件拖拽。 */
function startDrag(type: PaletteType, event: DragEvent) {
  event.dataTransfer?.setData("conceptual-model/type", type);
}
/** @description 添加对象、属性或关系。 */
function addPalette(type: PaletteType) {
  if (type === "object") addObject();
  else if (type === "attribute") addAttribute(selectedObject.value?.id);
  else addRelation();
}
/**
 * @description 添加对象。传入坐标时放在拖放位置，否则按网格排列。
 * @param x 画布横坐标。
 * @param y 画布纵坐标。
 */
function addObject(x?: number, y?: number) {
  const id = ++sequence;
  objects.value.push({
    id,
    displayName: `Object_${id}`,
    apiName: `Object_${id}`,
    description: "",
    x: x === undefined ? 120 + ((id - 1) % 3) * 230 : Math.max(0, Math.round(x)),
    y: y === undefined ? 100 + Math.floor((id - 1) / 3) * 170 : Math.max(0, Math.round(y)),
    attributes: [],
  });
  select({ kind: "object", id });
}
/** @description 添加属性到对象。 */
function addAttribute(objectId?: number) {
  const object = objects.value.find((item) => item.id === objectId) ?? selectedObject.value;
  if (!object) {
    ElMessage.info("请先选择一个对象");
    return;
  }
  const id = ++sequence;
  const name = `attr_${object.attributes.length + 1}`;
  object.attributes.push({
    id,
    displayName: name,
    apiName: name,
    dataType: "String",
    defaultValue: "",
    description: "",
    isPrimary: false,
    isNameKey: false,
    storageGroup: "main",
  });
  select({ kind: "attribute", id });
}
/**
 * @description 添加尚未连到对象的关系。传入坐标时以该点为中心。
 * @param x 画布横坐标。
 * @param y 画布纵坐标。
 */
function addRelation(x?: number, y?: number) {
  const id = ++sequence;
  const centerX = x === undefined ? 470 : Math.round(x);
  const centerY = y === undefined ? 300 : Math.round(y);
  relations.value.push({
    id,
    displayName: "未命名关系",
    apiName: `relation_${id}`,
    description: "",
    sourceId: null,
    targetId: null,
    sourcePort: null,
    targetPort: null,
    sourcePoint: { x: centerX - 110, y: centerY },
    targetPoint: { x: centerX + 110, y: centerY },
  });
  select({ kind: "relation", id });
}

/**
 * @description 从两个对象的连接点创建关系。同一个对象可以有多条关系，但不能连回自己。
 * @param sourceId 源对象 id。
 * @param targetId 目标对象 id。
 * @param sourcePort 源连接点。
 * @param targetPort 目标连接点。
 */
function addConnectedRelation(sourceId: number, targetId: number, sourcePort: Port, targetPort: Port) {
  if (sourceId === targetId) return;
  const id = ++sequence;
  relations.value.push({
    id,
    displayName: "未命名关系",
    apiName: `relation_${id}`,
    description: "",
    sourceId,
    targetId,
    sourcePort,
    targetPort,
    sourcePoint: { x: 0, y: 0 },
    targetPoint: { x: 0, y: 0 },
  });
  select({ kind: "relation", id });
}

/**
 * @description 写回对象在画布上的位置。
 * @param id 对象 id。
 * @param x 横坐标。
 * @param y 纵坐标。
 */
function moveObjectPosition(id: number, x: number, y: number) {
  const object = objects.value.find((item) => item.id === id);
  if (!object) return;
  object.x = x;
  object.y = y;
}

/**
 * @description 写回关系两端的对象、连接点和坐标。
 * @param id 关系 id。
 * @param patch 两端数据。
 */
function updateRelationEnds(
  id: number,
  patch: {
    sourceId: number | null;
    targetId: number | null;
    sourcePort: Port | null;
    targetPort: Port | null;
    sourcePoint: { x: number; y: number };
    targetPoint: { x: number; y: number };
  },
) {
  const relation = relations.value.find((item) => item.id === id);
  if (!relation) return;
  relation.sourceId = patch.sourceId;
  relation.targetId = patch.targetId;
  relation.sourcePort = patch.sourcePort;
  relation.targetPort = patch.targetPort;
  relation.sourcePoint = patch.sourcePoint;
  relation.targetPoint = patch.targetPoint;
}
/** @description 修改对象字段。 */
function updateObject(field: "apiName" | "displayName" | "description", value: string) {
  if (selectedObject.value) {
    if (field === "apiName" && selectedObject.value.uniqueIdentifier) return;
    selectedObject.value[field] = value;
    clearFieldError("object", selectedObject.value.id, field);
  }
}
/** @description 修改属性字段。 */
function updateAttribute(field: keyof Attribute, value: string | boolean | number) {
  if (saving.value) return;
  const owner = objects.value.find((item) => item.attributes.some((attr) => attr.id === selectedAttribute.value?.id));
  const attr = owner?.attributes.find((item) => item.id === selectedAttribute.value?.id);
  if (!owner || !attr) return;
  if (
    bindingStatus.value === "loading" ||
    bindingStatus.value === "error" ||
    (bindingStatus.value === "bound" && field !== "displayName" && field !== "description")
  )
    return;
  clearFieldError("attribute", attr.id, field);
  if (field === "isPrimary" || field === "isNameKey") {
    const enabled = value === true;
    if (!enabled) {
      attr[field] = false;
      return;
    }
    const kind = field === "isPrimary" ? "primary" : "name";
    const conflict = findConflictingConceptualAttributeKey(owner.attributes, kind, attr.id);
    if (conflict) {
      ElMessage.warning(formatConceptualAttributeKeyConflictMessage(kind, conflict));
      return;
    }
    attr[field] = true;
    if (field === "isPrimary") {
      attr.apiName = "id";
    }
    return;
  }
  if (field === "storageGroup") {
    const group = String(value).trim();
    attr.storageGroup = group || "main";
    registerStorageGroup(attr.storageGroup);
    return;
  }
  attr[field] = value as never;
}
/** @description 将新输入的存储分组加入当前画布的本地选项。 @param value 存储分组值。 */
function registerStorageGroup(value: string | number | boolean) {
  const group = String(value).trim();
  if (!group) return;
  if (!storageGroupOptions.value.includes(group)) storageGroupOptions.value.push(group);
}
/** @description 修改关系字段。 */
function updateRelation(field: keyof Relation, value: string | number | null) {
  if (selectedRelation.value) {
    selectedRelation.value[field] = value as never;
    clearFieldError("relation", selectedRelation.value.id, field);
  }
}
/** @description 清除选中元素。 */
function clearSelection() {
  selected.value = null;
  bindingRequestId++;
  bindingStatus.value = "unbound";
}
/** @description 删除选中元素。 */
function deleteSelected() {
  const item = selected.value;
  if (!item) return;
  if (item.kind === "object") {
    objects.value = objects.value.filter((object) => object.id !== item.id);
    relations.value = removeRelationsConnectedToObject(relations.value, item.id);
  } else if (item.kind === "relation") relations.value = relations.value.filter((relation) => relation.id !== item.id);
  else
    objects.value.forEach((object) => {
      object.attributes = object.attributes.filter((attr) => attr.id !== item.id);
    });
  selected.value = null;
  bindingRequestId++;
  bindingStatus.value = "unbound";
}
/** @description 缩小画布。 */
function zoomOut() {
  graphCanvasRef.value?.zoomBy(-0.1);
}
/** @description 放大画布。 */
function zoomIn() {
  graphCanvasRef.value?.zoomBy(0.1);
}
/** @description 适应画布。 */
function fitCanvas() {
  graphCanvasRef.value?.fit();
}
/** @description 将画布中的属性数据类型转换为后端枚举名称。 @param value 画布数据类型。 @returns 后端数据类型枚举名称。 */

function mapCanvasDataType(value: string): string {
  return dataTypeMap[value] ?? (dataTypes.includes(value) ? value : "String");
}

/** @description 将画布对象属性转换为创建空间接口属性。 @param attribute 画布属性。 @returns 接口属性参数。 */

function mapCanvasProperty(attribute: Attribute): CanvasProperty {
  return {
    ...(attribute.uniqueIdentifier ? { uniqueIdentifier: attribute.uniqueIdentifier } : {}),
    displayName: attribute.displayName.trim(),
    apiName: attribute.apiName.trim(),
    dataType: mapCanvasDataType(attribute.dataType),
    description: attribute.description.trim(),
    isPrimaryKey: attribute.isPrimary,
    isTitleKey: attribute.isNameKey,
    storageGroup: attribute.storageGroup.trim() || "main",
    defaultValue: attribute.defaultValue,
  };
}

/** @description 将画布对象转换为创建空间接口对象。 @param object 画布对象。 @returns 接口对象参数。 */

function mapCanvasOntology(object: ModelObject): CanvasOntology {
  return {
    ...(object.uniqueIdentifier ? { uniqueIdentifier: object.uniqueIdentifier } : {}),
    ...(object.iconUrl !== undefined ? { iconUrl: object.iconUrl } : {}),
    displayName: object.displayName.trim(),
    apiName: object.apiName.trim(),
    description: object.description.trim(),
    properties: object.attributes.map(mapCanvasProperty),
  };
}

/** @description 将已连接的画布关系转换为创建空间接口关系。 @param relation 画布关系。 @returns 接口关系参数或 undefined。 */

function mapCanvasLink(relation: Relation): CanvasLink | undefined {
  const source = objects.value.find((object) => object.id === relation.sourceId);
  const target = objects.value.find((object) => object.id === relation.targetId);
  if (!source || !target) return undefined;
  return {
    ...(relation.uniqueIdentifier ? { uniqueIdentifier: relation.uniqueIdentifier } : {}),
    name: relation.displayName.trim(),
    apiName: relation.apiName.trim(),
    description: relation.description.trim(),
    fromOntologyApiName: source.apiName.trim(),
    toOntologyApiName: target.apiName.trim(),
  };
}

/** @description 按新建空间或已有空间场景组装画布保存请求体。 @returns 画布保存请求参数。 */

function buildCanvasSpaceParams(): CreateOntologySpaceWithCanvasContentParams {
  const params: CreateOntologySpaceWithCanvasContentParams = {
    ontologies: objects.value.map(mapCanvasOntology),
    links: relations.value
      .filter((relation) => relation.sourceId !== null && relation.targetId !== null)
      .map(mapCanvasLink)
      .filter((link): link is CanvasLink => link !== undefined),
  };
  if (routeSpaceId.value !== undefined) {
    params.spaceId = routeSpaceId.value;
    params.base = structuredClone(initialCanvasContent);
  } else {
    params.displayName = spaceDisplayName.value.trim();
    params.apiName = spaceApiName.value.trim();
    params.description = "";
  }
  return params;
}

/** @description 调用画布保存接口，成功后进入目标空间概览，失败时保留当前画布。 */

async function saveConceptualModel() {
  if (!canUseConceptualModel.value) {
    saveError.value = "仅平台管理员或空间管理员可以使用概念构建。";
    return;
  }
  if (saving.value || canvasLoading.value || canvasLoadError.value || (routeSpaceId.value !== undefined && !initialCanvasContent)) return;
  saveError.value = "";
  if (!spaceDisplayName.value.trim()) {
    saveError.value = "请输入空间名称。";
    ElMessage.warning(saveError.value);
    return;
  }
  if (!spaceApiName.value.trim()) {
    saveError.value = "请输入空间 API 名称。";
    ElMessage.warning(saveError.value);
    return;
  }
  const invalid = findInvalidCanvasModel(objects.value, relations.value);
  validationError.value = invalid;
  if (invalid) {
    select({ kind: invalid.kind, id: invalid.id });
    saveError.value = invalid.message;
    ElMessage.warning(saveError.value);
    return;
  }
  const disconnectedRelation = relations.value.find((relation) => relation.sourceId === null || relation.targetId === null);
  if (disconnectedRelation) {
    saveError.value = `关系“${disconnectedRelation.displayName || "未命名关系"}”尚未连接完整。`;
    ElMessage.warning(saveError.value);
    return;
  }
  saving.value = true;
  try {
    const canvasRequestId = canvasLoadRequestId;
    for (const object of objects.value) {
      for (const attribute of object.attributes) {
        const initial = initialAttributes.get(attribute.id);
        if (!initial) continue;
        const original = initial.attribute;
        const changed =
          attribute.displayName !== original.displayName ||
          attribute.description !== original.description ||
          attribute.apiName !== original.apiName ||
          attribute.dataType !== original.dataType ||
          attribute.storageGroup !== original.storageGroup ||
          attribute.defaultValue !== original.defaultValue ||
          attribute.isPrimary !== original.isPrimary ||
          attribute.isNameKey !== original.isNameKey;
        if (!changed) continue;
        let bound: boolean;
        try {
          if (!initial.ownerId || !original.uniqueIdentifier?.trim()) throw new Error("已有对象或属性缺少唯一标识，无法查询绑定状态");
          bound = await lookupAttributeBinding(initial.ownerId, original.uniqueIdentifier);
        } catch (cause) {
          if (canvasRequestId !== canvasLoadRequestId) return;
          bindingRequestId++;
          selected.value = { kind: "attribute", id: attribute.id };
          bindingStatus.value = "error";
          bindingError.value = cause instanceof Error && cause.message.trim() ? cause.message : "属性绑定状态查询失败";
          throw new Error(bindingError.value);
        }
        if (canvasRequestId !== canvasLoadRequestId) return;
        if (
          bound &&
          (attribute.apiName !== original.apiName ||
            attribute.dataType !== original.dataType ||
            attribute.storageGroup !== original.storageGroup ||
            attribute.defaultValue !== original.defaultValue ||
            attribute.isPrimary !== original.isPrimary ||
            attribute.isNameKey !== original.isNameKey)
        ) {
          select({ kind: "attribute", id: attribute.id });
          throw new Error(`属性“${attribute.displayName}”已绑定数据源，仅支持修改属性名称和描述`);
        }
      }
    }
    const response = await createOntologySpaceWithCanvasContentInterface(buildCanvasSpaceParams());
    const spaceId = response.data?.spaceId ?? routeSpaceId.value;
    if (response.code !== 200 || !Number.isFinite(spaceId))
      throw new Error(response.message || (routeSpaceId.value === undefined ? "空间创建失败" : "保存失败"));
    ElMessage.success(routeSpaceId.value === undefined ? "空间创建成功" : "保存成功");
    await router.push({ name: "OntologySpaceManagementDetailObject", params: { spaceId: String(spaceId) } });
  } catch (cause) {
    saveError.value =
      cause instanceof Error && cause.message.trim() ? cause.message : routeSpaceId.value === undefined ? "空间创建失败，请重试。" : "保存失败，请重试。";
    ElMessage.error(saveError.value);
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped lang="scss">
.conceptual-model-create {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  gap: 12px;
  padding: 12px;
  color: var(--aircas-color-text-primary);
  background: var(--aircas-color-page-background);
}
.conceptual-model-create__topbar {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 72px;
  padding: 12px 14px;
  border: 1px solid var(--aircas-color-effect-primary-border);
  border-radius: 8px;
  background: linear-gradient(90deg, var(--aircas-color-panel-background), var(--aircas-color-panel-background-deep));
  box-shadow: 0 0 24px var(--aircas-color-effect-blue-soft);
}

:root:not(.dark) .conceptual-model-create__topbar {
  background: linear-gradient(90deg, var(--aircas-color-card-background), var(--aircas-color-panel-background-deep));
}
.conceptual-model-create__identity {
  flex: 1;
  min-width: 180px;
}
.conceptual-model-create__space-fields {
  display: grid;
  min-width: 300px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.conceptual-model-create__space-field {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}
.conceptual-model-create__space-field span {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}
.conceptual-model-create__save-error {
  margin: 0;
  padding: 8px 12px;
  border: 1px solid var(--aircas-color-danger);
  border-radius: 6px;
  color: var(--aircas-color-danger);
  background: var(--aircas-color-effect-danger-fill);
  font-size: 12px;
}
.conceptual-model-create h1,
.conceptual-model-create h2 {
  margin: 0;
}
.conceptual-model-create h1 {
  font-size: 20px;
}
.conceptual-model-create h2 {
  font-size: 16px;
}
.conceptual-model-create p {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}
.conceptual-model-create__eyebrow {
  color: var(--aircas-color-primary);
  font-size: 11px;
  letter-spacing: 0.12em;
}
.conceptual-model-create__actions {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
}
.conceptual-model-create__workspace {
  display: grid;
  grid-template-columns: 280px minmax(450px, 1fr) 300px;
  gap: 12px;
  min-height: 620px;
  flex: 1;
}
.conceptual-model-create__palette,
.conceptual-model-create__canvas-panel,
.conceptual-model-create__inspector {
  min-width: 0;
  border: 1px solid var(--aircas-color-effect-primary-border);
  border-radius: 8px;
  background: linear-gradient(180deg, var(--aircas-color-panel-background), var(--aircas-color-panel-background-deep));
  box-shadow: 0 0 18px var(--aircas-color-effect-primary-soft);
  overflow: hidden;
}

:root:not(.dark) .conceptual-model-create__palette,
:root:not(.dark) .conceptual-model-create__canvas-panel,
:root:not(.dark) .conceptual-model-create__inspector {
  background: linear-gradient(180deg, var(--aircas-color-card-background), var(--aircas-color-panel-background-deep));
}
.conceptual-model-create__palette,
.conceptual-model-create__inspector {
  padding: 16px;
}
.conceptual-model-create__palette-item {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 10px;
  margin: 10px 0;
  padding: 10px;
  border: 1px solid var(--aircas-color-border-light);
  border-radius: 8px;
  color: var(--aircas-color-text-primary);
  background: var(--aircas-color-panel-background-deep);
  text-align: left;
  cursor: grab;
}
.conceptual-model-create__palette-item:hover {
  border-color: var(--aircas-color-primary);
}
.conceptual-model-create__palette-item span:nth-child(2) {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
}
.conceptual-model-create__palette-item small {
  color: var(--aircas-color-text-secondary);
  font-size: 11px;
}
.conceptual-model-create__glyph {
  display: grid;
  width: 72px;
  height: 52px;
  place-items: center;
  border: 1px solid var(--aircas-color-primary);
  border-radius: 6px;
  color: var(--aircas-color-primary);
  font-size: 10px;
}
.conceptual-model-create__glyph.is-attribute {
  border-style: dashed;
  color: var(--aircas-color-category-purple);
}
.conceptual-model-create__glyph.is-relation {
  border: 0;
  font-size: 22px;
}
.conceptual-model-create__palette-note {
  padding: 12px;
  border: 1px solid var(--aircas-color-border-light);
  border-radius: 8px;
  background: var(--aircas-color-panel-background-deep);
  line-height: 1.7;
}
.conceptual-model-create__canvas-panel {
  display: flex;
  min-height: 620px;
}
.conceptual-model-create__inspector h2 {
  margin: 0 0 5px;
}
.conceptual-model-create__inspector small {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}
.conceptual-model-create__inspector-empty {
  display: grid;
  min-height: 200px;
  place-items: center;
  color: var(--aircas-color-text-secondary);
  text-align: center;
  font-size: 12px;
}
.conceptual-model-create__inspector :deep(.el-checkbox) {
  margin-right: 14px;
}
@media (max-width: 1100px) {
  .conceptual-model-create__workspace {
    grid-template-columns: 240px minmax(400px, 1fr);
  }
  .conceptual-model-create__inspector {
    display: none;
  }
}
@media (max-width: 720px) {
  .conceptual-model-create__topbar {
    flex-wrap: wrap;
  }
  .conceptual-model-create__identity {
    order: 2;
    flex-basis: calc(100% - 80px);
  }
  .conceptual-model-create__actions {
    order: 4;
    flex-wrap: wrap;
  }
  .conceptual-model-create__workspace {
    grid-template-columns: 1fr;
  }
}
</style>
