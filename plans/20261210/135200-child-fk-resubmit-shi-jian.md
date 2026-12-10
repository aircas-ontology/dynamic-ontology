# 子表外键变更可重新提交

## 需求理解

外键回显后仅修改外键时，操作缓存与提交按钮仍应识别为待提交并允许保存。

## 修改范围

`DataSourceAssociateDialog.vue` 及关联测试；父组件若已支持空 `properties` + `storageGroupRelations` 则不改。

## 新增、修改和删除文件

- 修改：`DataSourceAssociateDialog.vue`、`data-source-associate-dialog.test.mjs`
- 新增：本 Plan
- 删除：无

## 核心实现方式

保存外键基线；脏外键计入待提交；提交/撤销按钮与操作缓存同步支持外键变更。

## 新增依赖及必要性

无

## 验证方式

关联弹窗测试、`format:check`
