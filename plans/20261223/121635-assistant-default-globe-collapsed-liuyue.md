# 默认聊天入口与地球抽屉收起

## 需求理解

启动按钮恢复为聊天图标。点击后默认只展开本体助手；右侧地球收成地球图标，点击后再展开。同时在 `domainConfig.js` 写入 `CESIUM_GLOBE_URL`，避免右侧提示未配置地球地址。

已确认：本次授权修改 `public/configs/domainConfig.js`，并保留用户已有未提交修改。

## 修改范围

- 布局启动器图标与无障碍文案。
- 分屏默认收回右侧地球，收起态使用地球图标。
- 运行时配置增加地球页地址。
- 相关测试。

## 新增、修改和删除文件

新增：本 Plan

修改：

- `src/layout/components/OntologyAssistantLauncher.vue`
- `src/layout/components/OntologySplitWorkspace.vue`
- `public/configs/domainConfig.js`
- `tests/layout-navigation.test.mjs`

删除：无

## 核心实现方式

1. 启动按钮恢复原聊天气泡图标，`aria-label` 为“打开本体助手”。
2. 分屏打开或从隐藏恢复时：左侧助手展开，右侧地球默认 `rightCollapsed = true`。
3. 右侧收起条显示地球图标，点击后展开地球 iframe。
4. 在现有 `domainConfig.js` 末尾增加：
   `CESIUM_GLOBE_URL: "http://192.168.147.119:9100/"`
5. 开发服务若已加载旧配置，需刷新页面后生效。

## 新增依赖及必要性

无

## 验证方式

- TDD：先改测试并确认失败，再改实现。
- 任务相关测试、`npm test`、`npm run test:coverage`
- `npm run type-check`、`npm run build:verify`
- 任务文件 `format:check`（不含 `public/`）
- 浏览器冒烟：聊天图标、默认仅助手、点地球图标展开、地球页不再提示未配置。
