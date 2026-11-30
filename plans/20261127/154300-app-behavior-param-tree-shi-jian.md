# 应用行为入出参层级回显

## 需求理解

依据 `docs/20261127/shijian.md` 第 1 点与 `docs/20261127/actinInfo.json`：

- 应用行为入/出参按 `functionParams`（含 `fields`）展示层级结构，样式对齐 `FunctionOperatorScriptParamTree`。
- 类型优先取参数节点自身的 `paramType`；若为空，再按 `paramId`↔`functionParamId`、`paramName`↔`parameterName` 匹配 `mappingIns` 补齐。
- 本轮范围：行为详情抽屉回显。测试弹框填值交互不改。

## 修改范围

- 类型：`GetOntologyActionInfoFunctionParam` 增加递归 `fields`
- 映射：`mapOntologyActionInfoToViewState` 产出 `inputParamTree` / `outputParamTree`
- UI：`BehaviorDetailDrawer` 用 `FunctionOperatorScriptParamTree` 替换入/出参扁平表
- 测试：树构建与类型匹配 TDD；保留现有扁平 `inputRows` 断言

## 新增、修改和删除文件

| 动作 | 路径                                                                   |
| ---- | ---------------------------------------------------------------------- |
| 修改 | `src/types/apis/getOntologyActionInfoType.ts`                          |
| 修改 | `src/utils/behaviorParameters/mapOntologyActionInfoToViewState.ts`     |
| 修改 | `src/views/SpaceBehaviorWorkspace/components/BehaviorDetailDrawer.vue` |
| 修改 | `tests/ontology-space-behavior.test.mjs`                               |

## 核心实现方式

1. `GetOntologyActionInfoFunctionParam` 增加可选 `fields`
2. 按 category 拆树，递归 fields，类型优先自身再 mapping 补齐
3. ViewState 增加 `inputParamTree` / `outputParamTree`；保留扁平 rows
4. 详情抽屉改用 `FunctionOperatorScriptParamTree`

## 新增依赖及必要性

无。

## 验证方式

- TDD 树结构断言
- 相关 `npm test`、`format:check`、`type-check` / `check:types-conventions`、`build:verify`（应用代码变更）
