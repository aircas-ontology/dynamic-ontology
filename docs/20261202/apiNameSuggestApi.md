# 接口名称

- 根据中文名称建议英文 apiName（领域术语表 + 离线词典，仅供编辑参考）

## 编译位置

apis 与 types 文件名自行语义化命名

- apis：`src/apis/`
- types：`src/types/apis/`
- mocks：`src/mocks/`（如需）

## 接口描述

- 根据中文显示名称分词、查领域术语表与离线词典，建议英文 `apiName`，仅供前端编辑参考，不代替用户最终填写。
- `kind` 决定查重作用域；`spaceId` / `ontologyId` 在部分 `kind` 下条件必传。
- 在线文档相关模型：`ApiNameSuggestParam`、`RestResultApiNameSuggestVO`、`ApiNameSuggestVO`、`SegmentVO`。
- OpenAPI 路径为 `/api_name/suggest`，服务前缀为 `/ontology`。项目请求路径使用加前缀后的完整路径。
- 请求体为 JSON（`application/json`）；无额外 query / header 业务参数。

## 接口 domain

- `DOMAIN_CONFIG.ONTOLOGYMANAGE_URL`

## 接口 uri

- `/ontology/api_name/suggest`

## 请求方式

- POST

## 输入参数

- 无 query / path / header 业务参数；请求体 Schema 为 `ApiNameSuggestParam`。

| 参数名        | 位置 | 类型            | 必填 | 说明                                                                                                    |
| ------------- | ---- | --------------- | ---- | ------------------------------------------------------------------------------------------------------- |
| `displayName` | body | string          | 是   | 中文名称；先填中文再据此生成英文 apiName                                                                |
| `kind`        | body | string          | 是   | apiName 所属类型，决定查重作用域。枚举：`SPACE`、`META`、`PROPERTY`、`LINK_GROUP`、`FUNCTION`、`ACTION` |
| `spaceId`     | body | integer / int32 | 否   | 对象空间 ID；`kind` 为 `META` / `LINK_GROUP` / `FUNCTION` / `ACTION` 时必传                             |
| `ontologyId`  | body | string          | 否   | 对象 `uniqueIdentifier`；`kind` 为 `PROPERTY` 时必传                                                    |

请求示例：

```http
POST /ontology/api_name/suggest
Content-Type: application/json
```

```json
{
  "displayName": "最大飞行高度",
  "kind": "PROPERTY",
  "spaceId": 120,
  "ontologyId": "ea512d439cd34c6ebbcde6b692261ab5"
}
```

## 输出参数

在线文档响应模型为 `RestResultApiNameSuggestVO`。该操作声明 HTTP `200`。`code`、`message`、`data` 及嵌套字段均未标记 required。下面取值仅说明字段结构。

```json
{
  "code": 200,
  "data": {
    "apiName": "maxFlightAltitude",
    "truncated": false,
    "segments": [
      {
        "zh": "最大",
        "en": "max",
        "source": "TERM"
      },
      {
        "zh": "飞行高度",
        "en": "flight altitude",
        "source": "TERM"
      }
    ]
  },
  "message": "SUCCESS"
}
```

顶层字段（`RestResultApiNameSuggestVO`）：

| 字段名    | 类型             | 必填 | 说明                 |
| --------- | ---------------- | ---- | -------------------- |
| `code`    | integer / int32  | 否   | 响应码               |
| `message` | string           | 否   | 消息描述             |
| `data`    | ApiNameSuggestVO | 否   | apiName 自动生成结果 |

`data`（`ApiNameSuggestVO`）：

| 字段名      | 类型        | 必填 | 说明                                                           |
| ----------- | ----------- | ---- | -------------------------------------------------------------- |
| `apiName`   | string      | 否   | 建议的英文 apiName；没有可翻译内容时为空字符串，由用户手动填写 |
| `truncated` | boolean     | 否   | 是否因超过 63 个字符被截断                                     |
| `segments`  | SegmentVO[] | 否   | 分词与取词明细，便于用户判断译法                               |

`data.segments[]`（`SegmentVO`）：

| 字段名   | 类型   | 必填 | 说明                                                                                    |
| -------- | ------ | ---- | --------------------------------------------------------------------------------------- |
| `zh`     | string | 否   | 中文片段                                                                                |
| `en`     | string | 否   | 英文译词；`source` 为 `UNKNOWN` 时为空                                                  |
| `source` | string | 否   | 取值来源：`TERM`=领域术语表，`DICT`=离线词典，`LITERAL`=原文英文/数字，`UNKNOWN`=未识别 |

## 前端注意事项

- 结果仅供编辑参考：用户可改写 `apiName`，不要把接口返回值当成不可改的最终编号。
- `apiName` 为空字符串时表示无可翻译内容，需引导用户手动填写。
- `truncated === true` 时应提示名称已按 63 字符截断，建议用户缩短或改写。
- 按 `kind` 条件校验请求体：`META` / `LINK_GROUP` / `FUNCTION` / `ACTION` 必传 `spaceId`；`PROPERTY` 必传 `ontologyId`。
- `segments` 可用于展示分词来源（术语表 / 词典 / 原文 / 未识别），辅助用户判断译法是否合适。
