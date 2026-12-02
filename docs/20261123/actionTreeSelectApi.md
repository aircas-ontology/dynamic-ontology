# 接口名称

- 反查询引用了给定行为的行为树（主题创建用：按已选行为带出依赖它的树）

## 编译位置

apis 与 types 文件名自行语义化命名

- apis：`src/apis/`
- types：`src/types/apis/`
- mocks：`src/mocks/`（如需）

## 接口描述

- 行为按 id 或 api 定位，两者合并；只返回节点里绑定了这些行为的行为树，并回传命中的行为 api。
- 供主题/子空间创建时，按已选行为带出依赖它的行为树供勾选。
- 在线文档相关模型：`RestResultListActionTreeReferencingVO`、`ActionTreeReferencingVO`。
- OpenAPI 路径为 `/action/trees/referencing`，服务前缀为 `/ontology`。项目请求路径使用加前缀后的完整路径。
- 请求参数通过 `query` 传递。

## 接口 domain

- `DOMAIN_CONFIG.ONTOLOGYMANAGE_URL`

## 接口 uri

- `/ontology/action/trees/referencing`

## 请求方式

- POST

## 输入参数

- 请求通过 `query` 传递参数。

| 参数名            | 位置  | 类型              | 必填 | 说明                                                  |
| ----------------- | ----- | ----------------- | ---- | ----------------------------------------------------- |
| `ontologySpaceId` | query | integer / int32   | 是   | 对象空间 id                                           |
| `actionIds`       | query | integer / int64[] | 否   | 行为 id（`ontology_action.id`）；可重复传参或逗号分隔 |
| `actionApis`      | query | string[]          | 否   | 行为 api；可重复传参或逗号分隔；与 `actionIds` 合并   |

请求示例：

```http
POST /ontology/action/trees/referencing?ontologySpaceId=120&actionIds=10,20&actionApis=guijiyuce,act.ap.demo
```

```http
POST /ontology/action/trees/referencing?ontologySpaceId=120&actionIds=10&actionIds=20&actionApis=guijiyuce&actionApis=act.ap.demo
```

## 输出参数

在线文档响应模型为 `RestResultListActionTreeReferencingVO`。该操作声明 HTTP `200`。`code`、`message`、`data` 及 `ActionTreeReferencingVO` 属性均未标记 required。下面取值仅说明字段结构。

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": [
    {
      "actionApi": "qqq",
      "displayName": "qqq",
      "id": 150,
      "referencedActionApis": ["guijiyuce"],
      "status": 2
    },
    {
      "actionApi": "tree_test",
      "displayName": "行为树模拟测试",
      "id": 118,
      "referencedActionApis": ["guijiyuce"],
      "status": 2
    }
  ]
}
```

顶层字段（`RestResultListActionTreeReferencingVO`）：

| 字段名    | 类型                      | 必填 | 说明                       |
| --------- | ------------------------- | ---- | -------------------------- |
| `code`    | integer / int32           | 否   | 响应码                     |
| `message` | string                    | 否   | 消息描述                   |
| `data`    | ActionTreeReferencingVO[] | 否   | 引用了指定行为的行为树列表 |

`data[]` 项（`ActionTreeReferencingVO`）：

| 字段名                 | 类型            | 必填 | 说明                                             |
| ---------------------- | --------------- | ---- | ------------------------------------------------ |
| `id`                   | integer / int64 | 否   | 行为树 id，对应 `ontology_action.id`             |
| `actionApi`            | string          | 否   | 行为树 api                                       |
| `displayName`          | string          | 否   | 行为树显示名称                                   |
| `description`          | string          | 否   | 行为树描述                                       |
| `status`               | integer / int32 | 否   | 状态：`2` 草稿（建主题时不可选）/ `1` 已发布     |
| `referencedActionApis` | string[]        | 否   | 这棵树的节点里绑定、且命中本次查询条件的行为 api |

## code

- 该操作在文档中声明的响应为 `200`。
- `code`、`message` 来自 `RestResult`，文档没有列出具体枚举值。

## message

- 文档只声明 `message` 为 string，没有给出固定文案。

## types 示例

文件：`src/types/apis/getOntologyActionTreesReferencingType.ts`（文件名可按语义调整）

```ts
/** 反查引用给定行为的行为树请求参数（扁平 query）。 */
export interface GetOntologyActionTreesReferencingParams {
  /** 对象空间 id，必填。 */
  ontologySpaceId: number;
  /** 行为 id；可重复传参或逗号分隔。 */
  actionIds?: number | number[] | string | string[];
  /** 行为 api；可重复传参或逗号分隔；与 actionIds 合并。 */
  actionApis?: string | string[];
}

/** 引用了指定行为的行为树条目（ActionTreeReferencingVO）。 */
export interface GetOntologyActionTreesReferencingItem {
  /** 行为树 id，对应 ontology_action.id。 */
  id?: number;
  /** 行为树 api。 */
  actionApi?: string | null;
  /** 行为树显示名称。 */
  displayName?: string | null;
  /** 行为树描述。 */
  description?: string | null;
  /** 状态：1 已发布，2 草稿（建主题时不可选）。 */
  status?: number | null;
  /** 节点绑定且命中本次查询条件的行为 api。 */
  referencedActionApis?: string[] | null;
}

/** 反查引用给定行为的行为树响应 data。 */
export type GetOntologyActionTreesReferencingData = GetOntologyActionTreesReferencingItem[];
```

并在 `src/types/index.ts` 中按字典序统一导出对应类型。

## apis 示例

文件：`src/apis/`（如 `ontologyActionApi.ts`）

```ts
import type { ApiResponse, GetOntologyActionTreesReferencingData, GetOntologyActionTreesReferencingParams } from "@/types";
import { request } from "@/utils/request";

/**
 * @description 反查询引用了给定行为的行为树（主题创建用：按已选行为带出依赖它的树）。
 *
 * 请求方式：POST `/ontology/action/trees/referencing`（参数走 query）。
 *
 * @param params 查询参数。
 * @param params.ontologySpaceId 对象空间 id，必填。
 * @param params.actionIds 行为 id，可选。
 * @param params.actionApis 行为 api，可选。
 * @returns 标准 API 响应，data 为命中的行为树列表。
 */
export function getOntologyActionTreesReferencingInterface(
  params: GetOntologyActionTreesReferencingParams,
): Promise<ApiResponse<GetOntologyActionTreesReferencingData>> {
  return request<GetOntologyActionTreesReferencingData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/action/trees/referencing",
    method: "post",
    params,
  });
}
```

并在 `src/apis/index.ts` 中导出。

## mocks 示例

在线 `RestResult` 未声明 `success`。项目统一响应类型包含该字段，Mock 按项目响应结构补上。`data` 取值仅用于说明结构。

```ts
import type { ApiResponse, GetOntologyActionTreesReferencingData } from "@/types";

export const getOntologyActionTreesReferencingMock: ApiResponse<GetOntologyActionTreesReferencingData> = {
  code: 200,
  message: "SUCCESS",
  success: true,
  data: [
    {
      id: 150,
      actionApi: "qqq",
      displayName: "qqq",
      referencedActionApis: ["guijiyuce"],
      status: 2,
    },
    {
      id: 118,
      actionApi: "tree_test",
      displayName: "行为树模拟测试",
      referencedActionApis: ["guijiyuce"],
      status: 2,
    },
  ],
};
```
