# 应用行为绑定关系支持多选

## 需求理解

创建和编辑应用行为时，绑定关系可以不选，也可以多选。多条关系的 id 按勾选顺序写入现有字段 `linkMapping.ontologyLinkUniqIdentifier`，用英文逗号直接拼接，前后不加空格。不选时不传 `linkMapping`。编辑时按逗号拆回勾选；旧数据只有一个 id 时仍只勾中这一条。关系实例行为保持单选。

## 修改范围

应用行为创建/编辑表单的绑定关系选择、提交组装和详情回填。不改 `mappingIns`、出参分组和关系实例行为。

## 新增、修改和删除文件

- 新增：`src/views/SpaceBehaviorWorkspace/utils/joinApplicationRelationIds.ts`
- 修改：`src/types/apis/createOntologyActionType.ts`
- 修改：`src/types/apis/getOntologyActionInfoType.ts`
- 修改：`src/views/SpaceBehaviorWorkspace/utils/buildApplicationCreateActionParams.ts`
- 修改：`src/views/SpaceBehaviorWorkspace/utils/mapOntologyActionInfoToFormState.ts`
- 修改：`src/views/SpaceBehaviorWorkspace/components/BehaviorFormDialog.vue`
- 修改：`tests/ontology-space-behavior.test.mjs`
- 新增：本 Plan
- 删除：无

## 核心实现方式

表单仍用 `selectedRelationId` 保存逗号拼接结果。应用行为关系表用复选框切换勾选，翻页后保留已选 id。提交和回填共用同一套拆分、去空、去重和拼接规则。关系实例回填只做 trim，不按逗号拆开。

## 新增依赖及必要性

无

## 验证方式

先运行相关测试确认因未拼接而失败，再实现并通过。对本次文件执行格式检查。页面上创建应用行为，勾选两条关系后保存，请求里的 `ontologyLinkUniqIdentifier` 应为两个 id 用逗号拼接。
