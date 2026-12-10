# 更新实体关系

## 接口说明

- 请求方法：`PUT`
- 请求路径：`/entity/update_relation`
- 请求体模型：`EntityRelationUpdateParam`
- 关联模型：`VisibilityWindow`
- 响应模型：`RestResult`
- 来源：用户提供的接口文档截图。

## 请求参数

无请求参数。

## 请求体

### EntityRelationUpdateParam

| 字段名               | 类型               | 必填 | 说明                                            |
| -------------------- | ------------------ | ---- | ----------------------------------------------- |
| linkUniqIdentifier   | string             | 是   | 关系 ID                                         |
| entityPrimaryKeyFrom | unknown            | 是   | 开始实体主键值                                  |
| entityPrimaryKeyTo   | unknown            | 是   | 结束实体主键值                                  |
| visibilityWindows    | VisibilityWindow[] | 否   | 可见窗口列表                                    |
| status               | string             | 是   | 关系状态，可选值：`ENABLE`、`DISABLE`、`DELETE` |

两端实体主键的具体类型未在截图中限定，保留 `unknown`，不强制转为字符串。

### VisibilityWindow

| 字段名    | 类型   | 必填 | 说明                               |
| --------- | ------ | ---- | ---------------------------------- |
| startTime | number | 否   | 可见窗口开始时间（毫秒绝对时间戳） |
| endTime   | number | 否   | 可见窗口结束时间（毫秒绝对时间戳） |

截图中的 `items` 表示 `visibilityWindows` 数组元素的 Schema，不是额外请求字段。

### 请求示例

以下为根据字段说明整理的示例，并非截图中的原始请求示例；主键值和时间戳仅作演示。

```json
{
  "linkUniqIdentifier": "relation-001",
  "entityPrimaryKeyFrom": "entity-001",
  "entityPrimaryKeyTo": "entity-002",
  "visibilityWindows": [
    {
      "startTime": 1765152000000,
      "endTime": 1765155600000
    }
  ],
  "status": "ENABLE"
}
```

## 响应

响应模型为 `RestResult`。本次截图未展示响应字段、响应示例或业务成功码，不据此补造返回内容。

## 待确认事项

- `visibilityWindows` 不传、传 `null` 或传空数组时的更新语义未在截图中说明。
- 时间范围校验、时区处理以及状态变更约束未在截图中说明。
- 请求 Content-Type、认证要求、完整路径前缀和错误响应未在截图中展示。
