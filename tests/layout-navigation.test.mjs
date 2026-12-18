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

test("sidebar opens a draggable resizable embed panel from a bottom launcher button", () => {
  const layout = readFileSync(new URL("../src/layout/index.vue", import.meta.url), "utf8");
  const navigation = readFileSync(new URL("../src/layout/components/NavigationMenu.vue", import.meta.url), "utf8");

  assert.match(navigation, /class="navigation-menu__embed-launcher"/);
  assert.match(navigation, /class="navigation-menu__embed-panel"/);
  assert.match(navigation, /<Teleport to="body">/);
  assert.match(navigation, /<iframe\b[^>]*class="navigation-menu__embed-frame"/);
  assert.match(navigation, /function resolveSidebarEmbedUrl/);
  assert.match(navigation, /buildAgentScopeEmbedUrl\(DOMAIN_CONFIG,\s*\{[\s\S]*?username: getLoginUsername\(\)[\s\S]*?accessToken: getAccessTokenHeader\(\)/);
  assert.match(navigation, /parentOrigin: window\.location\.origin/);
  assert.match(navigation, /searchAndOpenOntologyKeyword/);
  assert.match(navigation, /ONTOLOGY_ASSISTANT_SEARCH_MESSAGE/);
  assert.match(navigation, /getAccessTokenHeader/);
  assert.match(navigation, /sidebarEmbedUrl\.value = resolveSidebarEmbedUrl\(\)/);
  assert.match(navigation, /getLoginUsername/);
  assert.doesNotMatch(navigation, /AGENT_SCOPE_USER/);
  assert.doesNotMatch(navigation, /http:\/\/172\.16\.18\.181:18080\//);
  assert.match(navigation, /function minimizeEmbedPanel/);
  assert.match(navigation, /function startEmbedDrag/);
  assert.match(navigation, /function startEmbedResize/);
  assert.match(navigation, /window\.innerHeight \* 0\.8/);
  assert.match(navigation, /is-minimized/);
  assert.doesNotMatch(navigation, /<el-dialog\b/);
  assert.doesNotMatch(navigation, /ai-assistant-launcher/);
  assert.doesNotMatch(navigation, /assistantVisible/);
  assert.doesNotMatch(layout, /v-model:assistant-visible/);
  assert.match(layout, /<AiAssistantDrawer v-if="!isEmbedded" v-model="assistantVisible" \/>/);
  assert.match(navigation, /\.navigation-menu \{\s*position: relative;/);
  const launcherStyle = navigation.match(/\.navigation-menu__embed-launcher \{[^}]*\}/)?.[0] ?? "";
  assert.match(launcherStyle, /bottom:\s*24px;/);
  assert.match(launcherStyle, /left:\s*50%;/);
});

test("AI assistant drawer remains available without a sidebar launcher entry", () => {
  const navigation = readFileSync(new URL("../src/layout/components/NavigationMenu.vue", import.meta.url), "utf8");
  const drawer = readFileSync(new URL("../src/layout/components/AiAssistantDrawer.vue", import.meta.url), "utf8");
  assert.doesNotMatch(navigation, /打开 AI 助手|关闭 AI 助手/);
  assert.match(drawer, /aria-label="AI 助手"/);
  assert.match(drawer, /useAiAssistantChat/);
});
