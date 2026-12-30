import test from "node:test";
import assert from "node:assert/strict";
import { saveLoginPermissions, getLoginPermissions, clearLoginToken } from "../src/utils/authToken.ts";
import { canCreateOntologySpace, resolveSpaceAccess } from "../src/utils/spacePermissions.ts";

import { readFileSync } from "node:fs";
import { compileScript, parse } from "@vue/compiler-sfc";
import { ModuleKind, transpileModule } from "typescript";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import * as permissions from "../src/utils/spacePermissions.ts";

import * as auth from "../src/utils/authToken.ts";

test("permissions isolate spaces, resources and sessions", () => {
  const map = new Map();
  const storage = { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: (key) => map.delete(key) };
  saveLoginPermissions({ role: "PLATFORM_ADMIN", password: "never" }, storage);
  assert.equal(resolveSpaceAccess(99, "SPACE", getLoginPermissions(storage)).write, true);
  assert.ok(![...map.values()].join("").includes("never"));
  saveLoginPermissions(
    {
      spacePermissions: [
        { spaceId: 1, role: "SPACE_ADMIN" },
        { spaceId: 2, role: "custom", permissions: ["SPACE_READ", "OBJECT_WRITE"] },
        { spaceId: 3, role: "custom" },
      ],
    },
    storage,
  );
  const data = getLoginPermissions(storage);
  for (const key of ["SPACE", "OBJECT", "RELATION", "FUNCTION", "ACTION", "SCHEDULE"]) {
    assert.deepEqual(resolveSpaceAccess("1", key, data), { read: true, write: true });
    assert.deepEqual(resolveSpaceAccess(2, key, data), { read: ["SPACE", "OBJECT"].includes(key), write: key === "OBJECT" });
    for (const id of [3, 4, ""]) assert.deepEqual(resolveSpaceAccess(id, key, data), { read: false, write: false });
  }
  clearLoginToken(storage);
  assert.equal(resolveSpaceAccess(1, "SPACE", getLoginPermissions(storage)).write, false);
});

test("only platform admins can create ontology spaces", () => {
  assert.equal(canCreateOntologySpace({ role: "PLATFORM_ADMIN" }), true);
  assert.equal(canCreateOntologySpace({ role: "SPACE_ADMIN" }), false);
  assert.equal(canCreateOntologySpace({ spacePermissions: [{ role: "SPACE_ADMIN", spaceId: 1 }] }), false);
  assert.equal(canCreateOntologySpace({}), false);
});

test("space actions keep edit visible but disabled for a reader", async () => {
  const file = new URL("../src/views/OntologySpaceManagement/components/SpaceActions.vue", import.meta.url);
  const { descriptor } = parse(readFileSync(file, "utf8"));
  const compiled = compileScript(descriptor, { id: "actions", inlineTemplate: true });
  const exports = {};
  const modules = {
    vue: Vue,
    "@element-plus/icons-vue": { ArrowDown: "i" },
    "@/utils/authToken": {
      getLoginPermissions: () => ({
        spacePermissions: [
          { spaceId: 1, permissions: ["SPACE_READ"] },
          { spaceId: 2, role: "SPACE_ADMIN" },
          { spaceId: 3, permissions: [] },
          { spaceId: 4, permissions: ["OBJECT_READ"] },
          { spaceId: 5, permissions: ["SPACE_READ", "OBJECT_READ"] },
        ],
      }),
    },
    "@/utils/spacePermissions": permissions,
  };
  new Function("require", "exports", transpileModule(compiled.content, { compilerOptions: { module: ModuleKind.CommonJS } }).outputText)(
    (id) => modules[id],
    exports,
  );
  for (const browseOnly of [true, false]) {
    for (const id of ["1", "2", "3", "4", "5", "6"]) {
      const app = Vue.createSSRApp(exports.default, { space: { id }, browseOnly });
      for (const name of ["ElButton", "ElDropdown", "ElIcon", "ElDropdownMenu", "ElDropdownItem"])
        app.component(name, (props, ctx) =>
          Vue.h(name === "ElButton" ? "button" : "div", { disabled: props.disabled }, [ctx.slots.default?.(), ctx.slots.dropdown?.()]),
        );
      const html = (await renderToString(app)).replace(/<!--.*?-->/g, "");
      if (!browseOnly) assert.match(html, /<button[^>]*>\s*编辑/);
      assert.equal(/<button[^>]*disabled[^>]*>\s*编辑/.test(html), !browseOnly && id !== "2");
      assert.equal(/<button[^>]*disabled[^>]*>\s*进入/.test(html), !["2", "5"].includes(id), "id=" + id + " browseOnly=" + browseOnly);
    }
  }
});

test("login only replaces permissions on success and rejects malformed session data", async () => {
  const map = new Map();
  const storage = { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: (key) => map.delete(key) };
  const source = readFileSync(new URL("../src/apis/loginApi.ts", import.meta.url), "utf8");
  const exports = {};
  const response = { headers: { "access-token": "first" }, data: { code: 200, data: { role: "PLATFORM_ADMIN", picture: " /avatars/one.png " } } };
  const modules = {
    "../utils/request.ts": { requestFull: async () => response },
    "../utils/authToken.ts": {
      saveLoginToken: (token) => auth.saveLoginToken(token, storage),
      saveLoginUsername: (name) => auth.saveLoginUsername(name, storage),
      saveLoginPermissions: (data) => auth.saveLoginPermissions(data, storage),
    },
  };
  new Function("require", "exports", "DOMAIN_CONFIG", transpileModule(source, { compilerOptions: { module: ModuleKind.CommonJS } }).outputText)(
    (id) => modules[id],
    exports,
    { ONTOLOGYMANAGE_URL: "" },
  );
  await exports.postLoginInterface({ username: "one" });
  assert.equal(getLoginPermissions(storage).role, "PLATFORM_ADMIN");
  assert.equal(getLoginPermissions(storage).picture, "/avatars/one.png");
  response.data = { code: 400, message: "denied" };
  response.headers["access-token"] = "second";
  await assert.rejects(exports.postLoginInterface({ username: "two" }), /denied/);
  assert.equal(auth.getLoginToken(storage), "first");
  response.data = { code: 200, data: { spacePermissions: [null, { spaceId: 1, permissions: ["SPACE_READ", false] }] } };
  await exports.postLoginInterface({ username: "two" });
  assert.equal(auth.getLoginToken(storage), "second");
  assert.equal(getLoginPermissions(storage).picture, undefined);
  assert.deepEqual(resolveSpaceAccess(1, "SPACE", getLoginPermissions(storage)), { read: true, write: false });
  map.set("ontology-login-permissions", "{");
  assert.deepEqual(getLoginPermissions(storage), {});
});

test("object attribute actions require write access to the current space", async () => {
  const file = new URL("../src/views/OntologyObjectAttributePanel/components/AttributePropertyTable.vue", import.meta.url);
  const { descriptor } = parse(readFileSync(file, "utf8"));
  const compiled = compileScript(descriptor, { id: "attributes", inlineTemplate: true });
  const exports = {};
  const modules = {
    vue: Vue,
    "@element-plus/icons-vue": { Connection: "i", Plus: "i" },
    "@/components/AircasLoading.vue": { default: "div" },
  };
  new Function("require", "exports", transpileModule(compiled.content, { compilerOptions: { module: ModuleKind.CommonJS } }).outputText)(
    (id) => modules[id],
    exports,
  );
  const login = {
    spacePermissions: [
      { spaceId: 1, permissions: ["OBJECT_READ", "SPACE_WRITE"] },
      { spaceId: 2, permissions: ["OBJECT_WRITE"] },
      { spaceId: 3, role: "SPACE_ADMIN" },
    ],
  };
  for (const id of [1, 2, 3, 4]) {
    const app = Vue.createSSRApp(exports.default, {
      selectedCategoryName: "category",
      attributeSearch: "",
      attributeLoading: false,
      attributeError: "",
      dataSourceOpening: false,
      visibleAttributes: [{}],
      writeDisabled: !resolveSpaceAccess(id, "OBJECT", login).write,
    });
    for (const name of ["ElInput", "ElIcon", "ElTable", "ElEmpty"]) app.component(name, (_, ctx) => Vue.h("div", ctx.slots.default?.()));
    app.component("ElTableColumn", (_, ctx) => Vue.h("div", ctx.slots.default?.({ row: {} })));
    app.component("ElButton", (props, ctx) => Vue.h("button", { disabled: props.disabled }, ctx.slots.default?.()));
    const html = await renderToString(app);
    const buttons = [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].map(([, attrs, content]) => [
      content.replace(/<[^>]*>/g, "").trim(),
      attrs.includes("disabled"),
    ]);
    const disabled = id === 1 || id === 4;
    assert.deepEqual(buttons, [
      ["元数据管理", false],
      ["关联数据源", false],
      ["添加", disabled],
      ["编辑", disabled],
      ["删除", disabled],
    ]);
  }
});

test("space entry requires admin, SPACE_WRITE or SPACE_READ plus another permission", () => {
  const login = {
    spacePermissions: [
      { spaceId: 1, permissions: ["SPACE_READ"] },
      { spaceId: 2, permissions: ["SPACE_READ", "OBJECT_READ"] },
      { spaceId: 3, permissions: ["SPACE_READ"], role: "SPACE_ADMIN" },
      { spaceId: 4, permissions: ["SPACE_WRITE"] },
      { spaceId: 5, permissions: ["SPACE_READ", "SPACE_READ"] },
      { spaceId: 6, permissions: ["OBJECT_READ"] },
    ],
  };
  for (const [id, allowed] of [
    ["1", false],
    [2, true],
    [3, true],
    [4, true],
    [5, false],
    [6, false],
    [7, false],
  ]) {
    assert.equal(permissions.canEnterSpace(id, login), allowed);
  }
  assert.equal(permissions.canEnterSpace(1, { ...login, role: "PLATFORM_ADMIN" }), true);
  assert.equal(resolveSpaceAccess(1, "SPACE", login).read, true);
});

test("SPACE_READ blocks card mouse and keyboard events and direct space entry actions", () => {
  const visits = [];
  const login = {
    spacePermissions: [
      { spaceId: 1, permissions: ["SPACE_READ"] },
      { spaceId: 2, permissions: ["SPACE_READ", "OBJECT_WRITE"] },
    ],
  };
  const modules = {
    vue: Vue,
    "vue-router": { useRouter: () => ({ push: (route) => visits.push(route) }) },
    "@/utils/authToken": { getLoginPermissions: () => login },
    "@/utils/spacePermissions": permissions,
  };
  const cardSource = readFileSync(new URL("../src/views/OntologySpaceManagement/components/SpaceCardGrid.vue", import.meta.url), "utf8");
  const card = compileScript(parse(cardSource).descriptor, { id: "entry" }).content;
  const actions = readFileSync(new URL("../src/views/OntologySpaceManagement/composables/useSpaceManagementActions.ts", import.meta.url), "utf8");
  const exports = {};
  for (const source of [card, actions]) {
    new Function("require", "exports", "Element", transpileModule(source, { compilerOptions: { module: ModuleKind.CommonJS } }).outputText)(
      (id) => modules[id] ?? {},
      exports,
      class {},
    );
  }
  const grid = exports.default.setup({ browseOnly: true }, { expose: () => {}, emit: (...args) => visits.push(args) });
  for (const item of [{ id: "1" }, { id: "99" }]) {
    grid.openBrowseSpace(item, {});
    grid.openBrowseSpaceFromKeyboard(item, {});
    for (const browse of [true, false]) {
      const state = exports.useSpaceManagementActions({ browseOnly: () => browse, embeddedUserName: () => "" });
      state.handleOntologySpaceAction("enter", item);
    }
    assert.deepEqual(visits, []);
  }
  grid.openBrowseSpace({ id: "2" }, {});
  assert.equal(visits.length, 1);
});
