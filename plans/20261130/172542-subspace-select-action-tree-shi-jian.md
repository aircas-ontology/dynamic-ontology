# Plan：创建主题增加「选择行为树」步骤

## 需求理解

在「选择行为」后增加第 7 步「选择行为树」：调用 `docs/20261123/actionTreeSelectApi.md`（只传 `ontologySpaceId` + `actionApis`）；创建时将已选行为 id 与行为树 id 合并写入 `selectedActionIds`。

## 修改范围

- Types / API / Mock：行为树反查契约
- `OntologySubspaceCreate`：第 7 步 UI、加载、勾选、提交合并
- `mapSubspaceCreateRequest`：合并行为树 id
- `tests/ontology-subspace-create.test.mjs` 等断言

## 新增、修改和删除文件

| 操作 | 路径 |
| ---- | ---- |
| 新增 | `src/types/apis/getOntologyActionTreesReferencingType.ts` |
| 新增 | `src/mocks/getOntologyActionTreesReferencingMock/getOntologyActionTreesReferencingMock.ts` |
| 新增 | `src/views/OntologySubspaceCreate/components/SubspaceCreateActionTreePanel.vue` |
| 修改 | `src/apis/ontologyActionApi.ts`、`src/apis/index.ts`、`src/types/index.ts` |
| 修改 | `OntologySubspaceCreate/index.vue`、`SubspaceCreateWorkspacePanel.vue`、`mapSubspaceCreateRequest.ts` |
| 修改 | 相关测试 |

## 核心实现方式

1. GET `/ontology/action/trees/referencing`，query 归一化 `actionApis`。
2. 第 6→7 步用已选行为的 `actionApi` 作为 `actionApis` 拉列表；`status !== 1` 不可选。
3. 创建：`selectedActionIds = unique([...行为, ...行为树])`。

## 新增依赖及必要性

无。

## 验证方式

`format:check`、`check:types-conventions`、相关测试、`build:verify`
