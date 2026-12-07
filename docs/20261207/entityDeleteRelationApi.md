# 删除实体关系

## 接口说明

按关系 ID 与两端实体主键删除单条边，边不存在时幂等返回。

- 请求方法：`DELETE`
- 请求路径：`/ontology/entity/delete_relation`
- 请求体模型：`EntityRelationDeleteParam`
- 响应模型：`RestResult`
- 来源：用户提供的接口文档截图。

## 请求参数

无请求参数。

## 请求体

### EntityRelationDeleteParam

| 字段名               | 类型    | 必填 | 说明           |
| -------------------- | ------- | ---- | -------------- |
| linkUniqIdentifier   | string  | 是   | 关系 ID        |
| entityPrimaryKeyFrom | unknown | 是   | 开始实体主键值 |
| entityPrimaryKeyTo   | unknown | 是   | 结束实体主键值 |

截图未提供两端实体主键的具体类型，保留 `unknown`，不将其限定为字符串。

### 请求示例

以下为按字段说明整理的示例，并非截图中的原始请求示例；主键示例值不代表接口限定类型。

```json
{
  "linkUniqIdentifier": "relation-001",
  "entityPrimaryKeyFrom": "entity-001",
  "entityPrimaryKeyTo": "entity-002"
}
```

## 响应结构

### RestResult

截图仅展示 HTTP 200 响应示例，未提供响应字段的 Schema、必填约束或业务状态码含义。

| 字段    | 截图示例值 | 说明                               |
| ------- | ---------- | ---------------------------------- |
| code    | `0`        | 示例中的业务状态码，成功判定待确认 |
| message | `""`       | 示例中的消息字段                   |
| data    | `{}`       | 示例中的数据字段，具体结构未提供   |

### 响应示例（HTTP 200）

```json
{
  "code": 0,
  "message": "",
  "data": {}
}
```

## 补充说明

- 删除目标由关系 ID、开始实体主键值和结束实体主键值共同确定。
- 边不存在时幂等返回；截图未单独提供该场景的响应示例。
- 请求 Content-Type、认证要求、错误响应及其他业务状态码未在截图中展示，需以后端完整契约为准。
