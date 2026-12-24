# 空间管理和主题管理展示用户类型

在两张管理表格的描述与对象之间新增用户类型列。平台管理员在所有空间显示管理员，空间管理员仅在所属空间显示管理员，其他用户显示普通用户。读写权限不改变身份。

修改 src/utils/spacePermissions.ts、src/views/OntologySpaceManagement/components/SpaceTableView.vue 和 src/views/ThemeSpaceManagement/index.vue，共用登录会话和按空间匹配的管理员判断。保留浏览页、卡片及操作权限。修改 tests/space-browse.test.mjs，仅新增本计划，无删除文件、新增接口或依赖。

先运行失败测试，再实现并验证角色判断、跨空间隔离、列顺序及浏览模式。执行全量测试、覆盖率、类型检查、临时构建、指定文件格式检查和差异检查。
