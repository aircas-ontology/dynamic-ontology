# Plan：创建主题行为列表传 propertyIdentifiers / linkIdentifiers

## 需求理解

「选择行为」调用 `/ontology/action/selectable` 时，传入上游勾选的属性与关系唯一标识。

## 修改范围

- `getOntologyActionSelectableType.ts`：参数类型
- `ontologyActionApi.ts`：query 归一化与传参
- `OntologySubspaceCreate/index.vue`：`loadSelectedSpaceActions`
- `tests/ontology-subspace-create.test.mjs`：断言

## 新增、修改和删除文件

| 操作 | 路径 |
| ---- | ---- |
| 修改 | 上表 |

## 核心实现方式

- 类型增补可选 `propertyIdentifiers`、`linkIdentifiers`
- API 复用 `normalizeSelectableQueryList`
- 页面：`selectedPropertyIds` → `propertyIdentifiers`，`selectedRelationIds` → `linkIdentifiers`

## 新增依赖及必要性

无。

## 验证方式

- `format:check` 涉及文件
- `ontology-subspace-create` 相关用例
- `check:types-conventions`
