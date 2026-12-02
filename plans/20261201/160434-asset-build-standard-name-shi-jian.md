# ASSET_BUILD 属性列表「标准名称」列

## 需求理解

- 条件：对象 `source === "ASSET_BUILD"`（来自 `/ontology/category/tree` 的 `ontologyMetaInfos[].source`）。
- 位置：对象详情 → 属性列表表格，插在 **API** 与 **存储分组** 之间（图二红框）。
- 内容：仅前端展示列名「标准名称」，单元格一律 `--`；暂不接后端字段。

## 修改范围

### 类型与映射

- `src/types/apis/ontologyCategoryTreeType.ts`：`OntologyCategoryMetaInfo` 增加可选 `source?: string`。
- `src/types/pages/ontologySpaceManagementDetailType.ts`：`OntologyObjectItem` 增加可选 `source?: string`。
- `src/views/ObjectWorkspacePanel/utils/mapOntologyCategoryTree.ts`：在 `mapOntologyCategorySections`（及同源的 `mapOntologyObjectSections`）写入 `source: meta.source`。

### 路由传参

- `src/views/ObjectWorkspacePanel/index.vue`：`handleAction("view")` 在 `item.source` 有值时写入 `query.objectSource`。
- `src/views/OntologyObjectDetail/index.vue`：`openTab` 重建 query 时保留 `route.query.objectSource`。

### 属性列表 UI

- `src/views/OntologyObjectAttributePanel/index.vue`：根据 `route.query.objectSource === "ASSET_BUILD"` 计算 `showStandardNameColumn`，传给表格。
- `src/views/OntologyObjectAttributePanel/components/AttributePropertyTable.vue`：新增 prop；在 API 列后条件渲染「标准名称」，值为 `--`。

### Mock

- `src/mockData/fixtures/ontology/category/tree.get.json`：样例对象补 `"source": "ASSET_BUILD"`。

### 测试

- 更新 `tests/ontology-category-tree-api.test.mjs`：断言 mapper 透传 `source`。
- 更新 `tests/ontology-object-attribute-panel.test.mjs`：断言条件列、`objectSource`、占位 `--`、导航/详情保留 query。

## 新增、修改和删除文件

- 新增：本 Plan 文件。
- 修改：上述类型、映射、路由、属性面板、Mock、测试文件。
- 删除：无。

## 核心实现方式

分类树 `source` → `OntologyObjectItem.source` → 进入详情时 `query.objectSource` → 属性表在 `ASSET_BUILD` 时展示「标准名称」列且值为 `--`。

## 新增依赖及必要性

无。

## 验证方式

1. TDD：先改测试确认失败，再实现。
2. `npm test`、`npm run test:coverage`。
3. `npm run type-check`、`npm run build:verify`。
4. `npm run format:check -- <本次修改文件列表>`。
5. `git diff --check`、`git status --short`。
