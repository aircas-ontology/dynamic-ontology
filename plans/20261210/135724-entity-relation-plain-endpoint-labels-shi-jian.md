# 实体关系端点同名不再拼接身份后缀

## 需求理解

源/目标实例显示名相同时，表格与图标签只展示名称，不再附加 ` · {端点身份}`。

## 修改范围

`entityDetailData.ts` 的 `buildEntityRelationRows` 及同名端点相关测试。

## 新增、修改和删除文件

- 修改：`entityDetailData.ts`、`object-profile-entity-detail.test.mjs`
- 新增：本 Plan
- 删除：无

## 核心实现方式

`sourceName`/`targetName` 直接使用端点展示名；关系边仍用端点稳定 id 区分。

## 新增依赖及必要性

无

## 验证方式

相关单测、`format:check`
