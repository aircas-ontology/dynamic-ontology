# 应用行为测试合并同对象出参实体选择

## 需求理解

应用行为测试「输出参数」中，同一对象下多个 `WRITE_PROPERTY` 属性应共用同一实体选择；界面合并展示，与入参侧一致。`outputParams` 等请求字段的键与结构保持不变。

## 修改范围

仅应用行为测试出参实例选择 UI 与同步写入。不改入参已有合并、关系选择、OBJECT 模式隐藏出参、请求组装字段格式。

## 新增、修改和删除文件

- 修改：`src/composables/behavior/useBehaviorParameters.ts`
- 修改：`src/components/BehaviorParameterConfig/BehaviorParameterConfig.vue`
- 修改：`tests/ontology-space-behavior.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. 按 `groupIndex + functionParamId + ontologyUniqueIdentifier` 归组同输出组内的 `WRITE_PROPERTY` 行。
2. 每组仅首叶展示实体下拉与「共用：…」提示；其余叶子只保留写回属性说明，并提示与首叶共用实例。
3. 选择实体时同步到组内各 picker（键仍为 `requestParamKey::groupIndex`），提交时各出参键各自带上绑定，格式不变。
4. `updateApplicationOntologyEntitySelection(..., 'output')` 触发出参侧同步。

## 新增依赖及必要性

无

## 验证方式

先补失败测试，再实现并通过；对本任务文件做格式检查；`build:verify` 验证构建。
