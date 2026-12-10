# 本体助手浮动面板：高度、拖拽、缩放、最小化

## 需求理解

默认高度 80vh；可拖拽与手动缩放；可最小化隐藏；再点侧栏按钮恢复原位置与尺寸。

## 修改范围

`NavigationMenu.vue` 与 layout 导航测试。

## 新增、修改和删除文件

- 修改：`NavigationMenu.vue`、`tests/layout-navigation.test.mjs`
- 新增：本 Plan
- 删除：无

## 核心实现方式

`Teleport` 自定义浮动面板替代 `el-dialog`；标题栏拖拽、右下角缩放；最小化仅隐藏并保留几何与 iframe。

## 新增依赖及必要性

无

## 验证方式

layout 导航测试、`format:check`
