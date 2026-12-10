# 侧栏 iframe 嵌入并隐藏 AI 助手图标

## 需求理解

在左侧导航底部用 iframe 嵌入 `http://172.16.18.181:18080/`；隐藏原 AI 助手启动图标；抽屉暂保留但不从侧栏打开。

## 修改范围

`NavigationMenu.vue`、`layout/index.vue`（去掉助手可见性绑定）及相关 layout 导航测试。

## 新增、修改和删除文件

- 修改：`NavigationMenu.vue`、`layout/index.vue`、`tests/layout-navigation.test.mjs`
- 新增：本 Plan
- 删除：无

## 核心实现方式

移除 `.ai-assistant-launcher`；底部增加固定高度 iframe；地址使用布局内常量。

## 新增依赖及必要性

无

## 验证方式

layout 导航相关测试、`format:check`
