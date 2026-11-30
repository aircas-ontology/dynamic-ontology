import type { ApiResponse, GetOntologyActionTreesReferencingData } from "@/types";

/** 反查引用给定行为的行为树成功响应样例（与 actionTreeSelectApi 文档一致）。 */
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
