// controllers/trainingController.js
const axios = require('axios');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// 下载图片并保存到本地
async function downloadImage(imageUrl, description) {
  try {
    // 下载图片
    const imageResponse = await axios.get(imageUrl, {
      responseType: 'arraybuffer'
    });
    
    // 确保上传目录存在
    const uploadsDir = path.join(__dirname, '..', 'uploads', 'images');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    // 生成文件名
    const timestamp = Date.now();
    const filename = `ai_image_${timestamp}.png`;
    const filePath = path.join(uploadsDir, filename);
    
    // 保存图片
    fs.writeFileSync(filePath, imageResponse.data);
    
    // 返回本地URL
    return `/uploads/images/${filename}`;
  } catch (error) {
    console.error('下载图片失败:', error.message);
    throw error;
  }
}

// 生成本地占位图片（SVG格式）
async function generatePlaceholderImage(description) {
  try {
    // 确保上传目录存在
    const uploadsDir = path.join(__dirname, '..', 'uploads', 'images');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    // 生成文件名（基于描述的哈希值，避免重复生成）
    const crypto = require('crypto');
    const hash = crypto.createHash('md5').update(description).digest('hex').substring(0, 8);
    const filename = `placeholder_${hash}.svg`;
    const filePath = path.join(uploadsDir, filename);
    
    // 如果文件已存在，直接返回
    if (fs.existsSync(filePath)) {
      return `/uploads/images/${filename}`;
    }
    
    // 转义HTML特殊字符
    const escapeXml = (str) => {
      return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    };
    
    const displayText = description.substring(0, 20) + (description.length > 20 ? '...' : '');
    const escapedText = escapeXml(displayText);
    
    // 创建SVG占位图片
    const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
  <rect width="400" height="300" fill="#007bff" opacity="0.1"/>
  <rect x="0" y="0" width="400" height="300" fill="none" stroke="#007bff" stroke-width="2" stroke-dasharray="10,5"/>
  <text x="200" y="120" font-family="Arial, sans-serif" font-size="18" fill="#007bff" text-anchor="middle" font-weight="bold">图片占位符</text>
  <text x="200" y="150" font-family="Arial, sans-serif" font-size="14" fill="#666" text-anchor="middle">${escapedText}</text>
  <circle cx="200" cy="200" r="30" fill="#007bff" opacity="0.3"/>
  <text x="200" y="210" font-family="Arial, sans-serif" font-size="24" fill="#007bff" text-anchor="middle">📷</text>
</svg>`;
    
    // 保存SVG文件
    fs.writeFileSync(filePath, svgContent, 'utf8');
    
    // 返回本地URL
    return `/uploads/images/${filename}`;
  } catch (error) {
    console.error('生成占位图片失败:', error.message);
    throw error;
  }
}

// 生成图片（暂时使用占位图片，后续可以替换为真实的图片生成API）
async function generateImage(description) {
  // 这里可以调用真实的图片生成API（如DALL-E、Stable Diffusion等）
  // 暂时使用占位图片服务
  // 如果配置了图片生成API，可以在这里调用
  const openaiApiKey = process.env.OPENAI_API_KEY;
  
  if (openaiApiKey) {
    try {
      // 使用OpenAI DALL-E API生成图片
      const response = await axios.post(
        'https://api.openai.com/v1/images/generations',
        {
          model: 'dall-e-3',
          prompt: description,
          n: 1,
          size: '1024x1024'
        },
        {
          headers: {
            'Authorization': `Bearer ${openaiApiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      if (response.data && response.data.data && response.data.data[0]) {
        const imageUrl = response.data.data[0].url;
        // 下载图片到本地服务器
        try {
          const localUrl = await downloadImage(imageUrl, description);
          return localUrl;
        } catch (downloadError) {
          console.error('下载OpenAI图片失败，使用本地占位图片:', downloadError.message);
          // 如果下载失败，使用本地占位图片
          return await generatePlaceholderImage(description);
        }
      }
    } catch (error) {
      console.error('OpenAI图片生成失败，使用本地占位图片:', error.message);
      // 如果失败，使用本地占位图片
    }
  }
  
  // 使用本地占位图片（SVG格式，不依赖外部服务）
  return await generatePlaceholderImage(description);
}

// 训练类型配置
const TRAINING_TYPES = {
  memory: {
    name: '记忆功能训练',
    duration: '3-5分钟',
    description: '帮助患者改善记忆能力，训练时长控制在3-5分钟，避免患者疲劳。若患者记忆错误，避免直接否定，可温和提示。'
  },
  attention: {
    name: '注意力和集中力训练',
    duration: '5-8分钟',
    description: '从简单、无干扰的任务开始，完成后再逐步增加任务难度，训练环境需保持安静。'
  },
  reasoning: {
    name: '推理及解决问题的训练',
    duration: '5-10分钟',
    description: '问题难度需匹配患者能力，避免过难导致挫败感，鼓励患者自主思考。'
  },
  agnosia: {
    name: '失认症训练',
    duration: '5-8分钟',
    description: '改善患者对物品、人物、空间的识别能力，减少定向障碍与误认风险。'
  }
};

// 生成训练题目
exports.generateTraining = async (req, res) => {
  try {
    const { trainingType } = req.body;

    if (!trainingType || !TRAINING_TYPES[trainingType]) {
      return res.status(400).json({ msg: '无效的训练类型' });
    }

    const deepseekApiKey = process.env.DEEPSEEK_API_KEY;
    if (!deepseekApiKey) {
      return res.status(500).json({ msg: 'DeepSeek API Key未配置' });
    }

    const trainingConfig = TRAINING_TYPES[trainingType];
    
    // 根据训练类型生成不同的提示词
    let prompt = '';
    
    switch (trainingType) {
      case 'memory':
        prompt = `请为阿尔茨海默症患者生成一个记忆功能训练题目。要求：
1. 难度从简单到适中，适合轻度到中度认知障碍患者
2. 题目类型可以是：记忆单词、记忆数字序列、记忆图片内容、记忆故事细节等
3. 题目数量：3-5个小题，总时长控制在3-5分钟
4. 题目要温和、鼓励，避免挫败感
5. 如果是记忆单词类型的题目，请在题目中包含"words"字段，包含3-5个需要记忆的词语
6. 如果需要图片，请在题目中包含"imageDescription"字段，描述需要生成的图片内容
7. 请按照以下JSON格式返回：
{
  "title": "训练标题",
  "instructions": "训练说明（简短，鼓励性）",
  "questions": [
    {
      "id": 1,
      "type": "题目类型（如：记忆单词、记忆数字、记忆图片等）",
      "question": "题目内容",
      "options": ["选项1", "选项2", "选项3", "选项4"],
      "correctAnswer": 0,
      "hint": "提示信息（如果患者答错时的温和提示）",
      "words": ["词语1", "词语2", "词语3"]（仅记忆单词类型需要）,
      "imageDescription": "图片描述"（仅需要图片的题目需要）
    }
  ],
  "duration": "预计时长（分钟）"
}
只返回JSON格式，不要包含其他文字说明。`;
        break;
        
      case 'attention':
        prompt = `请为阿尔茨海默症患者生成一个注意力和集中力训练题目。要求：
1. 难度从简单到适中，从单一任务开始
2. 题目类型可以是：找不同、数数、连线、分类等
3. 题目数量：2-4个小题，总时长控制在5-8分钟
4. 题目要简单明了，避免干扰
5. 如果需要图片，请在题目中包含"imageDescription"字段，描述需要生成的图片内容
6. 请按照以下JSON格式返回：
{
  "title": "训练标题",
  "instructions": "训练说明（简短，鼓励性）",
  "questions": [
    {
      "id": 1,
      "type": "题目类型（如：找不同、数数、连线等）",
      "question": "题目内容",
      "options": ["选项1", "选项2", "选项3", "选项4"],
      "correctAnswer": 0,
      "hint": "提示信息",
      "imageDescription": "图片描述"（需要图片的题目必须包含）
    }
  ],
  "duration": "预计时长（分钟）"
}
只返回JSON格式，不要包含其他文字说明。`;
        break;
        
      case 'reasoning':
        prompt = `请为阿尔茨海默症患者生成一个推理及解决问题的训练题目。要求：
1. 难度从简单到适中，匹配患者能力
2. 题目类型可以是：逻辑推理、因果关系、排序、选择等
3. 题目数量：2-3个小题，总时长控制在5-10分钟
4. 鼓励患者自主思考，不直接给出答案
5. 请按照以下JSON格式返回：
{
  "title": "训练标题",
  "instructions": "训练说明（简短，鼓励性）",
  "questions": [
    {
      "id": 1,
      "type": "题目类型（如：逻辑推理、因果关系等）",
      "question": "题目内容",
      "options": ["选项1", "选项2", "选项3", "选项4"],
      "correctAnswer": 0,
      "hint": "提示信息（鼓励思考）"
    }
  ],
  "duration": "预计时长（分钟）"
}
只返回JSON格式，不要包含其他文字说明。`;
        break;
        
      case 'agnosia':
        prompt = `请为阿尔茨海默症患者生成一个失认症训练题目。要求：
1. 难度从简单到适中，针对性训练
2. 题目类型可以是：物品识别、人物识别、空间识别、颜色识别等
3. 题目数量：3-5个小题，总时长控制在5-8分钟
4. 使用固定、清晰的标识，减少认知负担
5. 如果需要图片，请在题目中包含"imageDescription"字段，描述需要生成的图片内容（如：一个红色的苹果、一只可爱的小猫等）
6. 请按照以下JSON格式返回：
{
  "title": "训练标题",
  "instructions": "训练说明（简短，鼓励性）",
  "questions": [
    {
      "id": 1,
      "type": "题目类型（如：物品识别、人物识别等）",
      "question": "题目内容",
      "options": ["选项1", "选项2", "选项3", "选项4"],
      "correctAnswer": 0,
      "hint": "提示信息",
      "imageDescription": "图片描述"（需要图片的题目必须包含）
    }
  ],
  "duration": "预计时长（分钟）"
}
只返回JSON格式，不要包含其他文字说明。`;
        break;
    }

    // 调用DeepSeek API
    const response = await axios.post(
      'https://api.deepseek.com/v1/chat/completions',
      {
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      },
      {
        headers: {
          'Authorization': `Bearer ${deepseekApiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );

    // 解析AI返回的内容
    const aiResponse = response.data.choices[0].message.content.trim();
    
    // 尝试提取JSON
    let jsonStr = aiResponse;
    const jsonMatch = aiResponse.match(/```json\s*([\s\S]*?)\s*```/) || aiResponse.match(/```\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1];
    }

    let trainingData;
    try {
      trainingData = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error('JSON解析失败:', parseError);
      return res.status(500).json({ 
        msg: 'AI返回格式解析失败',
        rawResponse: aiResponse 
      });
    }

    // 处理图片生成（如果有imageDescription）
    if (trainingData.questions && Array.isArray(trainingData.questions)) {
      for (let question of trainingData.questions) {
        if (question.imageDescription) {
          // 如果有图片描述，生成图片URL
          // 这里可以使用图片生成API（如DALL-E、Stable Diffusion等）
          // 暂时使用占位图片服务，后续可以替换为真实的图片生成API
          // 使用placeholder.com生成占位图片，或者使用AI生成图片
          try {
            // 尝试使用图片生成API（如果有配置）
            // 这里可以调用DALL-E API或其他图片生成API
            // 暂时使用占位图片服务
            const imageUrl = await generateImage(question.imageDescription);
            question.imageUrl = imageUrl;
          } catch (imageError) {
            console.error('图片生成失败:', imageError);
            // 如果图片生成失败，使用占位图片
            question.imageUrl = `https://via.placeholder.com/400x300/007bff/ffffff?text=${encodeURIComponent(question.imageDescription)}`;
          }
        }
      }
    }

    // 返回训练数据
    res.json({
      trainingType,
      trainingName: trainingConfig.name,
      ...trainingData
    });

  } catch (error) {
    console.error('Error generating training:', error.message);
    
    if (error.response) {
      return res.status(error.response.status).json({ 
        msg: 'DeepSeek API调用失败: ' + (error.response.data?.error?.message || error.message) 
      });
    }
    
    res.status(500).json({ msg: '生成训练题目失败: ' + error.message });
  }
};

// 提交答案并评分
exports.submitAnswers = async (req, res) => {
  try {
    const { trainingType, questions, answers, completed } = req.body;

    if (!trainingType || !questions || !answers) {
      return res.status(400).json({ msg: '缺少必要参数' });
    }

    const deepseekApiKey = process.env.DEEPSEEK_API_KEY;
    if (!deepseekApiKey) {
      return res.status(500).json({ msg: 'DeepSeek API Key未配置' });
    }

    // 计算正确率
    let correctCount = 0;
    const results = questions.map((q, index) => {
      const isCorrect = answers[index] === q.correctAnswer;
      if (isCorrect) correctCount++;
      return {
        questionId: q.id,
        question: q.question,
        userAnswer: answers[index],
        correctAnswer: q.correctAnswer,
        isCorrect,
        hint: q.hint
      };
    });

    const accuracy = (correctCount / questions.length) * 100;
    const isCompleted = completed !== false; // 默认为true，除非明确设置为false

    // 生成评价和鼓励
    let prompt = '';
    if (isCompleted) {
      prompt = `一位阿尔茨海默症患者完成了${TRAINING_TYPES[trainingType].name}，结果如下：
- 总题数：${questions.length}
- 正确数：${correctCount}
- 正确率：${accuracy.toFixed(1)}%

请生成一份温和、鼓励性的评价报告，要求：
1. 先给出总体评价（积极、鼓励）
2. 分析表现（不要过于严格，要温和）
3. 给出鼓励性建议
4. 语言要温和、支持，避免挫败感

请按照以下JSON格式返回：
{
  "score": ${Math.round(accuracy)},
  "overallComment": "总体评价（1-2句话，鼓励性）",
  "detailedAnalysis": "详细分析（3-5句话，温和、支持）",
  "encouragement": "鼓励性建议（2-3句话）",
  "nextSteps": "下一步建议（1-2句话）"
}
只返回JSON格式，不要包含其他文字说明。`;
    } else {
      prompt = `一位阿尔茨海默症患者中途退出了${TRAINING_TYPES[trainingType].name}，已完成情况：
- 总题数：${questions.length}
- 已完成：${answers.length}
- 正确数：${correctCount}
- 正确率：${answers.length > 0 ? (correctCount / answers.length * 100).toFixed(1) : 0}%

请生成一份温和、鼓励性的评价，要求：
1. 不要批评中途退出，要理解和支持
2. 肯定已完成的部分
3. 给予鼓励，建议休息后再继续
4. 语言要温和、支持，避免挫败感

请按照以下JSON格式返回：
{
  "score": ${answers.length > 0 ? Math.round(correctCount / answers.length * 100) : 0},
  "overallComment": "总体评价（1-2句话，鼓励性，不要批评退出）",
  "detailedAnalysis": "详细分析（3-5句话，温和、支持，肯定已完成部分）",
  "encouragement": "鼓励性建议（2-3句话，建议休息）",
  "nextSteps": "下一步建议（1-2句话，鼓励继续）"
}
只返回JSON格式，不要包含其他文字说明。`;
    }

    // 调用DeepSeek API生成评价
    const response = await axios.post(
      'https://api.deepseek.com/v1/chat/completions',
      {
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.8,
        max_tokens: 1000
      },
      {
        headers: {
          'Authorization': `Bearer ${deepseekApiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );

    // 解析AI返回的内容
    const aiResponse = response.data.choices[0].message.content.trim();
    
    // 尝试提取JSON
    let jsonStr = aiResponse;
    const jsonMatch = aiResponse.match(/```json\s*([\s\S]*?)\s*```/) || aiResponse.match(/```\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1];
    }

    let evaluation;
    try {
      evaluation = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error('JSON解析失败:', parseError);
      // 如果解析失败，使用默认评价
      evaluation = {
        score: Math.round(accuracy),
        overallComment: isCompleted 
          ? '您完成了训练，这很棒！' 
          : '您已经开始了训练，这很好！',
        detailedAnalysis: isCompleted
          ? `您完成了${questions.length}道题目，正确了${correctCount}道。继续努力！`
          : `您已经完成了${answers.length}道题目，表现不错。休息一下再继续吧！`,
        encouragement: '请继续保持，每天坚持训练会有很好的效果。',
        nextSteps: '建议明天继续训练，逐步提高难度。'
      };
    }

    // 返回结果
    res.json({
      trainingType,
      trainingName: TRAINING_TYPES[trainingType].name,
      completed: isCompleted,
      totalQuestions: questions.length,
      answeredQuestions: answers.length,
      correctCount,
      accuracy: accuracy.toFixed(1),
      results,
      evaluation
    });

  } catch (error) {
    console.error('Error submitting answers:', error.message);
    
    if (error.response) {
      return res.status(error.response.status).json({ 
        msg: 'DeepSeek API调用失败: ' + (error.response.data?.error?.message || error.message) 
      });
    }
    
    res.status(500).json({ msg: '提交答案失败: ' + error.message });
  }
};

// 获取训练类型信息
exports.getTrainingTypes = async (req, res) => {
  try {
    const types = Object.keys(TRAINING_TYPES).map(key => ({
      id: key,
      ...TRAINING_TYPES[key]
    }));
    
    res.json({ types });
  } catch (error) {
    console.error('Error getting training types:', error.message);
    res.status(500).json({ msg: '获取训练类型失败: ' + error.message });
  }
};

