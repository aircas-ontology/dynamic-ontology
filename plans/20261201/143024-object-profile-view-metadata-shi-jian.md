# 对象画像属性列表查看元数据

## 需求理解

对象画像「全部属性」表增加「操作」列与「查看元数据」；弹框按分类树根 `metadataSchema` 与属性 `metadata` 只读回显，样式对齐编辑属性的选择元数据。

## 修改范围

- 类型补 `metadataSchema`
- 提升元数据解析/回显工具到 `src/utils/metadata/`
- 属性列表加操作列与只读查看弹框
- 更新相关测试

## 新增、修改和删除文件

- 新增：`src/utils/metadata/metadataSchemaAdapter.ts`、`metadataOperations.ts`、`attributeMetadataSelection.ts`
- 修改：原属性面板 utils 改为 re-export
- 修改：`getOntologyObjectArrTypeTreeType.ts`、`types/index.ts`（如需）
- 新增：`ObjectProfilePropertyMetadataViewDialog.vue`
- 修改：`ObjectProfileStandardUsage.vue`
- 修改：相关测试

## 核心实现方式

1. 树类型增加可选 `metadataSchema`。
2. 加载分类树时缓存根 schema；行用已有 `metadata`。
3. 操作列「查看元数据」打开只读双栏弹框；无数据时空态。
4. 回显使用提升后的 `parseMetadataSchema` + `resolveAttributeMetadataSelectionEcho`。

## 新增依赖及必要性

无

## 验证方式

- 相关单测 RED → GREEN
- `format:check`、`check:types-conventions`、`build:verify`
