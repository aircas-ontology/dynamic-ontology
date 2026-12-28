# 应用行为测试子表读取规则支持全选

## 需求理解

应用行为测试「子表读取规则」的「读取行数」增加选项「全选」。选全选时，对应参数路径只传 `rowCount: -1`，例如：

```json
{
  "listReadRules": {
    "tracks.time": {
      "rowCount": -1
    }
  }
}
```

不要求、也不传递 `orderByProperty` / `sort`。自定义正整数行数的现有行为和传参保持不变。

## 修改范围

- 应用行为测试入参叶子（含 OBJECT / GROUP / CARTESIAN 共用的子表读取规则表单）
- `listReadRules` 组装与类型
- 对应测试

不改 Mock 服务、登录、其他行为类型，不新增依赖。

## 新增、修改和删除文件

- 修改：`src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue`
- 修改：`src/composables/behavior/useBehaviorParameters.ts`
- 修改：`src/utils/behaviorParameters/buildApplicationTestRequestParams.ts`
- 修改：`src/types/apis/testOntologyActionType.ts`
- 修改：`src/types/behavior/behaviorParameterType.ts`
- 修改：`tests/ontology-space-behavior.test.mjs`
- 删除：无

## 核心实现方式

- 「读取行数」改为可筛选、可创建的 `el-select`：固定选项「全选」值为 `-1`，仍可输入正整数。
- 抽出同一套规范化：`rowCount === -1` → `{ rowCount: -1 }`；`rowCount > 0` 且有排序属性/方向 → 现有对象；其余不传该规则。
- 全选时排序下拉可继续展示，但不参与校验和请求；若草稿里已有排序字段，提交时剥离。
- 草稿仍用字符串 `rowCount`；快照恢复已存 `-1` 时显示为「全选」。

## 新增依赖及必要性

无。

## 验证方式

TDD：先补测试并确认失败，再实现。然后跑任务相关测试、`npm test`、`npm run test:coverage`、`type-check`、`check:types-conventions`、`build:verify`、任务文件 format，并在浏览器走一遍「按子表读取规则 → 读取行数全选 → 执行」看请求体。
