# 对调新建空间空间名称与 API 名称位置

## 需求理解

「新建空间」手动创建表单中，将「空间名称」放到「API 名称」上方。

## 修改范围

仅 `src/views/OntologySpaceManagement/components/SpaceFormDialog.vue` 模板中对应两个 `el-form-item` 的顺序；`ApiNameSuggestHint` 仍挂在 API 名称下方。

## 新增、修改和删除文件

- 修改：`SpaceFormDialog.vue`
- 必要时补充测试顺序断言
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

交换两个表单项的 DOM 顺序，不改 props、校验、建议逻辑。

## 新增依赖及必要性

无

## 验证方式

- 相关源码测试
- `npm run format:check -- <本文件>`
- 人工确认上为空间名称、下为 API 名称
