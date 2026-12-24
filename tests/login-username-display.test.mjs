import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { compileScript, parse } from "@vue/compiler-sfc";
import { ModuleKind, transpileModule } from "typescript";
import * as Vue from "vue";
import * as icons from "@element-plus/icons-vue";
import { renderToString } from "vue/server-renderer";

import { clearLoginToken, getLoginUsername, saveLoginUsername, getLoginPermissions, saveLoginPermissions } from "../src/utils/authToken.ts";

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
 * @description 在指定登录用户名环境下执行渲染，结束后恢复原 window。
 * @param {string | null} username 要写入会话的用户名；null 表示不写入。
 * @param {() => Promise<string>} renderDisplay 实际渲染函数。
 * @returns {Promise<string>} 渲染后的 HTML。
 */
async function renderWithLoginUsername(username, renderDisplay) {
  const originalWindow = globalThis.window;
  const originalSystemConfig = globalThis.SYSTEM_CONFIG;
  const storage = createSessionStorage();

  if (username) saveLoginUsername(username, storage);

  globalThis.window = { sessionStorage: storage };
  globalThis.SYSTEM_CONFIG = { version: "V 0.0.1" };

  try {
    return await renderDisplay();
  } finally {
    if (originalWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = originalWindow;
    }
    if (originalSystemConfig === undefined) {
      delete globalThis.SYSTEM_CONFIG;
    } else {
      globalThis.SYSTEM_CONFIG = originalSystemConfig;
    }
  }
}

/**
 * @description 读取并编译 Vue 单文件组件，供 Node 测试渲染。
 * @param {string} file 相对仓库根目录的组件路径。
 * @param {string} compileId 编译标识。
 * @param {object} [runtime] 测试使用的 Vue 运行时。
 * @returns {{ descriptor: object, component: object }} 描述符与组件导出。
 */
function loadVueComponent(file, compileId, runtime = Vue) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  const { descriptor } = parse(source);
  const compiled = compileScript(descriptor, { id: compileId, inlineTemplate: true });
  const { outputText } = transpileModule(compiled.content, { compilerOptions: { module: ModuleKind.CommonJS } });
  const exports = {};

  new Function("require", "exports", outputText)((id) => {
    if (id === "vue") return runtime;
    if (id === "vue-router") {
      return {
        useRoute: () => ({ name: "OntologySpaceManagement" }),
        useRouter: () => ({ replace() {} }),
      };
    }
    if (id === "@element-plus/icons-vue") return icons;
    if (id === "@/composables/shared/useDocumentTheme") {
      return {
        useDocumentTheme: () => ({ isDark: Vue.ref(true), toggleTheme() {} }),
      };
    }
    if (id === "@/components/OntologyGlobalSearchField/OntologyGlobalSearchField.vue") {
      return { default: { name: "OntologyGlobalSearchField", render: () => Vue.h("div") } };
    }
    if (id === "@/router/authGuard") return { LOGIN_ROUTE_NAME: "Login" };
    if (id === "@/utils/authToken") {
      return { clearLoginToken, getLoginUsername, getLoginPermissions };
    }
    throw new Error(`Unexpected import: ${id}`);
  }, exports);

  return { descriptor, component: exports.default };
}

/**
 * @description 为模板中的组件名注册轻量桩，保留默认插槽文本。
 * @param {object} app Vue 应用。
 * @param {string} template 原始模板。
 */
function registerDisplayControls(app, template) {
  const names = new Set(Array.from(template.matchAll(/<([A-Za-z][\w-]*)/g), (match) => match[1]));
  for (const name of names) {
    if (!name.includes("-") && name[0] === name[0].toLowerCase()) continue;
    if (name === "OntologyGlobalSearchField") {
      app.component(name, { name: "OntologyGlobalSearchField", render: () => Vue.h("div") });
      continue;
    }
    app.component(name, {
      setup:
        (_, { slots }) =>
        () =>
          Vue.h("div", slots.default?.()),
    });
  }
}

/**
 * @description 渲染顶栏组件。
 * @returns {Promise<string>} 顶栏 HTML。
 */
async function renderHeaderBar() {
  const { descriptor, component } = loadVueComponent("src/layout/components/HeaderBar.vue", "header-username");
  const app = Vue.createSSRApp(component);
  registerDisplayControls(app, descriptor.template.content);
  return renderToString(app);
}

/**
 * @description 渲染欢迎区组件。
 * @returns {Promise<string>} 欢迎区 HTML。
 */
async function renderWelcomePanel() {
  const { descriptor, component } = loadVueComponent("src/views/OntologySpaceManagement/components/WelcomePanel.vue", "welcome-username");
  const app = Vue.createSSRApp(component);
  registerDisplayControls(app, descriptor.template.content);
  return renderToString(app);
}

test("header bar shows the saved login username", async () => {
  const html = await renderWithLoginUsername("operator-a", renderHeaderBar);
  assert.match(html, /operator-a/);
  assert.doesNotMatch(html, />访客</);
});

test("header bar falls back to 访客 when the session has no username", async () => {
  const html = await renderWithLoginUsername(null, renderHeaderBar);
  assert.match(html, />访客</);
});

test("welcome panel shows the saved login username", async () => {
  const html = await renderWithLoginUsername("operator-a", renderWelcomePanel);
  assert.match(html, /欢迎回来/);
  assert.match(html, /operator-a/);
  assert.doesNotMatch(html, />访客</);
});

test("welcome panel falls back to 访客 when the session has no username", async () => {
  const html = await renderWithLoginUsername(null, renderWelcomePanel);
  assert.match(html, /欢迎回来/);
  assert.match(html, />访客</);
});

test("header avatar persists across renders and clears with the session", async () => {
  await renderWithLoginUsername("operator-a", async () => {
    saveLoginPermissions({ picture: "https://example.com/avatar.png" });
    for (let i = 0; i < 2; i++) {
      const html = await renderHeaderBar();
      assert.match(html, /<img[^>]*src="https:\/\/example\.com\/avatar\.png"/);
      assert.match(html, /operator-a/);
    }
    clearLoginToken();
    assert.equal(getLoginPermissions().picture, undefined);
    assert.doesNotMatch(await renderHeaderBar(), /<img/);
  });
});

test("header avatar uses the original icon for empty or invalid pictures and image errors", async () => {
  await renderWithLoginUsername("operator-a", async () => {
    const { component } = loadVueComponent("src/layout/components/HeaderBar.vue", "header-avatar", { ...Vue, resolveComponent: (name) => ({ name }) });
    for (const picture of [" /avatar.jpg ", null, 42, "   ", undefined]) {
      saveLoginPermissions({ picture });
      const render = component.setup({}, { expose: () => {} });
      /**
       * @description 读取用户菜单按钮中的头像节点。
       * @returns {import("vue").VNode} 当前头像或回退图标。
       */
      const getAvatarNode = () => render({}, []).children.at(-1).children.at(-1).children.default()[0].children[0];
      if (picture === " /avatar.jpg ") {
        assert.equal(getAvatarNode().type, "img");
        assert.equal(getAvatarNode().props.src, "/avatar.jpg");
        getAvatarNode().props.onError();
      }
      assert.equal(getAvatarNode().type.name, "el-icon");
    }
  });
});
