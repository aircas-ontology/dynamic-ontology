import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { compileScript, parse } from "@vue/compiler-sfc";
import { ModuleKind, transpileModule } from "typescript";
import * as Vue from "vue";
import { renderToString } from "vue/server-renderer";
import { createMemoryHistory, createRouter } from "vue-router";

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
 * @returns {Promise<string>} 页面 HTML。
 */
async function renderUserPermissionPage(username) {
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

test("sidebar shows the user permission menu only for admin", () => {
  const source = readSource("src/layout/components/NavigationMenu.vue");
  assert.match(source, /应用管理[\s\S]*用户权限/);
  assert.match(source, /name:\s*['"]UserPermission['"]/);
  assert.match(source, /index="\/workspace\/user-permission"/);
  assert.match(source, /v-if="showUserPermissionMenu"/);
  assert.match(source, /isUserPermissionAdmin/);
});

test("admin username sees user management, space user and role tabs", () => {
  assert.equal(isUserPermissionAdmin("admin"), true);
  assert.equal(isUserPermissionAdmin("  admin  "), true);
  assert.deepEqual(
    resolveUserPermissionTabs("admin").map((tab) => tab.label),
    ["用户管理", "空间用户", "角色管理"],
  );
  assert.equal(resolveUserPermissionDefaultTab("admin"), "user-management");
  assert.deepEqual(
    resolveUserPermissionTabs("  admin  ").map((tab) => tab.name),
    ["user-management", "space-user-management", "role-management"],
  );
  assert.equal(resolveUserPermissionRouteRedirect("admin"), undefined);
});

test("non-admin usernames see no user permission tabs and are redirected away", () => {
  for (const username of ["operator-a", "Admin", "ADMIN", "", "   ", null]) {
    assert.equal(isUserPermissionAdmin(username), false);
    assert.deepEqual(resolveUserPermissionTabs(username), []);
    assert.equal(resolveUserPermissionDefaultTab(username), "user-management");
    assert.deepEqual(resolveUserPermissionRouteRedirect(username), { name: "OntologySpaceManagement" });
  }
});

test("user permission route redirects non-admin visitors away", () => {
  const source = readSource("src/router/modules/workspaceRoutes.ts");
  assert.match(source, /beforeEnter/);
  assert.match(source, /resolveUserPermissionRouteRedirect/);
  assert.match(source, /OntologySpaceManagement/);
});

test("user permission page renders admin tabs without permission or openapi management", async () => {
  const html = await renderUserPermissionPage("admin");
  assert.match(html, /用户管理/);
  assert.match(html, /角色管理/);
  assert.match(html, /新增用户/);
  assert.match(html, /新建角色/);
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
