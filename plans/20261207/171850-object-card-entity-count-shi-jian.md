# 对象卡片与列表展示实体数量

## 需求理解

在「空间浏览」与「空间管理」的对象卡片和列表视图中，展示对象的实体数量。后端分类树接口已返回 `entityCount`，前端需完成类型、映射与展示。

## 修改范围

- 对象卡片新增第 4 项统计「实体」，卡片统计区由 3 列改为 4 列。
- 对象列表新增「实体」列。
- 映射层将 `entityCount` 写入对象指标；占位数据补默认值。
- 不修改接口定义、样式体系、其他页面与交互。

## 新增、修改和删除文件

- 修改：`src/types/pages/ontologySpaceManagementDetailType.ts`（`OntologyObjectMetrics` 增加 `entity`）
- 修改：`src/views/ObjectWorkspacePanel/utils/mapOntologyCategoryTree.ts`（两处映射补 `entity`）
- 修改：`src/views/ObjectWorkspacePanel/composables/useOntologyObjectWorkspace.ts`（占位指标补 `entity: 0`）
- 修改：`src/views/ObjectWorkspacePanel/components/OntologyObjectList.vue`（卡片与表格新增实体展示）
- 修改：`tests/ontology-category-tree-api.test.mjs`（实体映射断言）
- 修改：`tests/ontology-object-workspace.test.mjs`（卡片与表格展示断言）
- 新增：本 Plan
- 删除：无

## 核心实现方式

1. `OntologyObjectMetrics` 增加 `entity: number`，作为唯一指标契约。
2. 两处分类树映射使用 `meta.entityCount ?? 0` 填充 `entity`，与既有 `propertyCount` 等字段保持一致的空值处理。
3. 卡片在「行为」后新增「实体」项，数值使用 `toLocaleString("zh-CN")` 与关系数一致；统计区 `repeat(3)` 改为 `repeat(4)`，第 4 项使用 `--aircas-color-success` 图标色。
4. 列表在「行为」列后新增「实体」列，宽度与其他指标列一致。
5. 先补充失败测试，再实现。

## 新增依赖及必要性

- 无。

## 验证方式

- `node --test tests/ontology-category-tree-api.test.mjs tests/ontology-object-workspace.test.mjs`
- `npm test`（基线 1382 项中 77 项失败，不得新增）
- `npm run type-check`、`npm run build:verify`
- `npm run format:check -- <本次修改文件>`
- `git diff --check`、`git status --short`
- 暗亮主题下卡片 4 列与表格新增列由人工验收。
