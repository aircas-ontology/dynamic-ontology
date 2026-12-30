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

test("menu includes user permission entry after application management", () => {
  const source = readFileSync(new URL("../src/layout/components/NavigationMenu.vue", import.meta.url), "utf8");
  assert.match(source, /应用管理[\s\S]*用户权限/);
  assert.match(source, /name:\s*['"]UserPermission['"]/);
  assert.match(source, /v-if="showUserPermissionMenu"/);
});

test("menu includes system log entry after user permission for platform admin", () => {
  const source = readFileSync(new URL("../src/layout/components/NavigationMenu.vue", import.meta.url), "utf8");
  assert.match(source, /用户权限[\s\S]*系统日志/);
  assert.match(source, /name:\s*['"]SystemLog['"]/);
  assert.match(source, /v-if="showSystemLogMenu"/);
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

test("main content opens a draggable resizable embed panel from a semi-hidden launcher", () => {
  const layout = readFileSync(new URL("../src/layout/index.vue", import.meta.url), "utf8");
  const navigation = readFileSync(new URL("../src/layout/components/NavigationMenu.vue", import.meta.url), "utf8");
  const launcher = readFileSync(new URL("../src/layout/components/OntologyAssistantLauncher.vue", import.meta.url), "utf8");

  assert.match(layout, /<OntologyAssistantLauncher v-if="!isEmbedded" \/>/);
  assert.doesNotMatch(navigation, /embed-launcher/);
  assert.doesNotMatch(navigation, /embed-panel/);
  assert.match(launcher, /class="ontology-assistant-launcher"/);
  assert.match(launcher, /class="ontology-assistant-launcher__panel"/);
  assert.match(launcher, /<Teleport to="body">/);
  assert.match(launcher, /<iframe\b[^>]*class="ontology-assistant-launcher__frame"/);
  assert.match(launcher, /function resolveAssistantEmbedUrl/);
  assert.match(launcher, /buildAgentScopeEmbedUrl\(DOMAIN_CONFIG,\s*\{[\s\S]*?username: getLoginUsername\(\)[\s\S]*?accessToken: getAccessTokenHeader\(\)/);
  assert.match(launcher, /parentOrigin: window\.location\.origin/);
  assert.match(launcher, /searchAndOpenOntologyKeyword/);
  assert.match(launcher, /if \(opened\) minimizeEmbedPanel\(\)/);
  assert.match(launcher, /ONTOLOGY_ASSISTANT_SEARCH_MESSAGE/);
  assert.match(launcher, /getAccessTokenHeader/);
  assert.match(launcher, /embedUrl\.value = resolveAssistantEmbedUrl\(\)/);
  assert.match(launcher, /getLoginUsername/);
  assert.doesNotMatch(launcher, /AGENT_SCOPE_USER/);
  assert.doesNotMatch(launcher, /http:\/\/172\.16\.18\.181:18080\//);
  assert.match(launcher, /function minimizeEmbedPanel/);
  assert.match(launcher, /function startEmbedDrag/);
  assert.match(launcher, /function startEmbedResize/);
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
  assert.match(launcher, /window\.innerHeight \* 0\.8/);
  assert.match(launcher, /is-minimized/);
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
});

test("AI assistant drawer remains available without a sidebar launcher entry", () => {
  const navigation = readFileSync(new URL("../src/layout/components/NavigationMenu.vue", import.meta.url), "utf8");
  const drawer = readFileSync(new URL("../src/layout/components/AiAssistantDrawer.vue", import.meta.url), "utf8");
  assert.doesNotMatch(navigation, /打开 AI 助手|关闭 AI 助手/);
  assert.match(drawer, /aria-label="AI 助手"/);
  assert.match(drawer, /useAiAssistantChat/);
});
