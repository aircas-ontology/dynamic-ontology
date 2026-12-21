# 本体助手按钮移到主内容区

## 需求理解

把本体助手启动按钮从左侧导航底部移到主界面区域（`layout-content`）。支持半隐藏和拖拽，点击仍打开现有可拖拽/缩放面板。嵌入模式不显示。

## 修改范围

布局层启动按钮的挂载位置与交互。面板开关、iframe、检索跳转逻辑保持不变。保留工作区已有的「跳转成功后最小化」改动。

## 新增、修改和删除文件

- 新增：`src/layout/components/OntologyAssistantLauncher.vue`
- 新增：本 Plan 文件
- 修改：`src/layout/index.vue`
- 修改：`src/layout/components/NavigationMenu.vue`
- 修改：`tests/layout-navigation.test.mjs`
- 删除：无

## 核心实现方式

1. 将启动按钮与嵌入面板从导航菜单拆到独立布局组件，由布局在非嵌入模式挂载。
2. 按钮默认停在主内容区右侧边缘并半隐藏；悬停或焦点时完全露出。
3. 可在主内容区内拖拽；位移超过阈值视为拖拽，不触发打开。
4. 打开、最小化、关闭与面板拖拽缩放行为与现实现一致。

## 新增依赖及必要性

无

## 验证方式

更新并运行 `tests/layout-navigation.test.mjs`；`format:check`；`type-check` / `build:verify`；浏览器冒烟检查按钮位置、半隐藏、拖拽与打开面板。
