<template>
  <section class="ontology-split-workspace" :class="{ 'is-hidden': hidden }" aria-label="本体助手与地球" :aria-hidden="hidden">
    <div class="ontology-split-workspace__panes">
      <article class="ontology-split-workspace__pane ontology-split-workspace__pane--assistant" :class="{ 'is-collapsed': leftCollapsed }">
        <button v-if="leftCollapsed" type="button" class="ontology-split-workspace__rail" aria-label="展开本体助手" @click="expandAssistantPane">助手</button>
        <div class="ontology-split-workspace__pane-body" :aria-hidden="leftCollapsed">
          <header class="ontology-split-workspace__pane-header">
            <strong>本体助手</strong>
            <button type="button" class="ontology-split-workspace__pane-action" aria-label="收回本体助手" @click="collapseAssistantPane">
              <el-icon><DArrowLeft /></el-icon>
            </button>
          </header>
          <div class="ontology-split-workspace__pane-content">
            <iframe
              v-if="assistantUrl"
              ref="assistantFrameRef"
              class="ontology-split-workspace__assistant-frame"
              :src="assistantUrl"
              title="本体助手"
              referrerpolicy="no-referrer"
            />
            <p v-else class="ontology-split-workspace__error" role="alert">未配置本体助手地址，无法嵌入对话页。</p>
          </div>
        </div>
      </article>
      <article class="ontology-split-workspace__pane ontology-split-workspace__pane--globe" :class="{ 'is-collapsed': rightCollapsed }">
        <button v-if="rightCollapsed" type="button" class="ontology-split-workspace__rail" aria-label="展开地球" @click="expandGlobePane">
          <svg class="ontology-split-workspace__globe-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="8.2" />
            <ellipse cx="12" cy="12" rx="3.4" ry="8.2" />
            <path d="M3.8 12h16.4" />
            <path d="M6.1 7.4h11.8" />
            <path d="M6.1 16.6h11.8" />
          </svg>
        </button>
        <div class="ontology-split-workspace__pane-body" :aria-hidden="rightCollapsed">
          <header class="ontology-split-workspace__pane-header">
            <strong>地球</strong>
            <button type="button" class="ontology-split-workspace__pane-action" aria-label="收回地球" @click="collapseGlobePane">
              <el-icon><DArrowRight /></el-icon>
            </button>
          </header>
          <div class="ontology-split-workspace__pane-content">
            <iframe v-if="globeUrl" class="ontology-split-workspace__globe-frame" :src="globeUrl" title="地球" referrerpolicy="no-referrer" />
            <p v-else class="ontology-split-workspace__error" role="alert">未配置地球地址，请在 domainConfig.js 中设置 CESIUM_GLOBE_URL。</p>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { DArrowLeft, DArrowRight } from "@element-plus/icons-vue";
import { resolveOntologySplitPaneState, type OntologySplitCollapsedSide } from "../utils/resolveOntologySplitPaneState";

const props = defineProps<{
  hidden: boolean;
  assistantUrl: string;
  globeUrl: string;
}>();

const assistantFrameRef = ref<HTMLIFrameElement | null>(null);
const leftCollapsed = ref(false);
const rightCollapsed = ref(true);

/**
 * @description 读取本体助手 iframe，供宿主校验 postMessage 来源。
 * @returns 当前助手 iframe；未挂载时返回 null。
 */
function getAssistantFrame(): HTMLIFrameElement | null {
  return assistantFrameRef.value;
}

/**
 * @description 按两侧收回状态同步分栏；收回最后一侧时展开对侧。
 * @param collapsedSide 本次收回的一侧。
 */
function syncSplitPaneState(collapsedSide: OntologySplitCollapsedSide): void {
  const next = resolveOntologySplitPaneState({
    leftCollapsed: leftCollapsed.value,
    rightCollapsed: rightCollapsed.value,
    collapsedSide,
  });
  leftCollapsed.value = next.leftCollapsed;
  rightCollapsed.value = next.rightCollapsed;
}

/** @description 收回左侧本体助手抽屉；地球已收回时改为展示地球。 */
function collapseAssistantPane(): void {
  leftCollapsed.value = true;
  syncSplitPaneState("left");
}

/** @description 收回右侧地球抽屉；助手已收回时改为展示助手。 */
function collapseGlobePane(): void {
  rightCollapsed.value = true;
  syncSplitPaneState("right");
}

/** @description 展开左侧本体助手抽屉。 */
function expandAssistantPane(): void {
  leftCollapsed.value = false;
}

/** @description 展开右侧地球抽屉。 */
function expandGlobePane(): void {
  rightCollapsed.value = false;
}

watch(
  () => props.hidden,
  (hidden) => {
    if (hidden) return;
    leftCollapsed.value = false;
    rightCollapsed.value = true;
  },
);

defineExpose({
  getAssistantFrame,
});
</script>

<style scoped lang="scss">
.ontology-split-workspace {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  overflow: hidden;
  background: var(--aircas-color-page-background);
}
.ontology-split-workspace.is-hidden {
  display: none;
}
.ontology-split-workspace__pane-action {
  display: inline-grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 6px;
  color: var(--aircas-color-text-secondary);
  background: transparent;
  cursor: pointer;
}
.ontology-split-workspace__pane-action:hover,
.ontology-split-workspace__pane-action:focus-visible {
  color: var(--aircas-color-primary);
  background: var(--aircas-color-hover);
  outline: none;
}
.ontology-split-workspace__panes {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
}
.ontology-split-workspace__pane {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 0;
  flex: 1 1 50%;
  overflow: hidden;
  background: var(--aircas-color-panel-background-deep);
}
.ontology-split-workspace__pane--assistant {
  border-right: 1px solid var(--aircas-color-border-light);
}
.ontology-split-workspace__pane.is-collapsed {
  flex: 0 0 36px;
}
.ontology-split-workspace__pane-body {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}
.ontology-split-workspace__pane.is-collapsed .ontology-split-workspace__pane-body {
  visibility: hidden;
  position: absolute;
  inset: 0 auto 0 0;
  width: 100%;
  pointer-events: none;
}
.ontology-split-workspace__pane-header {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 10px 0 14px;
  border-bottom: 1px solid var(--aircas-color-border-light);
  color: var(--aircas-color-text-primary);
  background: var(--aircas-color-card-background);
}
.ontology-split-workspace__pane-header strong {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 600;
}
.ontology-split-workspace__pane-content {
  position: relative;
  flex: 1;
  min-height: 0;
  background: var(--aircas-color-card-background);
}
.ontology-split-workspace__assistant-frame,
.ontology-split-workspace__globe-frame {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: var(--aircas-color-card-background);
}
.ontology-split-workspace__error {
  margin: 0;
  padding: 16px;
  color: var(--aircas-color-text-secondary);
  font-size: 13px;
}
.ontology-split-workspace__rail {
  display: flex;
  width: 36px;
  height: 100%;
  align-items: center;
  justify-content: center;
  padding: 8px 0;
  border: 0;
  color: var(--aircas-color-text-primary);
  background: var(--aircas-color-card-background);
  writing-mode: vertical-rl;
  letter-spacing: 2px;
  cursor: pointer;
}
.ontology-split-workspace__rail:hover,
.ontology-split-workspace__rail:focus-visible {
  color: var(--aircas-color-primary);
  background: var(--aircas-color-hover);
  outline: none;
}
.ontology-split-workspace__globe-icon {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linejoin: round;
  stroke-linecap: round;
  writing-mode: horizontal-tb;
}
</style>
