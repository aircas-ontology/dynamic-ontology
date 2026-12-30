# 系统日志列表增加空间名称列

## 需求理解

系统日志列表增加「空间名称」列，展示接口返回的 `spaceName`。查询条件和现有列保持不变。

## 修改范围

- 日志记录类型补上 `spaceName`
- 列表增加空间名称列
- Mock 样例补上 `spaceName`
- 接口文档字段表补上 `spaceName`
- 对应测试

## 新增、修改和删除文件

- 修改：`src/types/apis/getOntologyAdminOntologyLogsType.ts`
- 修改：`src/views/SystemLog/index.vue`
- 修改：`src/mockData/fixtures/ontology/admin/ontology-logs.get.json`
- 修改：`docs/20261229/logListApi.md`
- 修改：`tests/system-log.test.mjs`
- 修改：`tests/get-ontology-admin-ontology-logs-api.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

- `OntologyLog` 增加可选字段 `spaceName?: string`
- 列表在「操作角色」后增加「空间名称」列，直接展示 `spaceName`
- 没有空间名称时单元格为空
- Mock 记录补 `"spaceName": "测试空间"`
- 文档 `OntologyLog` 字段表在 `spaceId` 后增加 `spaceName`

## 新增依赖及必要性

无。

## 验证方式

TDD：先改测试。然后执行任务测试、`npm test`、`test:coverage`、`check:types-conventions`、`type-check`、`build:verify`、任务文件 format。浏览器进入系统日志，核对空间名称列。
