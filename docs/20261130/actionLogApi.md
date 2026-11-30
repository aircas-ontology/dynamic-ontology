# 接口名称

- 按行为分页查询执行日志

## 编译位置

apis 与 types 文件名自行语义化命名

- apis：`src/apis/`
- types：`src/types/apis/`
- mocks：`src/mocks/`（如需）

## 接口描述

- 合并该行为下人工执行记录（`MANUAL`，按行为 id 记）与调度/规则执行记录（`TASK`/`RULE`，按调度 id 记）。
- 结果按记录 id 倒序。
- 行为树的人工执行记录挂在树上；查询行为树时传树的 api。
- 在线文档相关模型：`RestResultPageActionExecuteLogVO`、`PageActionExecuteLogVO`、`ActionExecuteLogVO`、`OrderItem`。
- OpenAPI 路径为 `/action/log/list`，服务前缀为 `/ontology`。项目请求路径使用加前缀后的完整路径。
- 请求参数通过 `query` 传递。

## 接口 domain

- `DOMAIN_CONFIG.ONTOLOGYMANAGE_URL`

## 接口 uri

- `/ontology/action/log/list`

## 请求方式

- GET

## 输入参数

- 请求通过 `query` 传递参数。

| 参数名            | 位置  | 类型               | 必填 | 说明                                                                                 |
| ----------------- | ----- | ------------------ | ---- | ------------------------------------------------------------------------------------ |
| `ontologySpaceId` | query | integer / int32    | 是   | 对象空间 id                                                                          |
| `actionApi`       | query | string             | 是   | 行为 api                                                                             |
| `type`            | query | string             | 否   | 按来源筛选：`MANUAL`（人工）/ `TASK`（调度）/ `RULE`（规则）；不传返回全部。枚举见上 |
| `taskStatus`      | query | string             | 否   | 按执行状态筛选。枚举：`PENDING`、`FAILED`、`COMPLETED`                               |
| `beginTime`       | query | string / date-time | 否   | 触发时间起点，格式 `yyyy-MM-dd HH:mm:ss`                                             |
| `endTime`         | query | string / date-time | 否   | 触发时间终点，格式 `yyyy-MM-dd HH:mm:ss`                                             |
| `pageNum`         | query | integer / int32    | 否   | 页码，默认 `1`                                                                       |
| `pageSize`        | query | integer / int32    | 否   | 每页条数，默认 `10`                                                                  |

请求示例：

```http
GET /ontology/action/log/list?ontologySpaceId=120&actionApi=guijiyuce&type=TASK&taskStatus=COMPLETED&beginTime=2024-01-01%2000:00:00&endTime=2024-12-31%2023:59:59&pageNum=1&pageSize=10
```

## 输出参数

在线文档响应模型为 `RestResultPageActionExecuteLogVO`。该操作声明 HTTP `200`。`code`、`message`、`data` 及嵌套字段均未标记 required。下面取值仅说明字段结构。

```json
{
  "code": 0,
  "message": "",
  "data": {
    "records": [
      {
        "id": 0,
        "actionHandleType": "TASK",
        "actionHandleId": 0,
        "schedulingName": "",
        "taskStatus": "PENDING",
        "msg": "",
        "executeResult": "",
        "requestParam": "",
        "triggerTime": "2024-01-01T00:00:00Z",
        "executeStartTime": "2024-01-01T00:00:00Z",
        "completeTime": "2024-01-01T00:00:00Z",
        "executorIp": "",
        "executorHost": ""
      }
    ],
    "total": 0,
    "size": 0,
    "current": 0,
    "pages": 0
  }
}
```

顶层字段（`RestResultPageActionExecuteLogVO`）：

| 字段名    | 类型                   | 必填 | 说明     |
| --------- | ---------------------- | ---- | -------- |
| `code`    | integer / int32        | 否   | 响应码   |
| `message` | string                 | 否   | 消息描述 |
| `data`    | PageActionExecuteLogVO | 否   | 分页数据 |

`data`（`PageActionExecuteLogVO`）：

| 字段名    | 类型                 | 必填 | 说明                 |
| --------- | -------------------- | ---- | -------------------- |
| `records` | ActionExecuteLogVO[] | 否   | 执行日志列表         |
| `total`   | integer / int64      | 否   | 总条数               |
| `size`    | integer / int64      | 否   | 每页条数             |
| `current` | integer / int64      | 否   | 当前页               |
| `pages`   | integer / int64      | 否   | 总页数（**已废弃**） |

`data.records[]`（`ActionExecuteLogVO`，按行为查询执行日志 VO）：

| 字段名             | 类型               | 必填 | 说明                                                             |
| ------------------ | ------------------ | ---- | ---------------------------------------------------------------- |
| `id`               | integer / int64    | 否   | 日志 id                                                          |
| `actionHandleType` | string             | 否   | 执行来源。枚举：`TASK`（调度）/ `RULE`（规则）/ `MANUAL`（人工） |
| `actionHandleId`   | integer / int64    | 否   | 记录归属 id：人工=行为 id；`TASK`/`RULE`=调度 id                 |
| `schedulingName`   | string             | 否   | 调度名称；人工执行为空                                           |
| `taskStatus`       | string             | 否   | 执行状态。枚举：`PENDING`、`FAILED`、`COMPLETED`                 |
| `msg`              | string             | 否   | 日志消息                                                         |
| `executeResult`    | string             | 否   | 执行结果                                                         |
| `requestParam`     | string             | 否   | 请求参数                                                         |
| `triggerTime`      | string / date-time | 否   | 触发时间                                                         |
| `executeStartTime` | string / date-time | 否   | 开始执行时间                                                     |
| `completeTime`     | string / date-time | 否   | 完成时间                                                         |
| `executorIp`       | string             | 否   | 执行机 IP                                                        |
| `executorHost`     | string             | 否   | 执行机主机名                                                     |

## code

- 该操作在文档中声明的响应为 `200`。
- `code`、`message` 来自 `RestResult`，文档没有列出具体枚举值；样例中 `code` 为 `0`。

## message

- 文档只声明 `message` 为 string，没有给出固定文案。

## types 示例

文件：`src/types/apis/getOntologyActionLogListType.ts`（文件名可按语义调整）

```ts
/** 执行来源。 */
export type OntologyActionLogHandleType = "TASK" | "RULE" | "MANUAL";

/** 执行状态。 */
export type OntologyActionLogTaskStatus = "PENDING" | "FAILED" | "COMPLETED";

/** 按行为分页查询执行日志请求参数（扁平 query）。 */
export interface GetOntologyActionLogListParams {
  /** 对象空间 id，必填。 */
  ontologySpaceId: number;
  /** 行为 api，必填。 */
  actionApi: string;
  /** 按来源筛选；不传返回全部。 */
  type?: OntologyActionLogHandleType | string;
  /** 按执行状态筛选。 */
  taskStatus?: OntologyActionLogTaskStatus | string;
  /** 触发时间起点，格式 yyyy-MM-dd HH:mm:ss。 */
  beginTime?: string;
  /** 触发时间终点，格式 yyyy-MM-dd HH:mm:ss。 */
  endTime?: string;
  /** 页码，默认 1。 */
  pageNum?: number;
  /** 每页条数，默认 10。 */
  pageSize?: number;
}

/** 执行日志条目（ActionExecuteLogVO）。 */
export interface GetOntologyActionLogListItem {
  /** 日志 id。 */
  id?: number;
  /** 执行来源。 */
  actionHandleType?: OntologyActionLogHandleType | string | null;
  /** 记录归属 id。 */
  actionHandleId?: number | null;
  /** 调度名称；人工执行为空。 */
  schedulingName?: string | null;
  /** 执行状态。 */
  taskStatus?: OntologyActionLogTaskStatus | string | null;
  /** 日志消息。 */
  msg?: string | null;
  /** 执行结果。 */
  executeResult?: string | null;
  /** 请求参数。 */
  requestParam?: string | null;
  /** 触发时间。 */
  triggerTime?: string | null;
  /** 开始执行时间。 */
  executeStartTime?: string | null;
  /** 完成时间。 */
  completeTime?: string | null;
  /** 执行机 IP。 */
  executorIp?: string | null;
  /** 执行机主机名。 */
  executorHost?: string | null;
}

/** 按行为分页查询执行日志响应 data（PageActionExecuteLogVO）。 */
export interface GetOntologyActionLogListData {
  /** 执行日志列表。 */
  records?: GetOntologyActionLogListItem[] | null;
  /** 总条数。 */
  total?: number | null;
  /** 每页条数。 */
  size?: number | null;
  /** 当前页。 */
  current?: number | null;
  /** 总页数（已废弃）。 */
  pages?: number | null;
}
```

并在 `src/types/index.ts` 中按字典序统一导出对应类型。

## apis 示例

文件：`src/apis/`（如 `ontologyActionApi.ts`）

```ts
import type { ApiResponse, GetOntologyActionLogListData, GetOntologyActionLogListParams } from "@/types";
import { request } from "@/utils/request";

/**
 * @description 按行为分页查询执行日志。
 *
 * 请求方式：GET `/ontology/action/log/list`
 *
 * @param params 查询参数。
 * @param params.ontologySpaceId 对象空间 id，必填。
 * @param params.actionApi 行为 api，必填。
 * @param params.type 执行来源，可选。
 * @param params.taskStatus 执行状态，可选。
 * @param params.beginTime 触发时间起点，可选。
 * @param params.endTime 触发时间终点，可选。
 * @param params.pageNum 页码，可选，默认 1。
 * @param params.pageSize 每页条数，可选，默认 10。
 * @returns 标准 API 响应，data 为分页执行日志。
 */
export function getOntologyActionLogListInterface(params: GetOntologyActionLogListParams): Promise<ApiResponse<GetOntologyActionLogListData>> {
  return request<GetOntologyActionLogListData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/log/list",
    method: "get",
    params,
  });
}
```

并在 `src/apis/index.ts` 中导出。

## mocks 示例

在线 `RestResult` 未声明 `success`。项目统一响应类型包含该字段，Mock 按项目响应结构补上。`data` 取值仅用于说明结构。

```ts
import type { ApiResponse, GetOntologyActionLogListData } from "@/types";

export const getOntologyActionLogListMock: ApiResponse<GetOntologyActionLogListData> = {
  code: 0,
  message: "",
  success: true,
  data: {
    records: [
      {
        id: 0,
        actionHandleType: "TASK",
        actionHandleId: 0,
        schedulingName: "",
        taskStatus: "PENDING",
        msg: "",
        executeResult: "",
        requestParam: "",
        triggerTime: "2024-01-01T00:00:00Z",
        executeStartTime: "2024-01-01T00:00:00Z",
        completeTime: "2024-01-01T00:00:00Z",
        executorIp: "",
        executorHost: "",
      },
    ],
    total: 0,
    size: 0,
    current: 0,
    pages: 0,
  },
};
```
