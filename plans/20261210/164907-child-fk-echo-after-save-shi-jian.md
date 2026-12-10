# 保存后第一次打开即回显子表外键

## 需求理解

保存子表外键后，第一次再打开关联数据源弹窗应显示刚保存的外键列。当前会先显示上一次的列，第二次打开才正确。

## 修改范围

只调整外键回显同步：字段未加载时保留已有选择；未手动修改时采用最新映射；手动修改不被映射覆盖；映射为空时不把已有外键写成空。打开弹窗前先清空旧映射。不改提交参数、连线或其他弹窗行为。

## 新增、修改和删除文件

- 新增：`src/views/OntologyObjectAttributePanel/utils/reconcileChildForeignKeys.ts`
- 新增：`tests/reconcile-child-foreign-keys.test.mjs`
- 新增：本 Plan
- 修改：`src/views/OntologyObjectAttributePanel/components/DataSourceAssociateDialog.vue`
- 修改：`src/views/OntologyObjectAttributePanel/index.vue`
- 修改：`tests/data-source-associate-dialog.test.mjs`（源码断言改为新的同步函数，并锁定打开前清空旧映射）
- 删除：无

## 核心实现方式

抽出纯函数同步当前外键与已保存基线。字段列表为空时不改已有值。当前值与基线一致时，用最新且能匹配到字段的映射覆盖两者。两者不一致时保留手动选择。`openDataSource` 在重新拉取数据表之前把 `tableFieldMappings` 置空，避免字段加载完成时用保存前的映射回填。

## 新增依赖及必要性

无

## 验证方式

先运行新增测试确认因实现未完成而失败，再实现并确认通过。然后执行 `npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`，以及对本次文件执行 `npm run format:check`。页面上改子表外键并保存后立刻再打开，由人工确认第一次即回显刚保存的列。
