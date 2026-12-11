# 应用行为入出参提交 groupIndex

## 需求理解

创建和编辑应用行为时，每条 `mappingIns` 增加 `groupIndex`。入参只有一组，固定为 `0`。出参按界面分组从 `0` 开始。编辑回显按出参的 `groupIndex` 拆组；没有该字段时归入第 0 组。

## 修改范围

应用行为创建/编辑请求组装和详情回填。不改表单分组交互。

## 新增、修改和删除文件

- 修改：`src/types/apis/createOntologyActionType.ts`
- 修改：`src/types/apis/getOntologyActionInfoType.ts`
- 修改：`src/types/pages/ontologySpaceBehaviorType.ts`
- 修改：`src/views/SpaceBehaviorWorkspace/utils/buildApplicationCreateActionParams.ts`
- 修改：`src/views/SpaceBehaviorWorkspace/utils/applyApplicationActionInfoBindings.ts`
- 修改：`tests/ontology-space-behavior.test.mjs`
- 新增：本 Plan
- 删除：无

## 核心实现方式

入参和出参 mapping 都写入 `groupIndex`。出参仍按组重复叶子行。详情优先读 `groupIndex`，旧数据里的 `outputGroupIndex` 仅作回退。

## 新增依赖及必要性

无

## 验证方式

先运行相关测试确认因字段名未切换而失败，再实现并通过。对本次文件执行格式检查。
