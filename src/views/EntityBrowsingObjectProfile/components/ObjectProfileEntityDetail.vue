<template>
  <section class="object-profile-entity-detail" aria-label="实体详情">
    <Teleport :to="tabsTarget || 'body'" :disabled="!tabsTarget">
      <nav ref="tabListRef" class="object-profile-entity-detail__tabs" role="tablist" aria-label="实例详情">
        <button
          v-for="tab in detailTabs"
          :id="`${tabPanelId}-${tab.id}-tab`"
          :key="tab.id"
          type="button"
          role="tab"
          class="object-profile-entity-detail__tab"
          :class="{ 'is-active': activeTab === tab.id }"
          :data-detail-tab="tab.id"
          :aria-selected="activeTab === tab.id"
          :aria-controls="`${tabPanelId}-${tab.id}-panel`"
          :tabindex="activeTab === tab.id ? 0 : -1"
          @click="selectDetailTab(tab.id)"
          @keydown="handleDetailTabKeydown"
        >
          {{ tab.label }}
        </button>
      </nav>
    </Teleport>
    <div
      v-show="activeTab === 'properties'"
      :id="`${tabPanelId}-properties-panel`"
      role="tabpanel"
      :aria-labelledby="`${tabPanelId}-properties-tab`"
      class="object-profile-entity-detail__top"
    >
      <aside class="object-profile-entity-detail__panel object-profile-entity-detail__categories" aria-label="属性分类树">
        <h3>属性分类</h3>
        <el-input v-model="categorySearch" clearable placeholder="搜索属性分类" ariaLabel="搜索属性分类" />
        <div v-if="categoryStatus === 'loading'" class="object-profile-entity-detail__state" role="status"><AircasLoading>正在加载分类…</AircasLoading></div>
        <div v-else-if="categoryStatus === 'error'" class="object-profile-entity-detail__state" role="alert">
          <p>{{ categoryError }}</p>
          <el-button @click="loadPropertyCategories">重试</el-button>
        </div>
        <el-tree
          v-else
          ref="treeRef"
          class="object-profile-entity-detail__tree"
          :data="categoryTree"
          node-key="id"
          :props="treeProps"
          :current-node-key="selectedCategoryId"
          default-expand-all
          highlight-current
          :expand-on-click-node="false"
          :filter-node-method="filterCategoryNode"
          @node-click="selectPropertyCategory"
        />
        <p v-if="categoryStatus === 'empty'" class="object-profile-entity-detail__note">暂无属性分类</p>
      </aside>
      <section class="object-profile-entity-detail__panel object-profile-entity-detail__properties" aria-label="实体属性和值">
        <header class="object-profile-entity-detail__section-title">
          <h3>实体属性</h3>
          <span>{{ filteredProperties.length }} 项</span>
        </header>
        <div v-if="propertyStatus === 'loading'" class="object-profile-entity-detail__state" role="status">
          <AircasLoading>正在加载实体属性…</AircasLoading>
        </div>
        <el-alert v-if="usingListProperties" type="warning" :closable="false" show-icon title="完整属性加载失败，已显示列表中的已知属性">
          <template #default
            ><p>{{ propertyError }}</p>
            <el-button size="small" @click="loadEntityProperties">重试</el-button></template
          >
        </el-alert>
        <div v-if="propertyStatus === 'error' && !usingListProperties" class="object-profile-entity-detail__state" role="alert">
          <p>{{ propertyError }}</p>
          <el-button @click="loadEntityProperties">重试</el-button>
        </div>
        <el-empty v-else-if="propertyStatus !== 'loading' && !filteredProperties.length" description="当前分类暂无属性值" :image-size="64" />
        <div v-else-if="propertyStatus !== 'loading'" class="object-profile-entity-detail__property-groups">
          <section
            v-for="group in propertyGroups"
            :key="group.name"
            class="object-profile-entity-detail__property-group"
            :aria-label="group.name || '未命名分组'"
          >
            <h4>{{ group.name || "未命名分组" }}</h4>
            <template v-if="group.name === 'main'">
              <div v-for="(record, index) in group.records" :key="record.id" class="object-profile-entity-detail__property-record">
                <p v-if="group.records.length > 1" class="object-profile-entity-detail__record-title">
                  记录 {{ index + 1 }} · 数据主键：{{ record.dataPrimaryKey }}
                </p>
                <dl class="object-profile-entity-detail__key-values">
                  <div v-for="property in record.properties" :key="property.id" class="object-profile-entity-detail__key-value">
                    <dt>{{ property.name }}</dt>
                    <dd>{{ property.value }}</dd>
                  </div>
                </dl>
              </div>
            </template>
            <template v-else>
              <div v-if="subtables[group.name]?.status === 'loading'" class="object-profile-entity-detail__state" role="status">
                <AircasLoading>正在加载 {{ group.name }}…</AircasLoading>
              </div>
              <div v-else-if="subtables[group.name]?.status === 'error'" class="object-profile-entity-detail__state" role="alert">
                <p>{{ subtables[group.name]?.error }}</p>
                <el-button @click="loadSubtablePage(group.name, subtables[group.name]?.page || 1)">重试</el-button>
              </div>
              <template v-else>
                <el-table :data="group.table.rows" row-key="id" class="object-profile-entity-detail__subtable" border>
                  <el-table-column prop="dataPrimaryKey" label="数据主键" min-width="100" show-overflow-tooltip />
                  <el-table-column v-for="(column, columnIndex) in group.table.columns" :key="column.id" :label="column.label" min-width="140">
                    <template #default="{ row }"
                      ><span class="object-profile-entity-detail__subtable-value">{{ row.cells[columnIndex] }}</span></template
                    >
                  </el-table-column>
                </el-table>
                <div v-if="(subtables[group.name]?.total ?? 0) > 0" class="object-profile-entity-detail__subtable-pagination">
                  <el-pagination
                    layout="total, prev, pager, next"
                    :total="subtables[group.name]?.total ?? 0"
                    :page-size="subtables[group.name]?.pageSize ?? 10"
                    :current-page="subtables[group.name]?.page ?? 1"
                    @current-change="(page: number) => loadSubtablePage(group.name, page)"
                  />
                </div>
              </template>
            </template>
          </section>
        </div>
      </section>
    </div>
    <div
      v-show="activeTab === 'relations'"
      :id="`${tabPanelId}-relations-panel`"
      role="tabpanel"
      :aria-labelledby="`${tabPanelId}-relations-tab`"
      class="object-profile-entity-detail__top"
    >
      <ObjectProfileDetailCategories
        :key="identityKey"
        title="关系分类"
        :items="relationCategories"
        :selected-id="relationCategoryId"
        :status="relationCategoryCatalogStatus"
        :error="relationCategoryCatalogError"
        @retry="fetchRelationCategories"
        @select="relationCategoryId = $event"
      />
      <section class="object-profile-entity-detail__panel object-profile-entity-detail__relations" aria-label="实体关系">
        <header class="object-profile-entity-detail__section-title">
          <h3>
            实体关系 <span>{{ filteredRelations.length }} 条</span>
          </h3>
          <div class="object-profile-entity-detail__relation-actions">
            <ObjectProfileAddRelationDialog
              ref="addRelationDialogRef"
              :object-id="objectId"
              :identity-key="identityKey"
              :entity-name="entityName"
              :entity-primary-key="entityPrimaryKey ?? parseEntityPrimaryKey(instanceId)"
              @success="loadEntityRelations"
            />
            <el-radio-group :model-value="relationView" ariaLabel="关系展示方式" @update:model-value="selectRelationView">
              <el-radio-button value="list">列表</el-radio-button>
              <el-radio-button value="graph2d">2D 图</el-radio-button>
              <el-radio-button value="graph3d">3D 图</el-radio-button>
            </el-radio-group>
          </div>
        </header>
        <div v-if="relations === undefined && relationStatus === 'loading'" class="object-profile-entity-detail__state" role="status">
          <AircasLoading>正在加载实体关系…</AircasLoading>
        </div>
        <div v-else-if="relations === undefined && relationStatus === 'error'" class="object-profile-entity-detail__state" role="alert">
          <p>{{ relationError }}</p>
          <el-button @click="loadEntityRelations">重试</el-button>
        </div>
        <el-empty v-else-if="!filteredRelations.length" description="当前分类暂无关联实体" />
        <div v-else-if="relationView === 'list'" class="object-profile-entity-detail__relation-table">
          <el-table :data="filteredRelations" row-key="id" stripe height="100%" class="aircas-table--accent-header">
            <el-table-column prop="sourceName" label="源实例" min-width="180" show-overflow-tooltip />
            <el-table-column prop="targetName" label="目标实例" min-width="180" show-overflow-tooltip />
            <el-table-column prop="displayName" label="关系名称" min-width="140" show-overflow-tooltip />
            <el-table-column prop="categoryName" label="类型" min-width="110" show-overflow-tooltip />
            <el-table-column prop="description" label="描述" min-width="180" show-overflow-tooltip />
            <el-table-column prop="apiName" label="API 名称" min-width="140" show-overflow-tooltip />
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" :disabled="!row.entityRelationEditParams" @click="openEntityRelationEdit(row)">编辑</el-button>
                <ObjectProfileDeleteRelationButton :params="row.entityRelationDeleteParams" :identity-key="identityKey" @success="loadEntityRelations" />
              </template>
            </el-table-column>
          </el-table>
        </div>
        <OntologyRelationGraph2d
          v-else-if="activeTab === 'relations' && relationView === 'graph2d'"
          :items="filteredRelations"
          :seed-names="[entityName]"
          readonly
          empty-description="暂无关联实体"
        />
        <OntologyRelationGraph3d
          v-else-if="activeTab === 'relations' && relationView === 'graph3d'"
          :items="filteredRelations"
          :seed-names="[entityName]"
          layout-mode="network"
          :max-hop="2"
          readonly
        />
      </section>
    </div>
    <div
      v-show="activeTab === 'behaviors'"
      :id="`${tabPanelId}-behaviors-panel`"
      role="tabpanel"
      :aria-labelledby="`${tabPanelId}-behaviors-tab`"
      class="object-profile-entity-detail__top"
    >
      <ObjectProfileDetailCategories
        :key="identityKey"
        title="行为分类"
        :items="behaviorCategories"
        :selected-id="selectedBehaviorCategoryId"
        :status="behaviorCategoryStatus"
        :error="behaviorCategoryError"
        @select="selectedBehaviorCategoryId = $event"
        @retry="fetchBehaviorCategories"
      />
      <div class="object-profile-entity-detail__behavior-content">
        <ObjectProfileEntityBehaviors
          :items="behaviors"
          :status="behaviorStatus"
          :error="behaviorError"
          :page="behaviorPage"
          :page-size="behaviorPageSize"
          :total="behaviorTotal"
          :action-write-allowed="actionWriteAllowed"
          @retry="loadEntityBehaviors()"
          @page-change="loadEntityBehaviors"
          @execute="openEntityBehaviorTest"
          @open-detail="openEntityBehaviorDetail"
          @open-logs="openEntityBehaviorCallLogs"
        />
      </div>
    </div>
    <BehaviorDetailDrawer v-model="behaviorDetailVisible" :space-id="spaceId" :behavior="activeBehavior" />
    <BehaviorTestDialog
      v-if="activeBehavior && activeBehavior.kind !== 'behaviorTree'"
      v-model="behaviorTestVisible"
      :apis="behaviorTestApis"
      :space-id="spaceId"
      :behavior="activeBehavior"
      :initial-entity="initialBehaviorEntity"
      :action-write-allowed="actionWriteAllowed"
    />
    <BehaviorTreeTestDialog
      v-if="activeBehavior && activeBehavior.kind === 'behaviorTree'"
      v-model="behaviorTreeTestVisible"
      :query-object-catalog="behaviorTestApis.getOntologyCategoryTreeInterface"
      :space-id="spaceId"
      :behavior="activeBehavior"
      :initial-entity="initialBehaviorEntity"
    />
    <ObjectProfileActionCallLogDialog
      v-model="actionCallLogVisible"
      :behavior-name="actionCallLogBehaviorName"
      :logs="actionCallLogs"
      :loading="actionCallLogLoading"
      :error="actionCallLogError"
      :page="actionCallLogPage"
      :page-size="actionCallLogPageSize"
      :total="actionCallLogTotal"
      :begin-time="actionCallLogBeginTime"
      :end-time="actionCallLogEndTime"
      @update:begin-time="actionCallLogBeginTime = $event"
      @update:end-time="actionCallLogEndTime = $event"
      @retry="fetchEntityBehaviorCallLogs(true)"
      @search="searchEntityBehaviorCallLogs"
      @reset-filters="resetEntityBehaviorCallLogFilters"
      @change-page="changeEntityBehaviorCallLogPage"
      @change-page-size="changeEntityBehaviorCallLogPageSize"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue";
import { ElMessage, type ElTree } from "element-plus";
import * as behaviorTestApis from "@/apis";
import { getOntologyActionLogListInterface } from "@/apis";
import BehaviorDetailDrawer from "@/components/BehaviorDetailDrawer.vue";
import BehaviorTestDialog from "@/components/BehaviorTestDialog/BehaviorTestDialog.vue";
import BehaviorTreeTestDialog from "@/components/BehaviorTreeTestDialog.vue";
import type {
  BehaviorTestEntityRow,
  EntityRelationEditParams,
  GetOntologyActionLogListItem,
  GetOntologyEntityRowDetailParams,
  ListOntologyActionRecord,
  ObjectProfileEntityCategory,
  ObjectProfileEntityListProperty,
  OntologyRelationClass,
  SpaceBehaviorItem,
} from "@/types";
import { mapListOntologyActionRecord } from "@/utils/behaviorParameters/mapListOntologyActionRecord";
import { createBehaviorTestInitialEntity } from "@/utils/behaviorParameters/createBehaviorTestInitialEntity";
import { getLoginPermissions } from "@/utils/authToken";
import { resolveSpaceAccess } from "@/utils/spacePermissions";
import AircasLoading from "@/components/AircasLoading.vue";
import OntologyRelationGraph2d from "@/components/OntologyRelationGraph2d.vue";
import ObjectProfileActionCallLogDialog from "./ObjectProfileActionCallLogDialog.vue";
import ObjectProfileEntityBehaviors from "./ObjectProfileEntityBehaviors.vue";
import ObjectProfileDetailCategories from "./ObjectProfileDetailCategories.vue";
import ObjectProfileAddRelationDialog from "./ObjectProfileAddRelationDialog.vue";
import ObjectProfileDeleteRelationButton from "./ObjectProfileDeleteRelationButton.vue";
import OntologyRelationGraph3d from "@/components/OntologyRelationGraph3d.vue";
import { useEntityRelationCategories } from "../composables/useEntityRelationCategories";
import { buildInstanceRelationCategoryTree, enrichEntityRelationCategories } from "../utils/entityRelationCategories";
import { useEntityBehaviorCategories } from "../composables/useEntityBehaviorCategories";
import { filterEntityRelations } from "../utils/entityDetailCategories";
import { useObjectProfileEntityDetail } from "../composables/useObjectProfileEntityDetail";
import { buildEntityPropertyTable, groupEntityPropertyRows, parseEntityPrimaryKey } from "../utils/entityDetailData";

const props = withDefaults(
  defineProps<{
    objectId: string;
    instanceId: string;
    spaceId: string;
    entityName: string;
    entityPrimaryKey?: GetOntologyEntityRowDetailParams["entityPrimaryKey"];
    listProperties?: ObjectProfileEntityListProperty[];
    relations?: OntologyRelationClass[];
    tabsTarget?: HTMLElement | null;
  }>(),
  { listProperties: () => [] },
);
const activeTab = ref("properties");
const addRelationDialogRef = ref<{ openEdit: (seed: EntityRelationEditParams) => void } | null>(null);
const tabListRef = ref<HTMLElement | null>(null);
const tabPanelId = useId();
const detailTabs = [
  { id: "properties", label: "属性" },
  { id: "relations", label: "关系" },
  { id: "behaviors", label: "行为" },
];
const relationView = ref("graph2d");
const relationCategoryId = ref("all");
/** @description 仅允许切换到已定义的实例详情页签。 @param value 页签名称。 */
function selectDetailTab(value: unknown): void {
  if (value === "properties" || value === "relations" || value === "behaviors") activeTab.value = value;
}
/** @description 用方向键和首尾键切换详情页签，更新后将焦点移动到选中项。 @param event 页签键盘事件。 @returns 焦点更新结束。 */
async function handleDetailTabKeydown(event: KeyboardEvent): Promise<void> {
  const current = detailTabs.findIndex((tab) => tab.id === activeTab.value);
  let index: number;
  if (event.key === "ArrowRight") index = (current + 1) % detailTabs.length;
  else if (event.key === "ArrowLeft") index = (current + detailTabs.length - 1) % detailTabs.length;
  else if (event.key === "Home") index = 0;
  else if (event.key === "End") index = detailTabs.length - 1;
  else return;
  event.preventDefault();
  const tab = detailTabs[index];
  if (!tab) return;
  selectDetailTab(tab.id);
  await nextTick();
  tabListRef.value?.querySelector<HTMLButtonElement>(`[data-detail-tab="${tab.id}"]`)?.focus();
}
/**
 * @description 打开实体关系编辑弹窗并回显当前行。
 * @param row 列表关系行。
 */
function openEntityRelationEdit(row: OntologyRelationClass): void {
  const seed = row.entityRelationEditParams;
  if (!seed) return;
  addRelationDialogRef.value?.openEdit(seed);
}

/** @description 切换关系只读展示方式。 @param value 视图名称。 */
function selectRelationView(value: unknown): void {
  if (value === "list" || value === "graph2d" || value === "graph3d") relationView.value = value;
}
const identityKey = computed(() => JSON.stringify([props.objectId, props.instanceId, props.spaceId, props.entityPrimaryKey]));
watch(identityKey, () => {
  activeTab.value = "properties";
  relationView.value = "graph2d";
  relationCategoryId.value = "all";
  categorySearch.value = "";
});
const {
  items: behaviorCategories,
  status: behaviorCategoryStatus,
  error: behaviorCategoryError,
  fetchBehaviorCategories,
} = useEntityBehaviorCategories(() => props.spaceId);
const {
  items: relationCategoryCatalog,
  status: relationCategoryCatalogStatus,
  error: relationCategoryCatalogError,
  fetchRelationCategories,
} = useEntityRelationCategories(() => props.spaceId);
const activeBehavior = ref<SpaceBehaviorItem | null>(null);
const loginPermissions = getLoginPermissions();
const actionWriteAllowed = computed(() => resolveSpaceAccess(props.spaceId, "ACTION", loginPermissions).write);
const behaviorDetailVisible = ref(false);
const behaviorTestVisible = ref(false);
const behaviorTreeTestVisible = ref(false);
const initialBehaviorEntity = ref<BehaviorTestEntityRow>();
const actionCallLogVisible = ref(false);
const actionCallLogLoading = ref(false);
const actionCallLogError = ref("");
const actionCallLogBehaviorName = ref("");
const actionCallLogActionApi = ref("");
const actionCallLogs = ref<GetOntologyActionLogListItem[]>([]);
const actionCallLogPage = ref(1);
const actionCallLogPageSize = ref(10);
const actionCallLogTotal = ref(0);
const actionCallLogBeginTime = ref("");
const actionCallLogEndTime = ref("");
let actionCallLogRequest = 0;

/**
 * @description 将列表记录映射为当前激活行为并写入 activeBehavior。
 * @param record 行为列表记录。
 * @returns 映射后的行为项。
 */
function assignActiveBehaviorFromRecord(record: ListOntologyActionRecord): SpaceBehaviorItem {
  activeBehavior.value = {
    ...mapListOntologyActionRecord(record),
    ontologyUniqIdentifier: record.ontologyUniqIdentifier?.trim() || props.objectId,
  };
  return activeBehavior.value;
}

/** @description 打开当前卡片对应的测试弹窗并传递当前实例，不自动执行行为。 @param record 行为列表记录。 */
function openEntityBehaviorTest(record: ListOntologyActionRecord): void {
  try {
    if (!actionWriteAllowed.value) throw new Error("当前空间没有行为写权限，无法执行行为");
    if (!props.objectId.trim() || !props.spaceId.trim() || !record.actionApi.trim()) throw new Error("缺少空间、对象或行为标识，无法执行");
    const primaryKey = props.entityPrimaryKey ?? parseEntityPrimaryKey(props.instanceId);
    initialBehaviorEntity.value = createBehaviorTestInitialEntity(props.objectId, primaryKey, props.entityName);
    behaviorDetailVisible.value = false;
    const behavior = assignActiveBehaviorFromRecord(record);
    behaviorTestVisible.value = behavior.kind !== "behaviorTree";
    behaviorTreeTestVisible.value = behavior.kind === "behaviorTree";
  } catch (cause) {
    ElMessage.error(cause instanceof Error ? cause.message : "当前实例无效，无法执行行为");
  }
}

/**
 * @description 打开行为只读详情抽屉。
 * @param record 行为列表记录。
 */
function openEntityBehaviorDetail(record: ListOntologyActionRecord): void {
  try {
    if (!props.spaceId.trim() || !record.actionApi.trim()) throw new Error("缺少空间或行为标识，无法查看详情");
    behaviorTestVisible.value = false;
    behaviorTreeTestVisible.value = false;
    assignActiveBehaviorFromRecord(record);
    behaviorDetailVisible.value = true;
  } catch (cause) {
    ElMessage.error(cause instanceof Error ? cause.message : "当前行为无效，无法查看详情");
  }
}

/** @description 当前实例或空间改变时关闭测试与详情并清理前一次行为选择。 */
function clearEntityBehaviorTest(): void {
  behaviorDetailVisible.value = false;
  behaviorTestVisible.value = false;
  behaviorTreeTestVisible.value = false;
  activeBehavior.value = null;
  initialBehaviorEntity.value = undefined;
  clearEntityBehaviorCallLogs();
}

/**
 * @description 打开行为调用日志弹框并加载第一页。
 * @param record 行为列表记录。
 */
function openEntityBehaviorCallLogs(record: ListOntologyActionRecord): void {
  const actionApi = record.actionApi.trim();
  const behaviorName = (record.displayName || record.actionApi).trim();
  if (!actionApi) {
    ElMessage.error("缺少行为 API，无法查询调用日志");
    return;
  }
  if (actionCallLogVisible.value && actionCallLogActionApi.value === actionApi && actionCallLogLoading.value) return;
  actionCallLogRequest += 1;
  actionCallLogLoading.value = false;
  actionCallLogBehaviorName.value = behaviorName || actionApi;
  actionCallLogActionApi.value = actionApi;
  actionCallLogPage.value = 1;
  actionCallLogPageSize.value = 10;
  actionCallLogTotal.value = 0;
  actionCallLogBeginTime.value = "";
  actionCallLogEndTime.value = "";
  actionCallLogs.value = [];
  actionCallLogError.value = "";
  actionCallLogVisible.value = true;
  void fetchEntityBehaviorCallLogs(true);
}

/** @description 关闭调用日志时清理状态并作废进行中的请求。 */
function clearEntityBehaviorCallLogs(): void {
  actionCallLogRequest += 1;
  actionCallLogVisible.value = false;
  actionCallLogLoading.value = false;
  actionCallLogError.value = "";
  actionCallLogBehaviorName.value = "";
  actionCallLogActionApi.value = "";
  actionCallLogBeginTime.value = "";
  actionCallLogEndTime.value = "";
  actionCallLogs.value = [];
  actionCallLogTotal.value = 0;
}

/**
 * @description 校验调用日志时间筛选；合法时返回可提交的起止时间。
 * @returns 规范化后的起止时间；非法时返回 null。
 */
function resolveEntityBehaviorCallLogTimeRange(): { beginTime?: string; endTime?: string } | null {
  const beginTime = actionCallLogBeginTime.value.trim();
  const endTime = actionCallLogEndTime.value.trim();
  if (beginTime && endTime && beginTime > endTime) {
    ElMessage.error("开始时间不能晚于结束时间");
    return null;
  }
  return {
    ...(beginTime ? { beginTime } : {}),
    ...(endTime ? { endTime } : {}),
  };
}

/**
 * @description 按当前时间筛选查询调用日志并回到第一页。
 */
function searchEntityBehaviorCallLogs(): void {
  if (!resolveEntityBehaviorCallLogTimeRange()) return;
  actionCallLogPage.value = 1;
  void fetchEntityBehaviorCallLogs(true);
}

/**
 * @description 清空调用日志时间筛选并重新查询第一页。
 */
function resetEntityBehaviorCallLogFilters(): void {
  actionCallLogBeginTime.value = "";
  actionCallLogEndTime.value = "";
  actionCallLogPage.value = 1;
  void fetchEntityBehaviorCallLogs(true);
}

/**
 * @description 查询当前行为调用日志页，防止重复请求与过期响应覆盖。
 * @param force 是否强制替换旧查询。
 */
async function fetchEntityBehaviorCallLogs(force = false): Promise<void> {
  if (!actionCallLogVisible.value || (actionCallLogLoading.value && !force)) return;
  const timeRange = resolveEntityBehaviorCallLogTimeRange();
  if (!timeRange) return;
  const requestId = ++actionCallLogRequest;
  const spaceId = Number(props.spaceId);
  const actionApi = actionCallLogActionApi.value.trim();
  actionCallLogs.value = [];
  actionCallLogError.value = "";
  if (!Number.isSafeInteger(spaceId) || spaceId <= 0 || !actionApi) {
    actionCallLogError.value = "空间或行为标识无效，无法查询调用日志";
    actionCallLogLoading.value = false;
    return;
  }
  actionCallLogLoading.value = true;
  const page = actionCallLogPage.value;
  try {
    const response = await getOntologyActionLogListInterface({
      ontologySpaceId: spaceId,
      actionApi,
      pageNum: page,
      pageSize: actionCallLogPageSize.value,
      ...timeRange,
    });
    if (requestId !== actionCallLogRequest || !actionCallLogVisible.value) return;
    if ((response.code !== 200 && response.code !== 0) || response.success === false || !response.data) {
      throw new Error(response.message?.trim() || "调用日志查询失败");
    }
    const data = response.data;
    const records = Array.isArray(data.records) ? data.records : [];
    const total = typeof data.total === "number" && Number.isFinite(data.total) ? data.total : 0;
    actionCallLogs.value = records;
    actionCallLogTotal.value = total < 0 ? 0 : total;
  } catch (cause) {
    if (requestId === actionCallLogRequest && actionCallLogVisible.value) {
      actionCallLogError.value = cause instanceof Error && cause.message.trim() ? cause.message : "调用日志查询失败，请重试";
    }
  } finally {
    if (requestId === actionCallLogRequest) actionCallLogLoading.value = false;
  }
}

/**
 * @description 调用日志翻页。
 * @param page 页码。
 */
function changeEntityBehaviorCallLogPage(page: number): void {
  if (!Number.isSafeInteger(page) || page < 1 || page === actionCallLogPage.value) return;
  actionCallLogPage.value = page;
  void fetchEntityBehaviorCallLogs(true);
}

/**
 * @description 修改调用日志每页条数并回到第一页。
 * @param size 每页条数。
 */
function changeEntityBehaviorCallLogPageSize(size: number): void {
  if (!Number.isSafeInteger(size) || size <= 0 || size === actionCallLogPageSize.value) return;
  actionCallLogPageSize.value = size;
  actionCallLogPage.value = 1;
  void fetchEntityBehaviorCallLogs(true);
}

watch(
  actionCallLogVisible,
  (visible) => {
    if (!visible) {
      actionCallLogRequest += 1;
      actionCallLogLoading.value = false;
      actionCallLogs.value = [];
      actionCallLogError.value = "";
      actionCallLogTotal.value = 0;
      actionCallLogBeginTime.value = "";
      actionCallLogEndTime.value = "";
    }
  },
  { flush: "sync" },
);

watch(() => [props.objectId, props.instanceId, props.spaceId, JSON.stringify(props.entityPrimaryKey)] as const, clearEntityBehaviorTest);

const identity = computed(() => ({
  objectId: props.objectId,
  instanceId: props.instanceId,
  spaceId: props.spaceId,
  entityPrimaryKey: props.entityPrimaryKey,
  listProperties: props.listProperties,
}));
const {
  relations: entityRelations,
  relationStatus,
  relationError,
  loadEntityRelations,
  usingListProperties,
  categories,
  behaviors,
  selectedCategoryId,
  selectedBehaviorCategoryId,
  filteredProperties,
  propertyStatus,
  categoryStatus,
  behaviorStatus,
  propertyError,
  categoryError,
  behaviorError,
  behaviorPage,
  behaviorPageSize,
  behaviorTotal,
  loadEntityProperties,
  loadSubtablePage,
  loadPropertyCategories,
  loadEntityBehaviors,
  subtables,
  storageGroups,
} = useObjectProfileEntityDetail(identity);
const rawRelations = computed(() => props.relations ?? entityRelations.value);
const resolvedRelations = computed(() => enrichEntityRelationCategories(rawRelations.value, relationCategoryCatalog.value));
const relationCategories = computed(() => buildInstanceRelationCategoryTree(resolvedRelations.value, relationCategoryCatalog.value));
const filteredRelations = computed(() => filterEntityRelations(resolvedRelations.value, relationCategoryId.value, relationCategories.value));
const treeRef = ref<InstanceType<typeof ElTree> | null>(null);
const categorySearch = ref("");
const treeProps = { children: "children", label: "label" };
const categoryTree = computed(() => categories.value);
const propertyGroups = computed(() => {
  const grouped = groupEntityPropertyRows(filteredProperties.value);
  const byName = new Map(grouped.map((group) => [group.name, group]));
  for (const name of storageGroups.value) {
    if (!byName.has(name)) byName.set(name, { name, records: [] });
  }
  const ordered: typeof grouped = [];
  if (byName.has("main")) ordered.push(byName.get("main")!);
  for (const name of storageGroups.value) {
    const group = byName.get(name);
    if (group) ordered.push(group);
  }
  for (const group of grouped) {
    if (group.name !== "main" && !storageGroups.value.includes(group.name)) ordered.push(group);
  }
  return ordered.map((group) => ({ ...group, table: buildEntityPropertyTable(group.records) }));
});

/** @description 分类树按名称搜索，保留父子结构。 @param keyword 搜索关键字。 @param node 分类节点。 @returns 是否匹配。 */
function filterCategoryNode(keyword: string, node: unknown): boolean {
  if (!node || typeof node !== "object" || !("label" in node) || typeof node.label !== "string") return false;
  return !keyword || node.label.toLocaleLowerCase().includes(keyword.trim().toLocaleLowerCase());
}
/** @description 选择分类后筛选实体属性。 @param node 选中分类。 */
function selectPropertyCategory(node: ObjectProfileEntityCategory): void {
  selectedCategoryId.value = node.id;
}
watch([categorySearch, categories], () => treeRef.value?.filter(categorySearch.value), { flush: "post" });
</script>

<style scoped lang="scss">
.object-profile-entity-detail {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  overflow: hidden;
  color: var(--aircas-color-text-primary);
}
.object-profile-entity-detail__header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.object-profile-entity-detail__identity {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 12px;
}
.object-profile-entity-detail__identity h2 {
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-size: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.object-profile-entity-detail__identity span {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
  overflow-wrap: anywhere;
}
.object-profile-entity-detail__top {
  display: grid;
  min-height: 0;
  flex: 1;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 12px;
}
.object-profile-entity-detail__panel {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  background: var(--aircas-color-panel-background);
  overflow: hidden;
}
.object-profile-entity-detail__panel h3 {
  margin: 0;
  flex-shrink: 0;
  font-size: 16px;
}
.object-profile-entity-detail__section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.object-profile-entity-detail__section-title span {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}
.object-profile-entity-detail__tree {
  min-height: 0;
  flex: 1;
  overflow: auto;
}
.object-profile-entity-detail__property-groups {
  min-height: 0;
  flex: 1;
  overflow: auto;
}
.object-profile-entity-detail__property-group + .object-profile-entity-detail__property-group {
  margin-top: 16px;
}
.object-profile-entity-detail__property-group h4 {
  margin: 0 0 8px;
  font-size: 14px;
  color: var(--aircas-color-primary);
  overflow-wrap: anywhere;
}
.object-profile-entity-detail__property-record {
  padding: 12px;
  border: 1px solid var(--aircas-color-border-light);
  border-radius: 6px;
  background: var(--aircas-color-panel-background-deep);
}
.object-profile-entity-detail__subtable {
  width: 100%;
}
.object-profile-entity-detail__subtable-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
.object-profile-entity-detail__subtable-value {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.object-profile-entity-detail__property-record + .object-profile-entity-detail__property-record {
  margin-top: 8px;
}
.object-profile-entity-detail__record-title {
  margin: 0 0 12px;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
  overflow-wrap: anywhere;
}
.object-profile-entity-detail__key-values {
  display: grid;
  gap: 12px;
  margin: 0;
}
.object-profile-entity-detail__key-value {
  display: grid;
  grid-template-columns: minmax(80px, 1fr) minmax(0, 2fr);
  gap: 12px;
  font-size: 14px;
}
.object-profile-entity-detail__key-value dt {
  color: var(--aircas-color-text-secondary);
  overflow-wrap: anywhere;
}
.object-profile-entity-detail__key-value dd {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.object-profile-entity-detail__state {
  display: flex;
  min-height: 150px;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--aircas-color-text-secondary);
}
.object-profile-entity-detail__state p {
  overflow-wrap: anywhere;
}
.object-profile-entity-detail__note {
  margin: 0;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}
@media (max-width: 1200px) {
  .object-profile-entity-detail__top {
    grid-template-columns: 180px minmax(0, 1fr);
  }
  .object-profile-entity-detail__panel {
    padding: 12px;
  }
}
@media (max-width: 760px) {
  .object-profile-entity-detail__top {
    grid-template-columns: 150px minmax(0, 1fr);
    overflow: auto;
  }
  .object-profile-entity-detail__section-title {
    flex-wrap: wrap;
    gap: 8px;
  }
}
.object-profile-entity-detail__tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  flex-shrink: 0;
  overflow-x: auto;
}
.object-profile-entity-detail__tab {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  height: 32px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 6px;
  color: var(--aircas-color-text-secondary);
  background: transparent;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}
.object-profile-entity-detail__tab:hover {
  color: var(--aircas-color-text-primary);
  background: var(--aircas-color-card-background);
}
.object-profile-entity-detail__tab:focus-visible {
  outline: 2px solid var(--aircas-color-primary);
  outline-offset: 2px;
}
.object-profile-entity-detail__tab.is-active,
.object-profile-entity-detail__tab.is-active:hover {
  color: var(--aircas-color-primary);
  border-color: var(--aircas-color-border);
  background: var(--aircas-color-effect-primary-soft);
  box-shadow: inset 0 -2px 0 var(--aircas-color-primary);
}
.object-profile-entity-detail__relation-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.object-profile-entity-detail__relation-table {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
}
.object-profile-entity-detail__behavior-content {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
</style>
