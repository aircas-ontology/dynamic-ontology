# 对调创建对象显示名称与 API 名称位置

## 需求理解

「新建对象」手动创建表单中，将「显示名称」与「API 名称」左右对调：显示名称在左，API 名称在右。

## 修改范围

仅 [`src/views/ObjectWorkspacePanel/components/OntologyObjectCreateDialog.vue`](src/views/ObjectWorkspacePanel/components/OntologyObjectCreateDialog.vue) 模板中对应两个 `el-form-item` 的顺序；`ApiNameSuggestHint` 仍挂在 API 名称下方。

## 新增、修改和删除文件

- 修改：`OntologyObjectCreateDialog.vue`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

交换 `__grid` 内两个表单项的 DOM 顺序，不改 props、校验、建议逻辑。

## 新增依赖及必要性

无

## 验证方式

- 相关源码测试（若有字段顺序断言则更新）
- `npm run format:check -- <本文件>`
- 人工确认对话框左显示名称、右 API 名称
