# 应用行为测试 CARTESIAN 模式

## 需求理解

依据 `docs/20261127/api.md` 与用户确认（关系 1A、非 List 2B）：

- 启用 `CARTESIAN`；OBJECT 本轮仍禁用。
- 表单：不显示「行为入参」旁整套「添加一组」；每个顶层入参轴（List 与非 List PROPERTY）可各自「添加一组」候选；关系 From、To 各自多候选（独立两轴）。
- 请求：`inputMode: "CARTESIAN"`；`inputParams` 为外层候选 × 内层元素的二维数组；`outputParams` / `params` 共用；`entityPrimaryKeys.from/to` 为各自候选主键列表（服务端笛卡尔展开）。

## 修改范围

- `buildApplicationTestRequestParams.ts`、类型、`useBehaviorParameters.ts`
- `BehaviorApplicationParamTree.vue`、`BehaviorParameterConfig.vue`
- snapshot/restore（若触及）
- `tests/*.test.mjs`

## 新增、修改和删除文件

| 动作 | 路径 |
|------|------|
| 修改 | 上表所列源码与测试 |
| 无新增依赖 | — |

## 核心实现方式

1. 组装：新增 `cartesianAxes`（每轴多候选 selections）+ `linkEntitySelection` 多 From/To；`inputMode=CARTESIAN` 时输出二维 `inputParams`。
2. 状态：按顶层 `paramName` 维护候选列表；From/To 多选行键。
3. UI：CARTESIAN 下去蓝框整套添加；树/轴上恢复「添加一组」；关系用多选 From/To。

## 新增依赖及必要性

无。

## 验证方式

- TDD：CARTESIAN 组装对照 api.md 形状。
- UI 源码断言：CARTESIAN 可选、无整套添加、有按轴添加、OBJECT 仍禁用。
- format / 相关 test / type-check / build:verify。
