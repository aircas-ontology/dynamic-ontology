<template>
  <Teleport to="body">
    <button
      class="ontology-assistant-launcher"
      :class="{
        'is-docked': launcherDocked,
        'is-dock-left': launcherDocked && launcherDockSide === 'left',
        'is-dock-right': launcherDocked && launcherDockSide === 'right',
        'is-dock-top': launcherDocked && launcherDockSide === 'top',
        'is-dock-bottom': launcherDocked && launcherDockSide === 'bottom',
        'is-positioned': launcherPositionReady,
        'is-revealed': launcherRevealed,
        'is-dragging': launcherDragging,
      }"
      type="button"
      :style="launcherStyle"
      :aria-label="embedLauncherLabel"
      :aria-expanded="embedMounted && !embedMinimized"
      @pointerdown="startLauncherDrag"
      @pointerenter="revealLauncher"
      @pointerleave="hideLauncherIfIdle"
      @focus="revealLauncher"
      @blur="hideLauncherIfIdle"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 6.5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3v-3H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z" />
      </svg>
    </button>
    <div
      v-if="embedMounted"
      class="ontology-assistant-launcher__panel"
      :class="{ 'is-minimized': embedMinimized, 'is-interacting': embedInteracting }"
      :style="embedPanelStyle"
      role="dialog"
      aria-label="本体助手"
      :aria-hidden="embedMinimized"
    >
      <header class="ontology-assistant-launcher__header" @pointerdown="startEmbedDrag">
        <strong class="ontology-assistant-launcher__title">本体助手</strong>
        <div class="ontology-assistant-launcher__actions">
          <button type="button" class="ontology-assistant-launcher__action" aria-label="最小化本体助手" @pointerdown.stop @click="minimizeEmbedPanel">
            <el-icon><Minus /></el-icon>
          </button>
          <button type="button" class="ontology-assistant-launcher__action" aria-label="关闭本体助手" @pointerdown.stop @click="closeEmbedPanel">
            <el-icon><Close /></el-icon>
          </button>
        </div>
      </header>
      <div class="ontology-assistant-launcher__body">
        <OntologySplitWorkspace ref="splitWorkspaceRef" :hidden="embedMinimized" :assistant-url="assistantEmbedUrl" :globe-url="globeEmbedUrl" />
        <div v-if="embedInteracting" class="ontology-assistant-launcher__shield" aria-hidden="true" />
      </div>
      <button type="button" class="ontology-assistant-launcher__resize" aria-label="调整本体助手大小" @pointerdown.stop="startEmbedResize" />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { Close, Minus } from "@element-plus/icons-vue";
import { useOntologyGlobalSearch } from "@/composables/ontology/useOntologyGlobalSearch";
import { getAccessTokenHeader, getLoginUsername } from "@/utils/authToken";
import { buildAgentScopeEmbedUrl } from "../utils/buildAgentScopeEmbedUrl";
import { buildCesiumGlobeEmbedUrl } from "../utils/buildCesiumGlobeEmbedUrl";
import { ONTOLOGY_ASSISTANT_SEARCH_MESSAGE, parseOntologyAssistantSearchRequest } from "../utils/parseOntologyAssistantSearchItem";
import OntologySplitWorkspace from "./OntologySplitWorkspace.vue";

const EMBED_MIN_WIDTH = 480;
const EMBED_MIN_HEIGHT = 320;
const LAUNCHER_SIZE = 30;
const LAUNCHER_DRAG_THRESHOLD = 4;
const LAUNCHER_DOCK_INSET = 8;
const LAUNCHER_DOCK_THRESHOLD = LAUNCHER_SIZE;

type LauncherDockSide = "left" | "right" | "top" | "bottom";
const { searchAndOpenOntologyKeyword } = useOntologyGlobalSearch();
const splitWorkspaceRef = ref<{ getAssistantFrame: () => HTMLIFrameElement | null } | null>(null);

/** 打开弹窗时按 DOMAIN_CONFIG 与当前登录用户拼装的本体助手 iframe 地址。 */
const assistantEmbedUrl = ref("");
/** 打开弹窗时按 DOMAIN_CONFIG 读取的地球 iframe 地址。 */
const globeEmbedUrl = ref("");
const embedMounted = ref(false);
const embedMinimized = ref(false);
const embedInteracting = ref(false);
const embedLeft = ref(0);
const embedTop = ref(0);
const embedWidth = ref(0);
const embedHeight = ref(0);

const launcherDocked = ref(true);
const launcherDockSide = ref<LauncherDockSide>("right");
const launcherRevealed = ref(false);
const launcherDragging = ref(false);
const launcherPositionReady = ref(false);
const launcherLeft = ref(0);
const launcherTop = ref(0);

let dragPointerId: number | null = null;
let resizePointerId: number | null = null;
let dragOriginX = 0;
let dragOriginY = 0;
let dragStartLeft = 0;
let dragStartTop = 0;
let resizeOriginX = 0;
let resizeOriginY = 0;
let resizeStartWidth = 0;
let resizeStartHeight = 0;
let launcherPointerId: number | null = null;
let launcherOriginX = 0;
let launcherOriginY = 0;
let launcherStartLeft = 0;
let launcherStartTop = 0;
let launcherMoved = false;

const embedPanelStyle = computed(() => ({
  left: `${embedLeft.value}px`,
  top: `${embedTop.value}px`,
  width: `${embedWidth.value}px`,
  height: `${embedHeight.value}px`,
}));

const launcherStyle = computed(() => {
  if (!launcherPositionReady.value) return {};
  return {
    left: `${launcherLeft.value}px`,
    top: `${launcherTop.value}px`,
  };
});

const embedLauncherLabel = computed(() => {
  if (!embedMounted.value) return "打开本体助手";
  if (embedMinimized.value) return "恢复本体助手";
  return "本体助手已打开";
});

/**
 * @description 计算默认居中几何：宽 90vw、高 80vh。
 * @returns 默认位置与尺寸。
 */
function createDefaultEmbedGeometry(): { left: number; top: number; width: number; height: number } {
  const width = Math.max(EMBED_MIN_WIDTH, Math.round(window.innerWidth * 0.9));
  const height = Math.max(EMBED_MIN_HEIGHT, Math.round(window.innerHeight * 0.8));
  return {
    width,
    height,
    left: Math.max(0, Math.round((window.innerWidth - width) / 2)),
    top: Math.max(0, Math.round((window.innerHeight - height) / 2)),
  };
}

/**
 * @description 将面板几何限制在视口内并满足最小尺寸。
 * @param next 待写入几何。
 */
function applyEmbedGeometry(next: { left: number; top: number; width: number; height: number }): void {
  const width = Math.min(Math.max(EMBED_MIN_WIDTH, next.width), window.innerWidth);
  const height = Math.min(Math.max(EMBED_MIN_HEIGHT, next.height), window.innerHeight);
  embedWidth.value = width;
  embedHeight.value = height;
  embedLeft.value = Math.min(Math.max(0, next.left), Math.max(0, window.innerWidth - width));
  embedTop.value = Math.min(Math.max(0, next.top), Math.max(0, window.innerHeight - height));
}

/**
 * @description 读取主内容区边界，供启动按钮停靠与拖拽限制。
 * @returns 主内容区矩形；找不到时回退到视口。
 */
function readMainContentBounds(): DOMRect {
  const content = document.querySelector(".layout-content");
  if (content instanceof HTMLElement) return content.getBoundingClientRect();
  return new DOMRect(0, 0, window.innerWidth, window.innerHeight);
}

/**
 * @description 将启动按钮坐标限制在主内容区内。
 * @param left 目标 left。
 * @param top 目标 top。
 * @returns 限制后的坐标。
 */
function clampLauncherPosition(left: number, top: number): { left: number; top: number } {
  const bounds = readMainContentBounds();
  const maxLeft = Math.max(bounds.left, bounds.right - LAUNCHER_SIZE);
  const maxTop = Math.max(bounds.top, bounds.bottom - LAUNCHER_SIZE);
  return {
    left: Math.min(Math.max(bounds.left, left), maxLeft),
    top: Math.min(Math.max(bounds.top, top), maxTop),
  };
}

/**
 * @description 判断启动按钮是否靠近主内容区边缘，并返回最近一边。
 * @param left 当前 left。
 * @param top 当前 top。
 * @returns 最近停靠边；距离超过阈值时返回空。
 */
function resolveNearestLauncherDockSide(left: number, top: number): LauncherDockSide | null {
  const bounds = readMainContentBounds();
  const clamped = clampLauncherPosition(left, top);
  const distances: Array<{ side: LauncherDockSide; value: number }> = [
    { side: "left", value: clamped.left - bounds.left },
    { side: "right", value: bounds.right - LAUNCHER_SIZE - clamped.left },
    { side: "top", value: clamped.top - bounds.top },
    { side: "bottom", value: bounds.bottom - LAUNCHER_SIZE - clamped.top },
  ];
  distances.sort((leftSide, rightSide) => leftSide.value - rightSide.value);
  const nearest = distances[0];
  if (!nearest || nearest.value > LAUNCHER_DOCK_THRESHOLD) return null;
  return nearest.side;
}

/**
 * @description 将已停靠的启动按钮贴到指定边，并保留沿边位置。
 * @param side 停靠边。
 * @param alongLeft 沿边时的 left 参考。
 * @param alongTop 沿边时的 top 参考。
 */
function applyDockedLauncherPosition(side: LauncherDockSide, alongLeft: number, alongTop: number): void {
  const bounds = readMainContentBounds();
  const clamped = clampLauncherPosition(alongLeft, alongTop);
  const inset = launcherRevealed.value ? LAUNCHER_DOCK_INSET : 0;
  if (side === "left") {
    launcherLeft.value = bounds.left + inset;
    launcherTop.value = clamped.top;
    return;
  }
  if (side === "right") {
    launcherLeft.value = bounds.right - LAUNCHER_SIZE - inset;
    launcherTop.value = clamped.top;
    return;
  }
  if (side === "top") {
    launcherLeft.value = clamped.left;
    launcherTop.value = bounds.top + inset;
    return;
  }
  launcherLeft.value = clamped.left;
  launcherTop.value = bounds.bottom - LAUNCHER_SIZE - inset;
}

/**
 * @description 拖拽结束后若靠近边缘则贴边并半隐藏，否则停留在当前位置。
 * @param left 松手时的 left。
 * @param top 松手时的 top。
 */
function dockLauncherIfNearEdge(left: number, top: number): void {
  const side = resolveNearestLauncherDockSide(left, top);
  if (!side) {
    const next = clampLauncherPosition(left, top);
    launcherDocked.value = false;
    launcherLeft.value = next.left;
    launcherTop.value = next.top;
    launcherRevealed.value = true;
    return;
  }
  launcherDocked.value = true;
  launcherDockSide.value = side;
  launcherRevealed.value = true;
  applyDockedLauncherPosition(side, left, top);
}

/** @description 初始化时把启动按钮停在主内容区右侧垂直居中。 */
function placeDefaultLauncherDock(): void {
  const bounds = readMainContentBounds();
  const top = bounds.top + Math.max(0, (bounds.height - LAUNCHER_SIZE) / 2);
  launcherDocked.value = true;
  launcherDockSide.value = "right";
  launcherRevealed.value = false;
  applyDockedLauncherPosition("right", bounds.right - LAUNCHER_SIZE, top);
  launcherPositionReady.value = true;
}

/**
 * @description 按当前登录用户、access-token 与配置拼装本体助手 iframe 地址。
 * @returns 完整嵌入地址；基址或用户名缺失时可能为空。
 */
function resolveAssistantEmbedUrl(): string {
  return buildAgentScopeEmbedUrl(DOMAIN_CONFIG, {
    username: getLoginUsername(),
    accessToken: getAccessTokenHeader(),
    parentOrigin: window.location.origin,
  });
}

/**
 * @description 按 DOMAIN_CONFIG 读取 Cesium 上球 iframe 地址。
 * @returns 规范化后的地球页地址；缺失或非法时返回空串。
 */
function resolveGlobeEmbedUrl(): string {
  return buildCesiumGlobeEmbedUrl(DOMAIN_CONFIG);
}

/**
 * @description 读取本体助手页面源，用于校验 postMessage 来源。
 * @returns 助手 origin；地址缺失或非法时返回空串。
 */
function resolveAssistantOrigin(): string {
  const base = typeof DOMAIN_CONFIG.AGENT_SCOPE_URL === "string" ? DOMAIN_CONFIG.AGENT_SCOPE_URL.trim() : "";
  if (!base) return "";
  try {
    return new URL(base).origin;
  } catch {
    return "";
  }
}

/**
 * @description 接收助手结果点击，按名称和类型走全文检索后再跳转。
 * @param event 来自 iframe 的消息。
 */
function handleAssistantMessage(event: MessageEvent): void {
  const origin = resolveAssistantOrigin();
  const frame = splitWorkspaceRef.value?.getAssistantFrame() ?? null;
  if (!origin || event.origin !== origin || !frame || event.source !== frame.contentWindow) return;
  const data = event.data as { type?: unknown; item?: unknown } | null;
  if (!data || data.type !== ONTOLOGY_ASSISTANT_SEARCH_MESSAGE) return;
  const request = parseOntologyAssistantSearchRequest(data.item ?? data);
  if (!request) return;
  void searchAndOpenOntologyKeyword(request.keyword, request.searchType).then((opened) => {
    if (opened) minimizeEmbedPanel();
  });
}

/** @description 打开或恢复嵌入弹窗；已打开时保持可见。 */
function toggleEmbedPanel(): void {
  if (!embedMounted.value) {
    assistantEmbedUrl.value = resolveAssistantEmbedUrl();
    globeEmbedUrl.value = resolveGlobeEmbedUrl();
    applyEmbedGeometry(createDefaultEmbedGeometry());
    embedMounted.value = true;
    embedMinimized.value = false;
    return;
  }
  if (embedMinimized.value) {
    embedMinimized.value = false;
  }
}

/** @description 最小化嵌入弹窗，保留位置、尺寸与 iframe。 */
function minimizeEmbedPanel(): void {
  if (!embedMounted.value) return;
  embedMinimized.value = true;
  stopEmbedInteraction();
}

/** @description 关闭嵌入弹窗并销毁 iframe。 */
function closeEmbedPanel(): void {
  embedMounted.value = false;
  embedMinimized.value = false;
  assistantEmbedUrl.value = "";
  globeEmbedUrl.value = "";
  stopEmbedInteraction();
}

/** @description 悬停或焦点时完整露出停靠中的启动按钮。 */
function revealLauncher(): void {
  launcherRevealed.value = true;
  if (!launcherDocked.value || !launcherPositionReady.value) return;
  applyDockedLauncherPosition(launcherDockSide.value, launcherLeft.value, launcherTop.value);
}

/** @description 指针离开且未拖拽时恢复半隐藏。 */
function hideLauncherIfIdle(): void {
  if (launcherDragging.value) return;
  launcherRevealed.value = false;
  if (!launcherDocked.value || !launcherPositionReady.value) return;
  applyDockedLauncherPosition(launcherDockSide.value, launcherLeft.value, launcherTop.value);
}

/**
 * @description 开始拖拽主内容区启动按钮；短按仍视为点击打开。
 * @param event 指针事件。
 */
function startLauncherDrag(event: PointerEvent): void {
  if (event.button !== 0) return;
  const current = event.currentTarget;
  if (!(current instanceof HTMLElement)) return;
  const rect = current.getBoundingClientRect();
  launcherPointerId = event.pointerId;
  launcherOriginX = event.clientX;
  launcherOriginY = event.clientY;
  launcherStartLeft = rect.left;
  launcherStartTop = rect.top;
  launcherMoved = false;
  current.setPointerCapture(event.pointerId);
  window.addEventListener("pointermove", handleLauncherPointerMove);
  window.addEventListener("pointerup", handleLauncherPointerUp);
  window.addEventListener("pointercancel", handleLauncherPointerUp);
}

/**
 * @description 处理启动按钮拖拽过程中的指针移动。
 * @param event 指针事件。
 */
function handleLauncherPointerMove(event: PointerEvent): void {
  if (launcherPointerId !== event.pointerId) return;
  const deltaX = event.clientX - launcherOriginX;
  const deltaY = event.clientY - launcherOriginY;
  if (!launcherMoved && Math.hypot(deltaX, deltaY) < LAUNCHER_DRAG_THRESHOLD) return;
  launcherMoved = true;
  launcherDragging.value = true;
  launcherDocked.value = false;
  launcherRevealed.value = true;
  const next = clampLauncherPosition(launcherStartLeft + deltaX, launcherStartTop + deltaY);
  launcherLeft.value = next.left;
  launcherTop.value = next.top;
}

/**
 * @description 结束启动按钮拖拽；未移动时打开或恢复弹窗。
 * @param event 指针事件。
 */
function handleLauncherPointerUp(event: PointerEvent): void {
  if (launcherPointerId !== event.pointerId) return;
  const moved = launcherMoved;
  if (moved) dockLauncherIfNearEdge(launcherLeft.value, launcherTop.value);
  stopLauncherInteraction();
  if (!moved) toggleEmbedPanel();
}

/** @description 移除启动按钮拖拽监听并清除拖拽态。 */
function stopLauncherInteraction(): void {
  launcherPointerId = null;
  launcherMoved = false;
  launcherDragging.value = false;
  window.removeEventListener("pointermove", handleLauncherPointerMove);
  window.removeEventListener("pointerup", handleLauncherPointerUp);
  window.removeEventListener("pointercancel", handleLauncherPointerUp);
}

/**
 * @description 开始通过标题栏拖拽面板。
 * @param event 指针事件。
 */
function startEmbedDrag(event: PointerEvent): void {
  if (event.button !== 0 || embedMinimized.value) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest(".ontology-assistant-launcher__action")) return;
  dragPointerId = event.pointerId;
  dragOriginX = event.clientX;
  dragOriginY = event.clientY;
  dragStartLeft = embedLeft.value;
  dragStartTop = embedTop.value;
  embedInteracting.value = true;
  window.addEventListener("pointermove", handleEmbedPointerMove);
  window.addEventListener("pointerup", handleEmbedPointerUp);
  window.addEventListener("pointercancel", handleEmbedPointerUp);
}

/**
 * @description 开始通过右下角手柄缩放面板。
 * @param event 指针事件。
 */
function startEmbedResize(event: PointerEvent): void {
  if (event.button !== 0 || embedMinimized.value) return;
  resizePointerId = event.pointerId;
  resizeOriginX = event.clientX;
  resizeOriginY = event.clientY;
  resizeStartWidth = embedWidth.value;
  resizeStartHeight = embedHeight.value;
  embedInteracting.value = true;
  window.addEventListener("pointermove", handleEmbedPointerMove);
  window.addEventListener("pointerup", handleEmbedPointerUp);
  window.addEventListener("pointercancel", handleEmbedPointerUp);
}

/**
 * @description 处理拖拽或缩放过程中的指针移动。
 * @param event 指针事件。
 */
function handleEmbedPointerMove(event: PointerEvent): void {
  if (dragPointerId === event.pointerId) {
    applyEmbedGeometry({
      left: dragStartLeft + (event.clientX - dragOriginX),
      top: dragStartTop + (event.clientY - dragOriginY),
      width: embedWidth.value,
      height: embedHeight.value,
    });
    return;
  }
  if (resizePointerId === event.pointerId) {
    applyEmbedGeometry({
      left: embedLeft.value,
      top: embedTop.value,
      width: resizeStartWidth + (event.clientX - resizeOriginX),
      height: resizeStartHeight + (event.clientY - resizeOriginY),
    });
  }
}

/**
 * @description 结束拖拽或缩放交互。
 * @param event 指针事件。
 */
function handleEmbedPointerUp(event: PointerEvent): void {
  if (event.pointerId !== dragPointerId && event.pointerId !== resizePointerId) return;
  stopEmbedInteraction();
}

/** @description 移除全局面板指针监听并清除交互态。 */
function stopEmbedInteraction(): void {
  dragPointerId = null;
  resizePointerId = null;
  embedInteracting.value = false;
  window.removeEventListener("pointermove", handleEmbedPointerMove);
  window.removeEventListener("pointerup", handleEmbedPointerUp);
  window.removeEventListener("pointercancel", handleEmbedPointerUp);
}

/** @description 窗口尺寸变化时把启动按钮重新限制在主内容区，已贴边则沿原边停靠。 */
function handleWindowResize(): void {
  if (!launcherPositionReady.value) return;
  if (launcherDocked.value) {
    applyDockedLauncherPosition(launcherDockSide.value, launcherLeft.value, launcherTop.value);
    return;
  }
  const next = clampLauncherPosition(launcherLeft.value, launcherTop.value);
  launcherLeft.value = next.left;
  launcherTop.value = next.top;
}

onMounted(() => {
  window.addEventListener("message", handleAssistantMessage);
  window.addEventListener("resize", handleWindowResize);
  void nextTick(() => {
    placeDefaultLauncherDock();
  });
});

onBeforeUnmount(() => {
  window.removeEventListener("message", handleAssistantMessage);
  window.removeEventListener("resize", handleWindowResize);
  stopEmbedInteraction();
  stopLauncherInteraction();
});
</script>

<style lang="scss">
.ontology-assistant-launcher {
  position: fixed;
  z-index: 3900;
  display: grid;
  width: 30px;
  height: 30px;
  padding: 0;
  place-items: center;
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  color: var(--aircas-color-text-primary);
  background: color-mix(in srgb, var(--aircas-color-primary) 60%, transparent);
  box-shadow: 0 8px 20px var(--aircas-color-border-light);
  cursor: grab;
  touch-action: none;
}
.ontology-assistant-launcher.is-docked:not(.is-positioned) {
  top: 50%;
  right: 0;
  transform: translateX(50%) translateY(-50%);
}
.ontology-assistant-launcher.is-docked:not(.is-positioned).is-revealed,
.ontology-assistant-launcher.is-docked:not(.is-positioned):hover,
.ontology-assistant-launcher.is-docked:not(.is-positioned):focus-visible {
  right: 8px;
  transform: translateX(0) translateY(-50%);
}
.ontology-assistant-launcher.is-positioned.is-docked.is-dock-right:not(.is-revealed):not(.is-dragging) {
  transform: translateX(50%);
}
.ontology-assistant-launcher.is-positioned.is-docked.is-dock-left:not(.is-revealed):not(.is-dragging) {
  transform: translateX(-50%);
}
.ontology-assistant-launcher.is-positioned.is-docked.is-dock-top:not(.is-revealed):not(.is-dragging) {
  transform: translateY(-50%);
}
.ontology-assistant-launcher.is-positioned.is-docked.is-dock-bottom:not(.is-revealed):not(.is-dragging) {
  transform: translateY(50%);
}
.ontology-assistant-launcher.is-positioned.is-docked.is-revealed,
.ontology-assistant-launcher.is-positioned.is-docked:hover,
.ontology-assistant-launcher.is-positioned.is-docked:focus-visible,
.ontology-assistant-launcher.is-positioned.is-dragging {
  transform: none;
}
.ontology-assistant-launcher.is-dragging {
  cursor: grabbing;
}
.ontology-assistant-launcher svg {
  width: 25px;
  height: 25px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.ontology-assistant-launcher:hover,
.ontology-assistant-launcher:focus-visible {
  border-color: var(--aircas-color-primary);
  color: var(--aircas-color-primary);
  outline: none;
}
.ontology-assistant-launcher__panel {
  position: fixed;
  z-index: 4000;
  display: flex;
  flex-direction: column;
  min-width: 480px;
  min-height: 320px;
  overflow: hidden;
  border: 1px solid var(--aircas-color-border);
  border-radius: 10px;
  background: var(--aircas-color-panel-background-deep);
  box-shadow: 0 16px 40px color-mix(in srgb, #000 45%, transparent);
}
.ontology-assistant-launcher__panel.is-minimized {
  display: none;
}
.ontology-assistant-launcher__header {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  height: 44px;
  padding: 0 10px 0 14px;
  border-bottom: 1px solid var(--aircas-color-border-light);
  color: var(--aircas-color-text-primary);
  background: var(--aircas-color-card-background);
  cursor: move;
  user-select: none;
  touch-action: none;
}
.ontology-assistant-launcher__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 600;
}
.ontology-assistant-launcher__actions {
  display: inline-flex;
  gap: 4px;
}
.ontology-assistant-launcher__action {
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
.ontology-assistant-launcher__action:hover,
.ontology-assistant-launcher__action:focus-visible {
  color: var(--aircas-color-primary);
  background: var(--aircas-color-hover);
  outline: none;
}
.ontology-assistant-launcher__body {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 0;
  background: var(--aircas-color-card-background);
}
.ontology-assistant-launcher__shield {
  position: absolute;
  inset: 0;
  z-index: 1;
  cursor: inherit;
}
.ontology-assistant-launcher__panel.is-interacting .ontology-assistant-launcher__shield {
  cursor: move;
}
.ontology-assistant-launcher__resize {
  position: absolute;
  right: 0;
  bottom: 0;
  z-index: 2;
  width: 18px;
  height: 18px;
  border: 0;
  border-radius: 0 0 10px 0;
  background:
    linear-gradient(135deg, transparent 0 45%, var(--aircas-color-border) 45% 55%, transparent 55% 70%, var(--aircas-color-border) 70% 80%, transparent 80%),
    transparent;
  cursor: nwse-resize;
  touch-action: none;
}
</style>
