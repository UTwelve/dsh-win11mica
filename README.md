# Win11Mica

[![Release](https://img.shields.io/github/v/release/UTwelve/dsh-win11mica?style=flat-square)](https://github.com/UTwelve/dsh-win11mica/releases)
![Platform](https://img.shields.io/badge/Platform-Windows%2011-0078D4?style=flat-square)
![DSH](https://img.shields.io/badge/DeepSeek%20Harness-0.3.x-536DFE?style=flat-square)
[![Downloads](https://img.shields.io/github/downloads/UTwelve/dsh-win11mica/total?style=flat-square)](https://github.com/UTwelve/dsh-win11mica/releases)

为 DeepSeek Harness 引入 Windows 11 原生 Mica 与 Acrylic 窗口材质，提供透明背景、磨砂玻璃、悬浮卡片及深浅色主题。

## 预览

### 浅色

![浅色](assets/light.webp)

### 深色

![深色](assets/dark.webp)

## 功能

- Windows 11 原生 Mica、Acrylic、Mica Alt 窗口材质。
- 深色与浅色主题，跟随 DSH 外观设置。
- 独立悬浮的侧边栏、会话顶栏、输入框及右侧面板。
- 设置窗口、菜单及弹出面板的玻璃效果。
- 实时调节透明度、模糊、磨砂、亮度、圆角及卡片间距。
- 内置窗口桥接安装与还原。

## 环境要求

- Windows 11 22H2（Build 22621）及以上。
- DeepSeek Harness Desktop 0.3.x，已测试 `0.3.0-rc.4`。
- Windows 系统透明效果已开启。

## 安装

### 1. 安装插件

前往 [Releases](https://github.com/UTwelve/dsh-win11mica/releases/latest) 下载 `.tgz` 安装包，通过 DSH 插件管理器安装并启用。

或使用命令行：

```bash
dsh plugin add ./dsh-win11mica-0.3.6.tgz
```

### 2. 安装窗口桥接

原生窗口材质需要透明窗口支持，首次使用需安装窗口桥接。

1. 打开 Windows **设置 → 个性化 → 颜色 → 透明效果**。
2. 打开 DSH **设置 → Win11Mica → 窗口材质**。
3. 点击 **安装窗口桥接**，在系统确认窗口中选择「是」。
4. 出现「等待 DSH 重启」后，右键任务栏托盘中的 DSH 图标，选择「退出」。
5. 等待桥接安装完成，DSH 将自动重新启动。若未自动启动，请手动打开。

> [!IMPORTANT]
> 确认安装后需在 3 分钟内完全退出 DSH。仅关闭主窗口可能仍会保留后台进程。
>
> 窗口桥接会备份并修改桌面端的 `app.asar` 文件，安装前请保存当前工作。

### 3. 配置窗口材质

重新启动后，进入 **设置 → Win11Mica**。

| 窗口材质 | 效果 |
| --- | --- |
| 纯色 | 不使用系统背景材质 |
| 云母（Mica） | 根据桌面壁纸生成柔和的背景色 |
| 亚克力（Acrylic） | 实时半透明磨砂玻璃 |
| 云母 Alt（Mica Alt） | 对比度更高的云母材质 |

安装桥接后，切换材质无需重启。

## 外观设置

| 参数 | 调节范围 | 默认值 |
| --- | --- | --- |
| 原生背景不透明度 | 0–100% | 32% |
| 弹层与按钮不透明度 | 0–100% | 62% |
| 模糊程度 | 0–40 px | 18 px |
| 磨砂程度 | 0–100% | 45% |
| 背景亮度 | 0–100% | 50% |
| 圆角 | 0–28 px | 16 px |
| 卡片间距 | 0–20 px | 12 px |

## 卸载与更新

卸载插件或更新 DSH 前，建议先还原窗口桥接。

1. 进入 **设置 → Win11Mica → 窗口材质**。
2. 点击 **还原窗口桥接**，确认操作。
3. 从系统托盘退出 DSH，等待还原完成。
4. 重新启动后卸载插件或更新 DSH。

> [!NOTE]
> 停用或卸载插件不会自动还原窗口桥接。DSH 更新后可能需要重新安装桥接。

## 常见问题

<details>
<summary>安装后窗口仍然不透明</summary>

确认 Windows 透明效果已开启、窗口桥接已安装，并适当降低原生背景不透明度。

</details>

<details>
<summary>无法安装窗口桥接</summary>

检查 DSH 版本、工作区 Node.js 运行环境及安装目录写入权限。当前构建未通过兼容性检测时，插件会阻止安装。

</details>

<details>
<summary>DSH 更新后透明效果失效</summary>

检查窗口桥接状态，在新版本通过兼容性检测后重新安装。

</details>

<details>
<summary>窗口桥接还原失败</summary>

请勿使用其他版本的备份覆盖当前程序。保留原有备份，使用 DSH 官方安装包修复。

</details>

## 反馈

通过 [GitHub Issues](https://github.com/UTwelve/dsh-win11mica/issues) 提交问题，并附上 Windows 版本、DSH 版本及相关截图。
