---
name: link endpoint at-least-one
overview: 三种入参模式下关系 From/To 统一改为至少选一端；对象模式补上手动选择 UI，并允许请求只带一侧主键。
todos:
  - id: request-builder
    content: buildApplicationTestRequestParams 单侧主键 + OBJECT 写出 entityPrimaryKeys
    status: in_progress
  - id: composable-validate
    content: buildParameterRequest 三种模式至少一端；OBJECT 带 link 选择
    status: pending
  - id: object-mode-ui
    content: OBJECT 模式展示 From/To 多选，去掉自动遍历文案
    status: pending
  - id: tests-verify
    content: 更新测试并完成格式/构建验证
    status: pending
isProject: false
---

# 应用行为测试关系两端改为至少选一端

## 需求理解

应用行为测试（分组 / 对象 / 笛卡尔）在配置了 `linkMapping` 时：

- 可选 **仅 From**、**仅 To**，或 **两端都选**
- **两端都不选** 拦截提交
- **对象** 模式取消「自动遍历、无需手动选择」，改为与笛卡尔类似的 From/To 多选

## 修改范围

### 1. 请求组装：允许单侧主键

[`src/utils/behaviorParameters/buildApplicationTestRequestParams.ts`](src/utils/behaviorParameters/buildApplicationTestRequestParams.ts)

- `buildLinkEntityPrimaryKeys`：由「from、to 皆非空」改为「至少一侧非空」；两侧皆空报错（文案如：`请至少选择关系 From 或 To 一端实例`）；有值的一侧原样输出，空侧输出 `[]`。
- `OBJECT` 分支：不再一律忽略 `linkEntitySelection`；有 link 时写入 `entityPrimaryKeys`（与 CARTESIAN 相同走 `buildLinkEntityPrimaryKeys`）。
- `GROUP` 分支：当任一组有关系主键时，**每组至少一端**；组装时只收集有值的主键（空侧不参与该组），得到 `{ from: [...], to: [...] }`（允许一侧为空数组）。

### 2. 表单校验与 OBJECT 带上关系选择

[`src/composables/behavior/useBehaviorParameters.ts`](src/composables/behavior/useBehaviorParameters.ts) 的 `buildParameterRequest`

- **GROUP**：`(from == null || to == null)` → `(from == null && to == null)`，错误改为「至少选择 … From 或 To 一端」。
- **CARTESIAN**：`from.length > 0 && to.length > 0` → `||`；有至少一端即组装 `linkEntitySelection`。
- **OBJECT**（有 `linkMapping`）：
  - 纳入关系上下文 / From·To 列表加载校验（去掉「OBJECT 跳过」）。
  - 复用 `selectedFromEntityRows` / `selectedToEntityRows`；至少一端才通过；传入 `linkEntitySelection`。
- 无 `linkMapping` 时行为不变。

### 3. 对象模式 UI

[`src/components/BehaviorParameterConfig/BehaviorParameterConfig.vue`](src/components/BehaviorParameterConfig/BehaviorParameterConfig.vue)

- 去掉「对象模式将自动遍历关系两端全部实例，无需手动选择。」
- 在 OBJECT 区块复用 CARTESIAN 的关系 From/To 多选（远程搜索、分页、clearable），绑定同一套 selection API。

### 4. 测试（TDD）

[`tests/ontology-space-behavior.test.mjs`](tests/ontology-space-behavior.test.mjs)

- `buildApplicationTestRequestParams`：单侧 from / 单侧 to 成功；两侧皆空失败；OBJECT + `linkEntitySelection` 可写出 `entityPrimaryKeys`。
- GROUP：仅一端主键的组可成功。
- 源码断言：OBJECT 不再「自动遍历…无需手动选择」；出现 From/To 选择；composable 校验为至少一端。

## 新增依赖

无。

## 验证方式

1. 相关 `npm test` 用例通过。
2. `npm run format:check -- <本次文件列表>`。
3. `npm run type-check`、`npm run build:verify`（既有失败单独记录）。
4. 人工：三种模式分别验证仅 From、仅 To、两端、两端空。
