# 订货宝供应商 H5架构

> 范围：Vue 3 / Vant 移动网页：配货汇总、数量回填、补货与结算。
> 状态：**源码现状**。核对日期：2026-11-23；基于 `main` 的源码快照 [f550468ecb7a](https://github.com/15811079534/dinghuo-h5/commit/f550468ecb7adf385cdb0a7c79137c2b77691326)。这是仓库源码与配置视图，不是线上部署验收。

## 逻辑分层

![订货宝供应商 H5逻辑分层](diagrams/dinghuo-supplier-logical.png)

应用为 Vue 3 + Vant 移动 SPA，路由组织登录、配货汇总、回填、补货、补货记录、结算和个人中心。`src/views/Fill.vue` 调用供应商 API 获取明细和提交数量回填。

Pinia Store 与 localStorage 保存供应商 token 和用户资料。路由守卫检查登录状态，Axios 添加 Bearer 请求头，业务 code 为 401 时清理登录态并跳转登录页。供应商接口集中在 `src/api/supplier.js`，下载接口以 Blob 形式接收 Excel。

Vite 构建基址为 `/H5/`，开发端口为 3001，`/api` 代理到本地后端；Router 使用默认 `createWebHistory()`。真实子路径托管、历史路由回退与生产 API 转发仍需由部署环境核实。

## 核心运行关系

![订货宝供应商 H5运行关系](diagrams/dinghuo-supplier-runtime.png)

供应商 API 为仓库外系统；未展开数据库或后端技术。

构建基址与 Router history 配置不同，部署时需核实子路径行为。

## 源码依据

| 关注点 | 仓库内依据 |
|---|---|
| 入口与页面 | [`package.json`](../package.json)、[`src/main.js`](../src/main.js)、[`src/router/index.js`](../src/router/index.js)、[`src/views/Fill.vue`](../src/views/Fill.vue) |
| 会话与 API | [`src/store/user.js`](../src/store/user.js)、[`src/utils/request.js`](../src/utils/request.js)、[`src/api/supplier.js`](../src/api/supplier.js) |
| 构建与开发代理 | [`vite.config.js`](../vite.config.js) |

## 边界与限制

- 本公开仓库只有 H5 页面与接口客户端，不能据此证明后端鉴权、供应商数据隔离或结算正确性。
- 本次只检查源码与文档，不把 Vite 开发代理当作已部署的生产网关。

## 图源与维护

可编辑源文件：[ `dinghuo-supplier-architecture.drawio` ](diagrams/dinghuo-supplier-architecture.drawio)。修改应用入口、业务边界、接口、存储或外部集成时，同步更新本节说明、图源与 PNG 预览；先编辑 `.drawio` 中的原生图形，再逐页导出并检查文字、连线和缩略图。

本次已在本地检查 XML 结构、路由和 PNG 可读性；PNG 来自同一图源的本地渲染，未经过原生 draw.io 桌面编辑器导出验证。图中逻辑层与模块不自动代表独立进程。
