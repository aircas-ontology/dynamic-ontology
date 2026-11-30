<template>
  <ul class="behavior-application-param-tree" :aria-label="ariaLabel">
    <li v-for="(node, index) in nodes" :key="buildApplicationParamTreeKey(node, index, ownerParamId)" class="behavior-application-param-tree__item">
      <div class="behavior-application-param-tree__label-row">
        <div class="behavior-application-param-tree__label">{{ formatApplicationParamTreeLabel(node.paramName, node.paramType) }}</div>
        <el-button
          v-if="shouldShowCartesianAxisAdd(node)"
          type="primary"
          class="behavior-application-param-tree__add"
          @click="emit('add-cartesian-candidate', node.paramName.trim())"
        >
          添加一组
        </el-button>
      </div>

      <template v-if="isCartesianAxisNode(node)">
        <div
          v-for="(candidate, candidateIndex) in listNodeCartesianCandidates(node)"
          :key="candidate.candidateKey"
          class="behavior-application-param-tree__list-item"
        >
          <div class="behavior-application-param-tree__list-item-header">
            <div class="behavior-application-param-tree__list-item-heading">
              <span class="behavior-application-param-tree__list-item-title">第 {{ candidateIndex + 1 }} 组</span>
              <span
                class="behavior-application-param-tree__collapse"
                role="button"
                tabindex="0"
                :aria-expanded="!isApplicationParamTreeListCollapsed(buildCartesianCandidateCollapseKey(node, index, ownerParamId, candidate.candidateKey))"
                :aria-label="
                  isApplicationParamTreeListCollapsed(buildCartesianCandidateCollapseKey(node, index, ownerParamId, candidate.candidateKey))
                    ? `展开第 ${candidateIndex + 1} 组参数`
                    : `折叠第 ${candidateIndex + 1} 组参数`
                "
                @click="toggleApplicationParamTreeListCollapse(buildCartesianCandidateCollapseKey(node, index, ownerParamId, candidate.candidateKey))"
                @keydown.enter.prevent="
                  toggleApplicationParamTreeListCollapse(buildCartesianCandidateCollapseKey(node, index, ownerParamId, candidate.candidateKey))
                "
                @keydown.space.prevent="
                  toggleApplicationParamTreeListCollapse(buildCartesianCandidateCollapseKey(node, index, ownerParamId, candidate.candidateKey))
                "
              >
                <el-icon>
                  <ArrowRight
                    v-if="isApplicationParamTreeListCollapsed(buildCartesianCandidateCollapseKey(node, index, ownerParamId, candidate.candidateKey))"
                  />
                  <ArrowDown v-else />
                </el-icon>
              </span>
            </div>
            <el-button
              link
              type="danger"
              :disabled="listNodeCartesianCandidates(node).length <= 1"
              @click="emit('remove-cartesian-candidate', node.paramName.trim(), candidate.candidateKey)"
            >
              删除
            </el-button>
          </div>
          <div v-show="!isApplicationParamTreeListCollapsed(buildCartesianCandidateCollapseKey(node, index, ownerParamId, candidate.candidateKey))">
            <BehaviorApplicationParamTree
              v-if="isApplicationParamTreeListNode(node) || (node.fields && node.fields.length > 0)"
              :nodes="node.fields || []"
              :owner-param-id="resolveApplicationParamTreeOwnerId(node, ownerParamId)"
              :readonly="readonly"
              :cartesian-axis-param-name="node.paramName.trim()"
              :cartesian-candidate-key="candidate.candidateKey"
            >
              <template #leaf="slotProps">
                <slot name="leaf" v-bind="slotProps" />
              </template>
            </BehaviorApplicationParamTree>
            <div v-else class="behavior-application-param-tree__leaf">
              <slot
                name="leaf"
                :node="node"
                :owner-param-id="resolveApplicationParamTreeOwnerId(node, ownerParamId)"
                :axis-param-name="node.paramName.trim()"
                :candidate-key="candidate.candidateKey"
              />
            </div>
          </div>
        </div>
      </template>

      <BehaviorApplicationParamTree
        v-else-if="isApplicationParamTreeListNode(node) && flattenListGroups"
        :nodes="node.fields || []"
        :owner-param-id="resolveApplicationParamTreeOwnerId(node, ownerParamId)"
        :readonly="readonly"
        :flatten-list-groups="flattenListGroups"
        :cartesian-axis-param-name="cartesianAxisParamName"
        :cartesian-candidate-key="cartesianCandidateKey"
      >
        <template #leaf="slotProps">
          <slot name="leaf" v-bind="slotProps" />
        </template>
      </BehaviorApplicationParamTree>

      <template v-else-if="isApplicationParamTreeListNode(node)">
        <div class="behavior-application-param-tree__list-item">
          <div class="behavior-application-param-tree__list-item-header">
            <div class="behavior-application-param-tree__list-item-heading">
              <span class="behavior-application-param-tree__list-item-title">第 1 组</span>
              <span
                class="behavior-application-param-tree__collapse"
                role="button"
                tabindex="0"
                :aria-expanded="!isApplicationParamTreeListCollapsed(buildApplicationParamTreeListKey(node, index, ownerParamId))"
                :aria-label="
                  isApplicationParamTreeListCollapsed(buildApplicationParamTreeListKey(node, index, ownerParamId)) ? `展开第 1 组参数` : `折叠第 1 组参数`
                "
                @click="toggleApplicationParamTreeListCollapse(buildApplicationParamTreeListKey(node, index, ownerParamId))"
                @keydown.enter.prevent="toggleApplicationParamTreeListCollapse(buildApplicationParamTreeListKey(node, index, ownerParamId))"
                @keydown.space.prevent="toggleApplicationParamTreeListCollapse(buildApplicationParamTreeListKey(node, index, ownerParamId))"
              >
                <el-icon>
                  <ArrowRight v-if="isApplicationParamTreeListCollapsed(buildApplicationParamTreeListKey(node, index, ownerParamId))" />
                  <ArrowDown v-else />
                </el-icon>
              </span>
            </div>
          </div>
          <BehaviorApplicationParamTree
            v-show="!isApplicationParamTreeListCollapsed(buildApplicationParamTreeListKey(node, index, ownerParamId))"
            :nodes="node.fields || []"
            :owner-param-id="resolveApplicationParamTreeOwnerId(node, ownerParamId)"
            :readonly="readonly"
            :flatten-list-groups="flattenListGroups"
            :cartesian-axis-param-name="cartesianAxisParamName"
            :cartesian-candidate-key="cartesianCandidateKey"
          >
            <template #leaf="slotProps">
              <slot name="leaf" v-bind="slotProps" />
            </template>
          </BehaviorApplicationParamTree>
        </div>
      </template>

      <BehaviorApplicationParamTree
        v-else-if="node.fields && node.fields.length > 0"
        :nodes="node.fields"
        :owner-param-id="resolveApplicationParamTreeOwnerId(node, ownerParamId)"
        :readonly="readonly"
        :flatten-list-groups="flattenListGroups"
        :cartesian-axis-param-name="cartesianAxisParamName"
        :cartesian-candidate-key="cartesianCandidateKey"
      >
        <template #leaf="slotProps">
          <slot name="leaf" v-bind="slotProps" />
        </template>
      </BehaviorApplicationParamTree>

      <div v-else class="behavior-application-param-tree__leaf">
        <slot
          name="leaf"
          :node="node"
          :owner-param-id="resolveApplicationParamTreeOwnerId(node, ownerParamId)"
          :axis-param-name="cartesianAxisParamName"
          :candidate-key="cartesianCandidateKey"
        />
      </div>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { ArrowDown, ArrowRight } from "@element-plus/icons-vue";
import { ref } from "vue";
import type { ApplicationCartesianAxisCandidate, BehaviorApplicationParamTreeNode } from "@/types";
import { isOntologyFunctionScriptTestListType } from "@/utils/mapOntologyFunctionTest";

const props = defineProps<{
  nodes: BehaviorApplicationParamTreeNode[];
  /** 所属顶层 functionParamId；嵌套递归传入。 */
  ownerParamId?: number | null;
  /** 只读展示；GROUP 入参增组由外层「添加一组」负责。 */
  readonly?: boolean;
  /** GROUP：LIST 不渲染内层「第 1 组」头，直接展开 fields。 */
  flattenListGroups?: boolean;
  /** 仅根列表提供，供读屏识别区域。 */
  ariaLabel?: string;
  /** CARTESIAN：根层启用按轴候选增删。 */
  cartesianEnabled?: boolean;
  /** CARTESIAN：各顶层轴候选；键为 paramName。 */
  cartesianCandidates?: Record<string, ApplicationCartesianAxisCandidate[]>;
  /** CARTESIAN：嵌套叶子所属轴名。 */
  cartesianAxisParamName?: string;
  /** CARTESIAN：嵌套叶子所属候选键。 */
  cartesianCandidateKey?: string;
}>();

const emit = defineEmits<{
  "add-cartesian-candidate": [axisParamName: string];
  "remove-cartesian-candidate": [axisParamName: string, candidateKey: string];
}>();

defineSlots<{
  leaf: (props: { node: BehaviorApplicationParamTreeNode; ownerParamId: number | null; axisParamName?: string; candidateKey?: string }) => unknown;
}>();

/** 已折叠的 LIST / 候选组键集合。 */
const collapsedApplicationParamTreeListKeys = ref<Set<string>>(new Set());

/**
 * @description 组装应用行为参数标签：参数名与类型。
 * @param paramName 参数名。
 * @param paramType 参数类型。
 * @returns 展示标签。
 */
function formatApplicationParamTreeLabel(paramName: string, paramType: string): string {
  const typeLabel = paramType.trim();
  return typeLabel ? `${paramName}（${typeLabel}）` : paramName;
}

/**
 * @description 生成同层参数列表键。
 * @param node 参数节点。
 * @param index 同层序号。
 * @param ownerParamId 所属顶层 id。
 * @returns 列表键。
 */
function buildApplicationParamTreeKey(node: BehaviorApplicationParamTreeNode, index: number, ownerParamId: number | null | undefined): string {
  return `${ownerParamId ?? "root"}-${node.paramName}-${node.paramType}-${index}`;
}

/**
 * @description 生成 LIST 分组折叠键。
 * @param node 参数节点。
 * @param index 同层序号。
 * @param ownerParamId 所属顶层 id。
 * @returns 折叠键。
 */
function buildApplicationParamTreeListKey(node: BehaviorApplicationParamTreeNode, index: number, ownerParamId: number | null | undefined): string {
  return `${buildApplicationParamTreeKey(node, index, ownerParamId)}-list`;
}

/**
 * @description 生成 CARTESIAN 候选折叠键。
 * @param node 参数节点。
 * @param index 同层序号。
 * @param ownerParamId 所属顶层 id。
 * @param candidateKey 候选键。
 * @returns 折叠键。
 */
function buildCartesianCandidateCollapseKey(
  node: BehaviorApplicationParamTreeNode,
  index: number,
  ownerParamId: number | null | undefined,
  candidateKey: string,
): string {
  return `${buildApplicationParamTreeKey(node, index, ownerParamId)}-cartesian-${candidateKey}`;
}

/**
 * @description 解析当前节点所属顶层 paramId。
 * @param node 参数节点。
 * @param ownerParamId 父级传入的所属 id。
 * @returns 所属顶层 id。
 */
function resolveApplicationParamTreeOwnerId(node: BehaviorApplicationParamTreeNode, ownerParamId: number | null | undefined): number | null {
  if (typeof node.paramId === "number" && Number.isInteger(node.paramId)) return node.paramId;
  if (typeof ownerParamId === "number" && Number.isInteger(ownerParamId)) return ownerParamId;
  return null;
}

/**
 * @description 判断节点是否为带 fields 的列表类型。
 * @param node 参数节点。
 * @returns 是否列表分组节点。
 */
function isApplicationParamTreeListNode(node: BehaviorApplicationParamTreeNode): boolean {
  return isOntologyFunctionScriptTestListType(node.paramType) && Array.isArray(node.fields) && node.fields.length > 0;
}

/**
 * @description 判断根层节点是否作为 CARTESIAN 入参轴展示多候选。
 * @param node 参数节点。
 * @returns 是否 CARTESIAN 轴。
 */
function isCartesianAxisNode(node: BehaviorApplicationParamTreeNode): boolean {
  if (!props.cartesianEnabled) return false;
  const axisName = node.paramName.trim();
  if (!axisName) return false;
  const candidates = props.cartesianCandidates?.[axisName];
  return Array.isArray(candidates) && candidates.length > 0;
}

/**
 * @description 是否显示 CARTESIAN 轴「添加一组」。
 * @param node 参数节点。
 * @returns 是否显示。
 */
function shouldShowCartesianAxisAdd(node: BehaviorApplicationParamTreeNode): boolean {
  return !props.readonly && isCartesianAxisNode(node);
}

/**
 * @description 列出节点对应 CARTESIAN 候选。
 * @param node 参数节点。
 * @returns 候选列表。
 */
function listNodeCartesianCandidates(node: BehaviorApplicationParamTreeNode): ApplicationCartesianAxisCandidate[] {
  return props.cartesianCandidates?.[node.paramName.trim()] ?? [];
}

/**
 * @description 判断 LIST 组是否已折叠。
 * @param itemKey 折叠键。
 * @returns 是否折叠。
 */
function isApplicationParamTreeListCollapsed(itemKey: string): boolean {
  return collapsedApplicationParamTreeListKeys.value.has(itemKey);
}

/**
 * @description 切换 LIST 组折叠态。
 * @param itemKey 折叠键。
 */
function toggleApplicationParamTreeListCollapse(itemKey: string): void {
  const next = new Set(collapsedApplicationParamTreeListKeys.value);
  if (next.has(itemKey)) next.delete(itemKey);
  else next.add(itemKey);
  collapsedApplicationParamTreeListKeys.value = next;
}
</script>

<style scoped lang="scss">
.behavior-application-param-tree {
  display: flex;
  margin: 0;
  padding: 0;
  flex-direction: column;
  gap: 8px;
  list-style: none;
}

.behavior-application-param-tree .behavior-application-param-tree {
  margin-top: 8px;
  margin-left: 12px;
  padding-left: 8px;
  border-left: 1px solid var(--aircas-color-border);
}

.behavior-application-param-tree__label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.behavior-application-param-tree__label {
  color: var(--aircas-color-text-primary);
  font-size: 13px;
  word-break: break-word;
}

.behavior-application-param-tree__add {
  flex-shrink: 0;
}

.behavior-application-param-tree__list-item {
  margin-top: 8px;
  padding: 8px;
  border: 1px solid var(--aircas-color-border);
  border-radius: 4px;
  background: var(--aircas-color-panel-background-deep);
}

.behavior-application-param-tree__list-item-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.behavior-application-param-tree__list-item-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.behavior-application-param-tree__list-item-title {
  color: var(--aircas-color-text-secondary);
  font-size: 12px;
}

.behavior-application-param-tree__leaf {
  min-width: 0;
}

.behavior-application-param-tree__collapse {
  display: inline-flex;
  align-items: center;
  color: var(--aircas-color-text-secondary);
  cursor: pointer;
}
</style>
