# lab-agent · 实验室预约与智能助手平台

> 基于 **FastAPI + Vue 3** 的实验室/设备预约系统，内置 **LangGraph Agent + Chroma 向量知识库**的流式 AI 助手：用户可以直接用自然语言问「明天下午有哪些空闲实验室」，或让助手代为提交预约。

![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vuedotjs&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph-Agent-1C3C3C)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## 项目亮点

- **双角色权限体系**：学生（预约 / 取消 / 查看自己的预约）与管理员（实验室、设备、用户管理 + 预约审核），JWT 鉴权贯穿前后端。
- **AI 助手不是"套壳聊天"**：基于 LangGraph 构建工具调用式 Agent，可调用 5 个业务工具完成真实操作——检索知识库、查开放实验室、查实验室设备、创建预约单、获取服务器当前日期。
- **RAG 知识库**：`data/kb/*.md` 中的预约规则、安全规范经过 `BAAI/bge-small-zh-v1.5` 向量化存入 Chroma，检索时按 `1/(1+距离)` 打分并做阈值过滤（<0.5 直接丢弃），避免把无关内容喂给模型。
- **真正的流式输出**：后端 `text/event-stream` + 生成器内按需创建 DB 会话，前端逐帧渲染；流中断/取消时自动释放连接。
- **启动预热 + 后台任务**：embedding 模型（约 15s）在 `lifespan` 中用 `asyncio.to_thread` 预热，不阻塞事件循环；预约过期扫描作为异步任务常驻。
- **统一的异常体系**：业务异常、参数校验异常、HTTP 异常、兜底异常四层处理器，前端拿到的是稳定的 `{code, message}` 结构，而不是 500 堆栈。

## 技术栈

| 层 | 技术选型 |
| --- | --- |
| 前端 | Vue 3（Composition API）、Vite 8、Element Plus、vue-router 5、axios、marked + DOMPurify（Markdown 渲染 + XSS 过滤） |
| 后端 | FastAPI、Pydantic Settings、SQLAlchemy 2.0（`Mapped` 声明式）、MySQL（PyMySQL）、bcrypt + PyJWT |
| AI | LangGraph、langchain-openai、OpenAI 兼容接口（可对接任意兼容 `base_url` 的模型服务） |
| 检索 | ChromaDB（PersistentClient）、sentence-transformers（bge-small-zh-v1.5） |
| 其他 | SSE 流式传输、本地文件上传与静态资源挂载 |

## 系统架构

```mermaid
flowchart LR
    U[浏览器] -->|Vue 3 SPA :5173| F[前端]
    F -->|axios / SSE| B[FastAPI :8000/api]
    B --> DB[(MySQL)]
    B --> FS[/uploads 静态文件/]
    B --> A[LangGraph Agent]
    A --> T[工具: 查实验室 / 查设备 / 建预约 / 查日期 / 检索知识库]
    A --> R[Chroma 向量库]
    R --> KB[(data/kb/*.md)]
```

## 目录结构

```
lab-agent/
├── backend/
│   ├── app/
│   │   ├── api/            # 路由：auth / user / lab / equipment / reservation / files / ai
│   │   ├── models/         # SQLAlchemy 模型：user / lab / equipment / reservation
│   │   ├── schemas/        # Pydantic 请求响应模型
│   │   ├── services/       # 业务层：含 agent_service、agent_tools、kb_service
│   │   ├── common/         # 统一响应体与异常处理器
│   │   ├── dependencies/   # 鉴权依赖 get_current_user
│   │   ├── config.py       # 配置与上传约束（100MB、白名单后缀）
│   │   └── main.py         # 应用入口：CORS、路由、异常、lifespan
│   ├── data/               # 运行时数据（kb 知识库原文 / chroma 向量库）— 已忽略
│   ├── uploads/            # 上传文件 — 已忽略
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── views/          # 页面：Home / Lab / Equipment / LabList / MyReservation / AuditReservation / AIChat ...
    │   ├── api/            # 接口封装
    │   ├── Layouts/        # 后台布局
    │   ├── router/         # 路由 + token 守卫
    │   └── utils/          # axios 实例、token 存取
    └── package.json
```

## 快速开始

### 1. 准备数据库

```sql
CREATE DATABASE lab_agent DEFAULT CHARACTER SET utf8mb4;
```

### 2. 后端

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

复制 `.env.example` 为 `.env` 并填写：

```dotenv
DATABASE_URL=mysql+pymysql://root:password@127.0.0.1:3306/lab_agent
JWT_SECRET_KEY=please-change-me
JWT_EXPIRE_HOURS=24
JWT_ALGORITHM=HS256
LLM_API_KEY=sk-xxxx
LLM_MODEL=gpt-4o-mini
LLM_BASE_URL=https://api.openai.com/v1
```

```bash
uvicorn app.main:app --reload --port 8000
```

启动时会自动建表；首次启动需要加载 embedding 模型（约 10–20 秒，日志里会看到预热完成）。
接口文档：<http://127.0.0.1:8000/docs>

### 3. 前端

```bash
cd frontend
npm install
npm run dev
```

默认访问 <http://localhost:5173>。若后端不在 `127.0.0.1:8000`，在 `frontend/.env.development` 里设置 `VITE_API_BASE_URL`。

## 核心接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/login` | 登录，返回 JWT |
| GET | `/api/lab/list` | 实验室分页列表（支持关键字、状态筛选） |
| POST/PUT/DELETE | `/api/lab`、`/api/lab/{id}` | 实验室增改删（管理员） |
| GET | `/api/equipment/list` | 设备分页列表 |
| POST | `/api/reservation` | 创建预约（学生） |
| GET | `/api/reservation/list` | 预约列表（按角色返回不同范围） |
| PUT | `/api/reservation/{id}/audit` | 预约审核（管理员） |
| POST | `/api/files/upload` | 文件上传（100MB、后缀白名单） |
| POST | `/api/ai/chat/stream` | **SSE 流式对话**，返回增量 token 与工具调用事件 |

## 预约状态机

```
0 待审核 ──► 1 已通过
   │           │
   ├──► 2 已拒绝
   └──► 3 已取消（学生主动）
```

过期未开始的预约由后台扫描任务自动置为取消，释放时段。

## AI 助手设计要点

1. **工具即业务**：所有工具都通过 `build_tools(db, current_user)` 闭包注入当前会话与用户，工具的写操作复用 `reservation_service`，因此**权限与校验规则和普通接口完全一致**，不存在"AI 绕过接口直接改库"的漏洞。
2. **鉴权二次校验**：流式生成器开始执行时才创建 DB 会话，并重新核对用户是否存在/被禁用——避免"鉴权通过后账号被禁用仍可继续操作"。
3. **检索质量兜底**：相似度低于阈值的结果不进入上下文；知识库为空时直接返回"未检索到"，不硬编。
4. **失败可观测**：每个工具都捕获异常并返回 `{"ok": false, "error": ...}`，Agent 能把失败原因转述给用户，而不是整条流崩掉。

## 后续可改进

- [ ] 接入 Alembic 管理数据库变更，替代 `create_all`
- [ ] 为预约冲突检测、审核流转补充单元测试与集成测试
- [ ] Docker Compose 一键启动（MySQL + 后端 + 前端）
- [ ] 知识库支持上传 PDF/Word 并自动切分入库
- [ ] 前端补充 E2E 测试（Playwright）

## License

MIT
