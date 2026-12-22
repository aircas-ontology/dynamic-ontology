# 构建权限管理静态页面

## 需求理解

在用户权限页的「权限管理」Tab 中构建前端静态页面：展示空间表格列表，每个空间可展开二级用户列表；可为空间添加使用用户，并配置每个用户对空间、对象、关系、函数、行为、行为调度六类资源的读/写权限。当前不接后台接口，仅前端 mock。

## 修改范围

- 只填充「权限管理」Tab；「openApi管理」继续空白。
- 演示数据按目录规范放在 `src/mocks`，页面 import 使用；后续接真实接口时删除。
- 权限与空间用户绑定仅当前会话内存生效，刷新后回到初始 mock。
- 不做删除用户，不做写权限隐含读等额外规则。
- 不新增路由、不改侧栏、不接真实接口、不改 `public/`、`html/`。
- 保留工作区中与本任务无关的已有修改，包括登录用户名展示、用户权限菜单和用户管理页。

## 新增、修改和删除文件

- 修改：`src/types/pages/userPermissionType.ts`
- 修改：`src/types/index.ts`
- 修改：`src/mocks/userPermissionMock/userPermissionMock.ts`
- 新增：`src/views/UserPermission/components/PermissionManagementPanel.vue`
- 新增：`src/views/UserPermission/components/PermissionSpaceUserTable.vue`
- 新增：`src/views/UserPermission/components/PermissionAddUserDialog.vue`
- 新增：`src/views/UserPermission/composables/usePermissionManagement.ts`
- 新增：`src/views/UserPermission/utils/permissionManagementMockStore.ts`
- 修改：`src/views/UserPermission/index.vue`
- 新增：`tests/permission-management.test.mjs`
- 修改：`tests/user-permission.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. 一级表格展示空间名称；行可展开。
2. 展开区为该空间用户二级表，列含用户名与六类权限；每类使用读/写单选。
3. 展开区内「添加使用用户」打开对话框；候选来自用户管理 mock 用户名，并排除该空间已有用户；新增后六类权限默认「读」。
4. 切换读/写即时写入内存 mock，无单独保存按钮。
5. 列表处理 loading、success、empty、error；添加用户处理 idle、submitting、success、error，并防止重复提交。
6. 使用现有 Element Plus 表格展开、单选、对话框和 Aircas 主题变量。

## 新增依赖及必要性

无

## 验证方式

先更新或新增测试并确认失败，再实现。随后运行 `npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`、`npm run check:types-conventions`，并对任务文件执行格式检查。浏览器进入权限管理，核对空间展开、添加用户、六类读/写切换。
