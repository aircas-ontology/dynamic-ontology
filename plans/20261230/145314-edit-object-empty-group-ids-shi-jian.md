# 编辑对象时 groupIds 改为空数组

## 需求理解

编辑对象保存时，`PUT /ontology/meta` 的 `groupIds` 改为传 `[]`，不再传 `[null]`。创建对象仍传空数组。不改历史文档和日志样例，也不动 `public/`。

## 修改范围

- 对象编辑保存请求
- 修改对象参数类型
- 对应测试

## 新增、修改和删除文件

- 修改：`src/views/ObjectWorkspacePanel/composables/useObjectWorkspaceObjectActions.ts`
- 修改：`src/types/apis/updateOntologyObjectType.ts`
- 修改：`tests/update-ontology-object-api.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

- 编辑请求把 `groupIds: [null]` 改为 `groupIds: []`。
- `UpdateOntologyObjectParams.groupIds` 改为 `string[]`。
- 测试改为断言编辑请求传空数组。

## 新增依赖及必要性

无。

## 验证方式

TDD：先改测试。然后跑任务测试、`npm test`、`test:coverage`、`check:types-conventions`、`type-check`、`build:verify`、任务文件 format。浏览器编辑对象，确认请求里是 `groupIds: []`。
