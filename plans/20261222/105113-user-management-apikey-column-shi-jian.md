# 用户列表增加 apiKey 列

## 需求理解

- 列表增加 **apiKey** 列。
- 界面用户：用户名照常，apiKey 为空。
- openApi 用户：用户名为空，apiKey 为生成的 `oak_<n>`。
- 新增逻辑不变：界面用户填用户名密码；openApi 用户仍自动生成 key，不填用户名。
- 不改角色管理、侧栏、路由。

## 修改范围

- 用户项增加 `apiKey`。
- 列表 `row-key` 改为 `username || apiKey`，避免 openApi 用户用户名都为空冲突。
- 生成与去重改为看 `apiKey`。
- 不改 `public/`、`html/`。
- 保留工作区中无关已有修改。

## 新增、修改和删除文件

- 修改：`src/types/pages/userPermissionType.ts`
- 修改：`src/mocks/userPermissionMock/userPermissionMock.ts`
- 修改：用户管理 panel / mock store（必要时 composable 测试夹具）
- 修改：`tests/user-management.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. `UserPermissionUserItem` 增加 `apiKey: string`。
2. 初始 mock：三个界面用户 `apiKey: ""`；`oak_001` / `oak_002` 的 `username` 改为 `""`，值放到 `apiKey`。
3. 新增界面用户写用户名、`apiKey` 为空；新增 openApi 用户写生成的 apiKey、`username` 为空。
4. 表格列顺序：用户名、apiKey、用户类型、空间角色、创建时间。

## 新增依赖及必要性

无

## 验证方式

先改测试确认失败，再实现。随后跑用户管理相关测试、`npm test`、`test:coverage`、`type-check`、`build:verify`、`check:types-conventions` 和任务文件格式检查。浏览器用 admin 核对照片中的列：界面用户 apiKey 空，openApi 用户用户名空。
