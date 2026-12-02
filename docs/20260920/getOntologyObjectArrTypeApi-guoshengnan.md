# 接口名称

- 对象属性分类树查询

## 编译位置

- apis：`src/apis/ontologyObjectArrManageApi.ts`
- mocks：`src/mocks/getOntologyObjectArrTypeTreeMock/`
- types：`src/types/apis/getOntologyObjectArrTypeTreeType.ts`

## 接口描述

- 查询对象属性分类

## 接口domain

- `DOMAIN_CONFIG.ONTOLOGYMANAGE_URL`

## 接口uri

- `/ontology/property/category`

## 请求方式

- GET

## 输入参数

- ```JSON
  {
    "ontologyUniqueIdentifier":"ae6cca59ced9432189da4af315554957",
  }
  ```
- 请求体：GET 请求使用 `query` 传递参数。
- `ontologyUniqueIdentifier`：【string，必填】 对象标识

## 输出参数

```JSON
{
    "code": 200,
    "data": {
        "categoryId": 80,
        "children": [
            {
                "categoryId": 81,
                "name": "标识信息",
                "propertyInfos": [
                    {
                        "apiName": "id",
                        "categoryId": 81,
                        "defaultValue": "",
                        "description": "主键id",
                        "displayName": "id",
                        "isPrimaryKey": true,
                        "isTitleKey": false,
                        "ontologyUniqueIdentifier": "246ef68e87524c33911b92af900700f9",
                        "propertyType": "String",
                        "storageGroup": "main",
                        "uniqueIdentifier": "2a45395449ce466591ac88a558446930"
                    },
                    {
                        "apiName": "name",
                        "categoryId": 81,
                        "defaultValue": "ceshi",
                        "description": "飞机名称",
                        "displayName": "飞机名称",
                        "isPrimaryKey": false,
                        "isTitleKey": true,
                        "metadata": "{\"元数据\":{\"型号\":{\"型号2\":\"k1,k2,k3\"}}}",
                        "ontologyUniqueIdentifier": "246ef68e87524c33911b92af900700f9",
                        "propertyType": "String",
                        "storageGroup": "main",
                        "uniqueIdentifier": "d047ae5497134363a034fc609ab0f41a"
                    },
                    {
                        "apiName": "planeid",
                        "categoryId": 81,
                        "defaultValue": "ceshi",
                        "description": "飞机id",
                        "displayName": "飞机id",
                        "isPrimaryKey": false,
                        "isTitleKey": false,
                        "ontologyUniqueIdentifier": "246ef68e87524c33911b92af900700f9",
                        "propertyType": "String",
                        "storageGroup": "test",
                        "uniqueIdentifier": "bf170d23c7fa4c138d7668dca107fd8b"
                    }
                ]
            },
            {
                "categoryId": 82,
                "children": [
                    {
                        "categoryId": 83,
                        "name": "尺度",
                        "propertyInfos": [
                            {
                                "apiName": "jj",
                                "categoryId": 83,
                                "defaultValue": "1",
                                "description": "",
                                "displayName": "jj",
                                "isPrimaryKey": false,
                                "isTitleKey": false,
                                "ontologyUniqueIdentifier": "246ef68e87524c33911b92af900700f9",
                                "propertyType": "String",
                                "storageGroup": "type",
                                "uniqueIdentifier": "d56c7fe43e64485ea9a8f055a51baeb9"
                            }
                        ]
                    },
                    {
                        "categoryId": 84,
                        "name": "重量排水"
                    }
                ],
                "name": "物理特征",
                "propertyInfos": [
                    {
                        "apiName": "enginename",
                        "categoryId": 82,
                        "description": "发动机的名称",
                        "displayName": "发动机名称",
                        "isPrimaryKey": false,
                        "isTitleKey": false,
                        "ontologyUniqueIdentifier": "246ef68e87524c33911b92af900700f9",
                        "propertyType": "String",
                        "storageGroup": "main",
                        "uniqueIdentifier": "522032654850421b96b76210d7a36886"
                    },
                    {
                        "apiName": "engineNumber",
                        "categoryId": 82,
                        "description": "发动机的出厂编号",
                        "displayName": "发动机编号",
                        "isPrimaryKey": false,
                        "isTitleKey": false,
                        "ontologyUniqueIdentifier": "246ef68e87524c33911b92af900700f9",
                        "propertyType": "String",
                        "storageGroup": "main",
                        "uniqueIdentifier": "0b4d68446af14ee8a9d659fa12b1f1f1"
                    }
                ]
            }
        ],
        "metadataSchema": {
            "children": [
                {
                    "name": "型号2",
                    "parentId": 381,
                    "schemaId": 382,
                    "value": "k1,k2,k3",
                    "valueType": "ENUM"
                }
            ],
            "name": "型号",
            "parentId": 0,
            "schemaId": 381,
            "valueType": "INPUT"
        },
        "name": "全部属性",
        "propertyInfos": [
            {
                "apiName": "fjsynx",
                "categoryId": 80,
                "defaultValue": "",
                "description": "飞机使用年限miaosh",
                "displayName": "飞机使用年限",
                "isPrimaryKey": false,
                "isTitleKey": false,
                "ontologyUniqueIdentifier": "246ef68e87524c33911b92af900700f9",
                "propertyType": "String",
                "storageGroup": "main",
                "uniqueIdentifier": "0b7845a5ac8f4784a937efa9230b3b56"
            },
            {
                "apiName": "as",
                "categoryId": 80,
                "defaultValue": "",
                "description": "",
                "displayName": "ss",
                "isPrimaryKey": false,
                "isTitleKey": false,
                "ontologyUniqueIdentifier": "246ef68e87524c33911b92af900700f9",
                "propertyType": "String",
                "storageGroup": "type",
                "uniqueIdentifier": "d91e2b85c135448b8591a7f2a1ab98dd"
            }
        ]
    },
    "message": "SUCCESS"
}
```

- `code`：【number】响应码
- `message`：【string】消息描述
- `data`：【object】响应体
  - `categoryId`:【number】分类id
  - `name`:【string】分类name
  - `children`:【array】子级数组
    - `categoryId`:【number】分类id
    - `name`:【string】分类name
    - `children`:【array】子级数组
      ...

  前端以 `code === 200` 判定查询成功，不依赖 `success` 字段。

## code

- `200`：请求成功
- `400`：请求参数错误
- `401`：权限不足，请重新登录
- `500`：服务器内部错误

## message

- 成功时返回：`SUCCESS`
- 失败时返回具体错误信息。

## types 示例

文件：`src/types/apis/getOntologyObjectArrTypeTreeType.ts`

```ts
export interface GetOntologyObjectArrTypeTreeParams {
  ontologyUniqueIdentifier: string;
}
export interface GetOntologyObjectArrTypeTreeData {
  categoryId: number;
  name: string;
  children?: GetOntologyObjectArrTypeTreeData[];
}
```

并在 `src/types/index.ts` 中统一导出：

```ts
export type { GetOntologyObjectArrTypeTreeParams, GetOntologyObjectArrTypeTreeData } from "./apis/getOntologyObjectArrTypeTreeType";
```

## apis 示例

文件：`src/apis/ontologyObjectArrManageApi.ts`

```ts
import type { ApiResponse, GetOntologyObjectArrTypeTreeParams, GetOntologyObjectArrTypeTreeData } from "@/types";
import { request } from "@/utils/request";

/**
 * 查询对象属性分类树。
 *
 * 请求方式：GET `/ontology/property/category`
 *
 * @param params 查询对象属性分类参数。
 * @param params.ontologyUniqueIdentifier 对象唯一标识
 * @returns 标准 API 响应，返回对象属性分类树。
 */
export function getOntologyObjectArrTypeTreeInterface(params: GetOntologyObjectArrTypeTreeParams): Promise<ApiResponse<GetOntologyObjectArrTypeTreeData>> {
  return request<GetOntologyObjectArrTypeTreeData>({
    url: DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/property/category",
    method: "get",
    params,
  });
}
```

并在 `src/apis/index.ts` 中导出：

```ts
import { getOntologyObjectArrTypeTreeInterface } from "./ontologyObjectArrManageApi";

export { getOntologyObjectArrTypeTreeInterface };
```

## mocks 示例

文件：`src/mocks/getOntologyObjectArrTypeTreeMock/getOntologyObjectArrTypeTreeMock.ts`

```ts
import type { ApiResponse, GetOntologyObjectArrTypeTreeData } from "@/types";

export const getOntologyObjectArrTypeTreeMock: ApiResponse<GetOntologyObjectArrTypeTreeData> = {
  code: 200,
  message: "SUCCESS",
  success: true,
  data: {
    categoryId: 6,
    name: "全部",
    children: [
      {
        categoryId: 7,
        name: "qwe123",
      },
    ],
  },
};
```
