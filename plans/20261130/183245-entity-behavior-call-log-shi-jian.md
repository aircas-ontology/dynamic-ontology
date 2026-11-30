# Plan：实例行为卡片增加「调用日志」

## 需求理解

对象画像实例行为卡片在「详情」左侧增加「调用日志」；弹框按 `actionLogApi.md` 查询并展示日志。

## 修改范围

- Types / API / Mock：`getOntologyActionLogList*`
- `ObjectProfileEntityBehaviors.vue`：按钮
- 新增行为调用日志弹框组件
- `ObjectProfileEntityDetail.vue`：打开弹框并请求
- 相关测试

## 新增、修改和删除文件

| 操作 | 路径 |
| ---- | ---- |
| 新增 | types/apis、mocks、ActionCallLogDialog |
| 修改 | ontologyActionApi、index 导出、Behaviors、EntityDetail、测试 |

## 核心实现方式

- GET `/ontology/action/log/list`，必填 `ontologySpaceId` + `actionApi`
- 弹框分页；展开看 requestParam / executeResult
- 草稿筛选不做

## 新增依赖及必要性

无。

## 验证方式

format、types-conventions、相关测试、build:verify
