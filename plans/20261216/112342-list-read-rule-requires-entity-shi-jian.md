# 子表读取规则 Tab 需先选实例

## 需求理解

「按子表读取规则」仍须先选择对象实例；规则只决定如何读取该实例子表行，不再选手表数据行。请求字段格式不变。

## 修改范围

应用行为测试入参叶子 Tab 与绑定同步逻辑。不改出参、OBJECT 模式无绑定语义、请求组装字段结构。

## 新增、修改和删除文件

- 修改：`src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue`
- 修改：`src/composables/behavior/useBehaviorParameters.ts`
- 修改：`tests/ontology-space-behavior.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. Tab 出现条件改为「非 main 且需子表」时展示。
2. 手动选择实例：实例 + 子表数据行 + 添加。
3. 按子表读取规则：实例选择（+ List 多绑定时的添加）+ 子表读取规则字段；不展示子表数据行下拉。
4. 切入规则 Tab 或在该 Tab 选实例时：清空已选手表数据行，写入仅含 entityPrimaryKey 的绑定。
5. 提交逻辑仍沿用现有规则。

## 新增依赖及必要性

无

## 验证方式

补测试；格式检查；必要时 build:verify。
