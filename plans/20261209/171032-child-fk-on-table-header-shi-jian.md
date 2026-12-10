# 子表外键下拉移到表头

## 需求理解

关联弹窗子表外键选择从右侧「操作缓存」移到左侧对应子表表头旁；下拉数量仍按提交后仍绑定的子表 `storageGroup`。

## 修改范围

`DataSourceAssociateDialog` 模板、样式与相关测试；必要时扩展 `collectBoundChildStorageGroups` 返回绑定表标识以便挂载。

## 新增、修改和删除文件

- 修改：`DataSourceAssociateDialog.vue`、`collectBoundChildStorageGroups.ts`（若需表标识）、`tests/data-source-associate-dialog.test.mjs`、`tests/collect-bound-child-storage-groups.test.mjs`
- 新增：本 Plan
- 删除：无

## 核心实现方式

右侧移除外键区；在匹配绑定表的子表表头旁渲染该 `storageGroup` 的外键下拉；校验与 `storageGroupRelations` 提交逻辑不变。

## 新增依赖及必要性

无

## 验证方式

关联弹窗与 collect 相关测试、`format:check`
