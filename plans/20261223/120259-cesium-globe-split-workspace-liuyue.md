# Cesium 上球与 AgentScope 左右分屏

## 需求理解

在动态本体工作区接入 Cesium 上球页：通过 `DOMAIN_CONFIG.CESIUM_GLOBE_URL` 以 iframe 嵌入。点击右侧启动按钮后，用左右分屏替代现有 AgentScope 浮动窗；左边保持本体助手对话，右边显示地球。两侧均可像抽屉一样收回和再展开。关闭分屏后回到原页面。

已确认约束：

- 大模型不修改 `public/`；由开发人员在 `public/configs/domainConfig.js` 自行增加：
  `CESIUM_GLOBE_URL: "http://192.168.147.119:9100/"`
- 点击右侧入口用分屏替代浮动窗。
- 分屏覆盖工作区，关闭后回到原页面。

## 修改范围

- 布局层启动器、分屏覆盖层、运行时配置类型与相关测试。
- 保留现有 AgentScope 地址拼装、登录参数和助手检索跳转。
- 不改本体页面业务，不初始化本仓库 Mars3D 实例，不改 `public/`、`html/`。

## 新增、修改和删除文件

新增：

- `src/layout/components/OntologySplitWorkspace.vue`
- `src/layout/utils/buildCesiumGlobeEmbedUrl.ts`
- `src/layout/utils/resolveOntologySplitPaneState.ts`
- `tests/build-cesium-globe-embed-url.test.mjs`
- `tests/resolve-ontology-split-pane-state.test.mjs`
- 本 Plan

修改：

- `src/layout/components/OntologyAssistantLauncher.vue`
- `src/types/global/runtimeConfigType.ts`
- `tests/layout-navigation.test.mjs`

删除：无

## 核心实现方式

1. 类型增加可选 `CESIUM_GLOBE_URL`。
2. `buildCesiumGlobeEmbedUrl` 读取并规范化地球页地址；缺失或非法时返回空串。无协议的 `host:port` 补全为 `http://`。
3. 右侧启动按钮改为地球图标，保留拖拽与贴边；点击后打开/恢复分屏，不再渲染浮动窗。
4. 分屏覆盖层从顶栏下方铺满工作区：左 AgentScope iframe，右 Cesium iframe，默认各约 50%。
5. 两侧可收回为窄条并再展开；收回时 iframe 保持挂载。两侧都收回或点击关闭则退出分屏。
6. 助手检索跳转成功后隐藏分屏并保留 iframe，再次点击启动按钮恢复。
7. 地址缺失时在对应栏给出明确错误提示。

## 新增依赖及必要性

无。地球页由外部 Cesium MCP Viewer 提供，本仓库只做 iframe 嵌入。

## 验证方式

- TDD：先更新/新增测试并确认失败，再实现。
- `npm test`、`npm run test:coverage`
- `npm run type-check`、`npm run build:verify`、`npm run check:types-conventions`
- 任务文件 `npm run format:check -- <文件列表>`
- 浏览器冒烟：打开/关闭分屏、左右收回展开、暗亮主题、Console Error。未配置地球地址或无法登录时记录验证缺口。
- 无法在未登录状态下完成工作区分屏验收时，如实说明，不以静态阅读替代。
