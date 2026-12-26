# Technic Motion Lab · 乐高科技组运动工坊

**[打开网页版](https://z-bitlance.github.io/TechnicMotionLab/)**　·　[一分钟导览](https://z-bitlance.github.io/TechnicMotionLab/#tour)　·　[图文手册](https://z-bitlance.github.io/TechnicMotionLab/notes/start.html)　·　[下载离线网页](https://github.com/Z-bitlance/TechnicMotionLab/releases/latest/download/TechnicMotionLab-Web.zip)

从一台电机开始，沿着齿轮、连杆和履带，看动力怎样到达轮胎、足端和吊钩。这里收录了用 Blender 重构的 11 台机械、18 台电机、15 段仿真试跑，以及 32 份静态装配参考。

[![运动工坊一分钟导览，点击播放](posters/tour.jpg)](https://z-bitlance.github.io/TechnicMotionLab/#tour)

## 试试这几组实验

| 打开 | 观察 |
| --- | --- |
| [M 电机与伺服遥控底盘](https://z-bitlance.github.io/TechnicMotionLab/#01) | 跳到第 31、91 帧，比较转向换边时左右后轮的转速。 |
| [双足、四足、六足与八足](https://z-bitlance.github.io/TechnicMotionLab/#gaits) | 点接地时序图，让动画停在两组腿交接的瞬间。 |
| [8275 推土机脱困](https://z-bitlance.github.io/TechnicMotionLab/#P15) | 从电机转速切换到车速和铲刃离地高度，找出履带空转的区间。 |
| [电机曲线](https://z-bitlance.github.io/TechnicMotionLab/#curves) | 在四通道电池盒和 ESP32 PWM 之间切换，改变电压、轴端负载与内阻。 |
| [504 组坡中起步](https://z-bitlance.github.io/TechnicMotionLab/#grade) | 固定坡度，对比控制器、附重与净进给。可下载单次输入或完整 CSV。 |
| [履带跑偏对比](https://z-bitlance.github.io/TechnicMotionLab/#compare) | 点「对比两条轨迹」，看看较快一侧的 PWM 降到 92.5% 后航向怎样变化。 |
| [静态装配库](https://z-bitlance.github.io/TechnicMotionLab/#references) | 按套装号、作者、电机和零件号检索 26 个套装的 32 种装配。 |

## 离线使用

下载 [TechnicMotionLab-Web.zip](https://github.com/Z-bitlance/TechnicMotionLab/releases/latest/download/TechnicMotionLab-Web.zip)，完整解压后直接打开 `index.html`。也可克隆仓库并直接打开同一文件。无需安装 Blender、Node.js 或第三方插件。请使用支持 JavaScript、WebP 和 H.264 视频的现代浏览器。

- `assets/` 包含页面逻辑、样式和图鉴数据。所有资源通过相对路径加载，可直接部署到静态网站的子目录。
- `motion/`、`trials/` 和 `tour.mp4` 包含逐帧演示、试跑记录和导览。选取本机 CSV 只在当前浏览器标签页处理。
- `notes/` 和 `research/` 包含 23 篇手册、交互结构图、拆解影片和核验结果。参见[数据格式与下载](https://z-bitlance.github.io/TechnicMotionLab/notes/src-api.html)和[视频校验清单](media-checks.json)。
- `physics/` 包含电机台架参数、[255 组对照工况](physics/benchmark.csv)和[504 组坡道数据](physics/grade.csv)。

## 范围与依据

台架动作按观察需要编排。试跑以 240 Hz 固定步长求解，电机曲线参考 [Philippe Hurbain 的公开测试](https://www.philohome.com/motors/motorcomp.htm)。重量、接触、电池和电桥等参数含估算，未进行实物标定或整机验收。详见[计算方法及局限](https://z-bitlance.github.io/TechnicMotionLab/notes/physics.html)。

网页版提供同步回放、结构图、曲线计算和数据对比。实时驾驶、接线和三维编辑需要单独的 Blender 桌面工程。网页包不含桌面工程、原始 CAD、固件或硬件控制程序。

## 来源与署名

这是独立的机械学习项目，与 LEGO Group 无隶属或赞助关系。LEGO 和 Technic 等商标归各自权利人所有。

- 机构设计、公开搭建资料及改动见[使用与来源](https://z-bitlance.github.io/TechnicMotionLab/#guide)和[逐项装配作者表](https://z-bitlance.github.io/TechnicMotionLab/notes/catalog.html)。原作者文件通过外链访问，需联网。
- 数字零件来自 [LDraw.org](https://library.ldraw.org/)。演示和装配预览经过组装、变换、重新配色与渲染，动态机构另作传动分组和动画。参见[动态机构零件署名](library/LDraw-Credits.txt)、[装配库零件署名](library/Reference-Credits.txt)、[许可说明](library/CAreadme.txt)、[CC BY 2.0](library/CAlicense.txt) 与 [CC BY 4.0](library/CAlicense4.txt)。
- 外部资料和装配的许可范围各异，部分附加元数据带有非商业用途声明。复用请按各项来源和许可核对，项目没有为第三方作品统一另行授权。
