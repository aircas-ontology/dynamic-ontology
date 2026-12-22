# 侧栏增加用户权限菜单与空白 Tab 页

## 需求理解

在左侧栏增加一级菜单「用户权限」。对应页面包含用户管理、权限管理、openApi管理三个 Tab。按登录用户名判断：`admin` 看到三个 Tab，其他用户只看到权限管理。所有已登录用户都能看到该侧栏菜单。当前 Tab 内容先留空。

## 修改范围

- 侧栏在「应用管理」后增加「用户权限」入口。
- 新增用户权限路由和空白 Tab 页面。
- 按会话中的登录用户名决定可见 Tab。
- 不接后端接口，不改登录流程。
- 不改 `public/`、`html/`。
- 保留工作区中与本任务无关的已有修改，包括顶栏和欢迎区展示登录用户名。

## 新增、修改和删除文件

- 新增：`src/views/UserPermission/index.vue`
- 新增：`src/views/UserPermission/utils/resolveUserPermissionTabs.ts`
- 修改：`src/layout/components/NavigationMenu.vue`
- 修改：`src/router/modules/workspaceRoutes.ts`
- 修改：`tests/layout-navigation.test.mjs`
- 修改：`tests/ontology-space-management.test.mjs`
- 新增：`tests/user-permission.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. 路由使用 `/workspace/user-permission`，name 为 `UserPermission`，懒加载新页面。
2. 页面使用 Element Plus `el-tabs` 渲染可见 Tab，内容区保持空白。
3. 用户名去掉首尾空白后与 `admin` 精确匹配，区分大小写。未登录、空用户名和其他用户名按非 admin 处理。
4. admin 默认打开「用户管理」；其他用户默认打开「权限管理」。
5. 侧栏图标使用现有 Element Plus 图标 `User`。

## 新增依赖及必要性

无

## 验证方式

先更新或新增测试并确认失败，再实现。随后运行 `npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`、`npm run check:project-conventions`，并对任务文件执行格式检查。浏览器分别用 `admin` 和其他用户名进入该页，核对菜单、Tab 数量和空白内容。登录受阻时可用会话用户名做冒烟，并记录未完成的真实登录验收。
