# Plan：详情抽屉入/出参去掉「来源」列

## 需求理解

应用行为详情抽屉中，输入参数与输出参数表格均不再展示「来源」列；保留参数、类型、绑定、描述。绑定列已能表达来源语义。

## 修改范围

- `BehaviorDetailDrawer.vue`：删除入参、出参两处 `label="来源"` 列
- `tests/ontology-space-behavior.test.mjs`：断言改为不包含 `label="来源"`

## 新增、修改和删除文件

| 操作 | 路径 |
| ---- | ---- |
| 修改 | `src/views/SpaceBehaviorWorkspace/components/BehaviorDetailDrawer.vue` |
| 修改 | `tests/ontology-space-behavior.test.mjs` |

不改数据映射与 `sourceType` 字段；不改表单编辑弹窗。

## 核心实现方式

从入参、出参 `el-table` 中各删除一行：

```vue
<el-table-column prop="sourceType" label="来源" ... />
```

## 新增依赖及必要性

无。

## 验证方式

- `npm run format:check --` 上述文件
- `node --test` 覆盖 `detail drawer renders mappingIns param tables`
