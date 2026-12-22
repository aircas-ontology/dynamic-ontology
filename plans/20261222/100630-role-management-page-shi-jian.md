# 开发角色管理列表与自定义角色

## 需求理解

在用户权限页增加仅 admin 可见的「角色管理」Tab。默认展示角色列表，包含内置角色「空间读」「空间写」「空间admin」；可新建自定义角色，为空间、对象、关系、函数、行为、行为调度分别配置读/写。仅前端 mock，不接真实接口。

## 修改范围

- 仅填充角色管理 Tab；用户管理、openApi 管理保持不变。
- 演示数据放在 `src/mocks`，新增记录仅当前会话内存生效。
- 内置角色只读，不可修改、不可删除。
- 自定义角色可改六类读/写；不做删除、不做把角色赋给用户。
- 进入用户权限页仍默认打开用户管理。
- 不改侧栏可见性、不改路由守卫、不接真实接口、不改 `public/`、`html/`。
- 保留工作区中与本任务无关的已有修改。

## 新增、修改和删除文件

- 修改：`src/types/pages/userPermissionType.ts`
- 修改：`src/types/index.ts`
- 修改：`src/mocks/userPermissionMock/userPermissionMock.ts`
- 修改：`src/views/UserPermission/utils/resolveUserPermissionTabs.ts`
- 修改：`src/views/UserPermission/index.vue`
- 新增：`src/views/UserPermission/components/RoleManagementPanel.vue`
- 新增：`src/views/UserPermission/components/RoleCreateDialog.vue`
- 新增：`src/views/UserPermission/composables/useRoleManagement.ts`
- 新增：`src/views/UserPermission/utils/roleManagementMockStore.ts`
- 修改：`tests/user-permission.test.mjs`
- 新增：`tests/role-management.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. Tab 顺序：用户管理、角色管理、openApi管理。
2. 列表列：角色名称、类型（内置/自定义）、六类权限读/写单选。内置行禁用单选。
3. 内置权限：空间读为空间读且其余读；空间写为空间写且其余读；空间admin 为六类写。
4. 「新建角色」对话框填写角色名，六类默认读；名称去空格、非空、不与现有角色重名。
5. 列表处理 loading、success、empty、error；新增处理 idle、submitting、success、error，并防止重复提交。

## 新增依赖及必要性

无

## 验证方式

先更新或新增测试并确认失败，再实现。随后运行本次相关测试、`npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`、`npm run check:types-conventions`，并对任务文件执行格式检查。浏览器用 admin 核对三个 Tab、内置角色列表和新建自定义角色。
