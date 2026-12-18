<template>
  <aside class="navigation-menu" aria-label="主导航">
    <div class="navigation-menu__control">
      <button
        class="navigation-menu__toggle"
        type="button"
        :aria-label="collapsed ? '展开导航菜单' : '收起导航菜单'"
        :aria-expanded="!collapsed"
        @click="collapsed = !collapsed"
      >
        <el-icon><Expand v-if="collapsed" /><Fold v-else /></el-icon>
        <span v-if="!collapsed">收起菜单</span>
      </button>
    </div>
    <el-menu class="navigation-menu__list" :default-active="route.path" :collapse="collapsed" :collapse-transition="false" router>
      <el-menu-item index="/workspace/ontology-space-browse" :route="{ name: 'OntologySpaceBrowse' }">
        <el-icon><Monitor /></el-icon>
        <template #title>空间浏览</template>
      </el-menu-item>
      <el-menu-item index="/workspace/ontology-space-management" :route="{ name: 'OntologySpaceManagement' }">
        <el-icon><Box /></el-icon>
        <template #title>空间管理</template>
      </el-menu-item>
      <el-menu-item index="/workspace/theme-space-browse" :route="{ name: 'ThemeSpaceBrowse' }">
        <el-icon><Files /></el-icon>
        <template #title>主题空间浏览</template>
      </el-menu-item>
      <el-menu-item index="/workspace/theme-space-management" :route="{ name: 'ThemeSpaceManagement' }">
        <el-icon><Collection /></el-icon>
        <template #title>主题管理</template>
      </el-menu-item>
      <el-menu-item index="/workspace/full-text-search" :route="{ name: 'FullTextSearch' }">
        <el-icon><Search /></el-icon>
        <template #title>全文检索</template>
      </el-menu-item>
      <el-menu-item index="/workspace/application-management" :route="{ name: 'ApplicationManagement' }">
        <el-icon><Document /></el-icon>
        <template #title>应用管理</template>
      </el-menu-item>
    </el-menu>
    <button
      class="navigation-menu__embed-launcher"
      type="button"
      :aria-label="embedLauncherLabel"
      :aria-expanded="embedMounted && !embedMinimized"
      @click="toggleEmbedPanel"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 6.5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3v-3H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z" />
      </svg>
    </button>
    <Teleport to="body">
      <div
        v-if="embedMounted"
        class="navigation-menu__embed-panel"
        :class="{ 'is-minimized': embedMinimized, 'is-interacting': embedInteracting }"
        :style="embedPanelStyle"
        role="dialog"
        aria-label="本体助手"
        :aria-hidden="embedMinimized"
      >
        <header class="navigation-menu__embed-header" @pointerdown="startEmbedDrag">
          <strong class="navigation-menu__embed-title">本体助手</strong>
          <div class="navigation-menu__embed-actions">
            <button type="button" class="navigation-menu__embed-action" aria-label="最小化本体助手" @pointerdown.stop @click="minimizeEmbedPanel">
              <el-icon><Minus /></el-icon>
            </button>
            <button type="button" class="navigation-menu__embed-action" aria-label="关闭本体助手" @pointerdown.stop @click="closeEmbedPanel">
              <el-icon><Close /></el-icon>
            </button>
          </div>
        </header>
        <div class="navigation-menu__embed-body">
          <iframe
            v-if="sidebarEmbedUrl"
            ref="embedFrameRef"
            class="navigation-menu__embed-frame"
            :src="sidebarEmbedUrl"
            title="本体助手"
            referrerpolicy="no-referrer"
          />
          <div v-if="embedInteracting" class="navigation-menu__embed-shield" aria-hidden="true" />
        </div>
        <button type="button" class="navigation-menu__embed-resize" aria-label="调整本体助手大小" @pointerdown.stop="startEmbedResize" />
      </div>
    </Teleport>
  </aside>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { Box, Close, Collection, Document, Expand, Files, Fold, Minus, Monitor, Search } from "@element-plus/icons-vue";
import { useOntologyGlobalSearch } from "@/composables/ontology/useOntologyGlobalSearch";
import { getAccessTokenHeader, getLoginUsername } from "@/utils/authToken";
import { buildAgentScopeEmbedUrl } from "../utils/buildAgentScopeEmbedUrl";
import { ONTOLOGY_ASSISTANT_SEARCH_MESSAGE, parseOntologyAssistantSearchRequest } from "../utils/parseOntologyAssistantSearchItem";

const EMBED_MIN_WIDTH = 480;
const EMBED_MIN_HEIGHT = 320;
const collapsed = defineModel<boolean>("collapsed", { default: true });
const route = useRoute();
const { searchAndOpenOntologyKeyword } = useOntologyGlobalSearch();
const embedFrameRef = ref<HTMLIFrameElement | null>(null);

/** 打开面板时按 DOMAIN_CONFIG 与当前登录用户拼装的本体助手 iframe 地址。 */
const sidebarEmbedUrl = ref("");
const embedMounted = ref(false);
const embedMinimized = ref(false);
const embedInteracting = ref(false);
const embedLeft = ref(0);
const embedTop = ref(0);
const embedWidth = ref(0);
const embedHeight = ref(0);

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

const embedPanelStyle = computed(() => ({
  left: `${embedLeft.value}px`,
  top: `${embedTop.value}px`,
  width: `${embedWidth.value}px`,
  height: `${embedHeight.value}px`,
}));

const embedLauncherLabel = computed(() => {
  if (!embedMounted.value) return "打开嵌入应用";
  if (embedMinimized.value) return "恢复嵌入应用";
  return "嵌入应用已打开";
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
 * @description 按当前登录用户、access-token 与配置拼装本体助手 iframe 地址。
 * @returns 完整嵌入地址；基址或用户名缺失时可能为空。
 */
function resolveSidebarEmbedUrl(): string {
  return buildAgentScopeEmbedUrl(DOMAIN_CONFIG, {
    username: getLoginUsername(),
    accessToken: getAccessTokenHeader(),
    parentOrigin: window.location.origin,
  });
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
  const frame = embedFrameRef.value;
  if (!origin || event.origin !== origin || !frame || event.source !== frame.contentWindow) return;
  const data = event.data as { type?: unknown; item?: unknown } | null;
  if (!data || data.type !== ONTOLOGY_ASSISTANT_SEARCH_MESSAGE) return;
  const request = parseOntologyAssistantSearchRequest(data.item ?? data);
  if (!request) return;
  void searchAndOpenOntologyKeyword(request.keyword, request.searchType);
}

/** @description 打开或恢复嵌入面板；已打开时保持可见。 */
function toggleEmbedPanel(): void {
  if (!embedMounted.value) {
    sidebarEmbedUrl.value = resolveSidebarEmbedUrl();
    applyEmbedGeometry(createDefaultEmbedGeometry());
    embedMounted.value = true;
    embedMinimized.value = false;
    return;
  }
  if (embedMinimized.value) {
    embedMinimized.value = false;
  }
}

/** @description 最小化嵌入面板，保留位置、尺寸与 iframe。 */
function minimizeEmbedPanel(): void {
  if (!embedMounted.value) return;
  embedMinimized.value = true;
  stopEmbedInteraction();
}

/** @description 关闭嵌入面板并销毁 iframe。 */
function closeEmbedPanel(): void {
  embedMounted.value = false;
  embedMinimized.value = false;
  sidebarEmbedUrl.value = "";
  stopEmbedInteraction();
}

/**
 * @description 开始通过标题栏拖拽面板。
 * @param event 指针事件。
 */
function startEmbedDrag(event: PointerEvent): void {
  if (event.button !== 0 || embedMinimized.value) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest(".navigation-menu__embed-action")) return;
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

/** @description 移除全局指针监听并清除交互态。 */
function stopEmbedInteraction(): void {
  dragPointerId = null;
  resizePointerId = null;
  embedInteracting.value = false;
  window.removeEventListener("pointermove", handleEmbedPointerMove);
  window.removeEventListener("pointerup", handleEmbedPointerUp);
  window.removeEventListener("pointercancel", handleEmbedPointerUp);
}

onMounted(() => {
  window.addEventListener("message", handleAssistantMessage);
});

onBeforeUnmount(() => {
  window.removeEventListener("message", handleAssistantMessage);
  stopEmbedInteraction();
});
</script>

<style scoped lang="scss">
.navigation-menu {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  border-right: 1px solid var(--aircas-color-border-light);
  background-color: var(--aircas-color-background);
}
.navigation-menu__control {
  padding: 6px;
  border-bottom: 1px solid var(--aircas-color-border-light);
  background: var(--aircas-color-panel-background-deep);
}
.navigation-menu__toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 28px;
  border: 0;
  background: transparent;
  color: var(--aircas-color-text-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.navigation-menu__toggle:hover {
  background: var(--aircas-color-hover);
}
.navigation-menu__toggle:focus-visible {
  outline: 2px solid var(--aircas-color-primary);
  outline-offset: -2px;
}
.navigation-menu__list {
  flex: 1;
  width: 100%;
  min-height: 0;
  overflow-y: auto;
  border-right: 0;
}
:deep(.el-menu-item) {
  font-size: 13px;
}
:deep(.el-menu-item:focus-visible) {
  outline-offset: -2px;
}
.navigation-menu__embed-launcher {
  position: absolute;
  left: 50%;
  bottom: 24px;
  z-index: 20;
  display: grid;
  width: 30px;
  height: 30px;
  padding: 0;
  place-items: center;
  transform: translateX(-50%);
  border: 1px solid var(--aircas-color-border);
  border-radius: 8px;
  color: var(--aircas-color-text-primary);
  background: color-mix(in srgb, var(--aircas-color-primary) 60%, transparent);
  box-shadow: 0 8px 20px var(--aircas-color-border-light);
  cursor: pointer;
}
.navigation-menu__embed-launcher svg {
  width: 25px;
  height: 25px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.navigation-menu__embed-launcher:hover,
.navigation-menu__embed-launcher:focus-visible {
  border-color: var(--aircas-color-primary);
  color: var(--aircas-color-primary);
  outline: none;
}
</style>

<style lang="scss">
.navigation-menu__embed-panel {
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
.navigation-menu__embed-panel.is-minimized {
  display: none;
}
.navigation-menu__embed-header {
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
.navigation-menu__embed-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 600;
}
.navigation-menu__embed-actions {
  display: inline-flex;
  gap: 4px;
}
.navigation-menu__embed-action {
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
.navigation-menu__embed-action:hover,
.navigation-menu__embed-action:focus-visible {
  color: var(--aircas-color-primary);
  background: var(--aircas-color-hover);
  outline: none;
}
.navigation-menu__embed-body {
  position: relative;
  flex: 1;
  min-height: 0;
  background: var(--aircas-color-card-background);
}
.navigation-menu__embed-frame {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: var(--aircas-color-card-background);
}
.navigation-menu__embed-shield {
  position: absolute;
  inset: 0;
  z-index: 1;
  cursor: inherit;
}
.navigation-menu__embed-panel.is-interacting .navigation-menu__embed-shield {
  cursor: move;
}
.navigation-menu__embed-resize {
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
