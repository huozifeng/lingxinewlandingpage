@echo off
chcp 65001 >nul
cd /d "%~dp0"
set DEMO_PORT=8020
echo 统一 Demo：http://127.0.0.1:8020/
echo 保持此窗口打开，然后在浏览器访问上述链接。
node tests/browser/serve-demo.cjs
pause
