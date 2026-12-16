# 应用行为测试入参改为 Tab 切换

## 需求理解

应用行为测试 PROPERTY 入参中，「手动选择实例」与「子表读取规则」由上下排列改为 Tab 切换展示；请求传参与现有绑定 / listReadRules 逻辑不变。

## 修改范围

仅 BehaviorApplicationInputLeaf 展示结构。不改出参合并、共享表单同步、请求组装。

## 新增、修改和删除文件

- 修改：`src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue`
- 修改：`tests/ontology-space-behavior.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. 首叶且需展示子表读取规则时，用 el-tabs 承载两页：「手动选择实例」「按子表读取规则」。
2. 不需要子表规则时仍只展示手动选择，不加 Tab。
3. OBJECT 模式仍只展示子表读取规则，不加 Tab。
4. Tab 仅切换展示；不清空另一侧草稿；提交仍按现有规则。

## 新增依赖及必要性

无

## 验证方式

补源码级测试断言 Tab 标签与结构；格式检查任务文件；必要时 build:verify。
