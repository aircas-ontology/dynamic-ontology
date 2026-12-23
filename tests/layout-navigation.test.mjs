import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse, compileScript } from "@vue/compiler-sfc";

test("menu supports collapse and shows space management without a home entry", () => {
  const source = readFileSync(new URL("../src/layout/components/NavigationMenu.vue", import.meta.url), "utf8");
  const { descriptor } = parse(source);
  const compiled = compileScript(descriptor, { id: "navigation" });
  assert.match(compiled.content, /update:collapsed/);
  assert.doesNotMatch(source, /index="\/workspace"/);
  assert.match(source, /index="\/workspace\/ontology-space-management"/);
  assert.match(source, /<el-menu\b/);
});

test("menu includes full text search entry with named route", () => {
  const source = readFileSync(new URL("../src/layout/components/NavigationMenu.vue", import.meta.url), "utf8");
  assert.match(source, /全文检索/);
  assert.match(source, /name:\s*['"]FullTextSearch['"]/);
});

test("browse menus use distinct icons and precede management entries", () => {
  const source = readFileSync(new URL("../src/layout/components/NavigationMenu.vue", import.meta.url), "utf8");
  assert.match(source, /ontology-space-browse[\s\S]*ontology-space-management[\s\S]*theme-space-browse[\s\S]*theme-space-management/);
  assert.match(source, /Monitor/);
  assert.match(source, /Files/);
  assert.doesNotMatch(source, /\bView\b/);
});

test("breadcrumb shows a location pin and current page without a home crumb", () => {
  const source = readFileSync(new URL("../src/layout/components/BreadcrumbBar.vue", import.meta.url), "utf8");
  assert.match(source, /<Location/);
  assert.match(source, /breadcrumb-bar__pin/);
  assert.doesNotMatch(source, />首页</);
  assert.doesNotMatch(source, /公共消息/);
});

test("breadcrumb adds 创建主题 after the current space name and follows the entry path", () => {
  const source = readFileSync(new URL("../src/layout/components/BreadcrumbBar.vue", import.meta.url), "utf8");
  assert.match(source, /OntologySubspaceCreate/);
  assert.match(source, /创建主题/);
  assert.match(source, /isSubspaceCreate[\s\S]*创建主题/);
  assert.match(source, /v-if="!isFromThemeSpace"[\s\S]*OntologySpaceManagementDetail/);
  assert.match(source, /isSpaceDetail[\s\S]*spaceEntryTarget/);
  assert.match(source, /theme-space-management/);
  assert.match(source, /主题管理/);
});

test("theme space object details keep the theme breadcrumb context", () => {
  const breadcrumb = readFileSync(new URL("../src/layout/components/BreadcrumbBar.vue", import.meta.url), "utf8");
  const objectWorkspace = readFileSync(new URL("../src/views/ObjectWorkspacePanel/index.vue", import.meta.url), "utf8");
  const objectDetail = readFileSync(new URL("../src/views/OntologyObjectDetail/index.vue", import.meta.url), "utf8");
  assert.match(breadcrumb, /isObjectDetail[\s\S]*spaceEntryTarget/);
  assert.match(breadcrumb, /objectSpaceDetailTarget/);
  assert.match(objectWorkspace, /route\.query\.from === "theme-space-management"/);
  assert.match(objectDetail, /route\.query\.from === "theme-space-management"/);
});

test("chat launcher opens a resizable assistant popup with a collapsed globe drawer", () => {
  const layout = readFileSync(new URL("../src/layout/index.vue", import.meta.url), "utf8");
  const navigation = readFileSync(new URL("../src/layout/components/NavigationMenu.vue", import.meta.url), "utf8");
  const launcher = readFileSync(new URL("../src/layout/components/OntologyAssistantLauncher.vue", import.meta.url), "utf8");
  const split = readFileSync(new URL("../src/layout/components/OntologySplitWorkspace.vue", import.meta.url), "utf8");
  const runtimeConfig = readFileSync(new URL("../src/types/global/runtimeConfigType.ts", import.meta.url), "utf8");

  assert.match(layout, /<OntologyAssistantLauncher v-if="!isEmbedded" \/>/);
  assert.doesNotMatch(navigation, /embed-launcher/);
  assert.doesNotMatch(navigation, /embed-panel/);
  assert.match(launcher, /class="ontology-assistant-launcher"/);
  assert.match(launcher, /class="ontology-assistant-launcher__panel"/);
  assert.match(launcher, /<OntologySplitWorkspace\b/);
  assert.match(launcher, /<Teleport to="body">/);
  assert.match(launcher, /function resolveAssistantEmbedUrl/);
  assert.match(launcher, /function resolveGlobeEmbedUrl/);
  assert.match(launcher, /buildAgentScopeEmbedUrl\(DOMAIN_CONFIG,\s*\{[\s\S]*?username: getLoginUsername\(\)[\s\S]*?accessToken: getAccessTokenHeader\(\)/);
  assert.match(launcher, /buildCesiumGlobeEmbedUrl\(DOMAIN_CONFIG\)/);
  assert.match(launcher, /parentOrigin: window\.location\.origin/);
  assert.match(launcher, /searchAndOpenOntologyKeyword/);
  assert.match(launcher, /if \(opened\) minimizeEmbedPanel\(\)/);
  assert.match(launcher, /ONTOLOGY_ASSISTANT_SEARCH_MESSAGE/);
  assert.match(launcher, /getAccessTokenHeader/);
  assert.match(launcher, /assistantEmbedUrl\.value = resolveAssistantEmbedUrl\(\)/);
  assert.match(launcher, /globeEmbedUrl\.value = resolveGlobeEmbedUrl\(\)/);
  assert.match(launcher, /getLoginUsername/);
  assert.doesNotMatch(launcher, /AGENT_SCOPE_USER/);
  assert.doesNotMatch(launcher, /http:\/\/172\.16\.18\.181:18080\//);
  assert.match(launcher, /function startEmbedDrag/);
  assert.match(launcher, /function startEmbedResize/);
  assert.match(launcher, /function minimizeEmbedPanel/);
  assert.match(launcher, /function closeEmbedPanel/);
  assert.match(launcher, /aria-label="调整本体助手大小"/);
  assert.match(launcher, /aria-label="最小化本体助手"/);
  assert.match(launcher, /aria-label="关闭本体助手"/);
  assert.match(launcher, /function startLauncherDrag/);
  assert.match(launcher, /function resolveNearestLauncherDockSide/);
  assert.match(launcher, /function dockLauncherIfNearEdge/);
  assert.match(launcher, /function applyDockedLauncherPosition/);
  assert.match(launcher, /dockLauncherIfNearEdge\(/);
  assert.match(launcher, /is-docked/);
  assert.match(launcher, /is-revealed/);
  assert.match(launcher, /is-dock-left/);
  assert.match(launcher, /is-dock-right/);
  assert.match(launcher, /is-dock-top/);
  assert.match(launcher, /is-dock-bottom/);
  assert.match(launcher, /EMBED_MIN_WIDTH = 480/);
  assert.match(launcher, /EMBED_MIN_HEIGHT = 320/);
  assert.match(launcher, /M5 6\.5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3v-3H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z/);
  assert.doesNotMatch(launcher, /aria-label="打开地球分屏"/);
  assert.doesNotMatch(launcher, /function hideSplitWorkspace/);
  assert.doesNotMatch(launcher, /<el-dialog\b/);
  assert.doesNotMatch(navigation, /ai-assistant-launcher/);
  assert.doesNotMatch(navigation, /assistantVisible/);
  assert.doesNotMatch(layout, /v-model:assistant-visible/);
  assert.match(layout, /<AiAssistantDrawer v-if="!isEmbedded" v-model="assistantVisible" \/>/);
  const launcherStyle = launcher.match(/\.ontology-assistant-launcher \{[^}]*\}/)?.[0] ?? "";
  assert.match(launcherStyle, /position:\s*fixed;/);
  assert.match(launcher, /translateX\(50%\)/);
  assert.match(launcher, /translateX\(-50%\)/);
  assert.match(launcher, /translateY\(50%\)/);
  assert.match(launcher, /translateY\(-50%\)/);
  const panelStyle = launcher.match(/\.ontology-assistant-launcher__panel \{[^}]*\}/)?.[0] ?? "";
  assert.match(panelStyle, /position:\s*fixed;/);
  assert.match(panelStyle, /min-width:\s*480px;/);
  assert.match(panelStyle, /min-height:\s*320px;/);

  assert.match(runtimeConfig, /readonly CESIUM_GLOBE_URL\?: string;/);
  assert.match(split, /class="ontology-split-workspace"/);
  assert.match(split, /<iframe\b[^>]*class="ontology-split-workspace__assistant-frame"/);
  assert.match(split, /<iframe\b[^>]*class="ontology-split-workspace__globe-frame"/);
  assert.match(split, /function collapseAssistantPane/);
  assert.match(split, /function collapseGlobePane/);
  assert.match(split, /function expandAssistantPane/);
  assert.match(split, /function expandGlobePane/);
  assert.match(split, /resolveOntologySplitPaneState/);
  assert.match(split, /syncSplitPaneState\("left"\)/);
  assert.match(split, /syncSplitPaneState\("right"\)/);
  assert.match(split, /is-collapsed/);
  assert.match(split, /is-hidden/);
  assert.match(split, /const rightCollapsed = ref\(true\)/);
  assert.match(split, /rightCollapsed\.value = true/);
  assert.match(split, /aria-label="展开地球"/);
  assert.match(split, /ontology-split-workspace__globe-icon/);
  assert.doesNotMatch(split, /aria-label="关闭分屏"/);
  assert.doesNotMatch(split, /shouldClose/);
  assert.doesNotMatch(split, /emit\("close"\)/);
  const splitStyle = split.match(/\.ontology-split-workspace \{[^}]*\}/)?.[0] ?? "";
  assert.match(splitStyle, /position:\s*relative;/);
  assert.doesNotMatch(splitStyle, /position:\s*fixed;/);
  const domainConfig = readFileSync(new URL("../public/configs/domainConfig.js", import.meta.url), "utf8");
  assert.match(domainConfig, /CESIUM_GLOBE_URL:\s*"http:\/\/192\.168\.147\.119:9100\/"/);
});

test("AI assistant drawer remains available without a sidebar launcher entry", () => {
  const navigation = readFileSync(new URL("../src/layout/components/NavigationMenu.vue", import.meta.url), "utf8");
  const drawer = readFileSync(new URL("../src/layout/components/AiAssistantDrawer.vue", import.meta.url), "utf8");
  assert.doesNotMatch(navigation, /打开 AI 助手|关闭 AI 助手/);
  assert.match(drawer, /aria-label="AI 助手"/);
  assert.match(drawer, /useAiAssistantChat/);
});
