# 查看元数据枚举标签展开展示

## 需求理解

查看元数据弹框右侧枚举多选：有空间时尽量多展示已选标签，少用 `+N` 折叠。

## 修改范围

仅 `ObjectProfilePropertyMetadataViewDialog.vue` 的只读枚举 `el-select`。

## 新增、修改和删除文件

- 修改：`src/views/EntityBrowsingObjectProfile/components/ObjectProfilePropertyMetadataViewDialog.vue`

## 核心实现方式

1. 去掉 `collapse-tags` / `collapse-tags-tooltip`，完整展示已选标签。
2. 必要时加少量样式，让标签在控件宽度内换行，避免横向溢出。

## 新增依赖及必要性

无

## 验证方式

- 相关源码断言仍通过
- `format:check`
- 必要时 `build:verify`
