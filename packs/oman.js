/* 数据包：阿曼（内置）
 * 想改内容只改这个文件，不用碰 app.js。
 */
registerPack({
  id: "oman",
  appName: "阿曼行前作战台",
  shortName: "阿曼",
  flag: "🇴🇲",
  tagline: "口语 · 翻译 · 阿语 · 助理技能 · 行前指南",
  builtin: true,
  remote: "./packs/oman.json",
  lang: { code: "ar", name: "阿拉伯语", native: "العربية", short: "阿语", speech: "ar-SA", ocr: "ara", dir: "rtl" },
  currency: { code: "OMR", name: "阿曼里亚尔", subunit: "baisa", decimals: 3, target: "CNY", targetSymbol: "¥" },
  geo: { lat: 23.588, lon: 58.382, tz: "Asia/Muscat", label: "马斯喀特" },
  ocrLangs: ["eng", "ara", "chi_sim"],
  newsRss: "https://www.timesofoman.com/feed",
  cardPresets: [
    ["Could you repeat that, please?", "请您重复一遍好吗？"],
    ["I am the chairman's assistant.", "我是董事长助理。"],
    ["Please take me to the airport.", "请送我去机场。"],
    ["No pork, please. Is this halal?", "请不要猪肉，这是清真吗？"],
    ["I have lost my passport.", "我的护照丢了。"],
    ["Assalamu alaikum", "愿平安降临于你"]
  ],

  version: "1.0.0",
  departure: "2027-01-05",
  destination: "马斯喀特 / 阿曼",

  emergency: [
    { label: "阿曼报警急救", value: "9999", note: "警察、消防、救护车统一号码" },
    { label: "驻阿曼使馆领保", value: "+968 99216747", note: "中国驻阿曼大使馆领事保护与协助" },
    { label: "外交部全球领保", value: "+86-10-12308", note: "24 小时应急热线" },
    { label: "外交部备用号码", value: "+86-10-65612308", note: "24 小时应急热线" }
  ],

  // 30 天冲刺计划：[主题, 任务1, 任务2, 任务3]
  planSeed: [
    ["建立发音基线", "跟读 10 个问候语并录音", "听读 5 段场景对话", "把出发日期和证件清单填好"],
    ["问候与自我介绍", "跟读「机场入境」全部句子", "背诵英阿问候各 5 句", "整理护照/签证扫描件"],
    ["航班与入境", "练习值机、行李、海关问答", "阿拉伯语字母 1–7", "确认航班与接机人信息"],
    ["酒店入住", "跟读「酒店入住」场景", "阿拉伯语字母 8–14", "预订可开票的酒店"],
    ["数字与时间", "朗读 0–20 的英文与阿语数字", "练习约时间、改时间", "记录对方工作时区（GMT+4）"],
    ["打车与路线", "跟读「打车出行」场景", "阿拉伯语字母 15–21", "下载离线地图与阿曼打车应用"],
    ["餐厅点餐", "跟读「餐厅用餐」场景", "阿拉伯语字母 22–28", "列出忌口与过敏清单"],
    ["会议开场", "跟读「商务会议」前 6 句", "复述会议议程英文表达", "准备双语名片"],
    ["会议讨论", "跟读「商务会议」后 6 句", "练习「请重复/请慢一点」", "整理公司英文介绍 3 句话"],
    ["谈判与议价", "跟读「谈判议价」场景", "练习数字与金额表达", "确认授权边界与报价底线"],
    ["董事长日程", "用英文复述一天行程", "阿拉伯语字母默写一遍", "制作每日行程模板"],
    ["翻译基本功", "练习 3 分钟交替传译", "记录 20 个专业术语", "准备会议记录模板"],
    ["司机技能", "完成出车检查清单演练", "学习阿曼交通要点", "确认租车/车辆与保险"],
    ["厨师技能", "学习清真与忌口要点", "掌握 10 个厨房词汇", "准备常用食材双语采购单"],
    ["电话沟通", "练习英文电话开场与转接", "阿语应急短语 10 句", "保存所有重要号码"],
    ["邮件与消息", "写 3 封英文商务短邮件", "阿语书写 0–20 数字", "设置邮件签名"],
    ["礼仪复习", "通读商务礼仪与着装指南", "跟读「客户拜访」场景", "准备适合气候的衣物清单"],
    ["文化习惯", "通读当地日常行为习惯", "练习咖啡礼仪对话", "了解斋月/节日时间"],
    ["场景串烧 1", "不看文本完成机场+酒店对话", "阿语短语测验 1 轮", "复盘错误发音"],
    ["场景串烧 2", "不看文本完成会议+谈判对话", "英阿互译 20 句", "复盘卡壳句子"],
    ["影子跟读", "选 5 句做 10 遍影子跟读", "录制 1 分钟自我介绍", "用实时翻译做一次模拟"],
    ["听辨训练", "盲听 10 句写原文", "阿语字母听辨测验", "检查翻译工具可用性"],
    ["长句拆分", "练习 5 个长难句的拆分与复述", "阿语长句跟读", "整理术语表 v2"],
    ["模拟会议", "全程英文模拟 15 分钟", "担任一次交替传译", "记录待改进点"],
    ["模拟出行", "英文指路+阿语确认", "模拟突发状况应急对话", "检查证件与保险"],
    ["模拟宴请", "英文祝酒/致谢", "阿语饮食禁忌表达", "复习咖啡与赠礼礼仪"],
    ["全真演练 1", "独立完成董事长一日助理流程", "回听所有录音挑错", "补齐行前清单"],
    ["全真演练 2", "英阿实时翻译连续 10 分钟", "阿语测验达到 80%", "确认落地网络与支付"],
    ["查漏补缺", "重练所有标红句子", "复习指南中的安全提醒", "备份文件到云端/邮箱"],
    ["出发前一天", "只做 10 分钟轻量跟读", "核对证件、机票、行程、电话", "早睡，保持状态"]
  ],

  scenarios: [
    {
      id: "airport", icon: "✈️", title: "机场入境", desc: "值机、海关、接机",
      lines: [
        { en: "Good morning. May I see your passport and boarding pass, please?", zh: "早上好，请出示护照和登机牌。", ar: "صباح الخير. هل يمكنني رؤية جواز سفركم وبطاقة الصعود؟", tip: "boarding pass 重音在 BOARD" },
        { en: "Here you are. I'm here on a business visit.", zh: "给您。我是来出差的。", ar: "تفضل. أنا هنا في زيارة عمل.", tip: "on business = 出差" },
        { en: "How long will you be staying in Oman?", zh: "您将在阿曼停留多久？", ar: "كم مدة إقامتكم في عُمان؟", tip: "staying 拖长元音" },
        { en: "About two weeks. I'll be staying in Muscat.", zh: "大约两周，住在马斯喀特。", ar: "حوالي أسبوعين. سأقيم في مسقط.", tip: "about 约等于 around" },
        { en: "Do you have the return ticket and hotel booking?", zh: "您有返程机票和酒店订单吗？", ar: "هل لديكم تذكرة العودة وحجز الفندق؟", tip: "准备好电子备份" },
        { en: "Yes, here is the confirmation on my phone.", zh: "有的，这是手机上的确认单。", ar: "نعم، هذا التأكيد على هاتفي.", tip: "提前截图，避免没网" },
        { en: "Please fill in this arrival card.", zh: "请填写这张入境卡。", ar: "من فضلك املأ بطاقة الوصول هذه.", tip: "fill in 填满；fill out 填写（美式）" },
        { en: "Thank you. Have a pleasant stay.", zh: "谢谢，祝您旅途愉快。", ar: "شكراً لكم. أتمنى لكم إقامة ممتعة.", tip: "回应：Thank you, I will." }
      ]
    },
    {
      id: "hotel", icon: "🏨", title: "酒店入住", desc: "前台、房间、账单",
      lines: [
        { en: "I have a reservation under the name of Chen.", zh: "我用陈的名字订了房。", ar: "لدي حجز باسم تشين.", tip: "under the name of = 以…名义" },
        { en: "Could I have a quiet room, away from the elevator?", zh: "能给我一间远离电梯的安静房间吗？", ar: "هل يمكنني الحصول على غرفة هادئة بعيداً عن المصعد؟", tip: "quiet /ˈkwaɪət/" },
        { en: "What time is check-out?", zh: "几点退房？", ar: "ما وقت المغادرة؟", tip: "check-out 名词；check out 动词" },
        { en: "Is breakfast included?", zh: "含早餐吗？", ar: "هل الإفطار مشمول؟", tip: "included 包含" },
        { en: "The air conditioning isn't working.", zh: "空调不工作。", ar: "مكيف الهواء لا يعمل.", tip: "报修常用句" },
        { en: "Could you send someone to fix it, please?", zh: "能派人来修一下吗？", ar: "هل يمكنكم إرسال شخص لإصلاحه؟", tip: "礼貌请求万能句" },
        { en: "I'd like to pay by card. Could I have an invoice?", zh: "我想刷卡，能开发票吗？", ar: "أود الدفع بالبطاقة. هل يمكنني الحصول على فاتورة؟", tip: "invoice 重音在 VOICE" },
        { en: "Could you keep my luggage until 6 p.m.?", zh: "能把行李寄存到下午 6 点吗？", ar: "هل يمكنكم الاحتفاظ بأمتعتي حتى الساعة السادسة مساءً؟", tip: "luggage 不可数" }
      ]
    },
    {
      id: "meeting", icon: "💼", title: "商务会议", desc: "开场、议程、确认",
      lines: [
        { en: "Good morning, everyone. Thank you for joining today's meeting.", zh: "大家早上好，感谢参加今天的会议。", ar: "صباح الخير جميعاً. شكراً لانضمامكم إلى اجتماع اليوم.", tip: "开场先停顿一秒" },
        { en: "Let's go through the agenda first.", zh: "我们先过一遍议程。", ar: "دعونا نستعرض جدول الأعمال أولاً.", tip: "go through = 逐项过" },
        { en: "Could you briefly introduce your team?", zh: "能简要介绍您的团队吗？", ar: "هل يمكنكم التعريف بفريقكم باختصار؟", tip: "briefly 简短地" },
        { en: "Could you speak a little more slowly, please?", zh: "请您说慢一点好吗？", ar: "هل يمكنكم التحدث ببطء أكثر؟", tip: "不会就立刻请对方重复" },
        { en: "Sorry, could you repeat that last point?", zh: "抱歉，能重复最后一点吗？", ar: "عذراً، هل يمكنكم تكرار النقطة الأخيرة؟", tip: "repeat 后半句降调" },
        { en: "Just to confirm, you mean the delivery will be in March?", zh: "确认一下，您是说三月交货？", ar: "للتأكيد فقط، هل تعني أن التسليم سيكون في مارس؟", tip: "Just to confirm 极高频" },
        { en: "I see your point. Let me check with our head office.", zh: "我明白您的意思，我向总部确认一下。", ar: "أفهم وجهة نظركم. دعني أتحقق مع مكتبنا الرئيسي.", tip: "先共情再拖延" },
        { en: "Shall we take a ten-minute break?", zh: "我们休息十分钟好吗？", ar: "هل نأخذ استراحة لعشر دقائق؟", tip: "Shall we 提议" },
        { en: "Let's summarize the action items.", zh: "我们总结一下待办事项。", ar: "دعونا نلخص مهام المتابعة.", tip: "action items = 待办" },
        { en: "I'll send the minutes by email this afternoon.", zh: "今天下午我把会议纪要发到邮箱。", ar: "سأرسل محضر الاجتماع بالبريد هذا المساء.", tip: "minutes = 会议纪要（复数）" }
      ]
    },
    {
      id: "visit", icon: "🤝", title: "客户拜访", desc: "寒暄、参观、告辞",
      lines: [
        { en: "Thank you for receiving us. Your office is impressive.", zh: "感谢接待，您的办公室很棒。", ar: "شكراً لاستقبالنا. مكتبكم رائع.", tip: "寒暄 1–2 分钟再谈正事" },
        { en: "How was your journey? I hope the traffic was not too bad.", zh: "路上还顺利吗？希望没堵车。", ar: "كيف كانت رحلتكم؟ أتمنى ألا تكون الزحمة شديدة.", tip: "中东常见寒暄" },
        { en: "Please, help yourself to some coffee and dates.", zh: "请自便，喝点咖啡吃些椰枣。", ar: "تفضلوا بتناول القهوة والتمور.", tip: "阿曼咖啡礼仪：右手接杯" },
        { en: "This is my colleague, who will take notes today.", zh: "这位是我的同事，今天负责记录。", ar: "هذا زميلي، الذي سيدوّن الملاحظات اليوم.", tip: "take notes 记录" },
        { en: "May I take a photo here?", zh: "这里可以拍照吗？", ar: "هل يمكنني التقاط صورة هنا؟", tip: "军事/政府设施不要拍" },
        { en: "We are very interested in a long-term partnership.", zh: "我们对长期合作非常感兴趣。", ar: "نحن مهتمون جداً بشراكة طويلة الأمد.", tip: "long-term 连读" },
        { en: "Thank you for your time. We should let you get back to work.", zh: "感谢您抽时间，不打扰您工作了。", ar: "شكراً لوقتكم. يجب أن نترككم تعودون إلى عملكم.", tip: "体面告辞" },
        { en: "We look forward to seeing you in Muscat.", zh: "期待在马斯喀特见到您。", ar: "نتطلع إلى لقائكم في مسقط.", tip: "look forward to + doing" }
      ]
    },
    {
      id: "negotiation", icon: "📑", title: "谈判议价", desc: "报价、条件、让步",
      lines: [
        { en: "Could you walk us through the quotation?", zh: "能带我们过一遍报价吗？", ar: "هل يمكنكم شرح العرض تفصيلياً؟", tip: "walk through = 逐项讲解" },
        { en: "The price is above our budget at this stage.", zh: "这个价格超出我们目前的预算。", ar: "السعر أعلى من ميزانيتنا في هذه المرحلة.", tip: "at this stage 委婉" },
        { en: "Is there any flexibility on the payment terms?", zh: "付款条件有商量余地吗？", ar: "هل هناك مرونة في شروط الدفع؟", tip: "避免直接说 too expensive" },
        { en: "What would be the minimum order quantity?", zh: "最小起订量是多少？", ar: "ما هو الحد الأدنى لكمية الطلب؟", tip: "MOQ 行业术语" },
        { en: "If we increase the volume, could you review the price?", zh: "如果增加数量，能重新审视价格吗？", ar: "إذا زدنا الكمية، هل يمكنكم مراجعة السعر؟", tip: "用条件句换让步" },
        { en: "That works for us, provided delivery is on time.", zh: "我们可以接受，前提是按时交货。", ar: "هذا يناسبنا، بشرط الالتزام بالتسليم في الموعد.", tip: "provided = 前提是" },
        { en: "Let's put the agreed points in writing.", zh: "我们把达成一致的要点写下来。", ar: "دعونا نكتب النقاط المتفق عليها.", tip: "阿曼商务重书面确认" },
        { en: "We'll get back to you by tomorrow noon.", zh: "我们明天中午前回复您。", ar: "سأرد عليكم بحلول ظهر الغد.", tip: "给明确时间点" }
      ]
    },
    {
      id: "restaurant", icon: "🍽️", title: "餐厅用餐", desc: "点餐、忌口、结账",
      lines: [
        { en: "A table for two, please.", zh: "两位，谢谢。", ar: "طاولة لشخصين من فضلك.", tip: "不需要说 two people" },
        { en: "Could I see the menu, please?", zh: "能看看菜单吗？", ar: "هل يمكنني رؤية القائمة؟", tip: "menu 重音在 MENU" },
        { en: "I don't eat pork. Is this dish halal?", zh: "我不吃猪肉，这道菜是清真的吗？", ar: "لا آكل لحم الخنزير. هل هذا الطبق حلال؟", tip: "阿曼禁猪肉" },
        { en: "I have a nut allergy. Could you check the ingredients?", zh: "我对坚果过敏，能核对配料吗？", ar: "لدي حساسية من المكسرات. هل يمكنكم مراجعة المكونات؟", tip: "allergy 重音在 AL" },
        { en: "I'll have the grilled chicken and a glass of water.", zh: "我要烤鸡和一杯水。", ar: "سأطلب الدجاج المشوي وكوباً من الماء.", tip: "I'll have = 我要点" },
        { en: "Could we have the bill, please?", zh: "请结账。", ar: "هل يمكننا الحصول على الفاتورة؟", tip: "bill 英式；check 美式" },
        { en: "Is service included?", zh: "含服务费吗？", ar: "هل الخدمة مشمولة؟", tip: "看清账单再付" },
        { en: "Thank you, the food was excellent.", zh: "谢谢，菜很棒。", ar: "شكراً، الطعام كان ممتازاً.", tip: "适度赞美" }
      ]
    },
    {
      id: "driver", icon: "🚗", title: "打车出行", desc: "目的地、停车、路况",
      lines: [
        { en: "Could you take me to the airport, please?", zh: "请送我去机场。", ar: "هل يمكنك أخذي إلى المطار؟", tip: "take me to 万能句" },
        { en: "How long does it take from here?", zh: "从这里过去要多久？", ar: "كم يستغرق الأمر من هنا؟", tip: "不要说 how long time" },
        { en: "Please follow the navigation; I'll share the pin.", zh: "请跟着导航，我把定位发给您。", ar: "من فضلك اتبع الخريطة، سأرسل لك الموقع.", tip: "pin = 定位点" },
        { en: "Please stop here. I'll be back in ten minutes.", zh: "请停这里，我十分钟后回来。", ar: "توقف هنا من فضلك. سأعود بعد عشر دقائق.", tip: "metered parking 收费停车" },
        { en: "Is parking allowed here?", zh: "这里能停车吗？", ar: "هل مسموح الوقوف هنا؟", tip: "看路缘颜色标识" },
        { en: "Could you turn on the air conditioning?", zh: "能开一下空调吗？", ar: "هل يمكنك تشغيل مكيف الهواء؟", tip: "阿曼常年炎热" },
        { en: "Please keep the windows closed, it's dusty outside.", zh: "请关窗，外面有沙尘。", ar: "من فضلك أغلق النوافذ، هناك غبار بالخارج.", tip: "沙尘天气常见" },
        { en: "Keep the change, thank you.", zh: "不用找零了，谢谢。", ar: "احتفظ بالباقي، شكراً.", tip: "小额小费可接受" }
      ]
    },
    {
      id: "emergency", icon: "🚨", title: "紧急应对", desc: "就医、遗失、报警",
      lines: [
        { en: "Excuse me, I need help. Could you call an ambulance?", zh: "打扰一下，我需要帮助，能叫救护车吗？", ar: "عذراً، أحتاج مساعدة. هل يمكنك الاتصال بالإسعاف؟", tip: "阿曼报警急救 9999" },
        { en: "I've lost my passport. Where is the nearest police station?", zh: "我护照丢了，最近的警局在哪？", ar: "فقدت جواز سفري. أين أقرب مركز شرطة؟", tip: "先报警拿报案记录" },
        { en: "I need to contact the Chinese Embassy.", zh: "我需要联系中国大使馆。", ar: "أحتاج إلى الاتصال بالسفارة الصينية.", tip: "+968 99216747" },
        { en: "I'm not feeling well. My stomach hurts.", zh: "我不舒服，胃疼。", ar: "أنا لا أشعر بحالة جيدة. يؤلمني المعدة.", tip: "说清症状与位置" },
        { en: "Do you speak English? I don't speak much Arabic.", zh: "您说英语吗？我阿语不太好。", ar: "هل تتحدث الإنجليزية؟ أنا لا أتحدث العربية كثيراً.", tip: "先表明语言障碍" },
        { en: "Please write the address down for me.", zh: "请把地址写给我。", ar: "من فضلك اكتب لي العنوان.", tip: "文字比口语可靠" },
        { en: "This is my hotel's business card.", zh: "这是我酒店的名片。", ar: "هذه بطاقة فندقي.", tip: "名片随身带" },
        { en: "Thank you for your help.", zh: "谢谢您的帮助。", ar: "شكراً لمساعدتكم.", tip: "保持冷静礼貌" }
      ]
    }
  ],

  alphabet: [
    ["ا", "ألف", "Alif", "أحمد"], ["ب", "باء", "Ba", "باب"], ["ت", "تاء", "Ta", "تمر"],
    ["ث", "ثاء", "Tha", "ثلج"], ["ج", "جيم", "Jim", "جبل"], ["ح", "حاء", "Ha", "حمد"],
    ["خ", "خاء", "Kha", "خبز"], ["د", "دال", "Dal", "درهم"], ["ذ", "ذال", "Dhal", "ذهب"],
    ["ر", "راء", "Ra", "رجل"], ["ز", "زاي", "Za", "زيت"], ["س", "سين", "Sin", "سلام"],
    ["ش", "شين", "Shin", "شمس"], ["ص", "صاد", "Sad", "صباح"], ["ض", "ضاد", "Dad", "ضيف"],
    ["ط", "طاء", "Ta", "طعام"], ["ظ", "ظاء", "Dha", "ظهر"], ["ع", "عين", "Ain", "عُمان"],
    ["غ", "غين", "Ghain", "غداء"], ["ف", "فاء", "Fa", "فرس"], ["ق", "قاف", "Qaf", "قهوة"],
    ["ك", "كاف", "Kaf", "كتاب"], ["ل", "لام", "Lam", "لوح"], ["م", "ميم", "Mim", "ماء"],
    ["ن", "نون", "Nun", "نور"], ["ه", "هاء", "Ha", "هواء"], ["و", "واو", "Waw", "وليد"],
    ["ي", "ياء", "Ya", "يوم"]
  ],

  phraseGroups: [
    {
      title: "问候与礼貌", items: [
        ["السلام عليكم", "Assalamu alaikum", "愿平安降临于你（标准问候）"],
        ["وعليكم السلام", "Wa alaikum assalam", "也愿平安降临于你（回应）"],
        ["صباح الخير", "Sabah al-khair", "早上好"],
        ["مساء الخير", "Masa al-khair", "晚上好"],
        ["كيف حالك؟", "Kayf halak?", "你好吗？"],
        ["الحمد لله", "Alhamdulillah", "感谢真主（意为「我很好」）"],
        ["شكراً جزيلاً", "Shukran jazilan", "非常感谢"],
        ["من فضلك", "Min fadhlik", "请 / 麻烦你"],
        ["عذراً", "Udhran", "抱歉 / 打扰一下"],
        ["أهلاً وسهلاً", "Ahlan wa sahlan", "欢迎"],
        ["إلى اللقاء", "Ila al-liqa", "再见"],
        ["نعم / لا", "Naam / La", "是 / 不是"]
      ]
    },
    {
      title: "商务沟通", items: [
        ["أنا من الصين", "Ana min al-Sin", "我来自中国"],
        ["يسعدني لقاؤكم", "Yasudduni liqa'akum", "很高兴见到您"],
        ["هذه بطاقتي", "Hadhihi bitaqati", "这是我的名片"],
        ["هل يمكننا البدء؟", "Hal yumkinuna al-bad'?", "我们可以开始吗？"],
        ["ما جدول اليوم؟", "Ma jadwal al-yawm?", "今天的日程是什么？"],
        ["أحتاج إلى ترجمة", "Ahtaju ila tarjama", "我需要翻译"],
        ["تحدث ببطء من فضلك", "Tahaddath bitabbu' min fadhlik", "请说慢一点"],
        ["هل يمكنك التكرار؟", "Hal yumkinuka at-takrar?", "能重复一遍吗？"],
        ["فهمت", "Fahimt", "我明白了"],
        ["سأرسل التفاصيل بالبريد", "Sa'ursilu at-tafasil bil-bareed", "我会把详情发邮件"],
        ["اجتماع غداً التاسعة", "Ijtimaa' ghadan at-tasi'a", "明天九点开会"],
        ["الموافقة من المدير", "Al-muwafiqa min al-mudir", "需要经理批准"]
      ]
    },
    {
      title: "司机与出行", items: [
        ["إلى المطار من فضلك", "Ila al-matari min fadhlik", "请去机场"],
        ["إلى فندق ...", "Ila funduq ...", "去……酒店"],
        ["أين مكتب ...؟", "Ayna maktab ...?", "……办公室在哪？"],
        ["كم المسافة؟", "Kam al-masafa?", "有多远？"],
        ["هل يمكن الوقوف هنا؟", "Hal yumkin al-wuquf huna?", "这里能停车吗？"],
        ["محطة الوقود", "Mahattat al-waqud", "加油站"],
        ["الطريق مغلق", "At-tariq mughlaq", "道路封闭"],
        ["اتبع الخريطة", "Itba' al-kharita", "跟着导航"],
        ["انتبه!", "Intabih!", "小心！"],
        ["أنا سائق المدير", "Ana sa'iq al-mudir", "我是董事长的司机"]
      ]
    },
    {
      title: "厨房与餐饮", items: [
        ["أين المطبخ؟", "Ayna al-matbakh?", "厨房在哪？"],
        ["أحتاج إلى ماء", "Ahtaju ila ma'", "我需要水"],
        ["هل هذا لحم حلال؟", "Hal hadha lahm halal?", "这是清真肉吗？"],
        ["لا لحم الخنزير من فضلك", "La lahm al-khinzir min fadhlik", "请不要猪肉"],
        ["لدي حساسية من المكسرات", "Ladayya hassasiyyatun min al-mukassarat", "我对坚果过敏"],
        ["القهوة العربية من فضلك", "Al-qahwa al-arabiyya min fadhlik", "请来杯阿拉伯咖啡"],
        ["التمر مع القهوة", "At-tamru ma'a al-qahwa", "椰枣配咖啡"],
        ["كم السعر؟", "Kam as-si'r?", "多少钱？"],
        ["هل الدفع بالبطاقة؟", "Hal ad-daf'u bil-bitaka?", "能刷卡吗？"],
        ["الماء الساخن", "Al-ma' as-sakhin", "热水"]
      ]
    },
    {
      title: "应急与安全", items: [
        ["ساعدني من فضلك", "Sa'idni min fadhlik", "请帮帮我"],
        ["اتصل بالإسعاف", "Ittasil bil-is'af", "叫救护车"],
        ["اتصل بالشرطة", "Ittasil bil-shurta", "报警"],
        ["أنا مريض", "Ana marid", "我病了"],
        ["أين أقرب مستشفى؟", "Ayna aqrab mustashfa?", "最近的医院在哪？"],
        ["فقدت جواز سفري", "Faqadtu jawaz safari", "我护照丢了"],
        ["السفارة الصينية", "As-sifara as-siniyya", "中国大使馆"],
        ["خطر!", "Khatar!", "危险！"],
        ["اسمي ...", "Ismi ...", "我叫……"],
        ["أنا من الصين", "Ana min al-Sin", "我来自中国"]
      ]
    }
  ],

  numbers: [
    ["0", "صفر", "sifr"], ["1", "واحد", "wahid"], ["2", "اثنان", "ithnan"], ["3", "ثلاثة", "thalatha"],
    ["4", "أربعة", "arba'a"], ["5", "خمسة", "khamsa"], ["6", "ستة", "sitta"], ["7", "سبعة", "sab'a"],
    ["8", "ثمانية", "thamaniya"], ["9", "تسعة", "tis'a"], ["10", "عشرة", "'ashara"],
    ["11", "أحد عشر", "ahad 'ashar"], ["12", "اثنا عشر", "ithna 'ashar"], ["20", "عشرون", "'ishrun"],
    ["30", "ثلاثون", "thalathun"], ["100", "مئة", "mi'a"], ["1000", "ألف", "alf"]
  ],

  quiz: [
    { q: "「早上好」的阿拉伯语是？", options: ["صباح الخير", "مساء الخير", "شكراً"], answer: 0, note: "صباح = 早晨" },
    { q: "「谢谢」是？", options: ["عذراً", "شكراً", "نعم"], answer: 1, note: "شكراً shukran" },
    { q: "「请」是？", options: ["من فضلك", "إلى اللقاء", "خطر"], answer: 0, note: "字面：出于你的恩典" },
    { q: "字母 ا 的名称是？", options: ["باء", "ألف", "ميم"], answer: 1, note: "Alif" },
    { q: "「加油站」是？", options: ["محطة الوقود", "المطار", "الفندق"], answer: 0, note: "وقود = 燃料" },
    { q: "「我来自中国」是？", options: ["أنا من الصين", "أنا مريض", "أنا سائق"], answer: 0, note: "الصين = 中国" },
    { q: "「危险！」是？", options: ["عذراً", "خطر!", "أهلاً"], answer: 1, note: "Khatar" },
    { q: "数字 5 是？", options: ["خمسة", "سبعة", "تسعة"], answer: 0, note: "khamsa" },
    { q: "「这是清真肉吗？」是？", options: ["هل هذا لحم حلال؟", "كم السعر؟", "أين المطبخ؟"], answer: 0, note: "حلال = 合法/清真" },
    { q: "「愿平安降临于你」是？", options: ["السلام عليكم", "مساء الخير", "إلى اللقاء"], answer: 0, note: "标准穆斯林问候" }
  ],

  etiquetteQuiz: [
    { q: "在阿曼接食物或递东西，应该用哪只手？", options: ["左手", "右手", "随便哪只"], answer: 1, note: "左手视为不洁，用右手或双手" },
    { q: "阿拉伯咖啡喝够了，应该怎么做？", options: ["把杯子倒扣", "轻轻左右摇杯", "直接说不要"], answer: 1, note: "轻摇杯子表示不再添" },
    { q: "送商务礼物，下面哪个不合适？", options: ["茶叶", "文具", "酒"], answer: 2, note: "穆斯林宾客不饮酒，切勿送酒或猪肉制品" },
    { q: "坐下时哪种脚部姿势不礼貌？", options: ["双脚平放", "露出鞋底对着人", "双腿并拢"], answer: 1, note: "脚底朝人被视为冒犯" },
    { q: "拍当地人或政府建筑前应该？", options: ["先征得同意", "直接拍", "偷偷拍"], answer: 0, note: "军事、政府、检查站不要拍；拍人先问" },
    { q: "对方说 Inshallah，通常表示？", options: ["已经办好了", "希望如此，未必确定", "拒绝"], answer: 1, note: "不要当成已确认的承诺" },
    { q: "周日在中国是工作日，在阿曼通常？", options: ["也是工作日", "是周末", "全天休息"], answer: 0, note: "当地周末多为周五周六，周日多为工作日，仍建议逐日确认" },
    { q: "商务会谈更合适的开场是？", options: ["直接报价", "先问候寒暄几分钟", "先批评对方条件"], answer: 1, note: "阿曼商务重关系，先寒暄再谈正事" }
  ],

  assistant: {
    translator: {
      intro: "董事长助理的翻译角色：准确、完整、中立、保密。宁可请对方重复，也不要猜测。",
      checklist: [
        "会前拿到议程、参会人名单、公司英文名称和职务（董事长 = Chairman / President，按官方名片为准）",
        "准备双语术语表：产品、合同、财务、交付、法务关键术语",
        "准备会议记录模板：时间、出席人、议题、决定、待办、责任人、截止日",
        "设备：录音笔（征得同意）、充电宝、备用手机、离线词典",
        "口译时站位在董事长侧后方 1 米，声音清晰但不抢话",
        "每段 2–3 句一停，先记关键词再完整输出，不添加个人观点",
        "数字、金额、日期必须复述确认（'Let me confirm the figure: 1.5 million USD, correct?'）",
        "敏感信息不外传，录音和笔记按公司规定留存或销毁"
      ],
      templates: [
        { title: "会议纪要（中英双语）", body: "Meeting Minutes / 会议纪要\nDate / 日期:\nAttendees / 出席:\nAgenda / 议程:\nDecisions / 决定:\nAction Items / 待办（Owner / Deadline）:\nNext Meeting / 下次会议:" },
        { title: "请对方重复 / 放慢", body: "Could you repeat that last sentence, please?\nCould you say that a little more slowly?\nLet me confirm: you mean ___ , is that correct?" },
        { title: "董事长介绍（可替换）", body: "This is Mr. Chen, Chairman of ___ . He is responsible for strategic planning and international cooperation. Nice to meet you." }
      ],
      glossary: [
        ["董事长", "Chairman", "الرئيس"], ["总经理", "General Manager", "المدير العام"],
        ["合同", "Contract", "العقد"], ["报价", "Quotation", "العرض"],
        ["付款条件", "Payment terms", "شروط الدفع"], ["交货期", "Delivery time", "موعد التسليم"],
        ["质量标准", "Quality standard", "معيار الجودة"], ["合作协议", "Cooperation agreement", "اتفاقية التعاون"],
        ["会议纪要", "Meeting minutes", "محضر الاجتماع"], ["授权", "Authorization", "التفويض"]
      ]
    },
    driver: {
      intro: "在阿曼开车：靠右行驶、限速严格、安检点多、沙漠路段风险高。宁慢勿快。",
      checklist: [
        "出车前：证件（驾照/国际驾照/护照复印件）、保险、备胎、胎压、机油、玻璃水、空调",
        "车内常备：瓶装水、遮阳挡、纸巾、充电线、车载手机支架、急救包、灭火器",
        "靠右行驶；弯道、学校、环岛提前减速；注意行人优先",
        "市区限速常见 50–60 km/h，快速路 80–120 km/h，以路边标志为准；测速摄像头多",
        "全员系安全带；开车不打电话；酒精零容忍，绝对不要酒后驾驶",
        "遇到检查站：减速、摇窗、出示证件、配合检查，不要争辩或拍摄",
        "沙漠/郊区：油量过半就加满，不单车深入，带足水；沙暴时靠边停车开双闪",
        "夏季车内高温：不要把打火机、充电宝、饮料留在暴晒车内",
        "周五礼拜时间部分路段和店铺会短时关闭，行程留出余量",
        "停车：优先正规停车场；看清禁停标志；妇女儿童上下车选安全位置"
      ],
      templates: [
        { title: "每日出车检查（勾选）", body: "□ 证件 / 保险  □ 油量 ≥ 1/2  □ 胎压  □ 空调\n□ 水与急救包  □ 手机电量 / 支架  □ 目的地与备用路线\n□ 董事长行程时间表  □ 停车点确认" },
        { title: "突发情况处置", body: "事故：人先撤到护栏外 → 开双闪 → 打 9999 → 联系使馆/公司\n迷路：停到安全处 → 用离线地图或问加油站 → 不要随意掉头\n车辆故障：双闪 + 三角牌 → 联系租车公司/保险救援" }
      ],
      glossary: [
        ["机场", "Airport", "المطار"], ["酒店", "Hotel", "الفندق"],
        ["加油站", "Gas station", "محطة الوقود"], ["停车场", "Parking", "موقف السيارات"],
        ["环岛", "Roundabout", "الدوار"], ["限速", "Speed limit", "السرعة القصوى"],
        ["检查站", "Checkpoint", "نقطة التفتيش"], ["堵车", "Traffic jam", "الزحمة"],
        ["轮胎", "Tire", "إطار"], ["保险公司", "Insurance company", "شركة التأمين"]
      ]
    },
    chef: {
      intro: "阿曼饮食以清真为底线：禁猪肉、禁酒（ licensed 酒店除外），待客讲究咖啡与椰枣。",
      checklist: [
        "采购前确认：清真认证（حلال / Halal）、生产日期、冷链是否完整",
        "绝对避免猪肉及猪油成分；调味料、罐头、糖果也要看配料表",
        "酒精：穆斯林宾客不饮酒；即使酒店允许，也不要主动提供含酒精饮品或含酒精调味料",
        "素食/过敏：提前记录每位宾客的忌口（坚果、海鲜、乳制品、麸质）",
        "阿拉伯咖啡（Qahwa）：小杯、右手接、轻摇杯子表示「够了」；通常配椰枣",
        "用餐礼仪：右手取食；不要用左手递食物；不要盯着别人的盘子",
        "宴请流程：先问候→咖啡椰枣→正餐→茶/水果→致谢；留足社交时间",
        "厨房安全：生熟分开、熟食中心温度够、剩菜及时冷藏、冰块用净水",
        "随行药箱与肠胃药：异地饮食容易不适，提前准备常用非处方药",
        "采购清单双语化：肉类、蔬果、主食、调料、饮用水都写英文+阿语对照"
      ],
      templates: [
        { title: "忌口登记表", body: "姓名 / Name:\n过敏 / Allergy:\n不吃 / Avoid:\n宗教饮食要求 / Dietary requirement:\n紧急联系人 / Emergency contact:" },
        { title: "采购清单（双语）", body: "□ 水 Water / ماء\n□ 椰枣 Dates / تمور\n□ 咖啡 Coffee / قهوة\n□ 羊肉 Lamb / لحم الغنم\n□ 鸡肉 Chicken / دجاج\n□ 大米 Rice / أرز\n□ 蔬果 Vegetables & fruits / خضار وفواكه\n□ 调料 Spices / بهارات" }
      ],
      glossary: [
        ["厨房", "Kitchen", "المطبخ"], ["清真", "Halal", "حلال"],
        ["猪肉", "Pork", "لحم الخنزير"], ["椰枣", "Dates", "تمور"],
        ["阿拉伯咖啡", "Arabic coffee", "القهوة العربية"], ["水", "Water", "ماء"],
        ["冰箱", "Refrigerator", "ثلاجة"], ["过敏", "Allergy", "حساسية"],
        ["账单", "Bill", "الفاتورة"], ["餐厅", "Restaurant", "مطعم"]
      ]
    }
  },

  guides: [
    {
      id: "before", icon: "🧳", title: "行前清单与证件", blocks: [
        { t: "ul", items: [
          "护照有效期至少 6 个月以上，且空白签证页充足；护照首页、签证页、机票、酒店订单扫描件存手机 + 邮箱 + 云端各一份",
          "签证/落地签政策会变动：出发前务必以阿曼皇家警察官方 eVisa 网站或中国驻阿曼使馆发布为准，不要只依赖中介网站",
          "国际驾照/驾照翻译件、公司授权函、邀请函（商务）、名片（中英双语）",
          "保险：境外医疗 + 意外险，保单号与救援电话存在手机备忘录首页",
          "药品：常用感冒/肠胃/止痛药保留原包装 + 英文说明；含麻黄碱或受管制成分的药物提前核对阿曼海关规定",
          "支付：Visa/Mastercard 备卡 + 少量阿曼里亚尔（OMR）现金；国内手机卡开通国际漫游或准备当地 eSIM",
          "衣物：轻薄透气长袖长裤、防晒帽、墨镜、防晒霜；商务正装一套；室内空调很冷可带薄外套",
          "转换插头：阿曼常用英标三脚（Type G），电压 230V；准备 universal 转换头",
          "离线地图、离线翻译包、常用短语截图；充电宝随身携带不要托运"
        ]}
      ]
    },
    {
      id: "life", icon: "🏠", title: "生活注意事项", blocks: [
        { t: "ul", items: [
          "气候：5–10 月极热（常超 40°C），补水优先，避免正午长时间户外；12–2 月较舒适但早晚温差大",
          "公共场合：穿着保守，避免短裤背心；女性备围巾，进入清真寺需遮肩遮腿，部分区域需头巾",
          "饮食：禁猪肉、禁酒；非酒店/持牌场所不要携带或饮用酒精；斋月期间白天公共场合避免进食",
          "拍照：不要拍军事设施、政府建筑、检查站、港口敏感区域；拍当地人（尤其女性）前先征得同意",
          "左手视为不洁：递物、接食物、握手用右手或双手",
          "脚下禁忌：不要露出鞋底对着人，不要用脚指人；进屋脱鞋",
          "公共行为：不大声喧哗、不随地丢弃垃圾；情侣公开亲密举止不适宜",
          "药品与无人机：部分药物受管制，无人机需许可，携带前核实海关规定",
          "周五主麻礼拜时段商店与机构可能暂停营业，安排采购避开此时段",
          "沙尘与蚊虫：备口罩、眼药水、驱蚊用品；沙漠驾驶不单车夜行"
        ]}
      ]
    },
    {
      id: "business", icon: "🤝", title: "商务场合礼仪", blocks: [
        { t: "ul", items: [
          "问候：男性之间常说 Assalamu alaikum，轻握手（不要过猛），之后右手抚胸表示敬意；男性与女性一般只口头问候，等对方先伸手",
          "称呼：先头衔后姓氏（Mr. Ahmed / Sheikh ...），交换名片用右手或双手，认真看一眼再收好，不要随手塞口袋",
          "时间：约定时间后尽量准时，但阿曼人对时间弹性较大，等待 15–30 分钟属常见；准备耐心与备用行程",
          "沟通风格：委婉、重面子，避免当面直接否定或公开冲突；沉默是思考，不要急着填满",
          "会议：先寒暄再谈正事；重要事项书面确认（邮件纪要最稳妥）；决策链可能较长，需多层批准",
          "赠礼：不要送酒、猪肉制品或过于昂贵的礼物；通用选择是高品质茶叶、文具、中国特色小工艺品；用右手递送",
          "禁忌：不要用左手递物、不要脚底朝人、不要询问女性私人问题、不要在斋月白天当众进食",
          "着装：男士浅色长袖衬衫 + 西裤 + 皮鞋，重要场合西装领带；女士保守套装、长裙/长裤，遮肩遮膝，备围巾",
          "工作周：资料对周末说法不一（周五+周六 或 周四+周五），周日多为工作日；务必与接待方逐日确认",
          "语言：英语商务通用；关键数字、条款配阿拉伯语书面确认更稳妥"
        ]}
      ]
    },
    {
      id: "dress", icon: "👔", title: "穿什么：分场合清单", blocks: [
        { t: "ul", items: [
          "商务会谈：男士长袖衬衫（浅色）+ 西裤 + 皮带 + 皮鞋；正式场合加西装外套/领带；女士西装套裙或长裤套装，肩膝遮住，颜色素雅",
          "政府/大客户拜访：在上述基础上更保守，避免香水浓烈、夸张首饰与露趾鞋",
          "日常公共场合：长袖或过膝短袖 + 长裤/长裙；T 恤短裤仅建议在酒店泳池、海滩、健身房等场所",
          "清真寺参观：男士长裤不露踝；女士长裙/长裤 + 遮肩 + 头巾；进入前脱鞋",
          "沙漠/户外：浅色透气长袖长裤、宽檐帽、墨镜、防晒霜、围巾挡沙、结实鞋",
          "室内空调：商场/酒店冷气很足，随身薄外套或披肩",
          "鞋：正式皮鞋一双 + 舒适步行鞋一双；进地毯场所脱鞋，保持袜子干净",
          "配饰：手表与简单饰品即可；避免宗教符号、政治标识、过于昂贵的展示性首饰"
        ]}
      ]
    },
    {
      id: "safety", icon: "🛡️", title: "安全与使馆提醒", blocks: [
        { t: "ul", items: [
          "中国驻阿曼使馆 2025–2026 年多次提醒：密切关注地区局势与安全风险，减少不必要外出，避免前往敏感地区",
          "出行前关注航班动态，做好行程应急预案；遇航班变动主动与航空公司沟通，理性依法维权",
          "遇紧急情况：就地避险 → 拨打阿曼报警急救 9999 → 联系驻阿曼使馆领保 +968 99216747 → 外交部热线 +86-10-12308",
          "保存使馆地址与领事保护电话纸质版，手机没电时也能用",
          "涉海活动：注意海上安全预警，不乘无资质船只；沙漠活动不单车、不夜行、不脱离主路",
          "证件复印件与电子备份分离存放；护照丢失先报警取得记录，再联系使馆补办旅行证件",
          "不参与当地政治集会与示威，不拍摄军警与检查站，社交媒体谨慎发布敏感位置"
        ]}
      ]
    },
    {
      id: "device", icon: "📱", title: "手机与网络（按你的设备）", blocks: [
        { t: "ul", items: [
          "主力机用红米 Note 10 Pro：卡槽正常、支持实体 SIM 双卡与 VoLTE，4G 覆盖阿曼常用频段；落地买 Omantel / Ooredoo 游客 SIM 插它，应用也装在这台（Chrome 语音识别最稳）",
          "红米 Note 10 Pro 不支持 5G、也不支持 eSIM；iPhone X 同样不支持 eSIM，卡槽损坏后无法使用蜂窝网络，只能连 Wi‑Fi",
          "iPhone X 不要作为唯一通信工具：可连红米开的热点，当第二台设备看翻译/短语、拍照用；但电池老化和 iOS 停更使其不适合单独依赖",
          "如果你希望两台都能随时上网：带一个支持实体 SIM 或 eSIM 的随身 Wi‑Fi 路由器，两台手机连它；iPhone X 的 Wi‑Fi 功能正常可用",
          "国内卡可放红米第二卡槽（需先开通漫游并确认资费，建议关数据只留短信接收验证码）；当地卡放卡槽 1 走流量",
          "出发前在红米上下载好离线地图与常用短语截图；马斯喀特机场到达大厅没有免费 Wi‑Fi，办卡柜台在到达层",
          "「翻译」页的截图翻译可以把英文/阿文截图识别并翻译成中文；图片只在手机上处理。首次使用需联网加载引擎，识别不清时把原图发给 WorkBuddy 让我精读"
        ]}
      ]
    },
    {
      id: "money", icon: "💱", title: "货币、通讯与日用", blocks: [
        { t: "ul", items: [
          "货币：阿曼里亚尔 OMR，1 OMR = 1000 baisa；面额常见 1/5/10/20/50 OMR 纸币，辅币 5/10/25/50 baisa",
          "支付：信用卡在城市广泛可用；小摊、出租、小费备现金；大额消费保留刷卡小票",
          "小费：非强制；餐厅优秀服务可留 5–10%，出租车可四舍五入或少量零钱",
          "通讯：Omantel / Ooredoo 为本地主要运营商；你的红米 Note 10 Pro 与 iPhone X 均不支持 eSIM，请落地凭护照原件在机场柜台买实体游客 SIM，或用支持 SIM 的随身 Wi‑Fi 共享网络",
          "网络：部分社交/ VoIP 应用可能受限，重要沟通提前准备邮件与备用渠道",
          "电源：230V / 50Hz，英标 Type G 三脚插头为主，备万能转换头与插线板",
          "时间：GMT+4，比北京晚 4 小时；会议时间确认时区",
          "用水：城市自来水一般可饮用，但建议先喝瓶装水以免肠胃不适",
          "语言：阿拉伯语官方，英语在商务与旅游场景普遍使用"
        ]}
      ]
    }
  ],

  habits: [
    "见面先问候再谈事，Assalamu alaikum 是最稳妥的开场，回应 Wa alaikum assalam。",
    "阿拉伯咖啡 Qahwa 用小杯盛，右手接；喝完轻轻左右摇晃杯子表示「不要再添」。",
    "椰枣是待客标配，通常先吃椰枣再喝咖啡。",
    "递东西、接东西、指人都用右手；左手视为不洁。",
    "不要用脚底对着别人，不要翘二郎腿露出鞋底。",
    "对方说 Inshallah（如果真主意愿）通常表示「希望如此」，不必追问承诺细节。",
    "谈判节奏慢，沉默不代表拒绝；重要条款务必落到书面。",
    "进门先脱鞋；地毯区域保持袜子整洁。",
    "周五礼拜时间，商场和办事机构可能暂停营业 30–60 分钟。",
    "传统市场（souq）可议价，但明码标价店铺不要硬砍。",
    "公共场合不大声接电话，不对着人长时间盯视。",
    "赞美要具体：称赞咖啡、椰枣、办公室布置比泛泛夸奖更受欢迎。"
  ],

  newsSources: [
    { name: "Times of Oman", url: "https://timesofoman.com/", note: "英文综合新闻" },
    { name: "Oman Observer", url: "https://www.omanobserver.om/", note: "英文官方背景日报" },
    { name: "Muscat Daily", url: "https://www.muscatdaily.com/", note: "英文本地新闻" },
    { name: "Oman News Agency", url: "https://www.omannews.gov.om/", note: "阿曼官方通讯社" },
    { name: "中国驻阿曼使馆", url: "https://om.china-embassy.gov.cn/", note: "领保提醒与通知（中文）" },
    { name: "阿曼官方 eVisa", url: "https://evisa.gov.om/", note: "签证申请与政策核实" }
  ]
});
