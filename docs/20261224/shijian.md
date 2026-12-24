# 用户权限前端界面控制功能

# 权限控制描述

特殊用户权限
当前系统有两种特殊的用户 1平台管理员 2空间管理员
平台管理员权限：拥有系统所有权限，系统全部界面可看
空间管理员：拥有空间所有权限，除了用户权限的角色管理tab看不到，其他所有界面均可看到
平台管理员的判定：登录后接口返回的信息为

```json
{
  "code": 200,
  "data": {
    "role": "PLATFORM_ADMIN"
  },
  "message": "SUCCESS"
}
```

判断data.role=="PLATFORM_ADMIN"即可

空间管理员的判定：

```json
{
  "code": 200,
  "data": {
    "spacePermissions": [
      {
        "role": "SPACE_ADMIN",
        "spaceId": 1
      },
      {
        "permissions": ["SPACE_READ", "OBJECT_READ", "RELATION_READ", "FUNCTION_READ", "ACTION_READ", "SCHEDULE_READ"],
        "role": "SPACE_VIEWER",
        "spaceId": 20
      },
      {
        "permissions": ["SPACE_READ", "OBJECT_READ", "RELATION_READ", "FUNCTION_READ", "ACTION_READ", "SCHEDULE_READ"],
        "role": "SPACE_VIEWER",
        "spaceId": 19
      },
      {
        "role": "WQX",
        "spaceId": 12
      },
      {
        "role": "SPACE_ADMIN",
        "spaceId": 9
      }
    ]
  },
  "message": "SUCCESS"
}
```

判断 data.spacePermissions[n].role=="SPACE_ADMIN"即可
某个用户可能是某个空间的管理员，也可能是其他空间的普通用户

空间普通用户权限
需要根据 data.spacePermissions[n].permissions进行判断，permissions的可选值为
["SPACE_READ",
"SPACE_WRITE",
"OBJECT_READ",
"OBJECT_WRITE",
"RELATION_READ",
"RELATION_WRITE",
"FUNCTION_READ",
"FUNCTION_WRITE",
"ACTION_READ",
"ACTION_WRITE",
"SCHEDULE_READ",
"SCHEDULE_WRITE"]
分别对应空间的读写,对象的读写，关系读写，函数读写，行为读写，行为调度读写。
后端接口已经对接口数据进行控制，现在期望前端也能进行相应的界面控制（通过禁用的方式控制，仍然能看到元素），比如只拥有SPACE_READ，空间的编辑按钮应该是禁用的状态，执行界面控制要按照最小量控制，如果不确定要不要控制就先不控制（反正后端会控制接口数据的），后续前端再添加控制也行

添加补充：
如果没有空间的写权限【OBJECT_WRITE】，那么空间下的属性的编辑删除新增按钮也应该禁用
