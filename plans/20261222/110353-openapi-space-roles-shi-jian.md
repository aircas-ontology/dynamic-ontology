# openApi 专用空间角色

## 需求理解

- 增加两个内置角色：`openApi空间读`、`openApi空间写`。
- 这两个角色只能配给 openApi 用户；openApi 用户只能使用这两个角色。
- 界面用户不能选择这两个角色。
- 权限对齐现有空间读 / 空间写；内置不可编辑。
- 演示用户 `oak_001` / `oak_002` 改绑到对应 openApi 角色。

## 修改范围

- 角色增加 `audience: "ui" | "openapi"`。
- Mock、校验、新增用户弹窗角色下拉按用户类型过滤。
- 切换用户类型时清空已选角色。
- 不改 `public/`、`html/`。
- 保留工作区中无关已有修改。

## 新增、修改和删除文件

- 修改：`src/types/pages/userPermissionType.ts`
- 修改：`src/types/index.ts`
- 修改：`src/mocks/userPermissionMock/userPermissionMock.ts`
- 修改：`src/views/UserPermission/utils/roleManagementMockStore.ts`
- 修改：`src/views/UserPermission/utils/userManagementMockStore.ts`
- 修改：`src/views/UserPermission/components/UserManagementCreateDialog.vue`
- 修改：`tests/role-management.test.mjs`、`tests/user-management.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. 现有「空间读 / 空间写 / 空间admin」和自定义角色 `audience: "ui"`。
2. 新增 `role-openapi-space-read`、`role-openapi-space-write`，`audience: "openapi"`。
3. 新增用户弹窗按当前用户类型过滤角色选项。
4. 提交校验：角色 `audience` 必须与用户类型一致。

## 新增依赖及必要性

无

## 验证方式

先改测试确认失败，再实现。随后跑角色/用户管理测试、`npm test`、`test:coverage`、`type-check`、`check:types-conventions`、`build:verify` 和任务文件格式检查。浏览器核对新增用户时角色下拉按用户类型过滤。
