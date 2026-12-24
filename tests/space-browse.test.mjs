import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compile } from "@vue/compiler-dom";
import { parse } from "@vue/compiler-sfc";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import { createMemoryHistory, createRouter } from "vue-router";
import * as permissions from "../src/utils/spacePermissions.ts";
import { workspaceRoutes } from "../src/router/modules/workspaceRoutes.ts";

for (const domain of ["Ontology", "Theme"]) {
  test(`${domain} browsing has a separate route sharing the management page`, () => {
    const router = createRouter({ history: createMemoryHistory(), routes: workspaceRoutes });
    const route = router.resolve({ name: `${domain}SpaceBrowse` });
    assert.equal(route.path, `/workspace/${domain.toLowerCase()}-space-browse`);
    const record = route.matched.at(-1);
    assert.deepEqual(record.props.default, { browseOnly: true });
    const management = router.resolve({ name: `${domain}SpaceManagement` }).matched.at(-1);
    assert.equal(String(record.components.default), String(management.components.default));
  });
}

/**
 * @description Render the real actions template with lightweight control stubs.
 * @param {boolean} browseOnly Whether only entry actions are allowed.
 * @returns {Promise<string>} Rendered action markup.
 */
async function renderSpaceActions(browseOnly) {
  const source = readFileSync(new URL("../src/views/OntologySpaceManagement/components/SpaceActions.vue", import.meta.url), "utf8");
  const template = parse(source).descriptor.template.content;
  const render = new Function("Vue", compile(template, { mode: "function", prefixIdentifiers: true }).code)(Vue);
  const app = Vue.createSSRApp({
    setup: () => ({
      browseOnly,
      canEnterSpace: permissions.canEnterSpace,
      login: { role: "PLATFORM_ADMIN" },
      access: { read: true, write: true },
      space: {},
      gradient: false,
      Right: {},
      Edit: {},
      ArrowDown: {},
      command: () => {},
    }),
    render,
  });
  for (const name of ["ArrowDown", "el-button", "el-dropdown", "el-icon", "el-dropdown-menu", "el-dropdown-item"]) {
    app.component(name, {
      setup:
        (_, { slots }) =>
        () =>
          Vue.h("div", slots.default?.()),
    });
  }
  return renderToString(app);
}

test("browse actions offer only entry and management keeps its controls", async () => {
  const browse = await renderSpaceActions(true);
  assert.match(browse, /进入/);
  assert.doesNotMatch(browse, /导出|编辑|更多|删除|应用展示/);
  const management = await renderSpaceActions(false);
  assert.match(management, /进入/);
  assert.match(management, /编辑/);
  assert.match(management, /更多/);
  assert.doesNotMatch(management, /应用展示/);
});

/**
 * @description Compile a real page template while stubbing external controls and requests.
 * @param {string} file Page template path.
 * @param {object} context Page state for rendering.
 * @returns {Promise<string>} Rendered page markup.
 */
async function renderPageTemplate(file, context) {
  const template = parse(readFileSync(new URL(file, import.meta.url), "utf8")).descriptor.template.content;
  const render = new Function("Vue", compile(template, { mode: "function", prefixIdentifiers: true }).code)(Vue);
  const app = Vue.createSSRApp({ render: () => render({ canEnterSpace: permissions.canEnterSpace, ...context }, []) });
  const names = new Set(Array.from(template.matchAll(/<([A-Za-z][\w-]*)/g), (match) => match[1]));
  for (const name of names) {
    if (!name.includes("-") && name[0] === name[0].toLowerCase()) continue;
    app.component(name, {
      props: ["showCreate", "browseOnly"],
      setup:
        (props, { slots }) =>
        () => {
          if (name === "el-dialog") return null;
          if (name === "WelcomePanel") return Vue.h("div", props.showCreate ? "新建空间" : "欢迎");
          return Vue.h("div", slots.default?.({ row: context.pagedSpaces?.[0] }));
        },
    });
  }
  return renderToString(app);
}

for (const file of ["../src/views/OntologySpaceManagement/components/SpaceTableView.vue", "../src/views/ThemeSpaceManagement/index.vue"]) {
  test(file + " marks only managed names with an admin badge instead of a role column", async () => {
    const login = {
      spacePermissions: [
        { spaceId: 1, role: "SPACE_ADMIN" },
        { spaceId: 2, role: "EDITOR", permissions: ["SPACE_WRITE"] },
      ],
    };
    for (const [id, loginPermissions, expected] of [
      ["1", login, "管理员"],
      ["2", login, "普通用户"],
      ["3", login, "普通用户"],
      ["2", { role: "PLATFORM_ADMIN" }, "管理员"],
    ]) {
      const item = { id, displayName: "demo", metrics: {} };
      const context = {
        browseOnly: false,
        viewMode: "table",
        spaces: [item],
        pagedSpaces: [item],
        filteredSpaces: [item],
        stats: [],
        loginPermissions,
        resolveSpaceMembership: permissions.resolveSpaceMembership,
        spaceRow: (row) => row,
        asThemeSpace: (row) => row,
        getThemeAccess: () => ({ read: true, write: true }),
      };
      const html = await renderPageTemplate(file, context);
      assert.doesNotMatch(html, /用户类型|普通用户/);
      if (expected === "管理员") assert.match(html, /demo<\/strong>\s*<span[^>]*title="管理员"[^>]*>管<\/span>/);
      else assert.doesNotMatch(html, /管理员|>管</);
      const browse = await renderPageTemplate(file, { ...context, browseOnly: true });
      assert.doesNotMatch(browse, /用户类型|管理员|普通用户|>管</);
    }
  });
}
for (const viewMode of ["card", "table"]) {
  test(`theme ${viewMode} browsing opens the space from the item and keeps unavailable app display`, async () => {
    const space = { id: "one", displayName: "示例主题", apiName: "demo", metrics: {} };
    const context = {
      browseOnly: true,
      viewMode,
      stats: [],
      filteredSpaces: [space],
      pagedSpaces: [space],
      loginPermissions: {},
      resolveSpaceMembership: permissions.resolveSpaceMembership,
      getThemeAccess: () => ({ read: true, write: true }),
      asThemeSpace: (row) => row,
    };
    const html = await renderPageTemplate("../src/views/ThemeSpaceManagement/index.vue", context);
    if (viewMode === "card") assert.doesNotMatch(html, /进入/);
    else assert.match(html, /进入.*应用展示.*获取接口文档/s);
    assert.doesNotMatch(html, /导出/);
    assert.match(html, /应用展示/);
    assert.match(html, /获取接口文档/);
    assert.doesNotMatch(html, /新建空间|编辑|更多|打开新手引导/);
    const management = await renderPageTemplate("../src/views/ThemeSpaceManagement/index.vue", { ...context, browseOnly: false });
    assert.match(management, /进入/);
    assert.match(management, /编辑/);
    assert.match(management, /更多/);
    assert.match(management, /新建空间/);
    assert.match(management, /获取接口文档/);
    assert.doesNotMatch(management, /应用展示/);
  });
}

test("browse cards retain their original navigation and tables omit row handlers", () => {
  const card = readFileSync(new URL("../src/views/OntologySpaceManagement/components/SpaceCardGrid.vue", import.meta.url), "utf8");
  const table = readFileSync(new URL("../src/views/OntologySpaceManagement/components/SpaceTableView.vue", import.meta.url), "utf8");
  const theme = readFileSync(new URL("../src/views/ThemeSpaceManagement/index.vue", import.meta.url), "utf8");
  assert.match(card, /openBrowseSpace\(space, \$event\)/);
  assert.match(card, /<SpaceActions :gradient="true"[\s\S]*v-if="!browseOnly"/);
  assert.doesNotMatch(table, /@row-click|is-clickable/);
  assert.match(theme, /openBrowseThemeSpace\(space, \$event\)/);
  assert.doesNotMatch(theme, /@row-click|theme-space-table\.is-clickable/);
  assert.match(theme, /<el-button\s+v-if="!browseOnly"[^>]*data-onboarding="theme-enter"/);
});

test("browse routes preserve embedded userName when entering a space", () => {
  const ontology = readFileSync(new URL("../src/views/OntologySpaceManagement/composables/useSpaceManagementActions.ts", import.meta.url), "utf8");
  const theme = readFileSync(new URL("../src/views/ThemeSpaceManagement/index.vue", import.meta.url), "utf8");
  assert.match(ontology, /embeddedUserName/);
  assert.match(ontology, /userName: options\.embeddedUserName\(\)/);
  assert.match(theme, /isEmbedded\.value \? \{ userName: String\(route\.query\.userName\)\.trim\(\) \}/);
  assert.match(theme, /const isEmbedded = computed\(\(\) => typeof route\.query\.userName/);
});

test("browse descriptions omit export and theme app display stays unavailable", () => {
  const theme = readFileSync(new URL("../src/views/ThemeSpaceManagement/index.vue", import.meta.url), "utf8");
  const ontology = readFileSync(new URL("../src/views/OntologySpaceManagement/index.vue", import.meta.url), "utf8");
  const welcome = readFileSync(new URL("../src/views/OntologySpaceManagement/components/WelcomePanel.vue", import.meta.url), "utf8");
  const toolbar = readFileSync(new URL("../src/views/OntologySpaceManagement/components/SectionToolbar.vue", import.meta.url), "utf8");
  assert.match(theme, /@click="notifyUnavailable\('应用展示'\)"/);
  assert.match(theme, /downloadThemeSpaceApiDoc/);
  assert.match(theme, /getExportApiDocInterface/);
  assert.match(theme, /获取接口文档/);
  assert.match(theme, /<el-dialog v-model="exportDialogVisible" title="导出主题"/);
  assert.doesNotMatch(theme, /<el-dialog v-if="!browseOnly" v-model="exportDialogVisible"/);
  assert.match(ontology, /<SpaceCommandDialogs[\s\S]*v-model:export-visible="exportVisible"/);
  assert.doesNotMatch(ontology, /<SpaceCommandDialogs\s+v-if="!browseOnly"/);
  assert.match(welcome, /支持搜索、排序与进入空间/);
  assert.match(toolbar, /支持搜索、排序与进入空间/);
  assert.doesNotMatch(welcome, /支持搜索、排序、导出与进入空间/);
  assert.doesNotMatch(toolbar, /支持搜索、排序、导出与进入空间/);
});

test("theme space api doc export uses ontology api_doc export blob endpoint", () => {
  const apiSource = readFileSync(new URL("../src/apis/ontologyManageApi.ts", import.meta.url), "utf8");
  const typeSource = readFileSync(new URL("../src/types/apis/exportApiDocType.ts", import.meta.url), "utf8");
  assert.match(apiSource, /getExportApiDocInterface/);
  assert.match(apiSource, /\/ontology\/api_doc\/export/);
  assert.match(apiSource, /responseType:\s*"blob"/);
  assert.match(typeSource, /ExportApiDocParams/);
  assert.match(typeSource, /ExportApiDocFile/);
});

test("object browsing opens detail from the card or row and hides the detail button", () => {
  const list = readFileSync(new URL("../src/views/ObjectWorkspacePanel/components/OntologyObjectList.vue", import.meta.url), "utf8");
  assert.match(list, /openBrowseObjectDetail\(item, \$event\)/);
  assert.match(list, /@row-click="openBrowseObjectFromRow"/);
  assert.match(list, /<footer v-if="!browseOnly"/);
  assert.match(list, /<el-table-column v-if="!browseOnly" label="操作"/);
});

test("object browsing hides creation and guide, and passes browsing mode to the collection", async () => {
  const html = await renderPageTemplate("../src/views/OntologySpaceManagement/index.vue", {
    browseOnly: true,
    result: { items: [], total: 0, page: 1 },
    summaryStats: [],
  });
  assert.doesNotMatch(html, /新建空间|打开新手引导/);
});

for (const theme of [false, true]) {
  test((theme ? "theme" : "space") + " browse entry uses the selected row only on button click", () => {
    const space = { id: "42", displayName: "浏览", metrics: {} };
    const visits = [];
    const context = {
      browseOnly: true,
      viewMode: "table",
      spaces: [space],
      filteredSpaces: [space],
      pagedSpaces: [space],
      stats: [],
      spaceRow: (row) => row,
      asThemeSpace: (row) => row,
      getThemeAccess: () => ({ read: false }),
      canEnterSpace: permissions.canEnterSpace,
      loginPermissions: { spacePermissions: [{ spaceId: 42, permissions: ["SPACE_WRITE"] }] },
      emit: (event, action, row) => visits.push([event, action, row]),
      enterThemeSpace: (row) => visits.push(["action", "enter", row]),
      openBrowseSpaceFromRow: () => visits.push("row"),
      openBrowseThemeFromRow: () => visits.push("row"),
    };
    /**
     * @description 编译浏览页模板并保留表格插槽和点击事件。
     * @param {string} file 页面相对路径。
     * @param {object} state 模板上下文。
     * @returns {import("vue").VNode} 渲染节点。
     */
    function renderBrowseTemplate(file, state) {
      const template = parse(readFileSync(new URL("../src/views/" + file, import.meta.url), "utf8")).descriptor.template.content;
      return new Function("Vue", compile(template, { mode: "function", prefixIdentifiers: true }).code)({ ...Vue, resolveComponent: (name) => ({ name }) })(
        state,
        [],
      );
    }
    const tree = renderBrowseTemplate(theme ? "ThemeSpaceManagement/index.vue" : "OntologySpaceManagement/components/SpaceTableView.vue", context);
    const table = theme
      ? tree.children.flatMap((node) => (node.children instanceof Array ? node.children : [node])).find((node) => node.type.name === "el-table")
      : tree;
    assert.ok(table);
    table.props.onRowClick?.(space);
    assert.deepEqual(visits, []);
    const column = table.children.default().find((node) => node.props?.label === "操作");
    assert.equal(column.props.fixed, "right");
    const cell = column.children.default({ row: space })[0];
    const actions = theme
      ? cell
      : renderBrowseTemplate("OntologySpaceManagement/components/SpaceActions.vue", {
          browseOnly: cell.props["browse-only"],
          space: cell.props.space,
          access: { read: false },
          canEnterSpace: permissions.canEnterSpace,
          login: context.loginPermissions,
          $emit: (_, action) => cell.props.onAction(action),
        });
    const button = actions.children[0];
    assert.equal(button.type.name, "el-button");
    assert.ok(!button.props.disabled);
    button.props.onClick();
    assert.deepEqual(visits, [["action", "enter", space]]);
  });
}

for (const codes of [["SPACE_READ"], ["OBJECT_READ"], []]) {
  test("restricted theme entry disables both tables and removes browse card activation: " + JSON.stringify(codes), async () => {
    const space = { id: "1", displayName: "主题", metrics: {} };
    const context = {
      stats: [],
      filteredSpaces: [space],
      pagedSpaces: [space],
      asThemeSpace: (row) => row,
      getThemeAccess: () => ({ read: true, write: false }),
      resolveSpaceMembership: permissions.resolveSpaceMembership,
      loginPermissions: { spacePermissions: [{ spaceId: 1, permissions: codes }] },
    };
    for (const browseOnly of [true, false]) {
      const html = await renderPageTemplate("../src/views/ThemeSpaceManagement/index.vue", { ...context, browseOnly, viewMode: "table" });
      assert.match(html, /<div[^>]*data-onboarding="theme-enter"[^>]*disabled[^>]*>→ 进入/);
    }
    const card = await renderPageTemplate("../src/views/ThemeSpaceManagement/index.vue", { ...context, browseOnly: true, viewMode: "card" });
    assert.doesNotMatch(card, /<article[^>]*(?:is-clickable|tabindex="0"|role="button")/);
  });
}
