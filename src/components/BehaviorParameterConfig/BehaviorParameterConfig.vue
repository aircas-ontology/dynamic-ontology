<template>
  <div class="behavior-parameter-config" :inert="readonly" :aria-disabled="readonly">
    <el-alert v-if="configurationError" :title="configurationError" type="warning" show-icon />
    <el-button v-if="hasParameterError" @click="retryParameterConfig">重新加载参数</el-button>
    <template v-if="isApplicationTest">
      <section class="behavior-test-dialog__section">
        <h4 class="behavior-test-dialog__section-title">入参模式</h4>
        <el-radio-group
          class="behavior-test-dialog__input-mode"
          :model-value="applicationInputMode"
          @update:model-value="(value) => updateApplicationInputMode(String(value) as 'GROUP' | 'OBJECT' | 'CARTESIAN')"
        >
          <el-radio-button label="GROUP" value="GROUP">分组</el-radio-button>
          <el-radio-button label="OBJECT" value="OBJECT">对象</el-radio-button>
        </el-radio-group>
      </section>

      <section class="behavior-test-dialog__section">
        <div class="behavior-test-dialog__group-toolbar">
          <h4 class="behavior-test-dialog__section-title">行为入参</h4>
          <el-button v-if="applicationInputMode === 'GROUP'" type="primary" plain @click="addApplicationTestGroup">添加一组</el-button>
        </div>
        <p v-if="detailLoading" class="behavior-test-dialog__state" role="status">正在加载行为参数…</p>
        <p v-else-if="detailError" class="behavior-test-dialog__state" role="alert">{{ detailError }}</p>
        <template v-else-if="applicationInputMode === 'GROUP'">
          <div v-for="(group, groupIndex) in applicationTestGroups" :key="group.groupKey" class="behavior-test-dialog__group-card">
            <div class="behavior-test-dialog__group-card-header">
              <h5 class="behavior-test-dialog__group-card-title">第 {{ groupIndex + 1 }} 组</h5>
              <el-button link type="danger" :disabled="applicationTestGroups.length <= 1" @click="removeApplicationTestGroup(group.groupKey)">删除</el-button>
            </div>
            <BehaviorApplicationParamTree
              v-if="applicationInputParamTree.length"
              :nodes="applicationInputParamTree"
              :ariaLabel="`第 ${groupIndex + 1} 组行为入参列表`"
              :flatten-list-groups="true"
            >
              <template #leaf="{ node, ownerParamId }">
                <BehaviorApplicationInputLeaf
                  :controller="props.controller"
                  :leaf-row="findApplicationParamLeafRow(applicationInputRows, ownerParamId, node.paramName)"
                  :binding-scope="group.groupKey"
                />
              </template>
            </BehaviorApplicationParamTree>
            <p v-else class="behavior-test-dialog__state" role="status">暂无输入参数</p>

            <template v-if="applicationHasLinkMapping">
              <p v-if="relationContextLoading" class="behavior-test-dialog__state" role="status">正在加载关系信息…</p>
              <p v-else-if="relationContextError" class="behavior-test-dialog__state" role="alert">{{ relationContextError }}</p>
              <div v-else class="behavior-test-dialog__group-relation">
                <p class="behavior-test-dialog__state" role="status">{{ formatApplicationLinkEchoLabel() }}</p>
                <div class="behavior-test-dialog__param-value-stack">
                  <el-select
                    class="behavior-test-dialog__entity-select"
                    :model-value="group.selectedFromRowKey"
                    filterable
                    remote
                    :remote-method="searchFromEntities"
                    clearable
                    :loading="fromEntityLoading"
                    :placeholder="`请选择 ${ontologyNameFrom || 'From'} 实例`"
                    @update:model-value="(value) => updateApplicationTestGroupFromSelection(group.groupKey, String(value ?? ''))"
                  >
                    <el-option
                      v-for="option in fromEntityRows"
                      :key="option.rowKey"
                      :label="formatApplicationEntityOptionLabel(option)"
                      :value="option.rowKey"
                    />
                    <template #footer>
                      <div v-if="fromEntityTotal > 0" class="behavior-test-dialog__select-footer" @mousedown.prevent>
                        <el-pagination
                          small
                          layout="total, prev, pager, next"
                          :total="fromEntityTotal"
                          :current-page="fromEntityPage"
                          :page-size="fromEntityPageSize"
                          @current-change="changeFromEntityPage"
                        />
                      </div>
                      <p v-else-if="fromEntityError" class="behavior-test-dialog__select-footer-error" role="alert">{{ fromEntityError }}</p>
                    </template>
                  </el-select>
                  <el-select
                    class="behavior-test-dialog__entity-select"
                    :model-value="group.selectedToRowKey"
                    filterable
                    remote
                    :remote-method="searchToEntities"
                    clearable
                    :loading="toEntityLoading"
                    :placeholder="`请选择 ${ontologyNameTo || 'To'} 实例`"
                    @update:model-value="(value) => updateApplicationTestGroupToSelection(group.groupKey, String(value ?? ''))"
                  >
                    <el-option v-for="option in toEntityRows" :key="option.rowKey" :label="formatApplicationEntityOptionLabel(option)" :value="option.rowKey" />
                    <template #footer>
                      <div v-if="toEntityTotal > 0" class="behavior-test-dialog__select-footer" @mousedown.prevent>
                        <el-pagination
                          small
                          layout="total, prev, pager, next"
                          :total="toEntityTotal"
                          :current-page="toEntityPage"
                          :page-size="toEntityPageSize"
                          @current-change="changeToEntityPage"
                        />
                      </div>
                      <p v-else-if="toEntityError" class="behavior-test-dialog__select-footer-error" role="alert">{{ toEntityError }}</p>
                    </template>
                  </el-select>
                </div>
              </div>
            </template>
          </div>
        </template>
        <template v-else-if="applicationInputMode === 'OBJECT'">
          <BehaviorApplicationParamTree
            v-if="applicationInputParamTree.length"
            :nodes="applicationInputParamTree"
            ariaLabel="OBJECT 行为入参列表"
            :flatten-list-groups="true"
          >
            <template #leaf="{ node, ownerParamId }">
              <BehaviorApplicationInputLeaf
                :controller="props.controller"
                :leaf-row="findApplicationParamLeafRow(applicationInputRows, ownerParamId, node.paramName)"
                :binding-scope="''"
                object-mode
              />
            </template>
          </BehaviorApplicationParamTree>
          <p v-else class="behavior-test-dialog__state" role="status">暂无输入参数</p>

          <template v-if="applicationHasLinkMapping">
            <p v-if="relationContextLoading" class="behavior-test-dialog__state" role="status">正在加载关系信息…</p>
            <p v-else-if="relationContextError" class="behavior-test-dialog__state" role="alert">{{ relationContextError }}</p>
            <div v-else class="behavior-test-dialog__group-relation">
              <p class="behavior-test-dialog__state" role="status">{{ formatApplicationLinkEchoLabel("（可多选）") }}</p>
              <div class="behavior-test-dialog__param-value-stack">
                <el-select
                  class="behavior-test-dialog__entity-select"
                  :model-value="selectedFromEntityRowKeys"
                  multiple
                  filterable
                  remote
                  :remote-method="searchFromEntities"
                  clearable
                  :loading="fromEntityLoading"
                  :placeholder="`请选择 ${ontologyNameFrom || 'From'} 实例`"
                  @update:model-value="(value) => updateApplicationCartesianFromSelection(normalizeSelectRowKeys(value))"
                >
                  <el-option v-for="option in fromEntityRows" :key="option.rowKey" :label="formatApplicationEntityOptionLabel(option)" :value="option.rowKey" />
                  <template #footer>
                    <div v-if="fromEntityTotal > 0" class="behavior-test-dialog__select-footer" @mousedown.prevent>
                      <el-pagination
                        small
                        layout="total, prev, pager, next"
                        :total="fromEntityTotal"
                        :current-page="fromEntityPage"
                        :page-size="fromEntityPageSize"
                        @current-change="changeFromEntityPage"
                      />
                    </div>
                    <p v-else-if="fromEntityError" class="behavior-test-dialog__select-footer-error" role="alert">{{ fromEntityError }}</p>
                  </template>
                </el-select>
                <el-select
                  class="behavior-test-dialog__entity-select"
                  :model-value="selectedToEntityRowKeys"
                  multiple
                  filterable
                  remote
                  :remote-method="searchToEntities"
                  clearable
                  :loading="toEntityLoading"
                  :placeholder="`请选择 ${ontologyNameTo || 'To'} 实例`"
                  @update:model-value="(value) => updateApplicationCartesianToSelection(normalizeSelectRowKeys(value))"
                >
                  <el-option v-for="option in toEntityRows" :key="option.rowKey" :label="formatApplicationEntityOptionLabel(option)" :value="option.rowKey" />
                  <template #footer>
                    <div v-if="toEntityTotal > 0" class="behavior-test-dialog__select-footer" @mousedown.prevent>
                      <el-pagination
                        small
                        layout="total, prev, pager, next"
                        :total="toEntityTotal"
                        :current-page="toEntityPage"
                        :page-size="toEntityPageSize"
                        @current-change="changeToEntityPage"
                      />
                    </div>
                    <p v-else-if="toEntityError" class="behavior-test-dialog__select-footer-error" role="alert">{{ toEntityError }}</p>
                  </template>
                </el-select>
              </div>
            </div>
          </template>
        </template>
        <template v-else-if="applicationInputMode === 'CARTESIAN'">
          <BehaviorApplicationParamTree
            v-if="applicationInputParamTree.length"
            :nodes="applicationInputParamTree"
            ariaLabel="CARTESIAN 行为入参列表"
            cartesian-enabled
            :cartesian-candidates="applicationCartesianAxes"
            @add-cartesian-candidate="addCartesianAxisCandidate"
            @remove-cartesian-candidate="removeCartesianAxisCandidate"
          >
            <template #leaf="{ node, ownerParamId, axisParamName, candidateKey }">
              <BehaviorApplicationInputLeaf
                :controller="props.controller"
                :leaf-row="findApplicationParamLeafRow(applicationInputRows, ownerParamId, node.paramName)"
                :binding-scope="buildCartesianLeafBindingScope(axisParamName, candidateKey)"
              />
            </template>
          </BehaviorApplicationParamTree>
          <p v-else class="behavior-test-dialog__state" role="status">暂无输入参数</p>

          <template v-if="applicationHasLinkMapping">
            <p v-if="relationContextLoading" class="behavior-test-dialog__state" role="status">正在加载关系信息…</p>
            <p v-else-if="relationContextError" class="behavior-test-dialog__state" role="alert">{{ relationContextError }}</p>
            <div v-else class="behavior-test-dialog__group-relation">
              <p class="behavior-test-dialog__state" role="status">{{ formatApplicationLinkEchoLabel("（可多选）") }}</p>
              <div class="behavior-test-dialog__param-value-stack">
                <el-select
                  class="behavior-test-dialog__entity-select"
                  :model-value="selectedFromEntityRowKeys"
                  multiple
                  filterable
                  remote
                  :remote-method="searchFromEntities"
                  clearable
                  :loading="fromEntityLoading"
                  :placeholder="`请选择 ${ontologyNameFrom || 'From'} 实例`"
                  @update:model-value="(value) => updateApplicationCartesianFromSelection(normalizeSelectRowKeys(value))"
                >
                  <el-option v-for="option in fromEntityRows" :key="option.rowKey" :label="formatApplicationEntityOptionLabel(option)" :value="option.rowKey" />
                  <template #footer>
                    <div v-if="fromEntityTotal > 0" class="behavior-test-dialog__select-footer" @mousedown.prevent>
                      <el-pagination
                        small
                        layout="total, prev, pager, next"
                        :total="fromEntityTotal"
                        :current-page="fromEntityPage"
                        :page-size="fromEntityPageSize"
                        @current-change="changeFromEntityPage"
                      />
                    </div>
                    <p v-else-if="fromEntityError" class="behavior-test-dialog__select-footer-error" role="alert">{{ fromEntityError }}</p>
                  </template>
                </el-select>
                <el-select
                  class="behavior-test-dialog__entity-select"
                  :model-value="selectedToEntityRowKeys"
                  multiple
                  filterable
                  remote
                  :remote-method="searchToEntities"
                  clearable
                  :loading="toEntityLoading"
                  :placeholder="`请选择 ${ontologyNameTo || 'To'} 实例`"
                  @update:model-value="(value) => updateApplicationCartesianToSelection(normalizeSelectRowKeys(value))"
                >
                  <el-option v-for="option in toEntityRows" :key="option.rowKey" :label="formatApplicationEntityOptionLabel(option)" :value="option.rowKey" />
                  <template #footer>
                    <div v-if="toEntityTotal > 0" class="behavior-test-dialog__select-footer" @mousedown.prevent>
                      <el-pagination
                        small
                        layout="total, prev, pager, next"
                        :total="toEntityTotal"
                        :current-page="toEntityPage"
                        :page-size="toEntityPageSize"
                        @current-change="changeToEntityPage"
                      />
                    </div>
                    <p v-else-if="toEntityError" class="behavior-test-dialog__select-footer-error" role="alert">{{ toEntityError }}</p>
                  </template>
                </el-select>
              </div>
            </div>
          </template>
        </template>
      </section>

      <section
        v-if="!detailLoading && !detailError && applicationInputMode !== 'GROUP' && applicationExternalInputRows.length"
        class="behavior-test-dialog__section"
      >
        <h4 class="behavior-test-dialog__section-title">外部输入</h4>
        <div v-for="leafRow in applicationExternalInputRows" :key="leafRow.rowKey" class="behavior-test-dialog__leaf-body">
          <el-form-item class="behavior-test-dialog__external-form-item" :label="leafRow.paramName">
            <el-input
              :model-value="paramValues[leafRow.requestParamKey || leafRow.paramName] ?? ''"
              :placeholder="`请输入 ${leafRow.paramName}`"
              clearable
              @update:model-value="updateParamValue(leafRow.requestParamKey || leafRow.paramName, $event)"
            />
          </el-form-item>
        </div>
      </section>

      <section
        v-if="!detailLoading && !detailError && applicationInputMode !== 'OBJECT' && applicationOutputParamTree.length"
        class="behavior-test-dialog__section"
      >
        <h4 class="behavior-test-dialog__section-title">输出参数</h4>
        <div v-for="outputGroupIndex in applicationOutputGroupIndexes" :key="outputGroupIndex" class="behavior-test-dialog__output-group">
          <h5 v-if="applicationOutputGroupIndexes.length > 1" class="behavior-test-dialog__section-title">第 {{ outputGroupIndex + 1 }} 组</h5>
          <BehaviorApplicationParamTree :nodes="applicationOutputParamTree" ariaLabel="行为出参列表" :flatten-list-groups="true">
            <template #leaf="{ node, ownerParamId }">
              <div
                v-for="leafRow in wrapApplicationParamLeafRow(
                  findApplicationParamLeafRow(applicationWritePropertyOutputRows, ownerParamId, node.paramName, outputGroupIndex),
                )"
                :key="`${outputGroupIndex}-${leafRow.rowKey}`"
                class="behavior-test-dialog__leaf-body"
              >
                <p class="behavior-test-dialog__leaf-meta">
                  <span>{{ formatApplicationOutputModeLabel(leafRow.outputMode) }}</span>
                  <span v-if="leafRow.propertyDisplayName">{{ leafRow.propertyDisplayName }}</span>
                </p>
                <template v-if="isApplicationSharedWritePropertyFormLeader(leafRow)">
                  <p v-if="formatApplicationSharedWritePropertyFormHint(leafRow)" class="behavior-test-dialog__shared-property-hint" role="status">
                    {{ formatApplicationSharedWritePropertyFormHint(leafRow) }}
                  </p>
                  <div class="behavior-test-dialog__param-value-stack">
                    <el-select
                      v-if="findApplicationOntologyPicker(resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex), 'output')"
                      class="behavior-test-dialog__entity-select"
                      :model-value="
                        findApplicationOntologyPicker(resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex), 'output')?.selectedRowKeys[0] || ''
                      "
                      filterable
                      remote
                      :remote-method="
                        (query: string) =>
                          searchApplicationOntologyEntities(resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex), String(query ?? ''), 'output')
                      "
                      clearable
                      :loading="findApplicationOntologyPicker(resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex), 'output')?.loading"
                      :placeholder="`请选择 ${leafRow.propertyDisplayName || leafRow.paramName || '实例'}`"
                      @update:model-value="
                        (value) =>
                          updateApplicationOntologyEntitySelection(
                            resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex),
                            value ? [String(value)] : [],
                            'output',
                          )
                      "
                    >
                      <el-option
                        v-for="option in listApplicationOntologySelectOptions(
                          findApplicationOntologyPicker(resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex), 'output'),
                        )"
                        :key="option.rowKey"
                        :label="formatApplicationEntityOptionLabel(option)"
                        :value="option.rowKey"
                      />
                      <template #footer>
                        <div
                          v-if="(findApplicationOntologyPicker(resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex), 'output')?.total ?? 0) > 0"
                          class="behavior-test-dialog__select-footer"
                          @mousedown.prevent
                        >
                          <el-pagination
                            small
                            layout="total, prev, pager, next"
                            :total="findApplicationOntologyPicker(resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex), 'output')?.total ?? 0"
                            :current-page="findApplicationOntologyPicker(resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex), 'output')?.page ?? 1"
                            :page-size="
                              findApplicationOntologyPicker(resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex), 'output')?.pageSize ?? 10
                            "
                            @current-change="
                              (page) => changeApplicationOntologyEntityPage(resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex), page, 'output')
                            "
                          />
                        </div>
                        <p
                          v-else-if="findApplicationOntologyPicker(resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex), 'output')?.error"
                          class="behavior-test-dialog__select-footer-error"
                          role="alert"
                        >
                          {{ findApplicationOntologyPicker(resolveApplicationOutputPickerLookup(leafRow, outputGroupIndex), "output")?.error }}
                        </p>
                      </template>
                    </el-select>
                    <span v-else class="behavior-test-dialog__state">缺少对象标识，无法选择实例</span>
                  </div>
                </template>
                <p v-else class="behavior-test-dialog__shared-property-follower" role="status">
                  {{ formatApplicationSharedWritePropertyFollowerHint(leafRow) || "与同对象属性共用写回实例" }}
                </p>
              </div>
              <span
                v-if="!findApplicationParamLeafRow(applicationWritePropertyOutputRows, ownerParamId, node.paramName, outputGroupIndex)"
                class="behavior-test-dialog__state"
                >{{ formatApplicationOutputModeLabel("RESULT_ONLY") }}</span
              >
            </template>
          </BehaviorApplicationParamTree>
        </div>
      </section>
    </template>

    <template v-if="showRelationLinkForm && !isApplicationTest">
      <section class="behavior-test-dialog__section">
        <h4 class="behavior-test-dialog__section-title">关系两端对象</h4>
        <p v-if="relationContextLoading" class="behavior-test-dialog__state" role="status">正在加载关系信息…</p>
        <p v-else-if="relationContextError" class="behavior-test-dialog__state" role="alert">{{ relationContextError }}</p>
        <p v-else class="behavior-test-dialog__state" role="status">{{ ontologyNameFrom || "—" }} → {{ ontologyNameTo || "—" }}</p>
      </section>

      <section v-if="!relationContextLoading && !relationContextError" class="behavior-test-dialog__section">
        <h4 class="behavior-test-dialog__section-title">选择 {{ ontologyNameFrom || "From" }} 实例</h4>
        <div class="behavior-test-dialog__entity-search">
          <el-input
            v-model="fromEntityKeywordDraft"
            clearable
            placeholder="搜索实例"
            aria-label="搜索 From 实例"
            @keyup.enter="searchFromEntities(fromEntityKeywordDraft)"
          />
          <el-button @click="searchFromEntities('')">重置</el-button>
          <el-button type="primary" @click="searchFromEntities(fromEntityKeywordDraft)">查询</el-button>
        </div>
        <p v-if="fromEntityLoading" class="behavior-test-dialog__state" role="status">正在加载实体列表…</p>
        <p v-else-if="fromEntityError" class="behavior-test-dialog__state" role="alert">{{ fromEntityError }}</p>
        <template v-else>
          <el-table
            class="behavior-test-dialog__table"
            :data="fromEntityRows"
            row-key="rowKey"
            size="small"
            :empty-text="fromEntityRows.length ? undefined : '暂无实体实例'"
            @row-click="handleFromEntityRowClick"
          >
            <el-table-column width="48" align="center">
              <template #default="{ row }">
                <span @click.stop>
                  <el-checkbox
                    :model-value="selectedFromEntityRowKeys.includes(asEntityRow(row).rowKey)"
                    @change="() => toggleFromEntityRow(asEntityRow(row))"
                  />
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="displayName" label="实体名称" min-width="160" show-overflow-tooltip />
            <el-table-column prop="primaryKeyLabel" label="实体主键" min-width="160" show-overflow-tooltip />
            <el-table-column prop="propertySummary" label="主属性摘要" min-width="200" show-overflow-tooltip />
          </el-table>
          <div class="behavior-test-dialog__pagination">
            <el-pagination
              background
              layout="total, prev, pager, next, sizes"
              :total="fromEntityTotal"
              :current-page="fromEntityPage"
              :page-size="fromEntityPageSize"
              :page-sizes="[10, 20, 50]"
              @current-change="changeFromEntityPage"
              @size-change="changeFromEntityPageSize"
            />
          </div>
        </template>
      </section>

      <section v-if="!relationContextLoading && !relationContextError" class="behavior-test-dialog__section">
        <h4 class="behavior-test-dialog__section-title">选择 {{ ontologyNameTo || "To" }} 实例</h4>
        <div class="behavior-test-dialog__entity-search">
          <el-input
            v-model="toEntityKeywordDraft"
            clearable
            placeholder="搜索实例"
            aria-label="搜索 To 实例"
            @keyup.enter="searchToEntities(toEntityKeywordDraft)"
          />
          <el-button @click="searchToEntities('')">重置</el-button>
          <el-button type="primary" @click="searchToEntities(toEntityKeywordDraft)">查询</el-button>
        </div>
        <p v-if="toEntityLoading" class="behavior-test-dialog__state" role="status">正在加载实体列表…</p>
        <p v-else-if="toEntityError" class="behavior-test-dialog__state" role="alert">{{ toEntityError }}</p>
        <template v-else>
          <el-table
            class="behavior-test-dialog__table"
            :data="toEntityRows"
            row-key="rowKey"
            size="small"
            :empty-text="toEntityRows.length ? undefined : '暂无实体实例'"
            @row-click="handleToEntityRowClick"
          >
            <el-table-column width="48" align="center">
              <template #default="{ row }">
                <span @click.stop>
                  <el-checkbox :model-value="selectedToEntityRowKeys.includes(asEntityRow(row).rowKey)" @change="() => toggleToEntityRow(asEntityRow(row))" />
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="displayName" label="实体名称" min-width="160" show-overflow-tooltip />
            <el-table-column prop="primaryKeyLabel" label="实体主键" min-width="160" show-overflow-tooltip />
            <el-table-column prop="propertySummary" label="主属性摘要" min-width="200" show-overflow-tooltip />
          </el-table>
          <div class="behavior-test-dialog__pagination">
            <el-pagination
              background
              layout="total, prev, pager, next, sizes"
              :total="toEntityTotal"
              :current-page="toEntityPage"
              :page-size="toEntityPageSize"
              :page-sizes="[10, 20, 50]"
              @current-change="changeToEntityPage"
              @size-change="changeToEntityPageSize"
            />
          </div>
        </template>
      </section>
    </template>
  </div>
</template>
<script setup lang="ts">
import { computed, reactive, ref, toRefs } from "vue";
import type { useBehaviorParameters } from "@/composables/behavior/useBehaviorParameters";
import type { SpaceBehaviorActionInfoViewParamRow } from "@/types";
import BehaviorApplicationInputLeaf from "./BehaviorApplicationInputLeaf.vue";
import BehaviorApplicationParamTree from "./BehaviorApplicationParamTree.vue";

const props = defineProps<{ controller: ReturnType<typeof useBehaviorParameters>; readonly?: boolean }>();
const fromEntityKeywordDraft = ref("");
const toEntityKeywordDraft = ref("");

/**
 * @description 将可空叶子行包装为单元素数组，便于模板 v-for 绑定。
 * @param row 叶子 mapping 行。
 * @returns 0 或 1 个元素的数组。
 */
function wrapApplicationParamLeafRow(row: SpaceBehaviorActionInfoViewParamRow | null): SpaceBehaviorActionInfoViewParamRow[] {
  return row ? [row] : [];
}

const hasParameterError = computed(() => {
  const state = props.controller;
  return Boolean(
    state.detailError.value ||
    state.relationContextError.value ||
    state.fromEntityError.value ||
    state.toEntityError.value ||
    state.applicationOntologyPickers.value.some((item) => item.error) ||
    state.applicationStorageGroupPickers.value.some((item) => item.entitySlots.some((slot) => slot.error)),
  );
});

/**
 * @description 组装 CARTESIAN 叶子绑定作用域。
 * @param axisParamName 轴参数名。
 * @param candidateKey 候选键。
 * @returns 绑定作用域。
 */
function buildCartesianLeafBindingScope(axisParamName?: string, candidateKey?: string): { axisParamName?: string; candidateKey?: string } {
  return {
    ...(axisParamName ? { axisParamName } : {}),
    ...(candidateKey ? { candidateKey } : {}),
  };
}

/**
 * @description 将 el-select multiple 的取值规范为行键数组。
 * @param value 选择值。
 * @returns 行键列表。
 */
function normalizeSelectRowKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item ?? "").trim()).filter(Boolean);
}

const {
  isApplicationTest,
  detailLoading,
  detailError,
  applicationInputRows,
  applicationInputParamTree,
  applicationOutputParamTree,
  applicationOutputGroupIndexes,
  applicationLinkSummaries,
  findApplicationParamLeafRow,
  formatApplicationInputSourceTypeLabel,
  normalizeApplicationSourceType,
  paramValues,
  updateParamValue,
  findApplicationOntologyPicker,
  resolveApplicationRequestParamKey,
  updateApplicationOntologyEntitySelection,
  listApplicationOntologySelectOptions,
  formatApplicationEntityOptionLabel,
  changeApplicationOntologyEntityPage,
  searchApplicationOntologyEntities,
  searchFromEntities,
  searchToEntities,
  applicationInputMode,
  applicationTestGroups,
  addApplicationTestGroup,
  removeApplicationTestGroup,
  updateApplicationInputMode,
  updateApplicationTestGroupFromSelection,
  updateApplicationTestGroupToSelection,
  updateApplicationCartesianFromSelection,
  updateApplicationCartesianToSelection,
  applicationCartesianAxes,
  addCartesianAxisCandidate,
  removeCartesianAxisCandidate,
  applicationHasLinkMapping,
  applicationWritePropertyOutputRows,
  isApplicationSharedWritePropertyFormLeader,
  formatApplicationSharedWritePropertyFormHint,
  formatApplicationSharedWritePropertyFollowerHint,
  formatApplicationOutputModeLabel,
  showRelationLinkForm,
  relationContextLoading,
  relationContextError,
  ontologyNameFrom,
  ontologyNameTo,
  fromEntityLoading,
  fromEntityError,
  fromEntityRows,
  handleFromEntityRowClick,
  selectedFromEntityRowKeys,
  asEntityRow,
  toggleFromEntityRow,
  fromEntityTotal,
  fromEntityPage,
  fromEntityPageSize,
  changeFromEntityPage,
  changeFromEntityPageSize,
  toEntityLoading,
  toEntityError,
  toEntityRows,
  handleToEntityRowClick,
  selectedToEntityRowKeys,
  toggleToEntityRow,
  toEntityTotal,
  toEntityPage,
  toEntityPageSize,
  changeToEntityPage,
  changeToEntityPageSize,
  configurationError,
} = toRefs(reactive(props.controller));

/** 组外共用的 EXTERNAL 入参行。 */
const applicationExternalInputRows = computed(() =>
  applicationInputRows.value.filter((row) => normalizeApplicationSourceType.value(row.sourceType) === "EXTERNAL"),
);

/**
 * @description 回显已绑定关系；没有摘要时退回当前加载的两端名称。
 * @param suffix 单关系时追加的说明。
 * @returns 关系回显文案。
 */
function formatApplicationLinkEchoLabel(suffix = ""): string {
  const summaries = applicationLinkSummaries.value;
  if (summaries.length > 0) return summaries.join("；");
  return `${ontologyNameFrom.value || "—"} → ${ontologyNameTo.value || "—"}${suffix}`;
}

/**
 * @description 按出参分组定位实例选择器，避免不同组共用同一个下拉。
 * @param leafRow 出参叶子行。
 * @param groupIndex 出参分组序号。
 * @returns 选择器查找键。
 */
function resolveApplicationOutputPickerLookup(leafRow: SpaceBehaviorActionInfoViewParamRow, groupIndex: number): string {
  return `${props.controller.resolveApplicationRequestParamKey(leafRow)}::${groupIndex}`;
}

/** @description 根据当前行为类别重新加载失败的参数配置。 */
function retryParameterConfig(): void {
  if (props.readonly) return;
  if (props.controller.isApplicationTest.value) void props.controller.loadApplicationTestForm();
  else void props.controller.loadRelationTestContext();
}
</script>
<style scoped lang="scss">
.behavior-parameter-config {
  width: 100%;
  min-width: 0;
  overflow-x: auto;
}
.behavior-test-dialog__header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-right: 24px;
}
.behavior-test-dialog__title {
  color: var(--aircas-color-text-primary);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
}
.behavior-test-dialog__hint {
  margin: 0 0 12px;
  color: var(--aircas-color-text-secondary);
  font-size: 13px;
  line-height: 1.6;
}
.behavior-test-dialog__section {
  margin-bottom: 16px;
}
.behavior-test-dialog__section-title {
  margin: 0 0 8px;
  color: var(--aircas-color-text-primary);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
}
.behavior-test-dialog__input-mode {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.behavior-test-dialog__input-mode-disabled {
  display: inline-flex;
}
.behavior-test-dialog__group-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
  .behavior-test-dialog__section-title {
    margin: 0;
  }
}
.behavior-test-dialog__group-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 12px;
  padding: 12px;
  border: 1px solid var(--aircas-color-border-light);
  border-radius: 4px;
  box-sizing: border-box;
}
.behavior-test-dialog__group-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.behavior-test-dialog__group-card-title {
  margin: 0;
  color: var(--aircas-color-text-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
}
.behavior-test-dialog__group-relation {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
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
.behavior-test-dialog__shared-property-hint,
.behavior-test-dialog__shared-property-follower {
  margin: 0;
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
  line-height: 1.4;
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
.behavior-test-dialog__table {
  width: 100%;
}
.behavior-test-dialog__entity-search {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.behavior-test-dialog__entity-search .el-input {
  width: min(240px, 100%);
}
.behavior-test-dialog__pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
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
.behavior-test-dialog__select-footer {
  display: flex;
  justify-content: center;
  padding: 4px 8px 8px;
}
.behavior-test-dialog__select-footer-error {
  margin: 0;
  padding: 4px 8px 8px;
  color: var(--aircas-color-danger, #f56c6c);
  font-size: 12px;
  line-height: 1.5;
}
.behavior-test-dialog__result {
  width: 100%;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
}
</style>
