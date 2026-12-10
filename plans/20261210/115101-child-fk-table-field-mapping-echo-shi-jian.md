# 子表外键通过 tableFieldMapping 回显

## 需求理解

关联数据源再打开后，用 `GET /ontology/meta/table_field_mapping` 回填子表外键；查询参数按文档 `ontologyUniqueIdentifer`。

## 修改范围

API/Types/Mock、回填工具、关联弹窗与打开流程、相关测试。

## 新增、修改和删除文件

- 新增：`getOntologyTableFieldMappingType.ts`、`ontologyTableFieldMappingApi.ts`、Mock fixture/路由、回填 util、Plan、测试
- 修改：`types/index.ts`、`apis/index.ts`、`collectBoundChildStorageGroups.ts`、`DataSourceAssociateDialog.vue`、`OntologyObjectAttributePanel/index.vue`、相关测试
- 删除：无

## 核心实现方式

打开弹窗前拉取映射；按子表名优先匹配 `targetTableName/targetColumnName`，否则 `source*`；写入 `childForeignKeyByGroup`。

## 新增依赖及必要性

无

## 验证方式

API/回填/关联弹窗测试、`format:check`、`check:types-conventions`
