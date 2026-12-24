import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { compileScript, compileTemplate, parse } from "@vue/compiler-sfc";
import { ModuleKind, transpileModule } from "typescript";
import * as Vue from "vue";
import * as icons from "@element-plus/icons-vue";

const source = readFileSync(new URL("../src/views/UserPermission/components/SpaceUserManagementPanel.vue", import.meta.url), "utf8");
const script = compileScript(parse(source).descriptor, { id: "space-filter" });
const api = readFileSync(new URL("../src/apis/ontologyPermissionApi.ts", import.meta.url), "utf8");
const options = { compilerOptions: { module: ModuleKind.CommonJS } };
const panelCode = transpileModule(script.content, options).outputText;
const apiCode = transpileModule(api, options).outputText;
const rows = [
  { spaceId: 1, displayName: "Air空间" },
  { spaceId: 2, displayName: "主题", apiName: "air" },
];

/**
 * @description 运行面板与真实接口封装，记录 HTTP 请求并模拟响应。
 * @param {Function} [respond] 请求响应实现。
 * @returns {object} 组件状态、请求和卸载方法。
 */
function createSpacePanel(respond = async () => ({ data: rows })) {
  const calls = [];
  const apis = {};

  new Function("require", "exports", "DOMAIN_CONFIG", apiCode)(
    () => ({
      request: (config) => {
        calls.push(config);
        return respond(config);
      },
    }),
    apis,
    { ONTOLOGYMANAGE_URL: "" },
  );
  let dispose;
  const modules = {
    vue: {
      ...Vue,
      onMounted: () => {},
      onUnmounted: (fn) => {
        dispose = fn;
      },
    },
    "@/apis": apis,
    "@element-plus/icons-vue": icons,
  };
  const exports = {};
  new Function("require", "exports", panelCode)((id) => modules[id] ?? {}, exports);
  const panel = exports.default.setup({}, { expose: () => {} });
  return { panel, calls, dispose };
}

test("managed spaces omit empty filters and use displayName without filtering the response", async () => {
  const { panel, calls } = createSpacePanel();
  await panel.loadSpaces();
  assert.equal(calls[0].url, "/ontology/permission/spaces");
  assert.equal(calls[0].method, "get");
  assert.deepEqual(calls[0].params, {});
  panel.spaceNameDraft.value = " aIR ";
  await panel.loadSpaces();
  assert.deepEqual(calls[1].params, { displayName: "aIR" });
  assert.deepEqual(panel.spaces.value, rows);
  panel.spaceNameDraft.value = "   ";
  panel.spaceType.value = 0;
  await panel.loadSpaces();
  assert.deepEqual(calls[2].params, { type: 0 });
  panel.spaceNameDraft.value = "";
  panel.spaceType.value = "";
  await panel.loadSpaces();
  assert.deepEqual(calls[3].params, {});
});

test("space type sends numeric zero and one, ignores stale responses and keeps name filter", async () => {
  const old = Promise.withResolvers();
  const { panel, calls } = createSpacePanel((config) => (config.params?.type === 0 ? old.promise : Promise.resolve({ data: rows })));
  panel.spaceNameDraft.value = "主题";
  panel.spaceType.value = 0;
  const first = panel.loadSpaces();
  const duplicate = panel.loadSpaces();
  panel.spaceType.value = 1;
  await panel.loadSpaces();
  old.resolve({ data: [] });
  await Promise.all([first, duplicate]);
  assert.deepEqual(
    calls.map((call) => call.params),
    [
      { type: 0, displayName: "主题" },
      { type: 1, displayName: "主题" },
    ],
  );
  assert.equal(panel.spaceStatus.value, "success");
  assert.deepEqual(panel.spaces.value, rows);
});

test("space type retry retains the selection and empty state", async () => {
  let fails = true;
  const { panel, calls } = createSpacePanel(async () => {
    if (fails) throw new Error("失败");
    return { data: [] };
  });
  panel.spaceType.value = 1;
  await panel.loadSpaces();
  assert.equal(panel.spaceStatus.value, "error");
  fails = false;
  await panel.loadSpaces();
  assert.equal(panel.spaceStatus.value, "empty");
  assert.deepEqual(
    calls.map((call) => call.params),
    [{ type: 1 }, { type: 1 }],
  );
});

test("space results are ignored after unmount", async () => {
  const { panel, dispose } = createSpacePanel();
  const pending = panel.loadSpaces();
  dispose();
  await pending;
  assert.deepEqual(panel.spaces.value, []);
});

test("changing only the name starts a new request and ignores the previous failure", async () => {
  const old = Promise.withResolvers();
  let count = 0;
  const { panel, calls } = createSpacePanel(() => (++count === 1 ? old.promise : Promise.resolve({ data: [rows[1]] })));
  panel.spaceNameDraft.value = "old";
  const first = panel.loadSpaces();
  panel.spaceNameDraft.value = "new";
  await panel.loadSpaces();
  old.reject(new Error("过期"));
  await first;
  assert.deepEqual(
    calls.map((call) => call.params),
    [{ displayName: "old" }, { displayName: "new" }],
  );
  assert.deepEqual(panel.spaces.value, [rows[1]]);
  assert.equal(panel.spaceStatus.value, "success");
});

test("space table renders type between API name and update time and points the arrow according to expansion", async () => {
  const { panel } = createSpacePanel();
  await panel.loadSpaces();
  const { code } = compileTemplate({
    source: parse(source).descriptor.template.content,
    filename: "SpaceUserManagementPanel.vue",
    id: "space-filter",
    compilerOptions: { bindingMetadata: script.bindings },
  });
  const template = {};
  new Function("require", "exports", transpileModule(code, options).outputText)(() => ({ ...Vue, resolveComponent: (name) => ({ name }) }), template);
  const tree = template.render({}, [], {}, Vue.proxyRefs(panel));
  const table = tree.children.find((child) => child.type.name === "el-table");
  const columns = table.children.default();
  assert.deepEqual(
    columns.map((column) => column.props.label),
    ["空间", "API 名称", "类型", "更新时间", undefined],
  );
  for (const [type, label] of [
    [0, "空间"],
    [1, "主题空间"],
    [undefined, "—"],
    [99, "—"],
  ]) {
    assert.equal(columns[2].children.default({ row: { type } })[0].children, label);
  }
  const expand = columns.at(-1);
  assert.equal(expand.props.type, "expand");
  for (const expanded of [false, true]) {
    const icon = expand.children.expand({ expanded })[0];
    assert.equal(icon.children.default()[0].type, expanded ? icons.ArrowDownBold : icons.ArrowRightBold);
  }
});
