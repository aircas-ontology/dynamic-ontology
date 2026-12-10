# 关联数据源回显时主表置顶

## 需求理解

关联数据源弹窗回显左侧数据表时，标识为「主表」的表排在最上面。其余表保持原来的相对顺序。

## 修改范围

只改左侧回显列表 `displayTables` 的排序。不改下拉框、连线、外键或主子表角色判断。

## 新增、修改和删除文件

- 新增：`src/views/OntologyObjectAttributePanel/utils/orderDatasourceDisplayTables.ts`
- 新增：`tests/order-datasource-display-tables.test.mjs`
- 新增：本 Plan
- 修改：`src/views/OntologyObjectAttributePanel/components/DataSourceAssociateDialog.vue`
- 删除：无

## 核心实现方式

对回显表做稳定排序：角色为「主表」的排在前面，子表和其他表保持过滤后的原顺序。多张主表之间也保持原顺序。

## 新增依赖及必要性

无

## 验证方式

先运行新增测试确认因实现未完成而失败，再实现并确认通过。然后对本次文件执行 `npm run format:check`。页面上打开关联数据源，确认主表在左侧最上方。
