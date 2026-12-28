<template>
  <div v-for="leafRow in leafRows" :key="leafRow.rowKey" class="behavior-test-dialog__leaf-body">
    <p class="behavior-test-dialog__leaf-meta">
      <span>{{ controller.formatApplicationInputSourceTypeLabel(leafRow.sourceType) }}</span>
      <span v-if="leafRow.propertyDisplayName">{{ leafRow.propertyDisplayName }}</span>
    </p>
    <el-form-item
      v-if="controller.normalizeApplicationSourceType(leafRow.sourceType) === 'EXTERNAL' && typeof bindingScope === 'string' && bindingScope"
      class="behavior-test-dialog__external-form-item"
    >
      <el-input
        :model-value="controller.readApplicationTestGroupExternalValue(bindingScope, controller.resolveApplicationRequestParamKey(leafRow))"
        :placeholder="`请输入 ${leafRow.paramName}`"
        clearable
        @update:model-value="
          (value) =>
            controller.updateApplicationTestGroupExternalValue(bindingScope, controller.resolveApplicationRequestParamKey(leafRow), String(value ?? ''))
        "
      />
    </el-form-item>
    <p v-else-if="controller.normalizeApplicationSourceType(leafRow.sourceType) === 'EXTERNAL'" class="behavior-test-dialog__state" role="status">
      外部输入见下方
    </p>
    <span v-else-if="controller.normalizeApplicationSourceType(leafRow.sourceType) === 'FIXED'">{{ leafRow.sourceConfig || "—" }}</span>
    <template v-else-if="controller.normalizeApplicationSourceType(leafRow.sourceType) === 'PROPERTY'">
      <template v-if="controller.isApplicationSharedPropertyFormLeader(leafRow)">
        <p v-if="controller.formatApplicationSharedPropertyFormHint(leafRow)" class="behavior-test-dialog__shared-property-hint" role="status">
          {{ controller.formatApplicationSharedPropertyFormHint(leafRow) }}
        </p>
        <p v-if="objectMode" class="behavior-test-dialog__state" role="status">对象模式自动遍历实例，无需选择绑定。</p>
        <template v-else>
          <div class="behavior-test-dialog__param-value-stack">
            <div
              v-if="controller.findApplicationOntologyPicker(controller.resolveApplicationRequestParamKey(leafRow), 'input')"
              class="behavior-test-dialog__param-draft-group"
            >
              <el-select
                class="behavior-test-dialog__entity-select"
                :model-value="
                  controller.shouldAllowApplicationInputMultiBinding(leafRow)
                    ? controller.findApplicationOntologyPicker(controller.resolveApplicationRequestParamKey(leafRow), 'input')?.selectedRowKeys[0] || ''
                    : controller.readApplicationInputSingleBindingEntityRowKey(controller.resolveApplicationRequestParamKey(leafRow), bindingScope) ||
                      controller.findApplicationOntologyPicker(controller.resolveApplicationRequestParamKey(leafRow), 'input')?.selectedRowKeys[0] ||
                      ''
                "
                filterable
                remote
                :remote-method="
                  (query: string) =>
                    controller.searchApplicationOntologyEntities(controller.resolveApplicationRequestParamKey(leafRow), String(query ?? ''), 'input')
                "
                clearable
                :loading="controller.findApplicationOntologyPicker(controller.resolveApplicationRequestParamKey(leafRow), 'input')?.loading"
                :placeholder="`请选择 ${leafRow.propertyDisplayName || leafRow.paramName || '实例'}`"
                @update:model-value="
                  (value) =>
                    controller.updateApplicationOntologyEntitySelection(
                      controller.resolveApplicationRequestParamKey(leafRow),
                      value ? [String(value)] : [],
                      'input',
                      bindingScope,
                      bindingInputTab === 'list-read-rule' ? { allowMissingDataRow: true } : undefined,
                    )
                "
              >
                <el-option
                  v-for="option in controller.listApplicationOntologySelectOptions(
                    controller.findApplicationOntologyPicker(controller.resolveApplicationRequestParamKey(leafRow), 'input'),
                  )"
                  :key="option.rowKey"
                  :label="controller.formatApplicationEntityOptionLabel(option)"
                  :value="option.rowKey"
                />
                <template #footer>
                  <div
                    v-if="(controller.findApplicationOntologyPicker(controller.resolveApplicationRequestParamKey(leafRow), 'input')?.total ?? 0) > 0"
                    class="behavior-test-dialog__select-footer"
                    @mousedown.prevent
                  >
                    <el-pagination
                      small
                      layout="total, prev, pager, next"
                      :total="controller.findApplicationOntologyPicker(controller.resolveApplicationRequestParamKey(leafRow), 'input')?.total ?? 0"
                      :current-page="controller.findApplicationOntologyPicker(controller.resolveApplicationRequestParamKey(leafRow), 'input')?.page ?? 1"
                      :page-size="controller.findApplicationOntologyPicker(controller.resolveApplicationRequestParamKey(leafRow), 'input')?.pageSize ?? 10"
                      @current-change="
                        (page) => controller.changeApplicationOntologyEntityPage(controller.resolveApplicationRequestParamKey(leafRow), page, 'input')
                      "
                    />
                  </div>
                  <p
                    v-else-if="controller.findApplicationOntologyPicker(controller.resolveApplicationRequestParamKey(leafRow), 'input')?.error"
                    class="behavior-test-dialog__select-footer-error"
                    role="alert"
                  >
                    {{ controller.findApplicationOntologyPicker(controller.resolveApplicationRequestParamKey(leafRow), "input")?.error }}
                  </p>
                </template>
              </el-select>
              <el-tabs
                v-if="controller.needsApplicationDataRowSelection(leafRow)"
                v-model="bindingInputTab"
                class="behavior-test-dialog__binding-tabs"
                @tab-change="(name) => handleApplicationBindingInputTabChange(leafRow, name)"
              >
                <el-tab-pane label="手动选择实例与行" name="manual" />
                <el-tab-pane label="按子表读取规则" name="list-read-rule" />
              </el-tabs>
              <template
                v-if="
                  (!controller.needsApplicationDataRowSelection(leafRow) || bindingInputTab === 'manual') &&
                  controller.findApplicationStorageGroupPickerForRow(leafRow)
                "
              >
                <div
                  v-for="slot in controller.findApplicationStorageGroupPickerForRow(leafRow)?.entitySlots || []"
                  :key="slot.entityRowKey"
                  class="behavior-test-dialog__entity-data-slot"
                >
                  <span class="behavior-test-dialog__entity-data-slot-label">{{ slot.entityDisplayName }}</span>
                  <el-select
                    class="behavior-test-dialog__entity-select behavior-test-dialog__entity-select--multi"
                    :model-value="slot.selectedRowKeys?.length ? slot.selectedRowKeys : slot.selectedRowKey ? [slot.selectedRowKey] : []"
                    multiple
                    filterable
                    clearable
                    :loading="slot.loading"
                    :placeholder="`请选择 ${controller.findApplicationStorageGroupPickerForRow(leafRow)?.storageGroup || '分组'} 数据行`"
                    @update:model-value="
                      (value) =>
                        controller.updateApplicationStorageGroupRowSelection(
                          controller.findApplicationStorageGroupPickerForRow(leafRow)?.pickerKey || '',
                          slot.entityRowKey,
                          Array.isArray(value) ? value.map((item) => String(item ?? '')) : [],
                          bindingScope,
                        )
                    "
                  >
                    <el-option
                      v-for="option in controller.listApplicationStorageGroupSlotOptions(slot)"
                      :key="option.rowKey"
                      :label="controller.formatApplicationStorageGroupOptionLabel(option, leafRow)"
                      :value="option.rowKey"
                    />
                    <template #footer>
                      <div v-if="slot.total > 0" class="behavior-test-dialog__select-footer" @mousedown.prevent>
                        <el-pagination
                          small
                          layout="total, prev, pager, next"
                          :total="slot.total"
                          :current-page="slot.page"
                          :page-size="slot.pageSize"
                          @current-change="
                            (page) =>
                              controller.changeApplicationStorageGroupRowPage(
                                controller.findApplicationStorageGroupPickerForRow(leafRow)?.pickerKey || '',
                                slot.entityRowKey,
                                page,
                              )
                          "
                        />
                      </div>
                      <p v-else-if="slot.error" class="behavior-test-dialog__select-footer-error" role="alert">{{ slot.error }}</p>
                    </template>
                  </el-select>
                </div>
                <el-select
                  v-if="!(controller.findApplicationStorageGroupPickerForRow(leafRow)?.entitySlots || []).length"
                  class="behavior-test-dialog__entity-select"
                  model-value=""
                  disabled
                  placeholder="请先选择上一级表单"
                />
              </template>
              <div
                v-if="controller.shouldAllowApplicationInputMultiBinding(leafRow) && !controller.needsApplicationDataRowSelection(leafRow)"
                class="behavior-test-dialog__param-draft-actions"
              >
                <el-button
                  type="primary"
                  plain
                  @click="
                    controller.addApplicationInputBindingRecords(
                      controller.resolveApplicationRequestParamKey(leafRow),
                      bindingScope,
                      bindingInputTab === 'list-read-rule' ? { allowMissingDataRow: true } : undefined,
                    )
                  "
                  >添加</el-button
                >
                <el-tag
                  v-for="record in controller.listApplicationInputBindingRecords(controller.resolveApplicationRequestParamKey(leafRow), bindingScope)"
                  :key="record.recordKey"
                  class="behavior-test-dialog__binding-record-tag"
                  closable
                  :disable-transitions="true"
                  :title="`取消选择 ${controller.formatApplicationInputBindingRecordLabel(record)}`"
                  :aria-label="`取消选择 ${controller.formatApplicationInputBindingRecordLabel(record)}`"
                  @close="controller.removeApplicationInputBindingRecord(controller.resolveApplicationRequestParamKey(leafRow), record.recordKey, bindingScope)"
                >
                  {{ controller.formatApplicationInputBindingRecordLabel(record) }}
                </el-tag>
              </div>
            </div>
            <span v-else class="behavior-test-dialog__state">缺少对象标识，无法选择实例</span>
          </div>
        </template>

        <div
          v-if="controller.needsApplicationDataRowSelection(leafRow) && (objectMode || bindingInputTab === 'list-read-rule')"
          class="behavior-test-dialog__list-read-rule"
        >
          <p class="behavior-test-dialog__list-read-rule-title">子表读取规则</p>
          <div class="behavior-test-dialog__list-read-rule-fields">
            <el-select
              class="behavior-test-dialog__entity-select"
              :model-value="controller.findApplicationListReadRuleDraft(controller.resolveApplicationRequestParamKey(leafRow)).rowCount"
              placeholder="读取行数"
              filterable
              allow-create
              default-first-option
              clearable
              @update:model-value="
                (value) =>
                  controller.updateApplicationListReadRuleDraft(controller.resolveApplicationRequestParamKey(leafRow), { rowCount: String(value ?? '') })
              "
              @focus="() => void controller.ensureApplicationListReadRulePropertyOptions(leafRow)"
            >
              <el-option label="全选" value="-1" />
            </el-select>
            <el-select
              class="behavior-test-dialog__entity-select"
              :model-value="controller.findApplicationListReadRuleDraft(controller.resolveApplicationRequestParamKey(leafRow)).orderByProperty"
              filterable
              clearable
              placeholder="排序属性"
              @visible-change="(open) => open && void controller.ensureApplicationListReadRulePropertyOptions(leafRow)"
              @update:model-value="
                (value) =>
                  controller.updateApplicationListReadRuleDraft(controller.resolveApplicationRequestParamKey(leafRow), {
                    orderByProperty: String(value ?? ''),
                  })
              "
            >
              <el-option
                v-for="option in controller.listApplicationListReadRulePropertyOptions(leafRow)"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </el-select>
            <el-select
              class="behavior-test-dialog__entity-select"
              :model-value="controller.findApplicationListReadRuleDraft(controller.resolveApplicationRequestParamKey(leafRow)).sort"
              placeholder="排序方向"
              @update:model-value="
                (value) =>
                  controller.updateApplicationListReadRuleDraft(controller.resolveApplicationRequestParamKey(leafRow), {
                    sort: value === 'DESC' ? 'DESC' : 'ASC',
                  })
              "
            >
              <el-option label="ASC" value="ASC" />
              <el-option label="DESC" value="DESC" />
            </el-select>
          </div>
        </div>
      </template>
      <p v-else class="behavior-test-dialog__shared-property-follower" role="status">
        {{ controller.formatApplicationSharedPropertyFollowerHint(leafRow) || "与同对象属性共用实例与子表读取规则" }}
      </p>
    </template>
    <span v-else>—</span>
  </div>
  <span v-if="leafRows.length === 0" class="behavior-test-dialog__state">—</span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { useBehaviorParameters } from "@/composables/behavior/useBehaviorParameters";
import type { SpaceBehaviorActionInfoViewParamRow } from "@/types";

/** GROUP 组键或 CARTESIAN 轴候选作用域。 */
type ApplicationInputBindingScope = string | { groupKey?: string; axisParamName?: string; candidateKey?: string };

/** 手动绑定与子表读取规则 Tab。 */
type ApplicationBindingInputTab = "manual" | "list-read-rule";

const props = defineProps<{
  controller: ReturnType<typeof useBehaviorParameters>;
  leafRow: SpaceBehaviorActionInfoViewParamRow | null;
  bindingScope: ApplicationInputBindingScope;
  /** OBJECT 模式：不展示实例/数据行绑定。 */
  objectMode?: boolean;
}>();

/** 叶子行包装为 0/1 元素数组。 */
const leafRows = computed(() => (props.leafRow ? [props.leafRow] : []));

/** 首叶同时具备手动绑定与子表规则时的当前 Tab。 */
const bindingInputTab = ref<ApplicationBindingInputTab>("manual");

/**
 * @description 切换手动绑定 / 子表读取规则 Tab；进入规则页时收敛为仅实体绑定。
 * @param leafRow 当前入参行。
 * @param name Tab 名称。
 */
function handleApplicationBindingInputTabChange(leafRow: SpaceBehaviorActionInfoViewParamRow, name: string | number): void {
  const nextTab: ApplicationBindingInputTab = name === "list-read-rule" ? "list-read-rule" : "manual";
  bindingInputTab.value = nextTab;
  if (nextTab !== "list-read-rule") return;
  props.controller.prepareApplicationListReadRuleEntityBinding(props.controller.resolveApplicationRequestParamKey(leafRow), props.bindingScope);
  void props.controller.ensureApplicationListReadRulePropertyOptions(leafRow);
}

watch(
  () => props.leafRow,
  (row) => {
    if (!row) return;
    if (!props.controller.isApplicationSharedPropertyFormLeader(row)) return;
    if (!props.controller.needsApplicationDataRowSelection(row)) {
      bindingInputTab.value = "manual";
      return;
    }
    if (bindingInputTab.value === "list-read-rule") {
      props.controller.prepareApplicationListReadRuleEntityBinding(props.controller.resolveApplicationRequestParamKey(row), props.bindingScope);
      void props.controller.ensureApplicationListReadRulePropertyOptions(row);
    }
  },
  { immediate: true },
);
</script>

<style scoped lang="scss">
.behavior-test-dialog__state {
  margin: 0;
  color: var(--aircas-color-text-secondary);
  font-size: 13px;
  line-height: 1.6;
}
.behavior-test-dialog__leaf-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}
.behavior-test-dialog__external-form-item {
  margin-bottom: 0;
  width: 100%;
}
.behavior-test-dialog__leaf-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
  line-height: 1.4;
}
.behavior-test-dialog__shared-property-hint,
.behavior-test-dialog__shared-property-follower {
  margin: 0;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
  line-height: 1.4;
}
.behavior-test-dialog__binding-tabs {
  width: 100%;
  margin-bottom: 4px;
  :deep(.el-tabs__header) {
    margin-bottom: 8px;
  }
  :deep(.el-tabs__content) {
    display: none;
  }
}
.behavior-test-dialog__param-value-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}
.behavior-test-dialog__param-draft-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  padding: 8px;
  border: 1px solid var(--aircas-color-border-light);
  border-radius: 4px;
  box-sizing: border-box;
}
.behavior-test-dialog__param-draft-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
}
.behavior-test-dialog__binding-record-tag {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}
.behavior-test-dialog__entity-data-slot {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
}
.behavior-test-dialog__entity-data-slot-label {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
  line-height: 1.4;
}
.behavior-test-dialog__entity-select {
  width: 100%;
}
.behavior-test-dialog__entity-select--multi {
  :deep(.el-select__selection) {
    flex-wrap: wrap;
  }
  :deep(.el-tag) {
    max-width: 100%;
  }
  :deep(.el-select__tags-text) {
    display: inline;
    overflow: visible;
    text-overflow: unset;
    white-space: normal;
  }
}
.behavior-test-dialog__select-footer {
  display: flex;
  justify-content: center;
  padding: 4px 8px 8px;
}
.behavior-test-dialog__select-footer-error {
  margin: 0;
  padding: 4px 8px 8px;
  color: var(--aircas-color-danger);
  font-size: 12px;
  line-height: 1.5;
}
.behavior-test-dialog__list-read-rule {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  padding: 8px;
  border: 1px dashed var(--aircas-color-border);
  border-radius: 4px;
  box-sizing: border-box;
}
.behavior-test-dialog__list-read-rule-title {
  margin: 0;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
  line-height: 1.4;
}
.behavior-test-dialog__list-read-rule-fields {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}
</style>
