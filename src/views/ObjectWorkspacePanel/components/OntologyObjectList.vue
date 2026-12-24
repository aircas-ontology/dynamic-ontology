<template>
  <section class="ontology-object-list" aria-label="对象列表">
    <header class="ontology-object-list__toolbar">
      <h1>对象空间总览</h1>
      <div class="ontology-object-list__toolbar-actions">
        <el-radio-group :model-value="viewMode" class="ontology-object-list__view-switch" ariaLabel="展示方式" @update:model-value="setObjectListViewMode">
          <el-radio-button value="card">
            <svg class="ontology-object-list__view-icon" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="3" width="8" height="8" rx="1.5" />
              <rect x="13" y="3" width="8" height="8" rx="1.5" />
              <rect x="3" y="13" width="8" height="8" rx="1.5" />
              <rect x="13" y="13" width="8" height="8" rx="1.5" />
            </svg>
            <span class="ontology-object-list__visually-hidden">卡片视图</span>
          </el-radio-button>
          <el-radio-button value="table">
            <svg class="ontology-object-list__view-icon" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M3 9h18M3 14h18M9 9v11M15 9v11" />
            </svg>
            <span class="ontology-object-list__visually-hidden">列表视图</span>
          </el-radio-button>
        </el-radio-group>
        <el-button v-if="!browseOnly" type="primary" data-onboarding="object-create-open" :disabled="writeDisabled" @click="emit('action', 'create')"
          ><el-icon><Plus /></el-icon>新建对象</el-button
        >
        <el-button v-if="!browseOnly" @click="handleBatchExport">批量导出</el-button>
        <el-button v-if="!browseOnly && isBatchExportMode" @click="exitBatchExportMode">退出选择</el-button>
      </div>
    </header>

    <main v-if="sections.some((section) => section.items.length > 0)" ref="scrollContainer" class="ontology-object-list__content">
      <section
        v-for="section in sections"
        :key="section.categoryId"
        class="ontology-object-section"
        :class="{ 'is-active': activeCategoryId === section.categoryId }"
        :id="categoryAnchorId(section.categoryId)"
      >
        <header class="ontology-object-section__header">
          <i aria-hidden="true"></i>
          <h2>{{ section.name }}</h2>
          <span>{{ section.items.length }} 个对象</span>
          <el-button
            v-if="!browseOnly && isBatchExportMode"
            link
            size="small"
            :disabled="section.items.length === 0"
            @click="toggleSectionSelection(section.items)"
          >
            {{ isSectionSelected(section.items) ? "取消全选" : "全选" }}
          </el-button>
        </header>

        <div v-if="viewMode === 'card'" class="ontology-object-section__cards">
          <article
            v-for="item in section.items"
            :key="item.id"
            class="ontology-object-card"
            :class="{ 'is-located': activeObjectId === item.id, 'is-clickable': browseOnly }"
            :data-object-id="item.id"
            :role="browseOnly ? 'button' : undefined"
            :tabindex="browseOnly ? 0 : undefined"
            @click="openBrowseObjectDetail(item, $event)"
            @keydown.enter.prevent="openBrowseObjectFromKeyboard(item)"
          >
            <el-checkbox
              v-if="!browseOnly && isBatchExportMode"
              class="ontology-object-card__select"
              :model-value="selectedObjectIds.includes(item.id)"
              @change="toggleObjectSelection(item.id)"
            />
            <div class="ontology-object-card__visual">
              <img v-if="item.iconUrl" :src="item.iconUrl" alt="" />
              <el-icon v-else><Ship /></el-icon>
            </div>
            <div class="ontology-object-card__body">
              <header class="ontology-object-card__title">
                <strong :title="item.displayName">{{ item.displayName }}</strong>
                <small :title="item.apiName">{{ item.apiName }}</small>
              </header>
              <button
                v-if="item.parentDisplayName && item.parentDisplayName !== '无'"
                class="ontology-object-card__parent"
                type="button"
                @click="emit('locateParent', item)"
              >
                父对象：{{ item.parentDisplayName }}
              </button>
              <p>创建时间 {{ item.createdAt }}</p>
              <dl>
                <div>
                  <dt>
                    <el-icon><DataLine /></el-icon>属性
                  </dt>
                  <dd>{{ item.metrics.attribute }}</dd>
                </div>
                <div>
                  <dt>
                    <el-icon><Share /></el-icon>关系
                  </dt>
                  <dd>{{ item.metrics.relation.toLocaleString("zh-CN") }}</dd>
                </div>
                <div>
                  <dt>
                    <el-icon><Connection /></el-icon>行为
                  </dt>
                  <dd>{{ item.metrics.behavior }}</dd>
                </div>
                <div>
                  <dt>
                    <el-icon><Collection /></el-icon>实体
                  </dt>
                  <dd>{{ item.metrics.entity.toLocaleString("zh-CN") }}</dd>
                </div>
              </dl>
              <footer v-if="!browseOnly" class="ontology-object-card__actions">
                <el-button
                  class="ontology-object-action ontology-object-action--view aircas-button--gradient"
                  data-onboarding="object-detail-open"
                  size="small"
                  @click="emit('action', 'view', item)"
                >
                  <svg class="ontology-object-action__icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  详情
                </el-button>
                <el-button
                  v-if="!browseOnly"
                  class="ontology-object-action ontology-object-action--edit"
                  size="small"
                  :disabled="writeDisabled"
                  @click="emit('action', 'edit', item)"
                >
                  <svg class="ontology-object-action__icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 20h4.5L19 9.5 14.5 5 4 15.5V20z" />
                    <path d="M12.5 7l4.5 4.5" />
                  </svg>
                  编辑
                </el-button>
                <el-button
                  v-if="!browseOnly"
                  class="ontology-object-action ontology-object-action--export"
                  size="small"
                  @click="emit('action', 'export', item)"
                >
                  <svg class="ontology-object-action__icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 4v10M8 10l4 4 4-4" />
                    <path d="M5 18h14" />
                  </svg>
                  导出
                </el-button>
                <el-button
                  v-if="!browseOnly"
                  class="ontology-object-action ontology-object-action--delete"
                  size="small"
                  type="danger"
                  :disabled="writeDisabled"
                  @click="emit('action', 'delete', item)"
                >
                  <svg class="ontology-object-action__icon ontology-object-action__icon--filled" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8.8 3.6h6.4l.9 2.4H20.2v2.2H3.8V6h4.1L8.8 3.6z" />
                    <path d="M6.6 9.2h10.8l-.95 10.5c-.12.95-.9 1.6-1.85 1.6H9.35c-.95 0-1.73-.65-1.85-1.6L6.6 9.2z" />
                  </svg>
                  删除
                </el-button>
              </footer>
            </div>
          </article>
        </div>

        <div v-else class="ontology-object-section__table" :class="{ 'is-clickable': browseOnly }">
          <el-table
            class="aircas-table--accent-header"
            :data="section.items"
            row-key="id"
            max-height="min(420px, 48vh)"
            stripe
            :row-class-name="objectRowClassName"
            @row-click="openBrowseObjectFromRow"
            :ref="(instance) => setTableRef(section.categoryId, instance)"
            @selection-change="updateTableSelection(section.items, $event)"
          >
            <el-table-column v-if="!browseOnly && isBatchExportMode" type="selection" width="48" />
            <el-table-column label="对象名称" min-width="220">
              <template #default="{ row }"
                ><strong>{{ objectRow(row).displayName }}</strong
                ><small class="ontology-object-table__api">{{ objectRow(row).apiName }}</small></template
              >
            </el-table-column>
            <el-table-column prop="parentDisplayName" label="父对象" min-width="120" />
            <el-table-column label="属性" width="80"
              ><template #default="{ row }">{{ objectRow(row).metrics.attribute }}</template></el-table-column
            >
            <el-table-column label="关系" width="110"
              ><template #default="{ row }">{{ objectRow(row).metrics.relation.toLocaleString("zh-CN") }}</template></el-table-column
            >
            <el-table-column label="行为" width="80"
              ><template #default="{ row }">{{ objectRow(row).metrics.behavior }}</template></el-table-column
            >
            <el-table-column label="实体" width="100"
              ><template #default="{ row }">{{ objectRow(row).metrics.entity.toLocaleString("zh-CN") }}</template></el-table-column
            >
            <el-table-column prop="createdAt" label="创建时间" width="170" />
            <el-table-column v-if="!browseOnly" label="操作" width="300" fixed="right">
              <template #default="{ row }">
                <el-button class="ontology-object-action ontology-object-action--view" size="small" @click="emit('action', 'view', objectRow(row))"
                  >详情</el-button
                >
                <el-button
                  v-if="!browseOnly"
                  class="ontology-object-action ontology-object-action--edit"
                  size="small"
                  :disabled="writeDisabled"
                  @click="emit('action', 'edit', objectRow(row))"
                  >编辑</el-button
                >
                <el-button
                  v-if="!browseOnly"
                  class="ontology-object-action ontology-object-action--export"
                  size="small"
                  @click="emit('action', 'export', objectRow(row))"
                  >导出</el-button
                >
                <el-button
                  v-if="!browseOnly"
                  class="ontology-object-action ontology-object-action--delete"
                  size="small"
                  type="danger"
                  :disabled="writeDisabled"
                  @click="emit('action', 'delete', objectRow(row))"
                  >删除</el-button
                >
              </template>
            </el-table-column>
          </el-table>
        </div>
      </section>
    </main>
    <el-empty v-else class="ontology-object-list__empty" description="暂无对象" :image-size="72" />
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { Collection, Connection, DataLine, Plus, Share, Ship } from "@element-plus/icons-vue";
import type { TableInstance } from "element-plus";
import type { OntologyObjectItem, OntologyObjectLocationTarget, OntologyObjectSection, OntologyObjectViewMode } from "@/types";

const props = defineProps<{
  writeDisabled?: boolean;
  browseOnly?: boolean;
  sections: OntologyObjectSection[];
  viewMode: OntologyObjectViewMode;
  locationTarget: OntologyObjectLocationTarget | null;
}>();

const emit = defineEmits<{
  "update:viewMode": [mode: OntologyObjectViewMode];
  action: [action: string, item?: OntologyObjectItem];
  "batch-export": [uniqueIdentifiers: string[]];
  locateParent: [item: OntologyObjectItem];
}>();

const scrollContainer = ref<HTMLElement | null>(null);
const activeCategoryId = ref("");
const activeObjectId = ref("");
const selectedObjectIds = ref<string[]>([]);
const isBatchExportMode = ref(false);
let highlightTimer: number | undefined;
const tableRefs = new Map<string, TableInstance>();

const objectIndex = computed(() => {
  const index = new Map<string, OntologyObjectItem>();
  for (const section of props.sections) {
    for (const item of section.items) index.set(item.id, item);
  }
  return index;
});

function objectRow(row: unknown): OntologyObjectItem {
  if (row && typeof row === "object" && "id" in row && typeof row.id === "string") {
    const item = objectIndex.value.get(row.id);
    if (item) return item;
  }
  throw new Error("无效的对象数据行。");
}

/** @description 切换对象批量导出选择状态。 @param id 对象唯一标识。 */
function toggleObjectSelection(id: string) {
  selectedObjectIds.value = selectedObjectIds.value.includes(id) ? selectedObjectIds.value.filter((item) => item !== id) : [...selectedObjectIds.value, id];
  void nextTick(syncTableSelections);
}

/** @description 进入选择模式或导出当前选中的对象。 */
function handleBatchExport() {
  if (!isBatchExportMode.value) {
    isBatchExportMode.value = true;
    return;
  }
  if (!selectedObjectIds.value.length) return;
  emit("batch-export", [...selectedObjectIds.value]);
  selectedObjectIds.value = [];
  isBatchExportMode.value = false;
}

/** @description 退出批量导出选择模式并清空当前选中对象。 */
function exitBatchExportMode() {
  selectedObjectIds.value = [];
  isBatchExportMode.value = false;
  void nextTick(syncTableSelections);
}

/** @description 判断分类内对象是否全部被选中。 @param items 分类对象。 */
function isSectionSelected(items: OntologyObjectItem[]): boolean {
  return items.length > 0 && items.every((item) => selectedObjectIds.value.includes(item.id));
}

/** @description 切换分类内对象的全选状态。 @param items 分类对象。 */
function toggleSectionSelection(items: OntologyObjectItem[]) {
  const ids = items.map((item) => item.id);
  if (isSectionSelected(items)) {
    selectedObjectIds.value = selectedObjectIds.value.filter((id) => !ids.includes(id));
  } else {
    selectedObjectIds.value = Array.from(new Set([...selectedObjectIds.value, ...ids]));
  }
  void nextTick(syncTableSelections);
}

/** @description 保存分类对应的表格实例，用于同步外部选择状态。 @param categoryId 分类标识。 @param instance 表格实例。 */
function setTableRef(categoryId: string, instance: TableInstance | null) {
  if (instance) tableRefs.set(categoryId, instance);
  else tableRefs.delete(categoryId);
}

/** @description 将统一选中状态同步到当前已渲染的所有表格。 */
function syncTableSelections() {
  const selectedIds = new Set(selectedObjectIds.value);
  for (const section of props.sections) {
    const table = tableRefs.get(section.categoryId);
    if (!table) continue;
    table.clearSelection();
    for (const item of section.items) {
      if (selectedIds.has(item.id)) table.toggleRowSelection(item, true);
    }
  }
}

/** @description 同步表格复选框选择的对象。 @param rows 当前选中的表格行。 */
function updateTableSelection(sectionItems: OntologyObjectItem[], rows: unknown[]) {
  const sectionIds = new Set(sectionItems.map((item) => item.id));
  const selectedInSection = rows.map((row) => objectRow(row).id).filter(Boolean);
  selectedObjectIds.value = [...selectedObjectIds.value.filter((id) => !sectionIds.has(id)), ...selectedInSection];
}

/**
 * @description 为表格行追加定位高亮类。
 * @param row 当前行数据。
 * @returns 需要高亮的行返回 is-located，否则返回空字符串。
 */
function objectRowClassName({ row }: { row: unknown }): string {
  const item = row as { id?: unknown };
  return typeof item?.id === "string" && item.id === activeObjectId.value ? "is-located" : "";
}

/**
 * @description 浏览态点击对象卡片进入详情，并忽略卡片内按钮点击。
 * @param item 当前对象。
 * @param event 卡片点击事件。
 */
function openBrowseObjectDetail(item: OntologyObjectItem, event: MouseEvent): void {
  if (!props.browseOnly) return;
  const target = event.target;
  if (target instanceof Element && target.closest("button, a, .el-button")) return;
  emit("action", "view", item);
}

/**
 * @description 浏览态通过键盘在对象卡片上进入详情。
 * @param item 当前对象。
 */
function openBrowseObjectFromKeyboard(item: OntologyObjectItem): void {
  if (!props.browseOnly) return;
  emit("action", "view", item);
}

/**
 * @description 浏览态点击对象表格行进入详情。
 * @param row 表格行数据。
 */
function openBrowseObjectFromRow(row: unknown): void {
  if (!props.browseOnly) return;
  emit("action", "view", objectRow(row));
}

function categoryAnchorId(categoryId: string) {
  return `ontology-category-${categoryId}`;
}

/**
 * @description 仅接受卡片或列表视图值，并通知父组件切换对象展示方式。
 * @param value 视图切换控件提交的未知值。
 */
function setObjectListViewMode(value: unknown) {
  if (value === "card" || value === "table") emit("update:viewMode", value);
}

async function locateCategory(target: OntologyObjectLocationTarget | null) {
  if (!target) return;
  await nextTick();
  const section = Array.from(scrollContainer.value?.querySelectorAll<HTMLElement>("[id^='ontology-category-']") ?? []).find(
    (element) => element.id === categoryAnchorId(target.categoryId),
  );
  if (!section) return;
  section.scrollIntoView({ behavior: "smooth", block: "start", inline: "nearest" });
  activeCategoryId.value = target.categoryId;
  if (target.objectId) await locateObjectElement(section, target.objectId);
  if (highlightTimer) window.clearTimeout(highlightTimer);
  highlightTimer = window.setTimeout(() => {
    activeCategoryId.value = "";
    activeObjectId.value = "";
  }, 1600);
}

/**
 * @description 在分区元素内滚动到目标对象（卡片或表格行）并标记高亮。
 * @param section 对象所属分区根元素。
 * @param objectId 对象唯一标识。
 */
async function locateObjectElement(section: HTMLElement, objectId: string) {
  activeObjectId.value = objectId;
  await nextTick();
  const objectElement = section.querySelector<HTMLElement>(`[data-object-id="${objectId}"]`) ?? section.querySelector<HTMLElement>("tr.is-located");
  objectElement?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
}

watch(
  () => props.locationTarget?.requestId,
  () => void locateCategory(props.locationTarget),
);
watch([() => props.viewMode, () => isBatchExportMode.value], () => void nextTick(syncTableSelections));
watch(
  () => props.sections,
  (sections) => {
    const validIds = new Set(sections.flatMap((section) => section.items.map((item) => item.id)));
    selectedObjectIds.value = selectedObjectIds.value.filter((id) => validIds.has(id));
  },
  { deep: true },
);
onBeforeUnmount(() => {
  if (highlightTimer) window.clearTimeout(highlightTimer);
});
</script>

<style scoped lang="scss">
.ontology-object-list {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  gap: 10px;
}
.ontology-object-list__toolbar {
  display: flex;
  min-height: 34px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  background: var(--aircas-color-panel-background);
}
.ontology-object-list__toolbar h1 {
  margin: 0;
  color: var(--aircas-color-text-primary);
  font-size: 16px;
  font-weight: 600;
}
.ontology-object-list__toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ontology-object-list__view-switch {
  display: inline-flex;
  gap: 4px;
}
.ontology-object-list__view-switch :deep(.el-radio-button__inner),
.ontology-object-list__view-switch :deep(.el-radio-button:first-child .el-radio-button__inner),
.ontology-object-list__view-switch :deep(.el-radio-button:last-child .el-radio-button__inner) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
}
.ontology-object-list__view-icon {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
}
.ontology-object-list__visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
.ontology-object-list__empty {
  flex: 1;
  min-height: 0;
}
.ontology-object-list__content {
  display: flex;
  min-height: 0;
  padding-right: 3px;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  overflow-x: hidden;
  overflow-y: auto;
  scroll-behavior: smooth;
}
.ontology-object-section {
  min-width: 0;
  flex: 0 0 auto;
  overflow: hidden;
  border: 1px solid var(--aircas-color-border-light);
  border-radius: 8px;
  background: linear-gradient(180deg, var(--aircas-color-section-background), var(--aircas-color-panel-background-deep));
  box-shadow: inset 0 0 24px var(--aircas-color-effect-page-glow);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

:root:not(.dark) .ontology-object-section {
  background: linear-gradient(180deg, var(--aircas-color-card-background), var(--aircas-color-panel-background-deep));
}
.ontology-object-section.is-active {
  border-color: var(--aircas-color-primary);
  box-shadow:
    0 0 0 1px var(--aircas-color-primary),
    0 0 18px var(--aircas-color-effect-primary-shadow);
}
.ontology-object-section__header {
  display: flex;
  height: 36px;
  padding: 0 12px;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid var(--aircas-color-border-light);
  background: linear-gradient(90deg, var(--aircas-color-section-header), var(--aircas-color-panel-background-deep));
}
.ontology-object-section__header i {
  width: 3px;
  height: 16px;
  border-radius: 2px;
  background: linear-gradient(180deg, var(--aircas-color-primary), var(--aircas-color-category-purple));
  box-shadow: 0 0 8px var(--aircas-color-effect-primary-shadow);
}
.ontology-object-section__header h2 {
  margin: 0;
  color: var(--aircas-color-text-primary);
  font-size: 15px;
  font-weight: 600;
}
.ontology-object-section__header span {
  margin-left: auto;
  padding: 1px 8px;
  border: 1px solid var(--aircas-color-effect-primary-border);
  border-radius: 999px;
  background: var(--aircas-color-effect-primary-soft);
  color: var(--aircas-color-primary);
  font-size: 12px;
}
.ontology-object-section__cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 8px;
  padding: 8px;
}
.ontology-object-card.is-clickable {
  cursor: pointer;
}
.ontology-object-card {
  position: relative;
  display: grid;
  min-width: 0;
  grid-template-columns: 96px minmax(0, 1fr);
  overflow: hidden;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  background: var(--aircas-color-card-background);
  box-shadow: inset 0 0 20px var(--aircas-color-effect-page-glow);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;
}

.ontology-object-card__select {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 3;
  margin: 0;
  line-height: 1;
}

.ontology-object-card__select :deep(.el-checkbox__inner) {
  border-color: var(--aircas-color-primary);
  background-color: var(--aircas-color-card-background);
}

.ontology-object-card::before {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 1;
  height: 2px;
  content: "";
  background: linear-gradient(90deg, var(--aircas-color-primary), var(--aircas-color-category-blue), var(--aircas-color-category-purple));
  opacity: 0.75;
}

.ontology-object-card:hover {
  border-color: var(--aircas-color-primary);
  box-shadow:
    0 0 18px var(--aircas-color-effect-primary-shadow),
    inset 0 0 20px var(--aircas-color-effect-page-glow);
}

/* 树节点定位高亮：卡片，最细白边 + 白色光晕投影 */
.ontology-object-card.is-located,
.ontology-object-card.is-located:hover {
  border-color: var(--aircas-color-white);
  box-shadow:
    0 0 14px color-mix(in srgb, var(--aircas-color-white) 40%, transparent),
    0 0 30px color-mix(in srgb, var(--aircas-color-white) 22%, transparent),
    0 8px 20px color-mix(in srgb, var(--aircas-color-black) 50%, transparent);
}

/* 亮色主题下白色描边需要深色晕圈衬托 */
:root:not(.dark) .ontology-object-card.is-located,
:root:not(.dark) .ontology-object-card.is-located:hover {
  box-shadow:
    0 0 0 2px color-mix(in srgb, var(--aircas-color-black) 22%, transparent),
    0 0 12px color-mix(in srgb, var(--aircas-color-white) 60%, transparent),
    0 6px 16px color-mix(in srgb, var(--aircas-color-black) 20%, transparent);
}

.ontology-object-card__visual {
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  color: var(--aircas-color-primary);
  background: radial-gradient(circle at 50% 40%, var(--aircas-color-effect-primary-soft), transparent 58%), var(--aircas-color-section-header);
}

.ontology-object-card__visual::after {
  position: absolute;
  inset: 18% 12%;
  border-radius: 50%;
  content: "";
  background: radial-gradient(circle, var(--aircas-color-effect-blue-soft), transparent 70%);
  pointer-events: none;
}

.ontology-object-card__visual img,
.ontology-object-card__visual .el-icon {
  position: relative;
  z-index: 1;
}

.ontology-object-card__visual img {
  width: 90%;
  height: 90%;
  object-fit: contain;
  filter: drop-shadow(0 0 10px var(--aircas-color-effect-primary-shadow));
}

.ontology-object-card__visual .el-icon {
  font-size: 52px;
}
.ontology-object-card__body {
  display: flex;
  min-width: 0;
  padding: 10px;
  flex-direction: column;
  gap: 6px;
}
.ontology-object-card__title {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 8px;
}
.ontology-object-card__title strong,
.ontology-object-card__title small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ontology-object-card__title strong {
  color: var(--aircas-color-text-primary);
  font-size: 14px;
}
.ontology-object-card__title small {
  color: var(--aircas-color-text-secondary);
}
.ontology-object-card__parent {
  align-self: flex-start;
  max-width: 100%;
  padding: 0;
  overflow: hidden;
  border: 0;
  background: transparent;
  color: var(--aircas-color-primary);
  font: inherit;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}
.ontology-object-card__parent:focus-visible {
  outline: 2px solid var(--aircas-color-primary);
  outline-offset: 2px;
}
.ontology-object-card__body > p {
  margin: 0;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}
.ontology-object-card dl {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0;
  text-align: center;
}
.ontology-object-card dt {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}

.ontology-object-card dl > div:nth-child(1) .el-icon {
  color: var(--aircas-color-category-blue);
}

.ontology-object-card dl > div:nth-child(2) .el-icon {
  color: var(--aircas-color-category-purple);
}

.ontology-object-card dl > div:nth-child(3) .el-icon {
  color: var(--aircas-color-primary);
}

.ontology-object-card dl > div:nth-child(4) .el-icon {
  color: var(--aircas-color-success);
}
.ontology-object-card dd {
  margin: 4px 0 0;
  color: var(--aircas-color-text-primary);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.ontology-object-card__actions {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  margin-top: 4px;
}
.ontology-object-card__actions .el-button {
  min-width: 0;
  margin: 0;
  padding: 0 5px;
  overflow: hidden;
  font-size: 11px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ontology-object-card__actions .ontology-object-action.el-button {
  height: 28px;
  padding: 0 5px;
}

.ontology-object-action__icon {
  width: 12px;
  height: 12px;
  margin-right: 3px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ontology-object-action__icon--filled {
  fill: currentColor;
  stroke: none;
}

.ontology-object-section__table {
  padding: 8px;
}
.ontology-object-section__table.is-clickable :deep(.el-table__body tr) {
  cursor: pointer;
}
.ontology-object-section__table .el-button {
  white-space: nowrap;
}
/* 树节点定位高亮：表格行，细白边 + 柔和投影 */
.ontology-object-section__table :deep(tr.is-located td.el-table__cell) {
  background-color: color-mix(in srgb, var(--aircas-color-white) 14%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--aircas-color-white) 35%, transparent);
}

/* 亮色主题下白色底色不可见，改用中性底色与描边 */
:root:not(.dark) .ontology-object-section__table :deep(tr.is-located td.el-table__cell) {
  background-color: color-mix(in srgb, var(--aircas-color-black) 6%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--aircas-color-black) 30%, transparent);
}
.ontology-object-table__api {
  display: block;
  margin-top: 3px;
  color: var(--aircas-color-text-secondary);
}

@media (max-width: 700px) {
  .ontology-object-list__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }
  .ontology-object-list__toolbar-actions {
    width: 100%;
    justify-content: space-between;
  }
  .ontology-object-section__cards {
    grid-template-columns: 1fr;
  }
  .ontology-object-card {
    grid-template-columns: 72px minmax(0, 1fr);
  }
}
</style>
