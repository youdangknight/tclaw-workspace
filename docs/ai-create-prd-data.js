window.AI_CREATE_LIVING_PRD = {
  meta: {
    name: "TCLaw AI创作工作台",
    summary: "用一句话提示词配合参数与参考图生成图像或视频，从瀑布流真实案例一键「做同款」（完整带入提示词、参数及原图/首尾帧），点击发送后直接调用 TCLaw 能力进入标准默认对话流。"
  },
  versions: [
    { id: "1211", label: "1211 版本" },
    { id: "1218", label: "1218 版本" }
  ],
  v1218Solution: {
    modelManagement: "分别配置图像和视频对话框的模型、比例、分辨率和默认值。视频可配置时长。",
    caseManagement: "沿用现有案例，可编辑、上下架。拖动左侧优先级，调整同类案例在前台的展示顺序。",
    modelStatus: "前台原型先展示为图像模型候选，接入类型与支持参数确认后启用。",
    models: [
      { id: "nano-banana-3", name: "Nano Banana 3", type: "image" },
      { id: "gemini-4-neon", name: "Gemini 4 Neon", type: "image" }
    ]
  },
  models: {
    image: [
      {
        id: "nano-banana-2",
        name: "Nano Banana 2",
        deployId: "vertex_ai/gemini-3.1-flash-image-preview",
        desc: "批量出社交媒体图、快速排版、长图海报",
        sitStatus: "已接入，联调中",
        isDefault: true
      },
      {
        id: "doubao-5.0-pro",
        name: "豆包 5.0 Pro",
        deployId: "doubao-seedream-5-0-pro-260628",
        desc: "高质感电商主图、复杂指令与专业视觉海报",
        sitStatus: "通过"
      },
      {
        id: "doubao-5.5",
        name: "豆包 5.5",
        deployId: "doubao-seedream-5-5-261028",
        desc: "文创插画、品牌宣传与高细节写实画面",
        sitStatus: "直调通过"
      },
      {
        id: "doubao-4.0",
        name: "豆包 4.0",
        deployId: "volcengine/doubao-seedream-4-0-20260415",
        desc: "电商主图、国风文创、二次元创作、教学课件",
        sitStatus: "直调通过"
      },
      {
        id: "gpt-image-2.5",
        name: "GPT-Image-2.5",
        deployId: "azure/gpt-image-2.5-sunburst",
        desc: "精准文字排版、多轮语义改图与创意合成",
        sitStatus: "通过"
      },
      {
        id: "gpt-image-2",
        name: "GPT-Image-2",
        deployId: "azure/gpt-image-2",
        desc: "通用创意配图、概念可视化与商品场景延展",
        sitStatus: "通过 · 已开通"
      }
    ],
    video: [
      {
        id: "seedance-2.5",
        name: "Seedance 2.5",
        deployId: "volcengine/doubao-seedance-2-5-260628",
        desc: "首尾帧平滑转场、高连贯运动镜头与带货短片",
        sitStatus: "通过",
        isDefault: true
      },
      {
        id: "seedance-2.0",
        name: "Seedance 2.0",
        deployId: "volcengine/doubao-seedance-2-0-260128",
        desc: "轻量动态氛围、IP 循环动效与快速出片",
        sitStatus: "通过 · 已开通"
      }
    ]
  },
  cases: [
    // ==================== 9 条图片案例 ====================
    {
      id: "01",
      category: "电商带货",
      mediaType: "图片",
      title: "家用立式循环扇 · 夏日清凉商品主图",
      model: "Nano Banana 2",
      ratio: "1:1",
      clarity: "高清2K",
      refCount: 4,
      keyword: "循环扇 · 商品主图",
      palette: ["#7cc6ff", "#3f8fe0"],
      cover: "assets/ai-create/cases/case01.jpg",
      references: [
        "assets/ai-create/cases/case01_ref1.jpg",
        "assets/ai-create/cases/case01_ref2.jpg",
        "assets/ai-create/cases/case01_ref3.jpg",
        "assets/ai-create/cases/case01_ref4.jpg"
      ],
      video: null,
      duration: null,
      durationSec: null,
      prompt: "夏日明亮的现代客厅场景，一台白色家用立式循环扇稳稳立于画面中心偏前位置，机身线条简洁圆润，立柱高度适中，圆形网罩内扇叶缓缓转动，带出数道淡蓝色半透明风轨向两侧舒展。背景是通透的落地窗、浅色布艺沙发、角落绿植与薄纱窗帘，上午的自然光从窗外斜照进来，在木地板上投下柔和光斑与物体投影，地面干净整洁。整体色调清新偏冷，以白、浅蓝与木色为主，光线柔和干净，商品占据画面约六成比例，主体边缘清晰锐利，背景做适度景深虚化以突出产品。\n\n画面需要体现大循环风量、运行安静低噪、机身占地小巧、支持多档风速调节等卖点，材质上呈现哑光塑料与细腻网罩质感。构图居中对称，四周预留顶部与底部的文案安全区，整体为电商商品主图风格，画面中不出现任何额外文字、价格、品牌 Logo 与水印。"
    },
    {
      id: "02",
      category: "IP 插画",
      mediaType: "图片",
      title: "印象派油画 · 阳光下的原野",
      model: "Nano Banana 2",
      ratio: "4:5",
      clarity: "高清2K",
      refCount: 4,
      keyword: "印象派原野 · 风景油画",
      palette: ["#e8d84a", "#3f6b54"],
      cover: "assets/ai-create/cases/case02.jpg",
      references: [
        "assets/ai-create/cases/case02_ref1.jpg",
        "assets/ai-create/cases/case02_ref2.jpg",
        "assets/ai-create/cases/case02_ref3.jpg",
        "assets/ai-create/cases/case02_ref4.jpg"
      ],
      video: null,
      duration: null,
      durationSec: null,
      prompt: "初夏午后阳光照射下的起伏原野风景油画：前景是随风摇曳的草坡与零星小花，中景层层缓坡草地与几棵孤树，远景朦胧丘峦，坡顶站着一个渺小的人物作为尺度参照。使用细密而有方向的短笔触组织原野风势，以柠檬黄和嫩绿表现日照、群青和墨绿表现树影；色彩在相邻笔触间自然震颤，光感明亮，保留笔刷痕迹与画布细纹。\n\n以远处小人物作为尺度参照，保留大面积自然景色，画面舒展透气。竖版 4:5 构图，草坡由近及远层次分明，天空留出柔和光晕区域。避免摄影式清晰度、厚重黑边和重复纹理，画面不出现文字、标志与水印。"
    },
    {
      id: "04",
      category: "电商带货",
      mediaType: "图片",
      title: "缓震慢跑鞋 · 侧面细节卖点海报",
      model: "豆包 5.0 Pro",
      ratio: "4:5",
      clarity: "高清2K",
      refCount: 4,
      keyword: "慢跑鞋 · 卖点海报",
      palette: ["#dfe6ee", "#93a4b8"],
      cover: "assets/ai-create/cases/case04.jpg",
      references: [
        "assets/ai-create/cases/case04_ref1.jpg",
        "assets/ai-create/cases/case04_ref2.jpg",
        "assets/ai-create/cases/case04_ref3.jpg",
        "assets/ai-create/cases/case04_ref4.jpg"
      ],
      video: null,
      duration: null,
      durationSec: null,
      prompt: "低饱和户外运动场景，一双白灰配色点缀荧光绿的慢跑鞋以 45 度侧面悬浮于浅灰塑胶跑道上方，鞋底朝下，可见厚实有弹性的缓震中底、透气编织鞋面与鞋身支撑线条。背景为虚化的晨光跑道、金属栏杆与远处树影，逆光从鞋身后方勾勒出明亮轮廓边缘，地面投下柔和长阴影。\n\n整体色调白灰为主、荧光绿做点缀，鞋身呈现工程网布与发泡中底的轻盈质感，画面干净硬朗。突出卖点：缓震回弹、透气网面排汗、轻量包裹贴合、耐磨防滑大底。竖版 4:5 运动品类海报构图，产品居中偏下，上方留出卖点标题与品牌信息的空白区域，光影通透，画面不出现文字、Logo 与水印。"
    },
    {
      id: "05",
      category: "品牌节日",
      mediaType: "图片",
      title: "毛毡手作风 · 冬日礼物",
      model: "豆包 5.5",
      ratio: "4:5",
      clarity: "高清2K",
      refCount: 4,
      keyword: "毛毡冬日 · 节日礼物",
      palette: ["#c0392b", "#2f7d5b"],
      cover: "assets/ai-create/cases/case05.jpg",
      references: [
        "assets/ai-create/cases/case05_ref1.jpg",
        "assets/ai-create/cases/case05_ref2.jpg",
        "assets/ai-create/cases/case05_ref3.jpg",
        "assets/ai-create/cases/case05_ref4.jpg"
      ],
      video: null,
      duration: null,
      durationSec: null,
      prompt: "冬夜雪境中的手工羊毛毡定格动画画面：一位毛毡圣诞老人形象与几顶堆叠的毛毡礼物盒、一棵小巧毛毡圣诞树构成前景焦点，身旁散落针叶枝与小星星装饰。主体采用柔软的短纤维毛毡，保留绒毛边缘、轻微缝线和手工成型痕迹，轮廓饱满圆润并简化细节，材质哑光，避免塑料反光。配色以暖红、奶油白和森林绿为主，深蓝背景拉开冷暖对比。\n\n角色与礼物用浅景深弱化背景，暖色灯光照亮面部与边缘，雪花疏密有变化，画面有节日温度，主体完整清晰。竖版 4:5 构图，前景角色与礼物居中偏下，上方与一侧留出节日标题与信息排版空间。画面不出现文字、品牌标志和水印。"
    },
    {
      id: "06",
      category: "品牌节日",
      mediaType: "图片",
      title: "虹彩玻璃 · 抽象背景",
      model: "GPT-Image-2.5",
      ratio: "1:1",
      clarity: "高清2K",
      refCount: 4,
      keyword: "虹彩带材 · 背景",
      palette: ["#7c6fd0", "#9fc6e8"],
      cover: "assets/ai-create/cases/case06.jpg",
      references: [
        "assets/ai-create/cases/case06_ref1.jpg",
        "assets/ai-create/cases/case06_ref2.jpg",
        "assets/ai-create/cases/case06_ref3.jpg",
        "assets/ai-create/cases/case06_ref4.jpg"
      ],
      video: null,
      duration: null,
      durationSec: null,
      prompt: "为品牌活动与产品宣传创作一张虹彩玻璃视觉背景：一条宽薄的透明带材在三维空间中斜向弯折并回环，前后交叠保持清楚。主体呈现偏蓝紫的薄膜色散，用少量粉、青折射高光描绘立体边缘；背景使用低饱和雾蓝，以大面积柔光照亮质感，保留干净留白。\n\n1:1 方形构图，透明飘带作为视觉主体居于画面中部，四周留出可叠加标题与产品图的空间。材质轻薄通透，光感克制，画面不出现文字、标志和密集纹理，避免过强反光与高饱和杂色。"
    },
    {
      id: "09",
      category: "IP 插画",
      mediaType: "图片",
      title: "柔雾绘本风 · 温柔拥抱",
      model: "Nano Banana 2",
      ratio: "4:5",
      clarity: "高清2K",
      refCount: 4,
      keyword: "柔雾绘本 · 温柔拥抱",
      palette: ["#f4c99a", "#a8c9a0"],
      cover: "assets/ai-create/cases/case09.jpg",
      references: [
        "assets/ai-create/cases/case09_ref1.jpg",
        "assets/ai-create/cases/case09_ref2.jpg",
        "assets/ai-create/cases/case09_ref3.jpg",
        "assets/ai-create/cases/case09_ref4.jpg"
      ],
      video: null,
      duration: null,
      durationSec: null,
      prompt: "以戴草帽的小女孩闭眼依偎、双手环抱一只白兔的自然拥抱为主题，创作一张柔雾质感绘本插画。使用柔软圆润的形体、少量五官线条，保留人物与兔子之间的接触与视觉重心，脸颊带淡淡红晕，姿态安静治愈。\n\n色彩以奶油、杏橙和浅绿为主，用喷枪式软边过渡、粉彩颗粒与明亮扩散光表现温度；主体与背景用明度区分，避免锐利描边、高反差阴影和复杂背景。竖版 4:5 构图，角色相拥居中，四周柔和留白。画面不出现文字、水印与复杂道具。"
    },
    {
      id: "10",
      category: "IP 插画",
      mediaType: "图片",
      title: "童话绘本风 · 海边小镇",
      model: "豆包 4.0",
      ratio: "1:1",
      clarity: "高清2K",
      refCount: 4,
      keyword: "海边小镇 · 绘本插画",
      palette: ["#2f6fb0", "#f4f1ea"],
      cover: "assets/ai-create/cases/case10.jpg",
      references: [
        "assets/ai-create/cases/case10_ref1.jpg",
        "assets/ai-create/cases/case10_ref2.jpg",
        "assets/ai-create/cases/case10_ref3.jpg",
        "assets/ai-create/cases/case10_ref4.jpg"
      ],
      video: null,
      duration: null,
      durationSec: null,
      prompt: "将一座依弯曲海岸线而建的白墙橙顶海边小镇画成富有想象力的绘本插画。用俯视视角组织弯曲的海岸线、错落房屋与散落的小人物，让一只夸张放大的白色海鸟与海浪形成相似轮廓。\n\n以钴蓝、暖白和草绿建立大色块，用橙黄小面积点亮；用不透明水粉、干刷笔触和细小纸纹表达手绘质感。保留清楚的形状与阅读动线，画面有趣、轻盈，避免写实材质和机械对称。1:1 方形构图，小镇沿弯海岸铺陈，海面留出透气区域。画面不出现文字、品牌标志与水印。"
    },
    {
      id: "13",
      category: "办公场景",
      mediaType: "图片",
      title: "浅色科技风 · AI 主题 PPT 封面",
      model: "GPT-Image-2",
      ratio: "16:9",
      clarity: "高清2K",
      refCount: 4,
      keyword: "AI 主题 · PPT 封面",
      palette: ["#3a6ea5", "#eef4fb"],
      cover: "assets/ai-create/cases/case13.jpg",
      references: [
        "assets/ai-create/cases/case13_ref1.jpg",
        "assets/ai-create/cases/case13_ref2.jpg",
        "assets/ai-create/cases/case13_ref3.jpg",
        "assets/ai-create/cases/case13_ref4.jpg"
      ],
      video: null,
      duration: null,
      durationSec: null,
      prompt: "为 AI 人工智能主题设计一张现代科技风 PPT 封面。使用大面积雾白与冰蓝背景，中央用清晰的深色几何图形（同心圆靶心与菱形星芒）代表主题，顶部保留标题空间。\n\n下方以浅蓝数据波形、简洁图表轮廓、半透明淡蓝色立体组件表现技术氛围；图表压低对比度，装饰控制在边缘与下方。整体轻质感、光影自然，避免霓虹描边、密集数值和多色渐变堆叠。16:9 宽幅构图，中央几何主体与下方图表呼应，上部留白用于标题、汇报人与日期排版。画面不出现真实文字、数值、Logo 与水印。"
    },
    {
      id: "17",
      category: "品牌节日",
      mediaType: "图片",
      title: "超现实摄影 · 夜空中的粉云",
      model: "Nano Banana 2",
      ratio: "4:3",
      clarity: "高清2K",
      refCount: 4,
      keyword: "粉云夜景 · 超现实摄影",
      palette: ["#e88bb0", "#1b2a4a"],
      cover: "assets/ai-create/cases/case17.jpg",
      references: [
        "assets/ai-create/cases/case17_ref1.jpg",
        "assets/ai-create/cases/case17_ref2.jpg",
        "assets/ai-create/cases/case17_ref3.jpg",
        "assets/ai-create/cases/case17_ref4.jpg"
      ],
      video: null,
      duration: null,
      durationSec: null,
      prompt: "以夜空中的粉色积云为灵感创作一张超现实摄影作品：一团巨大的粉色积云是视线中心，下方只留一枝逆光花朵的黑色剪影。以深海军蓝夜空衬托云体，云层结构真实，使用漫射的玫粉色高光与紫灰暗面；点缀少量微弱星光，保持简洁构图、适度胶片颗粒和从容留白。\n\n画面安静克制、超现实氛围明确，避免过强发光描边与高饱和杂色。横版 4:3 构图，粉云居于画面中上，剪影压在下方，四周留出可叠加标题的夜空区域。不出现文字、标志与水印。"
    },

    // ==================== 6 条视频案例（3 条 TCL 首尾帧实战 + 3 条场景案例） ====================
    {
      id: "v01",
      category: "品牌宣传",
      mediaType: "视频",
      title: "全球客服协同网络 · 结尾动画",
      model: "Seedance 2.5",
      ratio: "16:9",
      clarity: "1080p",
      refCount: 2,
      keyword: "首尾帧转场 · 全球客服协同",
      palette: ["#1e1b18", "#d49b35"],
      cover: "assets/ai-create/cases/vcase01_first.png",
      firstFrame: "assets/ai-create/cases/vcase01_first.png",
      lastFrame: "assets/ai-create/cases/vcase01_last.png",
      references: [
        "assets/ai-create/cases/vcase01_first.png",
        "assets/ai-create/cases/vcase01_last.png"
      ],
      video: "assets/ai-create/cases/vcase01.mp4",
      duration: "5s",
      durationSec: 5,
      prompt: "这两帧可以用于生成约 5 秒的结尾动画：\n1. 0–1.5 秒：用户放松看电视，工程师完成操作，金色对勾亮起。\n2. 1.5–3.5 秒：镜头持续后拉，两个场景逐渐缩小，金色连接线延伸，形成全球客服协同网络。\n3. 3.5–5 秒：金色地球稳定旋转后缓缓停下，左侧标题与推广语渐显，画面定格。"
    },
    {
      id: "v02",
      category: "品牌宣传",
      mediaType: "视频",
      title: "TCLaw 全新升级 · 实业 AI 工作台",
      model: "Seedance 2.5",
      ratio: "16:9",
      clarity: "1080p",
      refCount: 2,
      keyword: "首尾帧 · 卡通 IP 科技工作台",
      palette: ["#3b82f6", "#ef4444"],
      cover: "assets/ai-create/cases/vcase02_first.png",
      firstFrame: "assets/ai-create/cases/vcase02_first.png",
      lastFrame: "assets/ai-create/cases/vcase02_last.png",
      references: [
        "assets/ai-create/cases/vcase02_first.png",
        "assets/ai-create/cases/vcase02_last.png"
      ],
      video: "assets/ai-create/cases/vcase02.mp4",
      duration: "5s",
      durationSec: 5,
      prompt: "场景：现代科技风格的创意工作场景。画面中心是一个卡通化的IP形象，坐在科技感十足的工作台前敲击键盘，背景是虚拟数据流动的动态场景，左侧配有主标题与动画效果的小三角形和箭头，副标题和问题文字悬浮在画面底部。\n动作风格：希望可以Q弹一些，可爱一些的动画效果，少用流光效果\n内容：画面中心的IP形象为一个带有科技感的拟人化卡通角色，面部表情生动且变化明显。起初角色专注地敲击键盘，随后面带笑容抬起头，目光明亮地望向屏幕上悬浮出现的软件logo，呈现一种欣喜与满足的情绪。周围数据元素（如数字、代码流、光点）轻微悬浮飘动，与角色动作动态交互。左侧主标题附近有一个动态小三角形与箭头，带有渐变出场动画效果，吸引观众目光，同时副标题（企业AI统一入口）加入出场的动态过渡效果。"
    },
    {
      id: "v03",
      category: "IP 插画",
      mediaType: "视频",
      title: "卡通 IP 动效 · 社交媒体循环贴纸",
      model: "Seedance 2.0",
      ratio: "4:3",
      clarity: "720p",
      refCount: 2,
      keyword: "首尾帧 · IP 循环动效",
      palette: ["#6366f1", "#fde047"],
      cover: "assets/ai-create/cases/vcase03_first.jpg",
      firstFrame: "assets/ai-create/cases/vcase03_first.jpg",
      lastFrame: "assets/ai-create/cases/vcase03_last.jpg",
      references: [
        "assets/ai-create/cases/vcase03_first.jpg",
        "assets/ai-create/cases/vcase03_last.jpg"
      ],
      video: "assets/ai-create/cases/vcase03.mp4",
      duration: "5s",
      durationSec: 5,
      prompt: "场景：一个卡通风格的室内场景，背景为柔和渐变的彩色墙面，地面是浅灰色木地板。在画面中央摆放着一个可爱的卡通IP形象，周围点缀着几个漂浮的小元素，例如气泡、星星、爱心等，位置随机分布，但整体保持均衡。\n内容：画面主体是一个卡通IP形象，它拥有圆润的身体轮廓，夸张的表情，正在轻轻摇头晃脑，呈现出轻松愉悦的动态效果。IP形象头部和身体上下微微浮动，周围的装饰元素如气泡、星星和爱心也在轻微地浮动，仿佛受到了微风的吹动。整个画面让人感受到一种动感与活力，适合用于循环播放动画。\n色调：色彩以明亮的粉色、黄色和蓝绿色为主，搭配适量的白色和灰色作为中性色，构图清新简洁。光影柔和流畅，动画效果自然连贯，画面风格贴近现代卡通设计，整体观感生动且富有趣味。\n用途：适用于社交媒体动态贴纸、短视频平台循环动画素材"
    },
    {
      id: "03",
      category: "电商带货",
      mediaType: "视频",
      title: "保湿精华 · 夜间护肤种草短视频",
      model: "Seedance 2.5",
      ratio: "9:16",
      clarity: "720p",
      refCount: 4,
      keyword: "精华 · 护肤短视频",
      palette: ["#c9d6ff", "#8fa8e8"],
      cover: "assets/ai-create/cases/case03.jpg",
      firstFrame: "assets/ai-create/cases/case03_ref1.jpg",
      lastFrame: "assets/ai-create/cases/case03_ref4.jpg",
      references: [
        "assets/ai-create/cases/case03_ref1.jpg",
        "assets/ai-create/cases/case03_ref2.jpg",
        "assets/ai-create/cases/case03_ref3.jpg",
        "assets/ai-create/cases/case03_ref4.jpg"
      ],
      video: "assets/ai-create/cases/case03.mp4",
      duration: "10s",
      durationSec: 10,
      prompt: "竖版护肤带货短视频，时长约 10 秒。开篇微距镜头对准一只深蓝色玻璃精华瓶，胶头滴管缓缓吸起透明精华，一滴精华悬垂后落在摊开的手背上，质地清透、微微拉丝并带有光泽。随后镜头随指尖轻拍涂抹上脸的动作缓慢推近，聚焦手背与脸颊皮肤的水润光泽；背景为深夜柔光梳妆台，暖白色灯串与瓶瓶罐罐做圆形散景虚化，整体节奏舒缓、色调清透偏冷，烘托夜间修护氛围。\n\n需要体现保湿修护、质地清爽不黏腻、吸收快、夜间使用舒适等卖点。结尾画面定格在产品瓶身与一滴水珠的特写，预留顶部与底部文案、字幕安全区。全程不出现清晰真人正脸、不使用夸张特效与闪白，画面干净无品牌标识与水印。"
    },
    {
      id: "08",
      category: "品牌节日",
      mediaType: "视频",
      title: "跨年倒计时 · 暖光氛围短片",
      model: "Seedance 2.5",
      ratio: "9:16",
      clarity: "720p",
      refCount: 4,
      keyword: "跨年 · 氛围短片",
      palette: ["#f6c453", "#355070"],
      cover: "assets/ai-create/cases/case08.jpg",
      firstFrame: "assets/ai-create/cases/case08_ref1.jpg",
      lastFrame: "assets/ai-create/cases/case08_ref4.jpg",
      references: [
        "assets/ai-create/cases/case08_ref1.jpg",
        "assets/ai-create/cases/case08_ref2.jpg",
        "assets/ai-create/cases/case08_ref3.jpg",
        "assets/ai-create/cases/case08_ref4.jpg"
      ],
      video: "assets/ai-create/cases/case08.mp4",
      duration: "8s",
      durationSec: 8,
      prompt: "竖版跨年氛围短片，时长约 8 秒。开篇近景是一串暖金色小灯串在夜色中轻轻摇曳，镜头随灯光缓缓上摇，远处城市天际线楼宇依次亮起灯火，深蓝夜空中绽放柔和的烟花散景，画面下方两只手各持香槟杯轻轻相碰，杯中气泡上升。整体色调暖金与深蓝对比，节奏舒缓浪漫，颗粒感细腻，灯光散景柔和不刺眼。\n\n结尾画面定格在灯火璀璨的城市上空与烟花绽放，预留倒计时数字与祝福语字幕区。全程不出现清晰人脸特写、不出现品牌标识，不使用夸张爆炸特效与快速闪切，画面氛围温暖有仪式感。"
    },
    {
      id: "22",
      category: "年底年报运营",
      mediaType: "视频",
      title: "年度高光回顾 · 数据短片",
      model: "Seedance 2.5",
      ratio: "16:9",
      clarity: "1080p",
      refCount: 4,
      keyword: "年度回顾 · 高光短片",
      palette: ["#0b2545", "#8d99ae"],
      cover: "assets/ai-create/cases/case22.jpg",
      firstFrame: "assets/ai-create/cases/case22_ref1.jpg",
      lastFrame: "assets/ai-create/cases/case22_ref4.jpg",
      references: [
        "assets/ai-create/cases/case22_ref1.jpg",
        "assets/ai-create/cases/case22_ref2.jpg",
        "assets/ai-create/cases/case22_ref3.jpg",
        "assets/ai-create/cases/case22_ref4.jpg"
      ],
      video: "assets/ai-create/cases/case22.mp4",
      duration: "12s",
      durationSec: 12,
      prompt: "横版年度高光回顾短片，16:9，时长约 12 秒。深蓝与金色配色，深色背景上年度里程碑卡片、时间节点与数据曲线元素依次浮现排布，穿插工作会议、项目上线、团队合影等占位场景画面，镜头平稳推拉、卡片依次亮起，结尾所有元素汇聚为统一年度主题画面。\n\n整体庄重有回顾感，节奏由缓到收，金色点缀提升仪式感。画面预留字幕与标题区，不出现真实公司标识、真实人脸特写与具体年度数字；场景为通用办公与团队画面，图表为抽象占位，氛围温暖且有成就感。"
    }
  ],
  screens: [
    {
      id: "home-image",
      shortTitle: "首页 · 图像",
      title: "AI创作工作台首页（图像模式）",
      image: "assets/ai-create/designs/01-home.png",
      summary: "默认进入图像生成模式：上方固定标题与创作输入框，下方直接衔接 9 条真实图片案例瀑布流（不设分类筛选条）。",
      pins: [
        { id: "ai-top-tabs", n: 1, title: "顶部工作台页签切换", ver: "1211", body: "与行动工作台、智能流程工作台平级切换；左侧一级菜单「流程工作台」与「历史任务」保持线上宿主结构一致。" },
        { id: "ai-hero-title", n: 2, title: "固定欢迎标题与装饰视觉", ver: "1211", body: "居中展示主标题「你的 AI设计师 ✨」、副标题「今天有什么可以帮你？」及右侧漂浮创意媒体图标组。" },
        { id: "ai-img-upload", n: 3, title: "参考图上传入口", ver: "1211", body: "空态在输入框左侧展示 56×56 上传槽；传入图片或「做同款」带入原图后转为上下两段排布并保留末尾追加位（上限 4 张）。" },
        { id: "ai-mode-switch", n: 4, title: "图像 / 视频互斥切换", ver: "1211", body: "默认选中「图像」。切换时保留已写提示词，参数重置为目标模式默认值，且下方案例瀑布流同步切换为对应媒体类型。" },
        { id: "ai-img-params", n: 5, title: "图像默认参数条", ver: "1211", body: "默认展示「模型 Nano Banana 2」与「1:1 | 高清2K」；点击任意项在下方弹出对应参数设置浮层。" },
        { id: "ai-send-btn", n: 6, title: "发送调用 TCLaw 能力", ver: "1211", body: "提示词去空白后为空时置灰禁用；点击发送后打包参数调用 TCLaw 生图/生视频能力并切入标准默认对话流。" },
        { id: "ai-waterfall-grid", n: 7, title: "图像案例瀑布流（9 条）", ver: "1211", body: "设计稿截图直接瀑布流排布，无分类筛选条。悬停放大展示底部「做同款」；点击卡片空白区打开详情弹窗，点「做同款」直接回填。" }
      ]
    },
    {
      id: "home-video",
      shortTitle: "视频模式",
      title: "视频生成模式与视频瀑布流",
      image: "assets/ai-create/designs/03-video-mode.png",
      summary: "切换至「视频」模式后，上传槽变为「首帧 ⇄ 尾帧」，占位文案与参数切换为视频默认值，下方瀑布流同步展示 6 条视频案例。",
      pins: [
        { id: "ai-vid-frames", n: 1, title: "首帧 ⇄ 尾帧双上传槽", ver: "1211", body: "仅提供首帧与尾帧 2 个槽位，支持单传或双传；点击中间「⇄」按钮可一键互换首尾帧图片。" },
        { id: "ai-vid-mode", n: 2, title: "视频模式提示词区", ver: "1211", body: "占位文案切换为「输入文字，描述你想创作的画面内容。」；从图像切换过来时保留已输入文本，不清空。" },
        { id: "ai-vid-params", n: 3, title: "视频默认参数条", ver: "1211", body: "默认展示「模型 Seedance 2.5」、「1:1 | 720p」与「5s」，支持分别点击展开视频模型、分辨率比例与时长滑杆。" },
        { id: "ai-vid-waterfall", n: 4, title: "视频案例瀑布流（6 条）", ver: "1211", body: "合并 3 条 TCL 首尾帧实战视频与 3 条场景短视频。支持静音循环/悬停播放预览、时长角标及悬停「做同款」。" }
      ]
    },
    {
      id: "image-params",
      shortTitle: "图片输入与参数",
      title: "图片生成输入态、限高与参数浮层",
      image: "assets/ai-create/designs/02-image-mode.png",
      summary: "覆盖多图上传反馈、324px 最大高度内滚动、8 种比例与 2K/4K 及自定义宽高联动、6 款 SIT 接入图像模型切换。",
      pins: [
        { id: "ai-img-upload-states", n: 1, title: "多图上传态与上下两段布局", ver: "1211", body: "有参考图时缩略图排在文字上方，末尾保留「+」添加位（最多 4 张）。加载中不可删除、悬停底色加深；完成后悬停可预览或点「×」删除。" },
        { id: "ai-img-maxheight", n: 2, title: "文本增高与 324px 限高滚动", ver: "1211", body: "输入框随文本内容自动增高，最大高度 324px；超出后在文本框内部滚动，底部模式与参数工具条始终固定可见。" },
        { id: "ai-ratio-panel", n: 3, title: "比例、清晰度与宽高联动浮层", ver: "1211", body: "支持 8 种比例（1:1、21:9、16:9、4:3、3:2、3:4、9:16、9:21）、高清2K / 超清4K 分段切换，以及默认锁定比例联动的 W / H 像素输入。" },
        { id: "ai-model-panel", n: 4, title: "图像模型选择菜单（6 款）", ver: "1211", body: "按 SIT 接入清单展示 Nano Banana 2、豆包 5.0 Pro、豆包 5.5、豆包 4.0、GPT-Image-2.5、GPT-Image-2，附适用场景说明与选中蓝勾。" }
      ]
    },
    {
      id: "video-params",
      shortTitle: "视频输入与参数",
      title: "视频生成首尾帧与参数菜单",
      image: "assets/ai-create/designs/03-video-mode.png",
      summary: "视频模式沿用 324px 限高与上传反馈，扩展首尾帧互换、3 档分辨率、6 种视频比例、秒级时长滑杆及 2 款视频模型。",
      pins: [
        { id: "ai-vid-frame-states", n: 1, title: "首尾帧上传状态与快速互换", ver: "1211", body: "首帧/尾帧各自独立展示上传加载态、成功缩略图、悬停删除/预览，点击「⇄」即时对调首尾帧内容。" },
        { id: "ai-vid-res-panel", n: 2, title: "分辨率与视频比例浮层", ver: "1211", body: "支持 480p / 720p / 1080p 三档分段切换（默认 720p），以及 21:9、16:9、4:3、1:1、3:4、9:16 六种视频比例。" },
        { id: "ai-vid-dur-panel", n: 3, title: "视频时长滑杆浮层", ver: "1211", body: "支持 4s–12s 按秒拖动滑杆或输入数值微调（默认 5s），调整后即时同步至输入框底栏时钟标签。" },
        { id: "ai-vid-model-panel", n: 4, title: "视频模型选择菜单（2 款）", ver: "1211", body: "按 SIT 清单展示 Seedance 2.5（默认）与 Seedance 2.0；未接入或待定模型（如可灵 3.0 Omni）不在此处透出。" }
      ]
    },
    {
      id: "case-detail",
      shortTitle: "案例详情弹窗",
      title: "案例详情弹窗与做同款完整回填",
      image: "assets/ai-create/designs/04-case-detail.png",
      summary: "点击案例卡片打开遮罩详情弹窗：左侧预览成图或视频、左右切条，右侧查看原图悬停放大、复制提示词及一键「做同款」。",
      pins: [
        { id: "ai-modal-media", n: 1, title: "成稿预览与左右循环切换", ver: "1211", body: "图片案例展示高清大图，视频案例展示带控制条的 MP4 播放器；左右圆形箭头在当前类型案例列表内循环切换，支持 Esc 或右上「×」关闭。" },
        { id: "ai-modal-meta", n: 2, title: "参数标签与原图悬停放大", ver: "1211", body: "展示模型、比例、清晰度/分辨率、时长标签，以及「原图」缩略图组（视频标明首帧/尾帧）；鼠标悬停任意原图小图时上方浮出大图预览。" },
        { id: "ai-modal-copy", n: 3, title: "复制提示词", ver: "1211", body: "将完整提示词复制到系统剪贴板并给出轻量 Toast 反馈，不改变顶部创作输入框中的现有内容。" },
        { id: "ai-modal-remix", n: 4, title: "做同款（带入原图/首尾帧）", ver: "1211", body: "关闭弹窗并切换至对应模式，替换提示词、写入模型/比例/清晰度或分辨率/时长，并同步回填原图参考图或视频首尾帧，绝不自动发送。" },
        { id: "ai-modal-prompt", n: 5, title: "完整提示词展示卡", ver: "1211", body: "采用淡紫蓝底色滚动面板展示完整成稿提示词，支持长文滚动阅读与自由划选。" }
      ]
    },
    {
      id: "chat-handoff",
      shortTitle: "发送进入对话",
      title: "发送调用 TCLaw 能力并进入默认对话",
      image: "assets/ai-create/designs/01-home.png",
      summary: "点击发送后直接调用当前 TCLaw 能力并切入标准默认对话框，不再保留分立的图片/视频专属输入框。",
      pins: [
        { id: "ai-chat-user-msg", n: 1, title: "创作指令与参数消息包", ver: "1211", body: "用户发送的首条消息汇总本次提示词、参考原图/首尾帧缩略图及模型/比例/清晰度或时长参数，作为 TCLaw 调用上下文。" },
        { id: "ai-chat-ai-reply", n: 2, title: "TCLaw 调用生成能力反馈", ver: "1211", body: "复用 TCLaw 现有主对话能力（依据所选模型部署 ID 调度生图/生视频），在标准对话流中返回进度与成片结果卡片。" },
        { id: "ai-chat-default-input", n: 3, title: "统一回落默认对话框", ver: "1211", body: "进入对话页后底部直接展示 TCLaw 默认通用输入框，不再单独分设图片/视频创作框；多轮微调与二次创作均在默认对话内完成。" }
      ]
    }
  ],
  v1211Solution: {
    tagline: "让同事打开即用真实案例起手，通过精简可控的图像/视频双模式参数与「做同款（带原图/首尾帧）」回填，一键把结构化创作需求交由 TCLaw 默认对话能力完成生成与后续改图。",
    highlights: [
      { value: "9 图 + 6 视频", label: "模式联动瀑布流案例" },
      { value: "6 图 + 2 视频模型", label: "SIT 实测接入清单" },
      { value: "进默认对话", label: "调用 TCLaw 统一能力" }
    ],
    inputComparisonTable: [
      {
        item: "默认模式与占位文案",
        imageRule: "默认进入「图像」模式；占位文案：「输入提示词，开始你的创作」。",
        videoRule: "切换「视频」后激活；占位文案：「输入文字，描述你想创作的画面内容。」"
      },
      {
        item: "图片/帧上传槽",
        imageRule: "左侧单入口（支持多图，上限 4 张）；有图后变为文字上方横向缩略图条 + 末尾追加位，支持 loading 锁定与右上「×」删除。",
        videoRule: "固定「首帧 ⇄ 尾帧」双上传槽，可单传或双传；支持各自删除与点击「⇄」一键互换首尾帧。"
      },
      {
        item: "输入框高度规则",
        imageRule: "随文本行数自动增高，最大高度 324px；超出后文本框内滚动，底部工具条常驻可见。",
        videoRule: "与图片模式一致（最大高度 324px，框内滚动，底部工具条常驻）。"
      },
      {
        item: "核心参数下拉",
        imageRule: "模型（默认 Nano Banana 2）、比例（8 种 + 自定义 W/H 锁定联动）、清晰度（高清2K / 超清4K，默认 2K）。",
        videoRule: "模型（默认 Seedance 2.5）、分辨率（480p / 720p / 1080p，默认 720p）、视频比例（6 种，默认 1:1）、时长滑杆（4s–12s，默认 5s）。"
      },
      {
        item: "模式互切表现",
        imageRule: "切到视频时保留已输入提示词，参数重置为视频默认值，下方瀑布流立即切为 6 条视频案例。",
        videoRule: "切回图像时保留已输入提示词，参数重置为图像默认值，下方瀑布流立即切为 9 条图片案例。"
      }
    ],
    remixMatrixTable: [
      { field: "生成模式", fromCard: "按案例类型自动切换为「图像」或「视频」", fromModal: "同左（先关闭弹窗，再切模式）" },
      { field: "提示词", fromCard: "替换为该案例完整提示词（覆盖未发送草稿）", fromModal: "同左" },
      { field: "模型 / 比例", fromCard: "写入案例指定模型与画面比例（图像同步换算 W/H）", fromModal: "同左" },
      { field: "清晰度 / 分辨率与时长", fromCard: "图像写入清晰度（2K/4K）；视频写入分辨率（480p–1080p）与时长（秒）", fromModal: "同左" },
      { field: "参考原图 / 首尾帧", fromCard: "图像案例带入原图（最多 4 张）；视频案例带入首帧与尾帧图", fromModal: "同左（用户可自由删除、替换或点击「⇄」互换）" },
      { field: "是否自动发送", fromCard: "绝不自动发送，滚动至顶部输入框由用户确认微调后再发送", fromModal: "绝不自动发送" }
    ],
    chatHandoffRules: [
      "发送校验：点击发送前对提示词执行 trim() 校验，纯空白不可发送；存在上传中（loading）图片时提示等待完成。",
      "直接调用 TCLaw 能力：点击发送后携带模式、模型部署 ID、提示词、比例、清晰度/分辨率、时长及原图/首尾帧文件，直接触发 TCLaw 现有生成任务，并在标准对话流中渲染用户指令卡与 AI 生成回复。",
      "不设分立对话框：进入对话后页面底部统一使用 TCLaw 默认通用对话框（不再保留图像/视频专属模式切换条与参数面板），后续多轮改图/续写均通过自然语言对话推进。",
      "返回入口：对话顶部提供返回入口可回到 AI创作工作台首页重新发起新创作任务。"
    ],
    dispatchPayloadTemplate: `mode: {image | video}
model: {下拉名称} ({MaaS 部署 ID})
ratio: {1:1 | 16:9 | 9:16 | ...}
quality: {图像: 高清2K / 超清4K + W×H px | 视频: 480p / 720p / 1080p}
duration: {仅视频: 4s–12s}
attachments: {图像: 原图数组[0..4] | 视频: { firstFrame, lastFrame }}
prompt: {用户编辑或做同款回填的完整提示词}
handoff: 触发 TCLaw 生图/生视频能力并进入默认通用对话框（不保留创作参数栏）`,
    acceptanceTable: [
      { area: "模式与瀑布流联动", rule: "进入默认图像模式展示 9 条图片案例（无分类筛选栏）；切换视频模式立即展示 6 条视频案例（3 条 TCL 首尾帧 + 3 条场景短视频），支持悬停静音播放。" },
      { area: "双模式输入与参数", rule: "验证 324px 限高滚动、多图上传上限 4 张、首尾帧互换「⇄」、8 种图像比例+2K/4K+W/H 锁定、视频 480p–1080p+6 种比例+4–12s 滑杆；模型下拉仅含 SIT 确认的 6 图 + 2 视频模型。" },
      { area: "做同款与详情弹窗", rule: "卡片悬停放大+做同款；弹窗支持大图/视频播放、左右切条、原图悬停放大、复制提示词；点击做同款完整带入提示词、参数及原图/首尾帧且不自动发送。" },
      { area: "发送进入默认对话", rule: "点击发送后带齐参数与参考图进入标准对话流并展示生成结果卡片，底部为 TCLaw 默认通用输入框，不出现分立图片/视频对话框。" }
    ]
  }
};
