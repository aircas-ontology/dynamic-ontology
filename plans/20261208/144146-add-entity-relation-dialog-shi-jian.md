# 添加实体关系弹窗 Plan

## 需求与范围

用户已确认：在实体详情关系面板的视图切换左侧添加按钮，打开含关系名称、源实体、目标实体下拉框的弹窗。源、目标实体暂不获取选项，不提交新增关系。

## 文件与实现

- 修改 `src/views/EntityBrowsingObjectProfile/components/ObjectProfileEntityDetail.vue`，接入页面私有弹窗。
- 新增同目录 `ObjectProfileAddRelationDialog.vue` 及页面 composables 下的 `useAddEntityRelation.ts`。
- 新增 `src/apis/ontologyLinkOptionsApi.ts`、`src/types/apis/ontologyLinkOptionsType.ts`，更新两个公共出口。
- 新增 `tests/add-entity-relation.test.mjs`。
- 无删除文件，无新增依赖。
- 契约映射：`GET /ontology/link/by_ontology`，query 参数 `ontologyUniqueIdentifier`，返回 `OntologyLinkInfoVO[]`；全部响应字段可选。使用 `DOMAIN_CONFIG.ONTOLOGYMANAGE_URL`，按现有页面以 200 判断业务成功。
- 下拉标签为 name，值为 uniqueIdentifier；缺少标识的记录不作为选项，缺少名称时显示标识。加载、空、失败重试明确反馈；防止重复请求、关闭及卸载后的过期更新。
- 用户已确认文档缺少完整响应样例，本次不生成 Mock。

## 验证

先运行新增行为测试确认失败，再完成最小实现。覆盖 API 配置、弹窗开关、选项、空、错误重试、重复请求、过期响应及卸载。执行 npm test、test:coverage、check:types-conventions、type-check、build:verify 及限定文件格式检查，检查 diff 和状态。浏览器验证限本次弹窗，条件不具备时报告缺口；人工验收待用户进行。
