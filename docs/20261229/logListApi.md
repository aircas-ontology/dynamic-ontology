# 接口名称

- 分页查询操作日志

## 编译位置

apis 与 types 文件名自行语义化命名

- apis：`src/apis/`
- types：`src/types/apis/`
- mocks：`src/mocks/`（如需）

## 接口描述

- 分页查询操作日志。
- 对应后端接口文档：`GET /admin/ontology-logs`。
- 相关模型：`RestResultIPageOntologyLog`、`IPageOntologyLog`、`OntologyLog`。
- 来源：用户提供的接口文档截图，整理日期 2026-12-29；响应样例由用户于 2026-12-30 补充。
- 请求参数通过 `query` 传递。
- OpenAPI 路径为 `/admin/ontology-logs`，服务前缀为 `/ontology`。项目请求路径使用加前缀后的完整路径。

## 接口 domain

- `DOMAIN_CONFIG.ONTOLOGYMANAGE_URL`

## 接口 uri

- `/ontology/admin/ontology-logs`

## 请求方式

- GET

## 输入参数

- 传参方式：以 **query string parameters** 传递（非 request body）。

| 参数名          | 位置      | 类型 | 必填                                                 | 说明 |
| --------------- | --------- | ---- | ---------------------------------------------------- | ---- |
| `sourceType`    | string    | 否   | 日志来源类型：`WEB`、`MCP`、`OPENAPI`                |
| `resourceType`  | string    | 否   | 资源类型，例如 `SPACE`、`OBJECT`、`ACTION`           |
| `operationName` | string    | 否   | 操作名称，支持模糊匹配                               |
| `userId`        | integer   | 否   | 操作用户 ID                                          |
| `username`      | string    | 否   | 操作用户名，支持模糊匹配                             |
| `spaceId`       | integer   | 否   | 对象空间 ID                                          |
| `status`        | string    | 否   | 操作状态：`SUCCESS` 成功、`FAIL` 失败、`DENIED` 拒绝 |
| `startTime`     | date-time | 否   | 开始时间，包含该时间，格式为 `yyyy-MM-dd HH:mm:ss`   |
| `endTime`       | date-time | 否   | 结束时间，不包含该时间，格式为 `yyyy-MM-dd HH:mm:ss` |
| `pageNum`       | integer   | 否   | 页码，从 1 开始，默认值为 `1`                        |
| `pageSize`      | integer   | 否   | 每页条数，默认值为 `20`，最大值为 `100`              |

请求示例：

```http
GET /ontology/admin/ontology-logs
```

## 输出参数

响应模型：`RestResultIPageOntologyLog`。用户提供的成功响应中 `code` 为 `200`，`message` 为 `SUCCESS`。

### 响应结构

| 字段名         | 类型               | 必填 | 说明       |
| -------------- | ------------------ | ---- | ---------- |
| `code`         | integer / int32    | 否   | 业务状态码 |
| `message`      | string             | 否   | 返回提示   |
| `data`         | `IPageOntologyLog` | 否   | 分页数据   |
| `data.records` | `OntologyLog[]`    | 否   | 日志记录   |
| `data.total`   | integer            | 否   | 总条数     |
| `data.size`    | integer            | 否   | 每页条数   |
| `data.current` | integer            | 否   | 当前页     |
| `data.pages`   | integer            | 否   | 总页数     |

### `OntologyLog`（`data.records` 元素）

| 字段名          | 类型               | 必填 | 说明                                             |
| --------------- | ------------------ | ---- | ------------------------------------------------ |
| `id`            | string             | 否   | 日志 id                                          |
| `sourceType`    | string             | 否   | 来源类型                                         |
| `resourceType`  | string             | 否   | 资源类型                                         |
| `operationName` | string             | 否   | 操作名称                                         |
| `userId`        | integer / int32    | 否   | 用户 id                                          |
| `username`      | string             | 否   | 用户名                                           |
| `operatorRole`  | string             | 否   | 操作角色                                         |
| `spaceId`       | integer / int32    | 否   | 空间 id                                          |
| `spaceName`     | string             | 否   | 空间名称                                         |
| `requestId`     | string             | 否   | 请求 id                                          |
| `requestUri`    | string             | 否   | 请求路径                                         |
| `requestParams` | string             | 否   | 请求参数                                         |
| `status`        | string             | 否   | 状态                                             |
| `message`       | string             | 否   | 结果说明；样例中失败记录有该字段，成功记录可省略 |
| `durationMs`    | integer            | 否   | 耗时毫秒                                         |
| `clientIp`      | string             | 否   | 客户端 IP                                        |
| `createTime`    | string / date-time | 否   | 创建时间                                         |

### 响应示例

```json
{
  "code": 200,
  "data": {
    "current": 1,
    "pages": 1,
    "records": [
      {
        "id": "1d0eab12d391490dbcc286b380f64d75",
        "sourceType": "WEB",
        "resourceType": "OBJECT",
        "operationName": "OntologyMetaController#updateMeta",
        "userId": 1,
        "username": "admin",
        "operatorRole": "PLATFORM_ADMIN",
        "spaceId": 26,
        "spaceName": "测试空间",
        "requestId": "bd9405b1",
        "requestUri": "/ontology/meta",
        "requestParams": "{\"updateParam\":{\"ontologyIdentifier\":\"6c1ad5e4192a455bbf8090e2c4cdd84f\",\"icon\":\"\",\"apiName\":null,\"displayName\":\"abc\",\"description\":\"\",\"groupIds\":[null],\"categoryId\":107}}",
        "status": "FAIL",
        "message": "存在不属于对象空间的分组ID",
        "durationMs": 49,
        "clientIp": "172.24.0.1",
        "createTime": "2026-12-30T02:54:39.304Z"
      }
    ],
    "size": 20,
    "total": 2
  },
  "message": "SUCCESS"
}
```

## 待确认事项

- 各查询参数业务含义截图未提供，上表「说明」保持缺失。
- 失败响应样例未提供。
