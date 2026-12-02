# apiName 建议功能

## 需求理解

创建/编辑空间、对象、属性、关系、函数、行为等时，名称（displayName）变更后防抖请求建议接口；在 apiName 输入旁展示建议值，点击后填充/覆盖当前 apiName。用户可不选。apiName 禁用/只读时不请求、不展示。空建议不占位；`truncated === true` 时短提示。

## 修改范围

- 契约：types + apis + mockData
- 共享：纯函数校验工具 + composable + 轻量提示组件
- 接入已盘点的可编辑表单；不改 Theme（apiName 始终 disabled）、无 apiName 的数据源构建表单
- 测试 + 验证

## 新增、修改和删除文件

### 新增

- `src/types/apis/apiNameSuggestType.ts`
- `src/apis/apiNameSuggestApi.ts`
- `src/mockData/fixtures/ontology/api_name/suggest.post.json`
- `src/mockData/routes.json`（追加路由）
- `src/utils/apiNameSuggest/buildApiNameSuggestParam.ts`
- `src/composables/shared/useApiNameSuggest.ts`
- `src/components/ApiNameSuggestHint/ApiNameSuggestHint.vue`
- `tests/api-name-suggest.test.mjs`
- `plans/20261202/114452-api-name-suggest-shi-jian.md`

### 修改

- `src/types/index.ts`、`src/apis/index.ts`、`src/components/register.ts`
- `SpaceFormDialog.vue`（SPACE）
- `SubspaceCreateWorkspacePanel.vue`（SPACE）
- `OntologyObjectCreateDialog.vue`（META + spaceId）
- `AssetModelBuildDialog.vue`（对象 META；属性行无 ontologyId 不请求 PROPERTY）
- `AttributePropertyFormDialog.vue`（PROPERTY + ontologyId）
- `SpaceRelationFormDialog.vue` + `SpaceRelationWorkspace/index.vue`（传入 spaceId；LINK_GROUP）
- `FunctionOperatorFormDialog.vue`（FUNCTION + spaceId）
- `BehaviorFormDialog.vue`（ACTION + spaceId）
- `OntologyConceptualModelCreate/index.vue`（多 kind；只读空间 apiName 不展示）

### 删除

无

## 核心实现方式

1. `buildApiNameSuggestParam` 按 kind 校验并组装请求体；缺参返回 null。
2. `useApiNameSuggest` 防抖约 400ms、请求序号防过期、作用域销毁清理；不自动写入 apiName。
3. `ApiNameSuggestHint` 展示可点击建议与截断提示；点击 emit `apply`。
4. 各表单 watch 名称字段，在 apiName 可编辑时请求；Hint 放在 apiName 表单项下方一行小字。

## 新增依赖及必要性

无

## 验证方式

- `tests/api-name-suggest.test.mjs`：契约、参数校验、表单接线源码检查
- `npm test`、`npm run test:coverage`
- `npm run format:check -- <本任务文件列表>`
- `npm run type-check`、`npm run build:verify`
- 人工抽查：空间/对象/属性/关系/函数/行为创建态建议与点击填入
