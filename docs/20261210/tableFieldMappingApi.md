# 接口名称

- 查询对象主表在数据湖中的主子表字段映射

## 编译位置

mocks 与 types 文件名自行语义化命名

- apis：`src/apis/`
- mocks：`src/mocks/`
- types：`src/types/apis/`

## 接口描述

- 查询对象主表在数据湖中的主子表字段映射。
- 对应后端接口文档：`GET /meta/table_field_mapping`。
- 相关模型：`RestResultListTableFieldMapping`、`TableFieldMapping`。
- 来源：用户提供的接口文档截图。

## 接口 domain

- `DOMAIN_CONFIG.ONTOLOGYMANAGE_URL`

## 接口 uri

- `/ontology/meta/table_field_mapping`

## 请求方式

- GET

## 输入参数

- 传参方式：【必须】以 **query string parameters** 传递（非 request body）。

| 参数名                     | 位置  | 类型   | 必填 | 说明                     |
| -------------------------- | ----- | ------ | ---- | ------------------------ |
| `ontologyUniqueIdentifier` | query | string | 是   | 对象 unique identifier。 |

- 示例：

```http
GET /meta/table_field_mapping?ontologyUniqueIdentifier=da7d3a831b2647c2a81f789e82337852
```

## 输出参数

响应模型：`RestResultListTableFieldMapping`。HTTP `200 OK`。Content-Type：`*/*`。

### 响应结构（Schema）

| 字段名    | 类型                  | 必填 | 说明                         |
| --------- | --------------------- | ---- | ---------------------------- |
| `code`    | integer / int32       | 否   | 业务响应码；截图未给字段说明 |
| `message` | string                | 否   | 消息描述；截图未给字段说明   |
| `data`    | `TableFieldMapping[]` | 否   | 主子表字段映射列表           |

### `TableFieldMapping`（`data` 数组元素）

| 字段名             | 类型               | 必填 | 说明                          |
| ------------------ | ------------------ | ---- | ----------------------------- |
| `id`               | integer / int64    | 否   | 映射记录 id；截图未给字段说明 |
| `sourceTableName`  | string             | 否   | 源表名；截图未给字段说明      |
| `sourceColumnName` | string             | 否   | 源列名；截图未给字段说明      |
| `targetTableName`  | string             | 否   | 目标表名；截图未给字段说明    |
| `targetColumnName` | string             | 否   | 目标列名；截图未给字段说明    |
| `createTime`       | string / date-time | 否   | 创建时间；截图未给字段说明    |

截图中 `data.items` 表示数组元素 Schema，不是额外响应字段。

### 响应示例

以下为根据 Schema 整理的示例，并非截图中的原始响应示例；字段值仅作演示。

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": [
    {
      "id": 1,
      "sourceTableName": "person_main",
      "sourceColumnName": "person_id",
      "targetTableName": "orders",
      "targetColumnName": "person_id",
      "createTime": "2026-12-10T03:00:00.000Z"
    }
  ]
}
```

## 待确认事项

- 请求路径已确认为 `/ontology/meta/table_field_mapping`（含 `/ontology` 前缀）。
- 查询参数已确认为 `ontologyUniqueIdentifier`。
- `data` 为 `null`、空数组时的业务语义，截图未说明。
- 各字段业务含义截图未提供说明，上表「说明」仅作占位归纳。
