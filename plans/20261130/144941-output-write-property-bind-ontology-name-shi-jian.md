# Plan：输出参数写回绑定展示 ontologyName + propertyDisplayName

## 需求理解

应用行为详情抽屉中，输出参数「绑定」列在 `WRITE_PROPERTY` 时，除保留「写回属性」前缀外，展示文案改为 `ontologyName + propertyDisplayName`（与入参 PROPERTY 绑定摘要规则一致）。

示例：`写回属性 导弹 导弹名称`。

## 修改范围

- `src/utils/behaviorParameters/mapOntologyActionInfoToViewState.ts`：`buildBindSummary` 出参写回分支
- `tests/ontology-space-behavior.test.mjs`：断言与 fixture 补充 `ontologyName`

## 新增、修改和删除文件

| 操作 | 路径 |
| ---- | ---- |
| 修改 | `src/utils/behaviorParameters/mapOntologyActionInfoToViewState.ts` |
| 修改 | `tests/ontology-space-behavior.test.mjs` |

不新增依赖；不触碰 `html/`、`public/`。

## 核心实现方式

在 `buildBindSummary` 的 OUTPUT + WRITE_PROPERTY（或存在 propertyId）分支中：

```ts
const name = [ontologyName, propertyDisplayName].filter(Boolean).join(" ") || propertyId;
return name ? `写回属性 ${name}` : "写回属性";
```

无 `ontologyName` 时回退为仅 `propertyDisplayName` / `propertyId`，保持兼容。

## 新增依赖及必要性

无。

## 验证方式

- `npm run format:check --` 上述两个文件
- `node --test` 覆盖 `maps action info detail into view drawer` 的用例
- 有行为变更时执行相关 `npm test` / `test:coverage` 按项目脚本
