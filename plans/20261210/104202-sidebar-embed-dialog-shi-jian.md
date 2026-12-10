# 侧栏按钮弹框嵌入 iframe

## 需求理解

侧栏左下角改为按钮；点击后弹框，框内 iframe 打开嵌入页；不再在侧栏常驻小 iframe。

## 修改范围

`NavigationMenu.vue` 与 layout 导航测试。

## 新增、修改和删除文件

- 修改：`NavigationMenu.vue`、`tests/layout-navigation.test.mjs`
- 新增：本 Plan
- 删除：无

## 核心实现方式

底部启动按钮 + `el-dialog`（约 90vw×85vh，`destroy-on-close`）内嵌 iframe。

## 新增依赖及必要性

无

## 验证方式

layout 导航测试、`format:check`
