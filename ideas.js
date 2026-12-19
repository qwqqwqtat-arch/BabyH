'use strict';

// Each row is a bilingual search family. Keep cross-topic story ideas separate
// from these expressions so the interface can explain why a match was found.
const vocabulary = {
  旅行: '旅游|出游|出行|旅行者|旅程|旅途|旅客|游客|观光|游玩|度假|远足|自由行|travel|trip|journey|holiday|vacation|tour|trips|journeys|travels|travelled|traveled|travelling|traveling|traveller|traveler|travellers|travelers|tourism|tourist|tourists|tours|holidays|vacations|sightseeing|getaway|excursion|excursions|go on a trip',
  朋友: '好友|闺蜜|友人|挚友|好朋友|朋友们|发小|死党|密友|友情|友谊|伙伴|friend|friends|buddy|pal|best friend|best friends|buddies|pals|bestie|besties|close friend|close friends|friendship|friendships|mate|mates',
  聚会: '派对|聚餐|聚会活动|聚一聚|相聚|聚会派对|庆祝|庆典|聚一下|聚餐活动|party|gathering|celebration|get together|parties|gatherings|celebrations|celebrate|celebrated|celebrating|get togethers|reunion',
  同学: '同窗|同桌|室友|舍友|校友|同班同学|同学们|同学朋友|classmate|classmates|schoolmate|schoolmates|roommate|roommates|flatmate|flatmates|fellow students',
  学生: '大学生|研究生|高中生|留学生|小学生|中学生|学生时代|student|students|pupil|pupils|undergraduate|undergraduates',
  留学: '出国留学|海外学习|留学生活|留学经历|study abroad|studying abroad|studied abroad|overseas study|international student|international students',
  拍照: '摄影|照相|拍摄|相片|照片|合影|拍照片|照照片|拍照打卡|拍图|拍风景|相机|photo|picture|photography|take photos|photos|pictures|photograph|photographs|photographer|photographers|photographic|camera|cameras|take a photo|take pictures|take a picture|taking pictures|taking photos|took photos|took pictures|snapshots|selfie|selfies',
  技能: '本领|技能学习|新技能|一技之长|技巧|技术活|学会|才艺|skill|skills|ability|abilities|talent|talents|new skill|new skills|learn a skill|learn a new skill|learned a new skill|technique|techniques',
  决定: '决策|选择|抉择|做决定|做出决定|作出决定|下定决心|重要决定|decision|choice|decide|decisions|choices|decided|deciding|make a decision|made a decision|make up my mind|made up my mind|choose|chose|chosen|choosing',
  学习: '读书学习|学到|学会了|学业|上课|自学|求学|学习经历|study|learn|studies|studying|studied|learning|learned|learnt|education|educational|pick up a skill',
  帮助: '帮忙|帮别人|帮了|帮我|帮他|帮她|帮人|帮助他人|相助|帮扶|援助|协助|支持|帮一把|伸出援手|help|assist|support|give a hand|helping|helps|helped|helpful|helped me|assisted|assistance|aid|supported|supporting|lend a hand|lend a helping hand|gave me a hand|help out',
  童年: '小时候|孩提时代|小时侯|儿时|年幼时|年少时|小的时候|童年时期|childhood|as a child|when i was a child|when you were a child|as a kid|when i was little|when i was young|when i was a kid',
  家人: '家庭|家里人|父母|家长|家人们|亲戚|亲人|爸爸|妈妈|爷爷|奶奶|外婆|外公|哥哥|姐姐|弟弟|妹妹|祖父母|family|families|parents|parent|relatives|relative|siblings|mother|father|mom|mum|dad|sister|brother|grandparents|grandmother|grandfather|grandma|grandpa|cousin|cousins',
  生日: '过生日|生辰|birthday|birthdays|birthday party|birthday parties|birthday cake|birthday present',
  礼物: '礼品|赠礼|礼品卡|送礼|送的东西|纪念品|gift|present|souvenir|gifts|presents|souvenirs',
  美食: '食物|吃饭|吃的|美味|餐饮|菜肴|餐厅|饭店|餐馆|大餐|聚餐美食|小吃|晚餐|早餐|午餐|food|meal|dish|cuisine|restaurant|foods|meals|dishes|restaurants|dinner|lunch|breakfast|snack|snacks|delicious|eat out|dining',
  做饭: '做菜|下厨|烹饪|烧菜|做美食|厨艺|烘焙|cook|cooking|bake|cooked|cooks|baking|baked|recipe|recipes',
  蛋糕: '甜品|甜点|cake|cakes|dessert|desserts|pastry',
  节日: '节庆|佳节|节假日|传统节日|festival|festivals|festive|special occasions|special occasion',
  开心: '快乐|高兴|愉快|幸福|开心的事|开开心心|喜悦|欢乐|愉悦|美好|happy|glad|joyful|delighted|happiness|pleased|enjoyable|joy|cheerful|fun|happily|delight|wonderful',
  兴奋: '激动|刺激|激动人心|exciting|excited|thrilling|excitement|thrilled',
  难忘: '印象深刻|记忆犹新|难以忘记|难以忘怀|令人难忘|memorable|unforgettable|impressive|impressed|remember well|left a deep impression|stuck with me',
  无聊: '乏味|无趣|没意思|枯燥|不感兴趣|bored|boring|dull|boredom|uninteresting|not interested|weren’t very interested|wasn’t very interested',
  放松: '休息|散心|解压|舒缓压力|缓解压力|减压|悠闲|relax|unwind|rest|relaxing|relaxed|relaxation|peaceful|chill out|take a break',
  疲惫: '累|疲劳|疲倦|困倦|tired|exhausted|tiredness|fatigue|exhaustion|worn out',
  改变: '变化|转变|改动|调整|改了|改主意|改计划|变更|change|alter|switch|changes|changed|changing|altered|switched|adjust|adjusted|adjustment|changed my mind',
  计划: '打算|安排|规划|行程|方案|plan|schedule|plans|planned|planning|arrangement|arrangements|itinerary|prepare|preparations',
  挑战: '困难|难题|难事|难度|艰难|不容易|克服|难关|困境|挫折|challenge|difficult|hard|challenging|challenges|difficulty|difficulties|tough|struggle|obstacle|obstacles|overcome|overcame',
  成功: '成就|成果|完成目标|实现目标|自豪|成就感|success|successful|succeed|achievement|successfully|succeeded|achieved|achieve|achievements|accomplishment|proud|did very well',
  目标: '梦想|理想|愿望|追求|抱负|志向|心愿|心愿单|goal|ambition|dream|aim|goals|ambitions|dreams|aspiration|ambitious|aims',
  等待: '等候|久等|等了|排队|等回复|wait|waiting|waited|queue|queueing|line up',
  比赛: '竞赛|赛事|运动会|锦标赛|球赛|competition|match|contest|competitions|matches|sports event|sporting event|tournament|race',
  运动: '体育|健身|锻炼|跑步|打球|运动员|球员|运动健身|sport|exercise|fitness|athlete|sports|sporting|exercising|workout|work out|athletes|sportsperson|sportspeople|gym|running|swimming|basketball|football',
  健康: '身体健康|健康生活|身心健康|health|healthy|wellbeing|well being|healthier|keep fit',
  医疗: '医学|医护|医生|护士|医院|看病|医疗行业|medicine|medical|doctor|healthcare|health care|nurse|hospital|doctors|nurses|hospitals',
  合作: '协作|小组|团队|团队合作|组队|分工|配合|一起完成|teamwork|team|cooperation|collaboration|team work|work together|worked together|working together|collaborate|collaborative|cooperate|in a group|group work|teams',
  老师: '教师|导师|教授|教练|师长|师傅|教我|教你|teacher|tutor|mentor|coach|teachers|professor|teach|teaches|teaching|taught|instructor|instructors',
  学校: '校园|上学|高中|初中|中学|小学|大学|school|college|university|campus|schools|secondary school|high school|primary school|universities|colleges',
  课程: '学科|科目|专业课|课堂|课业|选修课|course|subject|lesson|class|courses|subjects|lessons|classes',
  语言: '外语|英语|日语|学英语|第二语言|语言学习|学语言|口语|language|languages|english|japanese|foreign language|foreign languages|linguistic',
  科学: '实验|研究|科研|科学家|science|scientific|research|scientist|scientists|experiment|experiments',
  历史: '过去的事|历史文化|古代|history|historical|historic|the past',
  工作: '职业|就业|职场|上班|事业|打工|实习|工作经历|work|job|career|occupation|employment|profession|jobs|careers|working|workplace|internship|part time job',
  公司: '企业|生意|创业|商业|公司企业|company|business|firm|companies|businesses|corporation|enterprise',
  名人: '明星|名气|出名|著名|名人名事|名人采访|公众人物|知名人士|名人广告|celebrity|famous|celebrities|well known|famous person|famous people|public figure|fame|star',
  敬佩: '钦佩|尊敬|崇拜|佩服|欣赏的人|榜样|偶像|admire|respect|look up to|admired|role model|idol|inspire|inspired|inspiring',
  老人: '长辈|老年人|年长|年纪大|老一辈|elderly|older people|old people|much older|senior citizens|older person',
  受欢迎: '人缘好|流行|有人气|popular|popularity|well liked',
  有条理: '自律|整洁|井井有条|整理|有组织|organized|organised|tidy|tidiness|well organised|well organized|neat',
  礼貌: '有礼貌|礼仪|礼节|polite|politeness|manners|good manners|courteous',
  见面: '初遇|相遇|遇见|认识新朋友|一见|遇到|meet|met|meeting|meet someone',
  交流: '沟通|聊天|对话|谈话|交谈|谈心|conversation|chat|talk|communication|conversations|talking|chatting|communicate',
  消息: '邮件|信息|短信|来信|回复|回信|message|email|letter|reply|messages|emails|letters|replies|text message|response',
  采访: '访谈|面试|interview|interviews|interviewed',
  新闻: '报道|时事|本地消息|news|news story|news report|current affairs',
  广告: '宣传|代言|广告片|advertisement|advertising|ad|advertisements|adverts|advert|ads|commercial|commercials',
  购物: '买东西|购买|买了|买过|消费|逛街|商场|买|采购|shopping|buy|purchase|shop|buying|bought|buys|purchases|purchased|shops|store|stores|mall',
  省钱: '攒钱|存钱|省钱的|节约用钱|节省开支|便宜|花费甚少|低预算|节俭|性价比|save money|saving money|saved money|cheap|affordable|inexpensive|budget|saved some money|little money|low cost|bargain',
  金钱: '钱|花钱|费用|花费|价格|成本|money|cost|price|prices|costs|expensive|pay|paid|spend money',
  服务: '客服|服务员|服务态度|客户服务|优质服务|service|customer service|services|staff',
  市场: '市集|集市|夜市|菜市场|市场摊位|market|markets|street market|street markets',
  衣服: '服装|衣物|衣着|穿搭|时尚|衣饰|clothes|clothing|outfit|fashion|dress|outfits',
  鞋子: '鞋|运动鞋|shoe|shoes|sneakers|footwear',
  物品丢失: '丢失|遗失|丢了|丢东西|丢物品|失物|找不到|lost|lose|losing|misplaced|lost and found',
  收藏: '收集|收藏品|collect|collection|collecting|collections|collectors',
  手表: '腕表|wristwatch|wristwatches|watches|a watch|my watch|wear a watch',
  科技: '技术|电子产品|数码|电子设备|高科技|technology|tech|electronic|electronics|technological|technologies|device|devices|gadgets|gadget',
  手机: '智能手机|移动电话|电话|phone|smartphone|mobile phone|phones|smartphones|cell phone|cellphone|iphone',
  电脑: '计算机|笔记本电脑|平板|台式机|computer|laptop|tablet|computers|laptops|tablets|desktop|pc',
  故障: '坏了|出故障|损坏|出问题|失灵|故障问题|broken|break down|broke down|malfunction|stopped working|not working',
  网络: '互联网|上网|网站|网页|线上|网上|在线|internet|website|online|web|websites|web page|web pages',
  社交媒体: '社媒|社交平台|朋友圈|小红书|微信|抖音|社交软件|社交网络|social media|social networks|social networking|social network|instagram|tiktok|wechat',
  视频: '短视频|录像|影片视频|视频平台|video|videos|clip|clips|vlog|vlogs|youtube',
  电影: '影片|影视|影院|电影院|看电影|film|movie|cinema|films|movies|cinemas|motion picture',
  阅读: '读书|看书|书籍|书本|小说|图书|书|book|read|reading|books|novel|novels|literature|reader|readers',
  故事: '童话|情节|故事情节|story|stories|tale|fairy tale|storytelling|plot',
  动物: '宠物|小动物|猫咪|小猫|小狗|猫|狗|animal|pet|animals|pets|cat|dog|cats|dogs|kitten|puppy|wildlife',
  音乐: '歌曲|听歌|演唱会|乐器|音乐会|音乐节|music|song|concert|songs|musical|musician|musicians|concerts',
  唱歌: '唱曲|歌唱|演唱|唱歌的人|歌手|sing|singing|singer|singers|sang|sung',
  幽默: '笑话|搞笑|喜剧|好笑|有趣的笑话|funny|joke|comedy|humour|humor|jokes|comedies|laugh|laughter',
  艺术: '绘画|美术|画画|艺术品|艺术家|艺术展|art|painting|drawing|artist|arts|artists|paintings|gallery|artwork',
  手工: '手工艺|手作|亲手做|手搓|手工制作|制作东西|craft|handmade|diy|crafts|by hand|making things|handicrafts|hand made',
  自然: '大自然|户外|风景|景色|景观|美景|自然风光|风光|山水|山川|森林|海边|nature|natural|outdoors|outdoor|scenery|landscape|scenic|countryside|forest|out in nature|natural scenery',
  公园: '花园|园林|花园公园|park|garden|parks|gardens',
  植物: '种植|种花|园艺|花草|养花|种菜|plant|plants|gardening|growing plants|flowers|growing vegetables',
  河湖: '河流|河边|湖泊|湖边|江河|河流或湖泊|河|湖|river|lake|rivers|lakes',
  城市: '城镇|小镇|都市|市区|城市生活|city|town|cities|towns|urban|metropolis',
  家乡: '故乡|老家|当地|本地|家乡城市|hometown|home town|local|my hometown|local area|neighbourhood|neighborhood',
  住房: '居住|家里|居所|公寓|房子|住处|住宅|宜居|住的地方|home|house|accommodation|apartment|flat|living place|houses|apartments|homes|place to live|where you live',
  建筑: '建筑物|楼房|高楼|大楼|建筑设计|老建筑|building|architecture|skyscraper|buildings|skyscrapers|tower|towers',
  交通: '出行方式|交通工具|交通堵塞|堵车|堵塞|拥堵|通勤|公共交通|地铁|公交|火车|transport|traffic|transportation|commute|commuting|subway|train|bus|traffic jam|traffic jams|congestion|public transport',
  汽车: '车子|开车|驾车|自驾|轿车|car|vehicle|drive|cars|vehicles|driving|drove',
  吵闹: '嘈杂|噪音|喧闹|很吵|吵闹的地方|noisy|noise|loud|noises',
  拥挤: '人多|挤满|人山人海|拥挤的地方|crowded|crowd|packed|crowds|overcrowded',
  环保: '环境|保护环境|环境保护|污染|垃圾|回收|可持续|再利用|低碳|节能|environment|recycling|environmental|pollution|recycle|recycled|rubbish|trash|garbage|eco friendly|sustainable|protect the environment',
  法律: '法规|规则|规定|立法|法令|law|rule|regulation|laws|rules|regulations|legislation|legal',
  早起: '早晨|清晨|早上|一大早|早起经历|morning|mornings|wake up early|get up early|get up very early|woke up early|got up early',
  夜晚: '晚上|傍晚|夜间|夜里|evening|night|evenings|nights|nighttime',
  时间管理: '节约时间|节省时间|省时间|节时|省时|浪费时间|效率|time management|save time|waste time|waste of time|save a lot of time|time saving|efficient',
  机会: '机遇|良机|opportunity|chance|opportunities|chances',
  名字: '姓名|起名|取名|name|names|naming',
  纸张: '纸|纸制品|paper|papers',
  耳机: '耳麦|耳塞|headphones|earphones|earbuds|headset',
  太空: '宇宙|太空旅行|航天|space|outer space|space travel|universe',
  镜子: '照镜子|镜面|mirror|mirrors',
  果蔬: '水果|蔬菜|fruit|vegetables|fruits|vegetable'
};

// Use titles, not seasonal topic numbers, to keep these hints tied to the right prompts.
const storyAngles = {
  旅行: {
    '跟朋友度过的美好夜晚': '选旅途中和朋友一起度过的一个晚上，讲当时的活动和感受。',
    '想再去一次的城市': '从去过的城市里挑一处，讲讲下次想补上的行程。',
    '自然之地': '把旅途中停留最久的一处风景作为重点。',
    '喜欢的城市自然之地': '如果是本市短途游，可以讲常去的那处自然景点。',
    '喜欢拍照的人': '讲同行的人怎样寻找角度，拍下了什么。',
    '花费甚少的外出日': '选一次低预算的一日游，讲你怎样省钱。',
    '不得不改变计划的经历': '从天气或交通变化讲到你临时调整的行程。',
    '早起经历': '讲为了赶车或看日出而早起的那一天。',
    '交通拥堵': '用途中堵车的经历，讲它怎样影响了行程。',
    '公共场所丢物品': '回忆在车站或景点弄丢东西时的经过。'
  },
  朋友: {
    '推荐度假胜地': '讲一次和朋友去过的地方，用共同的回忆解释推荐理由。',
    '想再去一次的城市': '回忆和朋友第一次去的经历，讲下次还想一起做什么。',
    '喜欢拍照的人': '选一位爱拍照的朋友，举一次一起出门的例子。',
    '教你新技能的人': '如果小时候有朋友教过你本领，可以讲对方怎样教你。',
    '帮助他人': '讲朋友遇到的具体困难和你提供的帮助。',
    '印象深刻的聚会': '回忆朋友聚会中最让你难忘的一个细节。',
    '为某事举办的派对': '讲你参加的一次朋友庆祝活动。',
    '团队合作': '从和朋友一起完成的一件事讲分工。',
    '花费甚少的外出日': '讲和朋友怎样用很少的钱度过一天。',
    '快乐人士': '选一个开朗的朋友，讲一个体现性格的小细节。'
  },
  聚会: {
    '跟朋友度过的美好夜晚': '讲晚上的聚餐、谈话和当时的气氛。',
    '组织快乐活动': '从组织者的角度讲筹备过程和分工。',
    '收到特殊蛋糕': '把聚会上收到蛋糕的那一刻展开讲。',
    '送朋友的礼物': '讲下次聚会想送什么，为什么适合这位朋友。',
    '吵闹的地方': '回忆一次聚会现场的音乐和人声。'
  },
  同学: {
    '童年好友': '可以讲小学时和你关系特别好的同学。',
    '团队合作': '讲你和同学怎样分工完成小组作业。',
    '印象深刻的聚会': '选一次班级聚会，讲讲最难忘的一幕。',
    '为某事举办的派对': '讲一次为毕业、获奖或生日举办的派对。',
    '跟朋友度过的美好夜晚': '讲和关系好的同学放学后一起做了什么。',
    '帮助他人': '回忆帮助同学解决具体困难的经过。'
  },
  留学: {
    '重要决定': '讲为什么决定出国读书，以及当时考虑了哪些因素。',
    '明智的重要决定': '从留学后的一件具体收获讲这个决定的价值。',
    '语言学习': '讲留学期间练习当地语言的一次尝试。',
    '近期改变': '如果改变发生在最近，可以讲你如何适应新生活。',
    '宜居之地': '用亲身体验讲留学城市中便利的地方。',
    '印象深刻的课程': '回忆在国外上过的一门课，讲最特别的部分。',
    '一直以来的追求': '讲留学目标、准备过程和遇到的困难。'
  },
  生日: {
    '为某事举办的派对': '讲一次参加生日派对的经历。',
    '印象深刻的聚会': '突出生日聚会上最意外的一件事。',
    '跟朋友度过的美好夜晚': '选一次和朋友一起庆生的晚上。',
    '收到特殊蛋糕': '讲谁为你准备了蛋糕，它为什么特别。',
    '送朋友的礼物': '讲想给朋友买的生日礼物和挑选理由。',
    '组织快乐活动': '讲你怎样准备生日惊喜、邀请朋友。'
  },
  拍照: {
    '想再去一次的城市': '从一张旧照片讲起，解释还想去拍什么。',
    '自然之地': '把想拍的景色和当时的感受讲具体。',
    '喜欢的城市自然之地': '讲你常去拍照的地方和喜欢的光线。',
    '小时候学到的新技能': '如果小时候学过拍照，讲第一次独立构图的过程。',
    '教你新技能的人': '回忆小时候教你用相机的人。',
    '电子产品故障': '讲拍照时手机或相机突然出问题的经过。',
    '攒钱买东西': '讲为了买相机或镜头怎样攒钱。'
  },
  技能: {
    '印象深刻的课程': '讲课上学会的一项本领和第一次用到它的情景。',
    '擅长做手工 / 手搓物件的人': '讲一位手巧的人和具体的制作技巧。',
    '语言学习': '聚焦一次有用的语言练习。',
    '做困难事情并成功的人': '讲对方怎样反复练习，最后掌握了这项本领。',
    '一直以来的追求': '从长期想学会的本领讲目标和进展。'
  },
  学习: {
    '教你新技能的人': '讲小时候对方如何一步步示范。',
    '印象深刻的课程': '选一节让你改变学习方法的课。',
    '一直以来的追求': '用长期的学习目标讲动机和进度。',
    '团队合作': '讲一次小组作业中的分工和收获。'
  },
  决定: {
    '改变重要观点的时刻': '讲做决定前后，你看待这件事的角度有什么变化。',
    '不得不改变计划的经历': '说清原计划、突发情况和重新做出的选择。',
    '近期改变': '如果决定发生在最近，可以讲它怎样改变了你的日常。'
  },
  帮助: {
    '教你新技能的人': '讲小时候教你的人怎样帮你渡过难关。',
    '团队合作': '把重点放在成员如何彼此补位。',
    '优质服务': '讲店员具体为你解决了什么问题。',
    '想从事医疗行业的人': '讲想从医的人帮助他人的动机。'
  },
  童年: {
    '动物故事': '讲小时候喜欢的动物故事及记得的情节。',
    '读起来开心的书': '选一本儿时读过、让你开心的书。',
    '收到特殊蛋糕': '从童年一次收到蛋糕的经历说起。'
  },
  礼物: {
    '收到特殊蛋糕': '把蛋糕当作一份有特别意义的礼物来讲。',
    '攒钱买东西': '讲为了买一份特别的礼物而存钱的过程。',
    '擅长做手工 / 手搓物件的人': '讲一个会亲手制作礼物的人。'
  },
  美食: {
    '跟朋友度过的美好夜晚': '讲和朋友共享美食时发生的事。',
    '收到特殊蛋糕': '讲蛋糕的外观、味道以及特别之处。',
    '想再去一次的城市': '从当地美食讲为什么还想再去。',
    '优质服务': '讲在餐厅或食品店遇到的贴心服务。'
  },
  做饭: {
    '教你新技能的人': '如果小时候学过做菜，讲对方是怎样示范的。',
    '小时候学到的新技能': '从小时候学做的第一道菜讲起。',
    '特别节日的食物': '讲节日做的菜和它的意义。',
    '跟朋友度过的美好夜晚': '讲一起准备晚餐的过程和趣事。',
    '收到特殊蛋糕': '讲别人亲手为你做的蛋糕。'
  },
  挑战: {
    '团队合作': '讲整个团队共同解决的难题。',
    '语言学习': '挑一次最难突破的学习障碍来讲。',
    '一直以来的追求': '讲长期目标中遇到的困难和下一步计划。',
    '不得不改变计划的经历': '讲困难如何迫使你改变计划。'
  },
  运动: {
    '健康达人 / 帮别人提升健康': '讲一个人开始运动后发生的变化。',
    '近期改变': '如果最近开始锻炼，可以讲生活习惯的变化。',
    '团队合作': '讲一次团队比赛中各自承担的任务。'
  },
  自然: {
    '重要河流或湖泊': '把熟悉的一处水域和它的重要性联系起来。',
    '推荐度假胜地': '讲一处去过的自然景区以及推荐理由。',
    '喜欢种植物的人': '讲一个人怎样把自然带进日常生活。',
    'Parks and Gardens': '从常去的公园或花园聊起。'
  },
  放松: {
    '自然之地': '讲你在自然中怎样放松下来。',
    '喜欢的城市自然之地': '描述你在城市里散心的角落。',
    '花费甚少的外出日': '讲一次花费很少的放松之旅。',
    '跟朋友度过的美好夜晚': '讲和朋友相处时怎样忘掉烦恼。'
  },
  家人: {
    '尊敬的年长的人': '讲一位家中长辈和让你尊敬的具体举动。',
    '教你新技能的人': '讲小时候家人怎样手把手教你。',
    '特别节日的食物': '讲家人一起准备的节日食物。',
    '收到特殊蛋糕': '从家人准备的惊喜展开。'
  },
  语言: {
    '印象深刻的课程': '选一次印象深刻的外语课，讲课上的互动。',
    '一直以来的追求': '讲你长期想达到的语言目标。',
    '做困难事情并成功的人': '讲一个人如何克服语言障碍。'
  },
  科技: {
    'Computers or Tablets': '用常用的电子设备举例。',
    'Websites': '讲一个经常用的网站。',
    '节约时间的方法 / 改变': '用一次借助软件省时间的经历来讲。',
    '社媒有趣视频': '讲你怎样刷到一个有趣的视频。'
  },
  手机: {
    '喜欢拍照的人': '讲对方用手机拍照的习惯。',
    '社媒有趣视频': '讲在手机上看到的一段有趣视频。',
    '节约时间的方法 / 改变': '讲手机中的某个功能怎样节省时间。'
  },
  动物: {
    '喜欢拍照的人': '讲一个喜欢拍宠物或野生动物的人。',
    '社媒有趣视频': '选一个看过的动物视频，描述最有趣的部分。',
    '读起来开心的书': '选一本读起来轻松的动物故事书。'
  }
};


function fold(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'")
    .replace(/[-‐‑–—]/g, ' ').replace(/\s+/g, ' ').trim();
}

// Limit English matches to words ("art" should not match "party"). Chinese
// keywords can occur inside a sentence without spaces.
function wordPattern(words) {
  const en = [], other = [];
  for (const word of [...words].sort((a, b) => b.length - a.length)) {
    const dest = /^[a-z0-9]/.test(word) && /[a-z0-9]$/.test(word) ? en : other;
    dest.push(word.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'));
  }
  const patterns = [];
  if (en.length) patterns.push('(?:^|[^a-z0-9])(' + en.join('|') + ')(?![a-z0-9])');
  if (other.length) patterns.push('(' + other.join('|') + ')');
  return new RegExp(patterns.join('|'));
}

function createFamily(name, words, angles = {}) {
  const terms = [...new Set(words.map(fold).filter(Boolean))];
  const pattern = wordPattern(terms);
  return {
    name, terms, angles,
    match(text) {
      const found = pattern.exec(text);
      return found && (found[1] || found[2]);
    }
  };
}

const builtInFamilies = Object.entries(vocabulary).map(([name, values]) =>
  createFamily(name, [name, ...values.split('|')], storyAngles[name])
);

function validWordGroups(groups) {
  return groups === undefined || (Array.isArray(groups) && groups.every(group =>
    group && typeof group.id === 'string' && Array.isArray(group.words) &&
    group.words.length >= 2 && group.words.length <= 24 &&
    group.words.every(word => typeof word === 'string' && word.length <= 60 && fold(word))
  ) && new Set(groups.map(group => group.id)).size === groups.length);
}

let cachedWordGroups, cachedFamilies;
function families() {
  if (cachedFamilies && cachedWordGroups === db.wordGroups) return cachedFamilies;
  const custom = (db.wordGroups || []).map(group => {
    const terms = group.words.map(fold);
    const shared = builtInFamilies.filter(f => terms.some(word => f.terms.includes(word)));
    return createFamily(group.words[0], terms.concat(shared.flatMap(f => f.terms)),
      Object.assign({}, ...shared.map(f => f.angles)));
  });
  const all = [...custom, ...builtInFamilies];
  const byWord = new Map();
  let maxLength = 1;
  let maxChinese = 0;
  for (const family of all) {
    for (const word of family.terms) {
      if (!byWord.has(word)) byWord.set(word, family);
      maxLength = Math.max(maxLength, word.split(' ').length);
      if (/^[\u3400-\u9fff]+$/.test(word)) maxChinese = Math.max(maxChinese, word.length);
    }
  }
  cachedWordGroups = db.wordGroups;
  cachedFamilies = { all, byWord, maxLength, maxChinese };
  return cachedFamilies;
}

// Split only if the entire phrase consists of known concepts and connectors.
// Keep an unknown name or a specific place intact for the personal-text search.
function splitChinese(phrase) {
  if (!/^[\u3400-\u9fff]+$/.test(phrase)) return [];
  const { byWord, maxChinese } = families();
  const groups = [];
  let rest = phrase;
  while (rest) {
    let length = Math.min(maxChinese, rest.length);
    while (length > 1 && !byWord.has(rest.slice(0, length))) length--;
    if (length > 1) {
      groups.push(byWord.get(rest.slice(0, length)));
      rest = rest.slice(length);
    } else {
      const connector = /^(?:一起去|一起|一次|一场|一个|一位|那次|我的|出去|外出|时候|关于|之间|我|和|跟|与|在|去|时|的|了|给|为)/.exec(rest);
      if (!connector) return [];
      rest = rest.slice(connector[0].length);
    }
  }
  return groups;
}

// Prefer whole phrases, then allow space- or comma-separated concepts.
// Unrecognised words (including names) remain literal search terms.
function searchTerms(text, expand = true) {
  const value = fold(text);
  if (!value) return [];
  const literal = word => ({ name: word, terms: [word], angles: {},
    match: field => field.includes(word) ? word : null });
  if (!expand) return [literal(value)];
  const { byWord, maxLength } = families();
  if (byWord.has(value)) return [byWord.get(value)];
  const result = new Map();
  for (const chunk of value.split(/[,;、；/，+|]+/).filter(Boolean)) {
    const words = chunk.trim().split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length;) {
      let count = Math.min(maxLength, words.length - i);
      let phrase = words.slice(i, i + count).join(' ');
      while (count > 1 && !byWord.has(phrase)) {
        count--;
        phrase = words.slice(i, i + count).join(' ');
      }
      const groups = byWord.has(phrase) ? [byWord.get(phrase)] : splitChinese(phrase);
      if (!groups.length) result.set(phrase, literal(phrase));
      for (const family of groups) result.set(family.name, family);
      i += count;
    }
  }
  return result.size ? [...result.values()] : [literal(value)];
}

function searchField(label, value, number) {
  return { label, text: fold(value), number };
}

const prompts = new Map(TOPICS.map(t => [t.id, {
  main: [
    searchField('标题', t.title === 'Watch' ? 'Watch 手表' : t.title),
    searchField('题卡', t.cue),
    ...t.points.map(point => searchField('提示', point))
  ],
  questions: t.sections.flatMap(group => group.questions.map(q => ({
    ...searchField((t.part === 'part1' ? 'P1' : 'P3') + ' 第 ' + q.number + ' 问', q.text, q.number),
    source: q.source
  })))
}]));

function storyText(story) {
  return [story.title, story.background, story.event, story.turn, story.result, story.english, ...story.tags].join(' ');
}

function storyFields() {
  const links = new Map();
  for (const story of db.stories) {
    const field = searchField('故事卡', storyText(story));
    for (const link of story.links) {
      if (!links.has(link.id)) links.set(link.id, []);
      links.get(link.id).push(field);
      if (link.note) links.get(link.id).push(searchField('切入角度', link.note));
    }
  }
  return links;
}

function topicFields(t, links, sourceFilter = 'all') {
  const prompt = prompts.get(t.id);
  const questions = prompt.questions.filter(q => sourceFilter === 'all' || q.source === sourceFilter);
  const main = [];
  if (db.answers[t.id + ':cue']) main.push(searchField('我的答案', db.answers[t.id + ':cue']));
  for (const q of questions) {
    const answer = db.answers[t.id + ':' + q.number];
    if (answer) main.push(searchField('答案 ' + q.number, answer, q.number));
  }
  if (links.has(t.id)) main.push(...links.get(t.id));
  return { main, questions, prompt: prompt.main };
}

function firstHit(fields, family) {
  for (const field of fields) {
    const word = family.match(field.text);
    if (word) return { family, word, label: field.label, number: field.number, rank: 0 };
  }
}

function matchTopic(t, fields, family, useQuestions) {
  const personal = firstHit(fields.main, family);
  if (personal) return { ...personal, personal: true };
  const hit = firstHit(fields.prompt, family);
  if (hit) return hit;
  const angle = family.angles[t.title];
  if (typeof angle === 'string') return { family, word: family.name, label: '串题灵感', angle, rank: 1 };
  if (useQuestions) {
    const question = firstHit(fields.questions, family);
    if (question) return { ...question, rank: 2 };
  }
}

function searchTopics(topics, terms, { sourceFilter = 'all', any = false, useQuestions = true } = {}) {
  if (!terms.length) return topics.map(t => ({ t, hits: [], rank: 0 }));
  const links = storyFields();
  const result = [];
  for (const t of topics) {
    const fields = topicFields(t, links, sourceFilter);
    const hits = terms.map(term => matchTopic(t, fields, term, useQuestions)).filter(Boolean);
    if (!hits.length || (!any && hits.length < terms.length)) continue;
    const ranks = hits.map(hit => hit.rank);
    const personal = hits.some(hit => hit.personal);
    result.push({ t, hits, personal, rank: any ? Math.min(...ranks) : Math.max(...ranks) });
  }
  return result.sort((a, b) => a.rank - b.rank || Number(b.personal) - Number(a.personal) ||
    b.hits.length - a.hits.length || Number(b.t.part === 'part23') - Number(a.t.part === 'part23'));
}

function matchesText(value, text) {
  const normalized = fold(value);
  return searchTerms(text).every(term => term.match(normalized));
}

function detectedFamilies(text) {
  const normalized = fold(text);
  return families().all.filter(family => family.match(normalized));
}

