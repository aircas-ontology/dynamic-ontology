# 应用行为测试合并同对象入参表单

## 需求理解

应用行为测试里，同一对象下多个 `PROPERTY` 入参（例如 `track` 下的 `lon`、`lat`）应共用同一套实体选择和子表读取规则。界面合并展示，避免重复填写；`inputParams`、`listReadRules` 等请求字段的键和结构保持不变。

## 修改范围

仅应用行为测试入参 UI 与同步写入逻辑。不改出参分组、关系选择、OBJECT 模式无绑定语义，以及请求组装的字段格式。

## 新增、修改和删除文件

- 修改：`src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue`
- 修改：`src/composables/behavior/useBehaviorParameters.ts`
- 可选修改：`src/components/BehaviorParameterConfig/BehaviorParameterConfig.vue`（若需把共享组信息传给叶子）
- 修改：`tests/ontology-space-behavior.test.mjs` 或新增聚焦测试
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. 把同组 `PROPERTY` 入参按 `ownerParamId`（同属一个父参数）+ `ontologyUniqueIdentifier` + `storageGroup` 归组。
2. 每组只在首个叶子上展示：实例选择、子表数据行（如有）、添加绑定、子表读取规则；其余叶子只保留「对象属性 + 属性名」说明。
3. 共享表单上提示「共用：经度、纬度」这类覆盖属性。
4. 用户改共享表单时，把同一套绑定和 `listReadRules` 草稿同步写到组内每个 `requestParamKey`，提交时仍按参数路径分别带上，格式不变。

## 新增依赖及必要性

无

## 验证方式

先补/改测试确认「仅首叶展示表单、组内同步写入、请求结构不变」，再实现并通过；对本任务文件做格式检查。页面上打开「多对象测试」，确认 `lon`/`lat` 只出现一套实例和子表规则表单，执行请求里两个参数键都有对应绑定。
