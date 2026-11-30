# Plan：详情抽屉展示应用行为 linkMapping

## 需求理解

应用行为详情若存在 `linkMapping`，在详情抽屉摘要区展示关系可读信息（名称、API、两端对象）；不改测试弹窗。

## 修改范围

- `getOntologyActionInfoType.ts`：补齐 linkMapping 可选展示字段
- `mapOntologyActionInfoToViewState.ts`：映射到 viewState
- `BehaviorDetailDrawer.vue`：有关系时展示
- `tests/ontology-space-behavior.test.mjs`：断言映射与抽屉标签

不改 BehaviorTestDialog、创建/编辑提交、visibilityWindows 展示。

## 新增、修改和删除文件

| 操作 | 路径 |
| ---- | ---- |
| 修改 | `src/types/apis/getOntologyActionInfoType.ts` |
| 修改 | `src/utils/behaviorParameters/mapOntologyActionInfoToViewState.ts` |
| 修改 | `src/views/SpaceBehaviorWorkspace/components/BehaviorDetailDrawer.vue` |
| 修改 | `tests/ontology-space-behavior.test.mjs` |

## 核心实现方式

类型增补：`ontologyLinkName`、`ontologyLinkApiName`、`ontologyUniqueIdentifierFrom`、`ontologyNameFrom`、`ontologyUniqueIdentifierTo`、`ontologyNameTo`。

viewState 增补：`linkRelationName`、`linkRelationApiName`、`linkOntologyNameFrom`、`linkOntologyNameTo`。

抽屉在 `linkRelationId` 有值时展示关系名称（回退 apiName/id）、关系 API、关系两端（`from → to`），保留关系状态。

## 新增依赖及必要性

无。

## 验证方式

- `format:check` 上述文件
- 相关 `ontology-space-behavior` 用例
- `npm run check:types-conventions`
