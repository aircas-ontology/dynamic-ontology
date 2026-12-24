# 顶栏登录头像

顶栏以登录接口 data.picture 显示 32px 圆形头像，缺失或加载失败时沿用原图标，用户名和菜单交互不变。

修改 loginType.ts、authToken.ts、HeaderBar.vue，复用登录成功后覆盖的会话数据，仅增加有效头像地址，刷新保留，退出清除，避免切换账号残留。修改 login-username-display.test.mjs 和 space-permissions.test.mjs，仅新增本计划，无新增接口、依赖或删除文件。

先验证登录、头像显示、异常回退、切换账号和退出相关失败测试，再实施并执行定向与全量测试、覆盖率、类型规范、类型、临时构建、格式和差异检查。
