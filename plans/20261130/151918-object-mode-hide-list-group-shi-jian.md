# Plan：对象模式去掉 LIST「第 1 组」头

## 需求理解

行为测试入参模式为「对象」时，LIST 只会有一组，去掉内层「第 1 组」头，字段直接挂在参数名下。

## 修改范围

- `BehaviorParameterConfig.vue`：OBJECT 树传入 `:flatten-list-groups="true"`
- `tests/ontology-space-behavior.test.mjs`：OBJECT 用例断言该 prop

## 新增、修改和删除文件

| 操作 | 路径 |
| ---- | ---- |
| 修改 | `src/components/BehaviorParameterConfig/BehaviorParameterConfig.vue` |
| 修改 | `tests/ontology-space-behavior.test.mjs` |

复用已有 `flattenListGroups`，不改树组件逻辑。

## 核心实现方式

OBJECT 分支：

```vue
<BehaviorApplicationParamTree ... :flatten-list-groups="true">
```

## 新增依赖及必要性

无。

## 验证方式

- `format:check` 上述文件
- OBJECT mode 相关测试
