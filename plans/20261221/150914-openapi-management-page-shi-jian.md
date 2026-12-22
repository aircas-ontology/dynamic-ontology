# 开发 openApi 管理列表与添加 apiKey

## 需求理解

在用户权限页的「openApi管理」Tab 中展示 openApi 列表，字段为 apiKey、创建时间、权限（读/写），并支持添加 apiKey。添加时不允许手填，由后端生成；当前无接口，前端用 mock 模拟生成。仅实现前端页面。

## 修改范围

- 只填充「openApi管理」Tab。
- 演示数据按目录规范放在 `src/mocks`，页面 import 使用；后续接真实接口时删除。
- 新增记录仅当前会话内存生效，刷新后回到初始 mock。
- 添加对话框只选择权限，不提供 apiKey 输入框；提交后由 mock 生成固定前缀加序号的 apiKey。
- 列表中可切换读/写权限；不做删除、不做编辑已有 apiKey 文本。
- 不新增路由、不改侧栏、不接真实接口、不改 `public/`、`html/`。
- 保留工作区中与本任务无关的已有修改。

## 新增、修改和删除文件

- 修改：`src/types/pages/userPermissionType.ts`
- 修改：`src/types/index.ts`
- 修改：`src/mocks/userPermissionMock/userPermissionMock.ts`
- 新增：`src/views/UserPermission/components/OpenApiManagementPanel.vue`
- 新增：`src/views/UserPermission/components/OpenApiKeyCreateDialog.vue`
- 新增：`src/views/UserPermission/composables/useOpenApiManagement.ts`
- 新增：`src/views/UserPermission/utils/openApiManagementMockStore.ts`
- 修改：`src/views/UserPermission/index.vue`
- 新增：`tests/openapi-management.test.mjs`
- 修改：`tests/user-permission.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. 表格列：apiKey、创建时间、权限。权限用读/写单选，切换即时写入内存 mock。
2. 顶部「添加 apiKey」打开对话框，表单只含权限单选，默认读。
3. 提交后 mock 生成 `oak_<序号>` 形式的 apiKey，创建时间格式为 `YYYY-MM-DD HH:mm`。
4. 列表处理 loading、success、empty、error；新增处理 idle、submitting、success、error，并防止重复提交。
5. 使用现有 Element Plus 表格、按钮、对话框、单选和 Aircas 主题变量。

## 新增依赖及必要性

无

## 验证方式

先更新或新增测试并确认失败，再实现。随后运行 `npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`、`npm run check:types-conventions`，并对任务文件执行格式检查。浏览器以 `admin` 进入该 Tab，核对列表、添加生成 apiKey、读/写切换。
