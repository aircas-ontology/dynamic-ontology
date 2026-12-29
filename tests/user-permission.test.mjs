import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { compileScript, parse } from "@vue/compiler-sfc";
import { ModuleKind, transpileModule } from "typescript";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import { createMemoryHistory, createRouter } from "vue-router";

import * as permissions from "../src/utils/spacePermissions.ts";
import { workspaceRoutes } from "../src/router/modules/workspaceRoutes.ts";
import { saveLoginUsername } from "../src/utils/authToken.ts";
import { isUserPermissionAdmin, resolveUserPermissionRouteRedirect } from "../src/utils/userPermissionAdmin.ts";
import { resolveUserPermissionDefaultTab, resolveUserPermissionTabs } from "../src/views/UserPermission/utils/resolveUserPermissionTabs.ts";

/**
 * @description 读取相对仓库根目录的源文件文本。
 * @param {string} relativePath 相对路径。
 * @returns {string} 文件内容。
 */
function readSource(relativePath) {
  const fileUrl = new URL(`../${relativePath}`, import.meta.url);
  assert.equal(existsSync(fileUrl), true, `missing file: ${relativePath}`);
  return readFileSync(fileUrl, "utf8");
}

/**
 * @description 创建内存会话存储，供登录用户名读写。
 * @returns {Storage} 最小 Storage 适配器。
 */
function createSessionStorage() {
  const values = new Map();

  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

/**
 * @description 在指定登录用户名环境下渲染用户权限页。
 * @param {string | null} username 要写入会话的用户名；null 表示不写入。
 * @param {string} [role] 登录角色。
 * @param {{ spaceId: number, role?: string }[]} [spacePermissions] 空间授权。
 * @returns {Promise<string>} 页面 HTML。
 */
async function renderUserPermissionPage(username, role, spacePermissions) {
  const originalWindow = globalThis.window;
  const storage = createSessionStorage();
  if (username) saveLoginUsername(username, storage);
  globalThis.window = { sessionStorage: storage };

  try {
    const source = readSource("src/views/UserPermission/index.vue");
    const { descriptor } = parse(source);
    const compiled = compileScript(descriptor, { id: "user-permission", inlineTemplate: true });
    const { outputText } = transpileModule(compiled.content, { compilerOptions: { module: ModuleKind.CommonJS } });
    const exports = {};

    new Function("require", "exports", outputText)((id) => {
      if (id === "vue") return Vue;
      if (id === "@/utils/authToken") {
        return {
          getLoginPermissions: () => ({ role, spacePermissions }),
          getLoginUsername: () => {
            const raw = globalThis.window?.sessionStorage?.getItem("ontology-login-username");
            if (typeof raw !== "string") return null;
            try {
              const parsed = JSON.parse(raw);
              return typeof parsed === "string" && parsed.trim() ? parsed : null;
            } catch {
              return null;
            }
          },
        };
      }
      if (id === "./utils/resolveUserPermissionTabs" || id === "./utils/resolveUserPermissionTabs.ts") {
        return {
          resolveUserPermissionDefaultTab,
          resolveUserPermissionTabs,
        };
      }
      if (id.includes("UserManagementPanel")) {
        return {
          __esModule: true,
          default: {
            setup: () => () => Vue.h("div", { class: "user-management-panel" }, "新增用户"),
          },
        };
      }
      if (id.includes("RoleManagementPanel")) {
        return {
          __esModule: true,
          default: {
            setup: () => () => Vue.h("div", { class: "role-management-panel" }, "新建角色"),
          },
        };
      }
      throw new Error(`Unexpected import: ${id}`);
    }, exports);

    const app = Vue.createSSRApp(exports.default);
    app.component("el-tabs", {
      props: ["modelValue"],
      setup:
        (_, { slots }) =>
        () =>
          Vue.h("div", { class: "el-tabs" }, slots.default?.()),
    });
    app.component("el-tab-pane", {
      props: ["label", "name"],
      setup:
        (props, { slots }) =>
        () =>
          Vue.h("div", { class: "el-tab-pane", "data-name": props.name }, [props.label, slots.default?.()]),
    });
    return renderToString(app);
  } finally {
    if (originalWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = originalWindow;
    }
  }
}

test("user permission route is registered under the workspace layout", () => {
  const router = createRouter({ history: createMemoryHistory(), routes: workspaceRoutes });
  const route = router.resolve({ name: "UserPermission" });
  assert.equal(route.path, "/workspace/user-permission");
  assert.equal(route.meta.title, "用户权限");
  assert.deepEqual(
    route.matched.map((record) => record.name),
    ["Workspace", "UserPermission"],
  );
});

test("sidebar shows user permissions only to platform and space administrators", async () => {
  const source = readSource("src/layout/components/NavigationMenu.vue");
  const { descriptor } = parse(source);
  const compiled = compileScript(descriptor, { id: "navigation", inlineTemplate: true });
  const { outputText } = transpileModule(compiled.content, { compilerOptions: { module: ModuleKind.CommonJS } });
  const reader = { spaceId: 1, role: "EDITOR", permissions: ["SPACE_WRITE"] };
  for (const [login, visible] of [
    [{}, false],
    [{ spacePermissions: [] }, false],
    [{ spacePermissions: [reader] }, false],
    [{ spacePermissions: [reader, { spaceId: 2, role: "SPACE_ADMIN" }] }, true],
    [{ role: "PLATFORM_ADMIN" }, true],
  ]) {
    const modules = {
      vue: Vue,
      "vue-router": { useRoute: () => ({ path: "/workspace/ontology-space-management" }) },
      "@element-plus/icons-vue": {},
      "@/utils/authToken": { getLoginUsername: () => "operator", getLoginPermissions: () => login },
      "@/utils/spacePermissions": permissions,
    };
    const exports = {};
    new Function("require", "exports", outputText)((id) => modules[id], exports);
    for (const collapsed of [true, false]) {
      const app = Vue.createSSRApp(exports.default, { collapsed });
      app.component("ElMenu", (_, ctx) => Vue.h("nav", ctx.slots.default?.()));
      app.component("ElMenuItem", (props, ctx) => Vue.h("div", { "data-path": props.index }, collapsed ? ctx.slots.default?.() : ctx.slots.title?.()));
      app.component("ElIcon", () => Vue.h("i"));
      const html = await renderToString(app);
      assert.match(html, /workspace\/application-management/);
      assert.equal(html.includes("/workspace/user-permission"), visible);
      assert.equal(html.includes("用户权限"), visible && !collapsed);
    }
  }
});

test("platform role sees all tabs independently of username", () => {
  assert.equal(isUserPermissionAdmin("admin"), true);
  assert.equal(isUserPermissionAdmin("  admin  "), true);
  assert.deepEqual(
    resolveUserPermissionTabs("other", "PLATFORM_ADMIN").map((tab) => tab.label),
    ["用户管理", "空间用户", "角色管理"],
  );
  assert.equal(resolveUserPermissionDefaultTab("admin"), "user-management");
  assert.deepEqual(
    resolveUserPermissionTabs("  admin  ", "PLATFORM_ADMIN").map((tab) => tab.name),
    ["user-management", "space-user-management", "role-management"],
  );
  assert.equal(resolveUserPermissionRouteRedirect("admin"), undefined);
});

test("space administrators can see the role management tab", () => {
  assert.deepEqual(
    resolveUserPermissionTabs("space-admin", undefined, [{ spaceId: 1, role: "SPACE_ADMIN" }]).map((tab) => tab.name),
    ["user-management", "space-user-management", "role-management"],
  );
  assert.deepEqual(
    resolveUserPermissionTabs("editor", undefined, [{ spaceId: 1, role: "EDITOR", permissions: ["SPACE_WRITE"] }]).map((tab) => tab.name),
    ["user-management", "space-user-management"],
  );
});

test("sessions without the platform role see user and space user tabs", () => {
  for (const username of ["operator-a", "admin", "Admin", "ADMIN"]) {
    assert.equal(isUserPermissionAdmin(username), username === "admin");
    assert.deepEqual(
      resolveUserPermissionTabs(username).map((tab) => tab.name),
      ["user-management", "space-user-management"],
    );
    assert.equal(resolveUserPermissionDefaultTab(username), "user-management");
    assert.equal(resolveUserPermissionRouteRedirect(username), undefined);
  }
  for (const username of ["", "   ", null]) {
    assert.deepEqual(resolveUserPermissionTabs(username), []);
    assert.deepEqual(resolveUserPermissionRouteRedirect(username), { name: "OntologySpaceManagement" });
  }
});

test("user permission route keeps logged-in visitors and falls back when logged out", () => {
  const source = readSource("src/router/modules/workspaceRoutes.ts");
  assert.match(source, /beforeEnter/);
  assert.match(source, /resolveUserPermissionRouteRedirect/);
  assert.match(source, /OntologySpaceManagement/);
});

test("user permission page renders admin tabs without permission or openapi management", async () => {
  const html = await renderUserPermissionPage("other", "PLATFORM_ADMIN");
  assert.doesNotMatch(await renderUserPermissionPage("admin"), /角色管理|新建角色/);
  assert.match(html, /用户管理/);
  assert.match(html, /角色管理/);
  assert.match(html, /新增用户/);
  assert.match(html, /新建角色/);
  const spaceAdminHtml = await renderUserPermissionPage("space-admin", undefined, [{ spaceId: 1, role: "SPACE_ADMIN" }]);
  assert.match(spaceAdminHtml, /角色管理/);
  assert.doesNotMatch(html, /openApi管理/);
  assert.doesNotMatch(html, /添加 apiKey/);
  assert.doesNotMatch(html, /权限管理/);
  const pageSource = readSource("src/views/UserPermission/index.vue");
  assert.doesNotMatch(pageSource, /PermissionManagementPanel/);
  assert.doesNotMatch(pageSource, /permission-management/);
  assert.doesNotMatch(pageSource, /OpenApiManagementPanel/);
  assert.doesNotMatch(pageSource, /openapi-management/);
});

test("permission and openapi management page files are removed", () => {
  for (const relativePath of [
    "src/views/UserPermission/components/PermissionManagementPanel.vue",
    "src/views/UserPermission/components/PermissionSpaceUserTable.vue",
    "src/views/UserPermission/components/PermissionAddUserDialog.vue",
    "src/views/UserPermission/composables/usePermissionManagement.ts",
    "src/views/UserPermission/utils/permissionManagementMockStore.ts",
    "tests/permission-management.test.mjs",
    "src/views/UserPermission/components/OpenApiManagementPanel.vue",
    "src/views/UserPermission/components/OpenApiKeyCreateDialog.vue",
    "src/views/UserPermission/composables/useOpenApiManagement.ts",
    "src/views/UserPermission/utils/openApiManagementMockStore.ts",
    "tests/openapi-management.test.mjs",
  ]) {
    assert.equal(existsSync(new URL(`../${relativePath}`, import.meta.url)), false, `expected removed: ${relativePath}`);
  }
});
