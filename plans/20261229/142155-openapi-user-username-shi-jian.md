# 创建和编辑 OpenAPI 用户增加用户名

## 需求理解

创建和编辑 OpenAPI 用户时也显示「用户名」。创建时可填写并提交；编辑时回显且不可改，与界面用户一致。密码仍只给界面用户。不改 `public/`，也不动工作区里与本次无关的修改。

## 修改范围

- 新增/编辑用户弹窗
- 创建校验与 mock 创建结果
- 对应测试

## 新增、修改和删除文件

- 修改：`src/views/UserPermission/components/UserManagementCreateDialog.vue`
- 修改：`src/views/UserPermission/utils/userManagementMockStore.ts`
- 修改：`tests/user-management.test.mjs`
- 删除：无

## 核心实现方式

- 用户名输入框对界面用户和 OpenAPI 用户都显示；编辑时仍禁用。
- 创建 OpenAPI 用户时校验用户名必填、去空白、不可重复；通过后把用户名写入 `POST /ontology/admin/users`。
- 编辑仍只提交头像和空间角色，不改用户名。
- mock 创建 OpenAPI 用户时保存表单用户名，不再写成空字符串。

## 新增依赖及必要性

无。

## 验证方式

TDD：先补「OpenAPI 创建/编辑显示用户名、创建必填并提交」的测试。然后跑任务测试、`npm test`、`test:coverage`、`type-check`、`build:verify`、任务文件 format。浏览器分别打开新增和编辑 OpenAPI 用户，确认用户名字段出现。
