# 应用行为测试 OBJECT 模式与 listReadRules

## 需求理解

依据 `docs/20261127/shijian.md` 与用户确认：

- 启用 **OBJECT**；不添加组；不选实例/子表行；请求不传 `inputParams` / `outputParams` / `entityPrimaryKeys` 等实例绑定字段；保留 EXTERNAL `params`。
- `listReadRules` 采用对象形态：键为完整参数路径（如 `tracks.time`），值为 `{ rowCount, orderByProperty, sort }`。
- 三种模式均可传：非 main 且未选手表数据行时展示并传递；已选手表行则不展示、不传。
- `sort` 仅保留 `ASC`。

## 修改范围

- 类型、`buildApplicationTestRequestParams`、`useBehaviorParameters`、BehaviorParameterConfig / InputLeaf、snapshot/clone/restore、相关测试。

## 新增、修改和删除文件

见已确认 Plan；无新依赖。

## 核心实现方式

1. 类型增加 `listReadRules` 对象形态。
2. OBJECT 组装只输出 `inputMode`、`params`、条件 `listReadRules`。
3. UI：放开 OBJECT；按「未选手表行」条件展示规则表单。

## 新增依赖及必要性

无。

## 验证方式

TDD、format、相关 test、type-check、build:verify。
