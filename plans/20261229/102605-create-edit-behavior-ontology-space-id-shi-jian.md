# 创建和编辑行为请求增加 ontologySpaceId

## 需求理解

创建和编辑行为（`POST /ontology/action`、`PUT /ontology/action`）的请求体增加当前空间的 `ontologySpaceId`。行为树保存已带该字段，本次不改。不改 `public/`。

## 修改范围

- `CreateOntologyActionParams`（编辑类型与之相同）
- 空间行为工作区创建/更新时把当前空间 id 写入请求体
- 对应测试

## 新增、修改和删除文件

- 修改：`src/types/apis/createOntologyActionType.ts`
- 修改：`src/views/SpaceBehaviorWorkspace/composables/useSpaceBehaviorWorkspace.ts`
- 修改：`tests/ontology-space-behavior.test.mjs`
- 删除：无

各 `build*CreateActionParams` 仍只组业务字段，空间 id 在工作区统一补上。若类型将 `ontologySpaceId` 标为必填，构建函数返回类型改为 `Omit<CreateOntologyActionParams, "ontologySpaceId">`，避免未补空间 id 的对象被当成完整请求体。

## 核心实现方式

创建、编辑在调用接口前解析当前路由空间 id 为整数，非法则失败不发请求；合法则 `{ ...params, ontologySpaceId: numericSpaceId }`。

## 新增依赖及必要性

无。

## 验证方式

TDD：先补测试确认失败，再实现。然后跑任务测试、`npm test`、`test:coverage`、`type-check`、`check:types-conventions`、`build:verify`、任务文件 format。浏览器保存编辑行为，确认请求体带上 `ontologySpaceId`。
