# Plan：生成 actionLogApi.md

## 需求理解

按截图与给定响应 JSON，撰写「按行为分页查询执行日志」契约文档；仅文档。

## 修改范围

仅 `docs/20261130/actionLogApi.md`。

## 新增、修改和删除文件

| 操作 | 路径                            |
| ---- | ------------------------------- |
| 修改 | `docs/20261130/actionLogApi.md` |

## 核心实现方式

- GET `/ontology/action/log/list`
- 必填 query：`ontologySpaceId`、`actionApi`
- 可选筛选与分页字段；响应含 `records` 与分页元数据；`pages` 标注已废弃

## 新增依赖及必要性

无。

## 验证方式

`npm run format:check -- docs/20261130/actionLogApi.md`
