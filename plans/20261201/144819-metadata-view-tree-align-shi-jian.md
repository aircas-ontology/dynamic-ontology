# 查看元数据树节点对齐

## 需求理解

查看元数据左侧树：复选框与节点文字上下居中对齐。

## 修改范围

仅 `ObjectProfilePropertyMetadataViewDialog.vue` 样式。

## 新增、修改和删除文件

- 修改：`src/views/EntityBrowsingObjectProfile/components/ObjectProfilePropertyMetadataViewDialog.vue`

## 核心实现方式

将 `.el-tree-node__content` 的 `align-items: flex-start` 改为 `center`。

## 新增依赖及必要性

无

## 验证方式

- 相关单测
- `format:check`
