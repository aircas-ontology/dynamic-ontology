# 对调剩余 3 处名称与 API 名称位置

## 需求理解

将资产构建对象信息、概念模型对象检查器、主题编辑对话框中的显示/空间名称与 API 名称对调为名称在前、API 在后。

## 修改范围

- `AssetModelBuildDialog.vue`：显示名称 → API 名称 → 分类
- `OntologyConceptualModelCreate/index.vue`：对象检查器显示名称在上
- `ThemeSpaceManagement/index.vue`：编辑主题空间名称在上
- `tests/asset-object-property.test.mjs`：更新标签顺序断言

## 新增、修改和删除文件

- 修改上述 4 个文件
- 新增：本 Plan
- 删除：无

## 核心实现方式

仅交换对应 `el-form-item` DOM 顺序；Hint 仍挂在 API 名称旁。

## 新增依赖及必要性

无

## 验证方式

- 相关测试与 `format:check`
