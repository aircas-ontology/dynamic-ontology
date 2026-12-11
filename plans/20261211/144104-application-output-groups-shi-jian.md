# 应用行为出参支持多组

## 需求理解

创建和编辑应用行为时，输出参数可以添加多组。每组是一整套出参叶子，输出方式和写入目标各自独立。提交时每条出参 `mappingIns` 带 `outputGroupIndex`（从 0 开始）。入参不带该字段。列表父节点仍不提交。编辑时按 `outputGroupIndex` 回显；旧数据没有该字段时归入第 0 组。

## 修改范围

应用行为创建/编辑表单的出参分组、提交组装和详情回填。不改入参、绑定关系、测试执行请求。

## 新增、修改和删除文件

- 修改：`src/types/apis/createOntologyActionType.ts`
- 修改：`src/types/apis/getOntologyActionInfoType.ts`
- 修改：`src/types/pages/ontologySpaceBehaviorType.ts`
- 修改：`src/views/SpaceBehaviorWorkspace/utils/buildApplicationCreateActionParams.ts`
- 修改：`src/views/SpaceBehaviorWorkspace/utils/applyApplicationActionInfoBindings.ts`
- 修改：`src/views/SpaceBehaviorWorkspace/components/BehaviorFormDialog.vue`
- 修改：`tests/ontology-space-behavior.test.mjs`
- 新增：本 Plan
- 删除：无

## 核心实现方式

表单用出参组列表维护绑定，默认一组，可添加，多于一组时可删除。提交按组重复叶子行并写入 `outputGroupIndex`。未传分组时，现有 `applicationOutputBindings` 作为第 0 组。详情回填按组下标拆开，缺省下标为 0。

## 新增依赖及必要性

无

## 验证方式

先运行相关测试确认失败，再实现并通过。对本次文件执行格式检查。页面上创建应用行为，添加第二组出参后保存请求应带两组 `outputGroupIndex`。
