import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { compile } from "@vue/compiler-dom";
import { compileScript, parse } from "@vue/compiler-sfc";
import { ModuleKind, transpileModule } from "typescript";
import * as Vue from "vue";
import * as icons from "@element-plus/icons-vue";
import { ElEmpty, ID_INJECTION_KEY } from "element-plus";
import { renderToString } from "vue/server-renderer";

/** @description 读取并解析实际 Vue 组件。 @param {string} file 源码相对路径。 @returns {object} Vue 描述符。 */
function readComponent(file) {
  return parse(readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8")).descriptor;
}

/** @description 注册控件桩，保留实际空状态组件和表格空插槽。 @param {object} app Vue 应用。 @param {string} template 原始模板。 */
function registerControls(app, template) {
  app.provide(ID_INJECTION_KEY, { prefix: 1, current: 0 });
  const names = new Set(Array.from(template.matchAll(/<([A-Za-z][\w-]*)/g), (match) => match[1]));
  for (const name of names) {
    if (!name.includes("-") && name[0] === name[0].toLowerCase()) continue;
    if (name === "el-empty") {
      app.component(name, ElEmpty);
      continue;
    }
    app.component(name, {
      inheritAttrs: false,
      props: ["data"],
      setup:
        (props, { slots }) =>
        () => {
          if (name === "el-dialog" || name.endsWith("Dialog") || name.endsWith("Drawer")) return null;
          if (name === "el-table") return Vue.h("div", { "data-table-rows": props.data.length }, props.data.length ? [] : slots.empty?.());
          return Vue.h("div", slots.default?.());
        },
    });
  }
}

/** @description 渲染真实对象组件及其计算属性，不执行浏览器生命周期。 @param {object[]} sections 分类与对象。 @param {string} viewMode 视图模式。 @returns {Promise<string>} HTML。 */
async function renderObjectList(sections, viewMode) {
  const descriptor = readComponent("views/ObjectWorkspacePanel/components/OntologyObjectList.vue");
  const compiled = compileScript(descriptor, { id: "workspace-empty-test", inlineTemplate: true });
  const { outputText } = transpileModule(compiled.content, { compilerOptions: { module: ModuleKind.CommonJS } });
  const exports = {};
  new Function("require", "exports", outputText)((id) => {
    if (id === "vue") return Vue;
    if (id === "@element-plus/icons-vue") return icons;
    throw new Error(`Unexpected import: ${id}`);
  }, exports);
  const app = Vue.createSSRApp(exports.default, { sections, viewMode, locationTarget: null });
  registerControls(app, descriptor.template.content);
  return renderToString(app);
}

/** @description 以实际页面模板渲染指定数据状态，保留 Element Plus 空状态输出。 @param {string} file 页面源码路径。 @param {object} context 查询状态。 @returns {Promise<string>} HTML。 */
async function renderWorkspace(file, context) {
  const template = readComponent(file).template.content;
  const render = new Function("Vue", compile(template, { mode: "function", prefixIdentifiers: true }).code)(Vue);
  const app = Vue.createSSRApp({ render: () => render(context, []) });
  registerControls(app, template);
  return renderToString(app);
}

/** @description 检查真实空状态仅显示一次并使用统一图标尺寸。 @param {string} html 渲染 HTML。 @param {string} description 文案。 */
function assertEmptyState(html, description) {
  assert.equal((html.match(/class="[^"]*\bel-empty\b/g) ?? []).length, 1);
  assert.ok(html.includes("width:72px"), "empty icon must have a 72px width");
  assert.ok(html.includes(description));
}

const objectItem = {
  id: "one",
  categoryId: "category",
  displayName: "示例对象",
  apiName: "sample",
  createdAt: "2026-12-07",
  metrics: { attribute: 0, relation: 0, behavior: 0, entity: 0 },
};

for (const viewMode of ["card", "table"]) {
  test(`objects ${viewMode}: missing categories and empty categories show the same empty state`, async () => {
    for (const sections of [[], [{ categoryId: "category", name: "空分类", items: [] }]]) {
      assertEmptyState(await renderObjectList(sections, viewMode), "暂无对象");
    }
  });
  test(`objects ${viewMode}: existing objects keep their content without an empty state`, async () => {
    const html = await renderObjectList([{ categoryId: "category", name: "分类", items: [objectItem] }], viewMode);
    assert.doesNotMatch(html, /暂无对象|el-empty__image/);
    assert.match(html, viewMode === "card" ? /示例对象/ : /data-table-rows="1"/);
  });
}

const functionContext = {
  runtimePanelVisible: false,
  filters: {},
  creatorOptions: [],
  FUNCTION_OPERATOR_PUBLIC_TYPE_OPTIONS: [],
  FUNCTION_OPERATOR_PUBLISH_STATUS_OPTIONS: [],
  operators: [],
  total: 0,
  loading: false,
  errorMessage: "",
};

for (const viewMode of ["card", "table"]) {
  test(`function operators ${viewMode}: empty results use the shared image size`, async () => {
    const html = await renderWorkspace("views/FunctionOperatorPanel/index.vue", { ...functionContext, viewMode });
    assertEmptyState(html, "当前空间暂无函数算子");
  });
}

test("function operators: loading and errors do not show the no-data state", async () => {
  for (const state of [{ loading: true }, { errorMessage: "查询失败" }]) {
    const html = await renderWorkspace("views/FunctionOperatorPanel/index.vue", { ...functionContext, ...state });
    assert.doesNotMatch(html, /el-empty__image|当前空间暂无函数算子/);
  }
});

test("behaviors: empty and populated lists choose the corresponding content", async () => {
  const file = "views/SpaceBehaviorWorkspace/components/BehaviorListPanel.vue";
  const context = { items: [], total: 0, SPACE_BEHAVIOR_LIST_STATUS_OPTIONS: [], SPACE_BEHAVIOR_KIND_OPTIONS: [] };
  assertEmptyState(await renderWorkspace(file, context), "暂无行为");
  assert.doesNotMatch(await renderWorkspace(file, { ...context, items: [{ id: "one" }], total: 1 }), /暂无行为|el-empty__image/);
});

test("schedules: the actual table empty slot uses the unified icon", async () => {
  const file = "views/SpaceBehaviorScheduleWorkspace/index.vue";
  const context = { strategies: [], scheduleListLoading: false, scheduleListError: "", filteredSchedules: [] };
  assertEmptyState(await renderWorkspace(file, context), "暂无调度");
  for (const state of [{ scheduleListLoading: true }, { scheduleListError: "查询失败" }, { filteredSchedules: [{ id: "one" }] }]) {
    assert.doesNotMatch(await renderWorkspace(file, { ...context, ...state }), /暂无调度|el-empty__image/);
  }
});

test("relations: list, 2D and 3D empty results keep the unified icon", async () => {
  assertEmptyState(
    await renderWorkspace("views/SpaceRelationWorkspace/index.vue", {
      relationFilter: { applied: false },
      visibleSpaceRelations: [],
      relationObjectOptions: [],
      relationViewMode: "list",
      status: "empty",
    }),
    "暂无关系类",
  );
  for (const [file, state] of [
    ["OntologyRelationGraph2d.vue", { emptyDescription: "暂无关系类" }],
    ["OntologyRelationGraph3d.vue", { contextMenu: { visible: false } }],
  ]) {
    assertEmptyState(
      await renderWorkspace(`components/${file}`, { safeItems: [], contextMenu: { visible: false }, layoutMode: "network", ...state }),
      "暂无关系类",
    );
  }
});
