# 导入空间接口超时改为 24 小时

## 需求理解

仅将「新建空间 → 导入创建」所用的 `POST /ontology/space/import` 前端请求超时从全局默认改为 24 小时；其它接口不变。

## 修改范围

只改该导入 API 的 axios `timeout`，以及相关断言测试。不动全局 `requestTimeoutMs`，不改对话框 loading 逻辑。

## 新增、修改和删除文件

- 修改：`src/apis/ontologyManageApi.ts`
- 修改：`tests/import-ontology-space-api.test.mjs`
- 修改：`tests/ontology-space-list-api.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

在 `postImportOntologySpaceInterface` 的 `request({...})` 中设置 `timeout: msPerDay`（从 `@/utils/constants` 引入已有常量 `86400000`）。axios 单请求 `timeout` 覆盖实例默认值。列表接口相关测试将「整文件禁 timeout」收窄到列表函数本身。

## 新增依赖及必要性

无

## 验证方式

运行 `tests/import-ontology-space-api.test.mjs`、`tests/ontology-space-list-api.test.mjs`；对改动文件执行 `format:check`；必要时 `type-check` / `build:verify`。
