# GROUP 外部输入按组独立与 params 数组

## 需求理解

按确认：

1. **GROUP**：外部输入不再「各组共用」；每组各自填写；请求 `params` 为与组序对齐的对象数组。
2. **仅 GROUP** 改为数组；**OBJECT / CARTESIAN** 仍为 `Record<string, unknown>`（共用）。
3. UI：参数名展示在 input 的 **label** 位置（用 `paramName`；键值仍优先 `requestParamKey || paramName`）。

## 修改范围

- 类型：`testOntologyActionType.ts`、`behaviorParameterType.ts`
- 组装：`buildApplicationTestRequestParams.ts`
- 状态：`useBehaviorParameters.ts`
- 克隆：`cloneBehaviorParameterSnapshot.ts`
- UI：`BehaviorParameterConfig.vue`、`BehaviorApplicationInputLeaf.vue`
- 测试：相关 behavior 测试

## 新增、修改和删除文件

| 动作     | 路径     |
| -------- | -------- |
| 修改     | 上表所列 |
| 无新依赖 |          |

## 核心实现方式

1. 组草稿增加 `externalValues`。
2. GROUP UI 组内 EXTERNAL + label；去掉各组共用区。
3. OBJECT/CARTESIAN 保留共用区，label 改为参数名。
4. `params` 类型联合；GROUP 写数组，其余写对象。
5. 快照兼容旧数据。

## 新增依赖及必要性

无。

## 验证方式

- TDD：GROUP params 数组；OBJECT/CARTESIAN 对象。
- UI 断言与 format / 相关测试 / build:verify。
