# 记忆创建功能使用说明

## 功能概述

记忆创建功能允许用户：
1. 上传图片
2. 输入文字内容
3. 录制音频并在本地回放
4. 将录音转换为文字（使用自部署的Whisper服务）

## 项目结构

```
CollectMemory/
├── whisper-api/          # Python Whisper服务
│   ├── app.py           # Flask API服务
│   ├── requirements.txt # Python依赖
│   └── README.md        # Whisper服务说明
├── backend/             # Node.js后端
│   ├── controllers/
│   │   └── memoryController.js  # 记忆控制器
│   ├── models/
│   │   └── Memory.js            # 记忆模型
│   ├── routes/
│   │   └── memories.js          # 记忆路由
│   └── middleware/
│       └── upload.js            # 文件上传中间件
└── fronted/             # React前端
    └── src/
        └── pages/
            └── CreateMemoryPage.jsx  # 记忆创建页面
```

## 安装和运行步骤

### 1. 安装后端依赖

```bash
# 在项目根目录
npm install
```

这将安装以下新依赖：
- `multer`: 文件上传处理
- `axios`: HTTP客户端（用于调用Whisper API）
- `form-data`: 表单数据处理

### 2. 安装和启动Python Whisper服务

#### 2.1 安装Python依赖

```bash
# 进入whisper-api目录
cd whisper-api

# 创建虚拟环境（推荐）
python -m venv venv

# 激活虚拟环境
# Windows:
venv\Scripts\activate

# Linux/Mac:
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt
```

**注意：** 首次安装时，`openai-whisper` 会自动下载模型文件（base模型约150MB），请耐心等待。

#### 2.2 启动Whisper服务

```bash
# 确保虚拟环境已激活
python app.py
```

服务将在 `http://localhost:5001` 上运行。

**重要：** Whisper服务必须运行，否则音频转录功能将无法使用。

### 3. 启动Node.js后端

```bash
# 在项目根目录
npm start
# 或
npm run dev
```

后端将在 `http://localhost:3000` 上运行。

### 4. 启动前端

```bash
# 进入fronted目录
cd fronted

# 启动开发服务器
npm run dev
```

前端将在 `http://localhost:5173` 上运行。

## 使用流程

1. **登录系统**
   - 访问 `http://localhost:5173/login`
   - 使用已有账号登录，或注册新账号

2. **创建记忆**
   - 点击导航栏的"创建记忆"链接
   - 填写标题（可选）
   - 输入文字内容（可选）
   - 上传图片（可选）
   - 录制音频：
     - 点击"开始录音"按钮
     - 允许浏览器访问麦克风
     - 说话后点击"停止录音"
     - 可以点击播放按钮回放录音
     - 点击"转为文字"按钮进行转录（需要Whisper服务运行）
   - 点击"保存记忆"按钮保存

3. **查看记忆**
   - 保存成功后会自动跳转到主页
   - 可以在主页查看已创建的记忆（如果已实现列表功能）

## API端点

### 记忆相关

- `POST /api/memories` - 创建记忆（支持图片和音频上传）
- `GET /api/memories` - 获取所有记忆
- `GET /api/memories/:id` - 获取单个记忆
- `PUT /api/memories/:id` - 更新记忆
- `DELETE /api/memories/:id` - 删除记忆

### 音频转录

- `POST /api/memories/transcribe` - 音频转录（调用Whisper服务）

## 文件存储

上传的文件存储在：
- 图片：`backend/uploads/images/`
- 音频：`backend/uploads/audio/`

这些文件通过静态文件服务在 `/uploads` 路径下提供访问。

## 注意事项

1. **Whisper服务必须运行**
   - 音频转录功能依赖Whisper服务
   - 如果Whisper服务未运行，转录时会显示友好错误提示

2. **浏览器权限**
   - 录音功能需要浏览器麦克风权限
   - 首次使用时浏览器会请求权限，请允许

3. **文件大小限制**
   - 单个文件最大10MB
   - 支持的图片格式：JPEG, PNG, GIF, WebP
   - 支持的音频格式：WAV, MP3, M4A, OGG, WebM

4. **Whisper模型选择**
   - 默认使用 `base` 模型（速度和精度平衡）
   - 可以在 `whisper-api/app.py` 中修改为其他模型：
     - `tiny`: 最快，精度较低
     - `small`: 较快，精度较高
     - `medium`: 较慢，精度高
     - `large`: 最慢，精度最高

5. **性能优化**
   - 如果有NVIDIA GPU，可以安装CUDA版本的PyTorch以加速转录
   - 在CPU上运行，转录可能需要几秒到几十秒，取决于音频长度

## 故障排除

### Whisper服务无法启动

1. 检查Python版本（建议3.8+）
2. 检查是否安装了所有依赖：`pip install -r requirements.txt`
3. 检查端口5001是否被占用

### 转录失败

1. 确保Whisper服务正在运行：访问 `http://localhost:5001/health`
2. 检查后端日志，查看错误信息
3. 确保音频文件格式正确

### 文件上传失败

1. 检查 `backend/uploads` 目录是否存在且有写权限
2. 检查文件大小是否超过10MB限制
3. 检查文件格式是否支持

### 前端无法访问后端

1. 确保后端服务运行在 `http://localhost:3000`
2. 检查CORS配置
3. 检查浏览器控制台的错误信息

## 开发建议

1. **测试流程**
   - 先启动Whisper服务
   - 再启动Node.js后端
   - 最后启动前端

2. **调试**
   - 使用浏览器开发者工具查看网络请求
   - 查看后端控制台日志
   - 查看Whisper服务控制台日志

3. **扩展功能**
   - 可以在主页添加记忆列表展示
   - 可以添加记忆编辑功能
   - 可以添加记忆搜索功能
   - 可以添加记忆分类/标签功能

