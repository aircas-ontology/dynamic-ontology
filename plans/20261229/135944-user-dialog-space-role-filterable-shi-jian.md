# 新增编辑用户弹窗空间与角色下拉增加前端搜索

## 需求理解

给新增用户、编辑用户弹窗中红框处的「请选择空间」「请选择角色」下拉加上前端搜索。输入关键字后按选项文案过滤。不改选项数据、提交逻辑、接口和 `public/`，也不动工作区里与本次无关的修改。

## 修改范围

- `UserManagementCreateDialog.vue` 的空间、角色下拉
- 对应测试

## 新增、修改和删除文件

- 修改：`src/views/UserPermission/components/UserManagementCreateDialog.vue`
- 修改：`tests/user-management.test.mjs`
- 删除：无

## 核心实现方式

- 两个 `el-select` 增加 `filterable`，沿用 Element Plus 默认按 `label` 过滤。
- 不新增自定义过滤函数，不改已选空间禁用、角色按用户类型过滤等现有逻辑。

## 新增依赖及必要性

无。

## 验证方式

TDD：先补「空间与角色下拉可搜索」的测试。然后跑任务测试、`npm test`、`test:coverage`、`type-check`、`build:verify`、任务文件 format。浏览器打开新增用户，在空间和角色下拉中输入关键字确认能筛选项。
