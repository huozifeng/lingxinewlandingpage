# WPS 灵犀 · 网站独立落地页（高保真 Demo）

## 内容
- `index.html`：网站 Tab 落地页（Banner / 继续创作 / 寻找起点 / 底栏输入框），默认直接进入网站视图
- `fullstack-cloud.html`：继续创作跳转的工作台（对话 + 右侧预览）
- `cloud-apps-manage.html`：「全部网站」产物管理
- `cloud-upgrade.html`：升级套餐说明（个人中心链出）
- `assets/`：页面依赖的图标、案例图、粒子树本地预览等

## 本地预览
```bash
cd lingxi-website-standalone
python3 -m http.server 8765
```
浏览器打开：http://127.0.0.1:8765/index.html

## 说明
- 纯静态 Demo，无后端；交互为 Toast / 弹窗演示
- 外链「访问」、灵感广场等指向真实线上地址时需联网
- 首页视图：地址加 `#home`；网站视图：默认或 `#website`
