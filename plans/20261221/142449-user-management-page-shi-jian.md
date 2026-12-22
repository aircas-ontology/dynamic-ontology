# 开发用户管理列表与新增用户

## 需求理解

在用户权限页的「用户管理」Tab 中开发用户信息列表和新增用户。列表展示用户名、创建时间；新增用户只填写用户名。当前先用前端 mock 数据，后续有后台接口后再替换并删除 mock。

## 修改范围

- 只填充「用户管理」Tab；「权限管理」「openApi管理」继续空白。
- 演示数据按目录规范放在 `src/mocks`，页面 import 使用；后续接真实接口时删除。
- 新增用户仅当前会话内存生效，刷新后回到初始 mock 列表。
- 不新增路由、不改侧栏、不接真实接口、不改 `public/`、`html/`。
- 保留工作区中与本任务无关的已有修改，包括登录用户名展示和用户权限菜单。

## 新增、修改和删除文件

- 新增：`src/types/pages/userPermissionType.ts`
- 修改：`src/types/index.ts`
- 新增：`src/mocks/userPermissionMock/userPermissionMock.ts`
- 新增：`src/views/UserPermission/components/UserManagementPanel.vue`
- 新增：`src/views/UserPermission/components/UserManagementCreateDialog.vue`
- 新增：`src/views/UserPermission/composables/useUserManagement.ts`
- 新增：`src/views/UserPermission/utils/userManagementMockStore.ts`
- 修改：`src/views/UserPermission/index.vue`
- 新增：`tests/user-management.test.mjs`
- 修改：`tests/user-permission.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. 用户管理 Tab 顶部提供「新增用户」，下方表格展示用户名、创建时间。
2. 新增打开对话框，表单只填用户名；提交前校验非空、去除首尾空白，且不得与已有用户名重复。
3. 初始 mock 提供若干固定用户和固定创建时间；新增成功后把当前时间格式化为 `YYYY-MM-DD HH:mm` 写入列表。
4. 列表处理 loading、success、empty、error；新增处理 idle、submitting、success、error，并防止重复提交。
5. 使用现有 Element Plus 表格、按钮、对话框和 Aircas 主题变量。

## 新增依赖及必要性

无

## 验证方式

先更新或新增测试并确认失败，再实现。随后运行 `npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`、`npm run check:types-conventions`、`npm run check:project-conventions`，并对任务文件执行格式检查。浏览器分别用 `admin` 进入用户管理，核对列表、新增成功、空用户名和重名提示；非 admin 仍只能看到权限管理。
