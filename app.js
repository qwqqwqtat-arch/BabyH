'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='speaking-studio-plus-v1';
const blank=()=>({version:1,stories:[],answers:{},review:[],done:[],last:TOPICS[0].id,studioText:'',sessions:0});
let db=blank(), storageOK=true;
try {let s=localStorage.getItem(KEY);if(s){const p=JSON.parse(s);if(!validData(p))throw Error('invalid');db=p;}} catch(e){storageOK=false;$('#saveState').textContent='保存数据无法读取，请先备份或检查浏览器';}
function validData(p){return p&&p.version===1&&validWordGroups(p.wordGroups)&&Array.isArray(p.stories)&&p.stories.every(s=>s&&typeof s.id==='string'&&typeof s.title==='string'&&Array.isArray(s.links)&&s.links.every(l=>l&&typeof l.id==='string'&&typeof l.note==='string')&&Array.isArray(s.tags)&&s.tags.every(t=>typeof t==='string')&&['background','event','turn','result','english'].every(k=>typeof s[k]==='string'))&&new Set(p.stories.map(s=>s.id)).size===p.stories.length&&p.answers&&typeof p.answers==='object'&&!Array.isArray(p.answers)&&Object.values(p.answers).every(v=>typeof v==='string')&&Array.isArray(p.review)&&p.review.every(x=>typeof x==='string')&&Array.isArray(p.done)&&p.done.every(x=>typeof x==='string')&&typeof p.studioText==='string'&&Number.isFinite(p.sessions);}
function save(){if(!storageOK){toast('本地保存不可用。请导出备份，避免刷新后丢失。');return false;}try{localStorage.setItem(KEY,JSON.stringify(db));$('#saveState').textContent='✓ 已保存到此浏览器';return true;}catch(e){$('#saveState').textContent='保存失败：请导出备份';toast('存储空间不足或浏览器禁止保存，请导出备份');return false;}}
let toastTimer;function toast(t){$('#toast').textContent=t;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,3500)}
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const themeRules={
'学习成长':['study','learn','school','teacher','subject','science','language','skill','course','education','学习','学校','老师','课程','技能','语言','成长'],
'朋友家人':['friend','family','childhood','朋友','家人','好友','友谊'],
'旅行自然':['travel','trip','touris','city','nature','natural','park','river','lake','place','garden','旅行','旅游','城市','自然','公园','河流','地方'],
'帮助合作':['help','team','service','cooperat','medical','health','帮助','合作','团队','服务','医疗','健康'],
'挑战改变':['difficult','success','decision','change','plan','ambition','goal','wait','挑战','困难','成功','决定','改变','计划','等待','追求'],
'兴趣创作':['photo','art','music','film','book','sing','sport','hobby','video','story','兴趣','照片','拍照','艺术','音乐','电影','书','运动','故事','手工'],
'科技生活':['technology','computer','phone','website','internet','social media','electronic','科技','电脑','手机','网站','电子','社媒'],
'消费物品':['shop','buy','money','gift','clothes','food','cake','market','购买','买','钱','礼物','衣服','食物','蛋糕','物品'],
'社会环境':['environment','law','rule','recycl','rubbish','news','advertis','public','society','环境','法律','规则','广告','新闻','公共']};
function themes(text){text=text.toLowerCase();return Object.entries(themeRules).filter(([k,words])=>words.some(w=>/^[a-z ]+$/.test(w)?new RegExp('\\b'+w+'(?:s|ing|ed|ion|al|ation)?\\b').test(text):text.includes(w))).map(([k])=>k)}
const topicThemes=new Map(TOPICS.map(t=>[t.id,themes(t.title+' '+t.cue)]));
const topic=id=>TOPICS.find(t=>t.id===id);
const tagsHTML=tags=>tags.map(x=>`<span class="tag">${esc(x)}</span>`).join('');
function storyThemes(s) {
  return [...new Set([...s.tags, ...themes(storyText(s))])];
}

function candidates(s) {
  const text = storyText(s);
  const groups = detectedFamilies(text);
  const tags = storyThemes(s);
  const available = TOPICS.filter(t => !s.links.some(link => link.id === t.id));
  const found = groups.length ? searchTopics(available, groups, { any: true, useQuestions: false }) : [];
  const matched = new Map(found.map(row => [row.t.id, row.hits]));
  const results = [];
  for (const t of available) {
    const hits = matched.get(t.id) || [];
    const broad = topicThemes.get(t.id).filter(tag => tags.includes(tag));
    if (!hits.length && !broad.length) continue;
    const common = hits.length ? hits.map(hit => hit.family.name) : broad;
    const score = hits.reduce((sum, h) => sum + (h.angle ? 3 : 6), 0) + Math.min(broad.length, 2);
    results.push({ t, common, score, angle: hits.find(hit => hit.angle)?.angle });
  }
  return results.sort((a, b) => b.score - a.score ||
    Number(b.t.part === 'part23') - Number(a.t.part === 'part23')).slice(0, 8);
}

let page='home',selected=db.last,storyId=null,query='',part='all',category='all',source='all',reviewOnly=false,storyQuery='';
let studioMode='shadow',sentenceIndex=0,record=null,stream=null,chunks=[],recordStart=0,timerHandle=null,recordBusy=false,prepEnd=0,prepHandle=null,urls=[];
const labels={home:'学习概览',topics:'口语题库',stories:'串题思路库',studio:'跟读录音室',data:'备份与设置'};
function navigate(p){if(recordBusy){toast('请先停止录音，再切换页面');return}window.speechSynthesis?.cancel();clearInterval(prepHandle);prepEnd=0;page=p;location.hash=p;render();window.scrollTo(0,0)}
function render(){document.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===page));$('#breadcrumb').textContent='我的学习空间 / '+labels[page];$('#app').innerHTML=({home:home,topics:topicsPage,stories:storiesPage,studio:studioPage,data:dataPage}[page]||home)();if(page==='studio'){loadVoices();showRecordings();}}
function home(){const linked=new Set(db.stories.flatMap(s=>s.links.map(l=>l.id))).size;return `<section class="hero"><div><div class="eyebrow">A LITTLE PRACTICE, EVERY DAY</div><h1>把你的经历，<br>变成说得出口的故事。</h1><p>整理一个思路，连接多个话题。<br>从自己的故事出发，一句一句练习表达。</p><div class="actions"><button class="primary" data-action="continue">继续练习 ↗</button><button class="ghost" data-action="new-story">＋ 整理一个思路</button></div></div><div class="hero-art" aria-hidden="true"><div class="orbit"><strong>我的故事</strong></div><span class="float f1">↗ 一位帮助过我的人</span><span class="float f2">↗ 学到的新技能</span><span class="float f3">↗ 一次难忘的经历</span></div></section><div class="stats"><div class="stat"><strong>119</strong><span>题库话题 · P1 / P2 / P3</span></div><div class="stat"><strong>${db.stories.length}</strong><span>我的故事素材</span></div><div class="stat"><strong>${linked}</strong><span>已关联思路的话题</span></div><div class="stat"><strong>${db.done.length}</strong><span>已练习话题</span></div></div><div class="grid2"><section class="card"><div class="section-head" style="margin-top:0"><h2>今天，从这里开始</h2><span class="tag gold">一步一步来</span></div>${[['选一道题','先想关键词，不急着写完整答案。','topics'],['整理你的故事','记录转折和感受，找到可共用的素材。','stories'],['听一句，再说一句','录下自己的声音，回听并重新练习。','studio']].map((x,i)=>`<div class="row"><span class="number">0${i+1}</span><div style="flex:1"><strong>${x[0]}</strong><p>${x[1]}</p></div><button data-go="${x[2]}" aria-label="打开${x[0]}">↗</button></div>`).join('')}</section><section class="card"><div class="section-head" style="margin-top:0"><h2>我的串题素材</h2><button class="ghost small" data-go="stories">查看全部 →</button></div>${db.stories.length?db.stories.slice(-3).reverse().map(s=>`<div class="row"><div><strong>${esc(s.title||'未命名思路')}</strong><p>关联 ${s.links.length} 个话题 · ${esc(s.tags.slice(0,2).join(' / ')||'待整理主题')}</p></div><button data-edit-story="${esc(s.id)}">打开</button></div>`).join(''):`<div class="empty">还没有自己的故事卡。<br>试着从「朋友教会我一项技能」开始。<p><button data-action="example">查看可编辑示例</button></p></div>`}</section></div><div class="notice">当前沿用原站标注的 2026 年 9–12 月题库，不代表官方完整预测题库。示例故事仅用于演示，请替换为自己的经历。</div>`}
let expandWords = true;
let matchAny = false;
let showAllIdeas = false;
const quickIdeas = ['旅行', '朋友', '聚会', '拍照', '技能', '决定', '帮助', '生日'];
const resultGroups = ['题目与我的素材', '可以串讲', '其他小问'];

function matchingTopics(terms) {
  const eligible = TOPICS.filter(t =>
    (part === 'all' || t.part === part) &&
    (category === 'all' || t.category === category) &&
    (!reviewOnly || db.review.includes(t.id)) &&
    (source === 'all' || prompts.get(t.id).questions.some(q => q.source === source))
  );
  return searchTopics(eligible, terms, { sourceFilter: source, any: matchAny });
}

function filteredTopics() {
  return matchingTopics(searchTerms(query, expandWords)).map(row => row.t);
}

function ideaButton(name, active = false) {
  return `<button data-idea="${esc(name)}" aria-pressed="${active}">${esc(name)}</button>`;
}

function ideaPanel(terms) {
  if (terms.length) {
    const links = terms.filter(term => term.terms.length > 1).map(term => {
      const examples = term.terms.filter(word => word !== fold(query) && word !== fold(term.name));
      const chinese = examples.filter(word => !/[a-z]/.test(word));
      const english = examples.filter(word => /[a-z]/.test(word));
      const selectedWords = [...chinese.slice(0, 2), ...english.slice(0, 4)];
      if (!selectedWords.length) selectedWords.push(...examples.slice(0, 4));
      return `<div class="word-hint"><strong>${esc(term.name)}</strong>${esc(selectedWords.join(' · '))}</div>`;
    }).join('');
    return `<div class="word-summary">
      <div>${links || '<span class="small muted">按输入的原词查找</span>'}</div>
      ${terms.length > 1 ? `<select id="match-mode" aria-label="多词匹配方式">${opts([['all','同时匹配'],['any','匹配任一']],matchAny ? 'any' : 'all')}</select>` : ''}
      <button class="quiet-action" data-action="clear-query">清空搜索</button>
    </div>`;
  }
  const custom = (db.wordGroups || []).map(group => group.words[0]);
  const names = [...new Set([...custom, ...quickIdeas, ...Object.keys(storyAngles), ...Object.keys(vocabulary)])];
  return `<div class="idea-picker">
    <span>灵感分组</span>
    ${(showAllIdeas ? names : names.slice(0, 8)).map(name => ideaButton(name)).join('')}
    <button class="quiet-action" data-action="toggle-ideas" aria-expanded="${showAllIdeas}">${showAllIdeas ? '收起 ↑' : '全部 ↓'}</button>
  </div>`;
}

function topicsPage() {
  const terms = searchTerms(query, expandWords);
  return `<div class="eyebrow">QUESTION BANK</div>
    <div class="bank-title">
      <h1>口语题库</h1>
      <button class="quiet-action" data-action="word-groups">我的同义词${db.wordGroups?.length ? ` · ${db.wordGroups.length}` : ''}</button>
    </div>
    <section class="bank-tools" aria-label="搜索和筛选">
      <div class="bank-search">
        <input type="search" id="topic-search" placeholder="搜题目、答案或故事，多个词用空格隔开" value="${esc(query)}" aria-label="搜索话题">
        <div class="bank-switch" role="group" aria-label="搜索模式">
          <button data-expand="yes" aria-pressed="${expandWords}">同义联想</button>
          <button data-expand="no" aria-pressed="${!expandWords}">仅原文</button>
        </div>
      </div>
      <div id="idea-panel">${ideaPanel(terms)}</div>
    </section>
    <div class="filters bank-filters">
      <select id="part" aria-label="考试部分">${opts([['all','全部 Part'],['part1','Part 1'],['part23','Part 2 & 3']],part)}</select>
      <select id="category" aria-label="话题分类">${opts([['all','全部分类'],['people','人物'],['event','事件'],['place','地点'],['object','物品']],category)}</select>
      <select id="source" aria-label="题目来源">${opts([['all','全部来源'],['core','500块为主'],['extra','独立补充']],source)}</select>
      <button data-action="review-filter" aria-pressed="${reviewOnly}" class="${reviewOnly?'primary':''}">☆ 待复习 ${db.review.length}</button>
      <button class="primary" data-action="group-topics">＋ 批量串题</button>
    </div>
    <div id="topic-results">${topicResults(terms)}</div>`;
}

function matchReason(row) {
  return [...new Set(row.hits.map(hit => hit.label + ' · ' + hit.word))].join(' / ');
}

function topicResults(terms) {
  const rows = matchingTopics(terms);
  const current = rows.find(row => row.t.id === selected) || rows[0];
  selected = current?.t.id;
  if (!rows.length) return `<div class="empty" role="status">没有匹配的话题。试试更短的词或调整筛选。
    <p><button data-action="reset-search">查看全部话题</button></p></div>`;
  const list = rows.map((row, i) => {
    const { t, rank } = row;
    const start = terms.length && rows[i - 1]?.rank !== rank;
    const heading = start ? `<h3 class="match-heading">${resultGroups[rank]} · ${rows.filter(item => item.rank === rank).length}</h3>` : '';
    return `${heading}<button data-topic="${t.id}" class="${t.id === selected ? 'active' : ''}" aria-pressed="${t.id === selected}">
      <span class="index">${String(i + 1).padStart(2, '0')}</span>
      <span>${esc(t.title)}
        <small>${t.part === 'part1' ? 'PART 1' : 'PART 2 & 3'} ${db.review.includes(t.id) ? ' · ☆' : ''} ${db.done.includes(t.id) ? ' · ✓ 已练' : ''}</small>
        ${terms.length ? `<span class="match-reason">${esc(matchReason(row))}</span>` : ''}
      </span></button>`;
  }).join('');
  return `<div class="topic-layout">
    <div><div class="result-total" role="status">${rows.length} 个话题</div><div class="topic-list">${list}</div></div>
    <div id="current-topic">${topicDetail(current.t, current.hits, terms)}</div>
  </div>`;
}

function topicIdeas(t, hits, terms) {
  const keywords = detectedFamilies([t.title, t.cue, db.answers[t.id + ':cue'] || ''].join(' '));
  const hint = hits.find(hit => hit.angle)?.angle;
  const visible = keywords.filter(family => !terms.includes(family)).slice(0, 5);
  const fallback = visible.length || terms.length ? '' : tagsHTML(topicThemes.get(t.id));
  return `<div class="topic-ideas">
    ${visible.length ? `<div class="idea-picker"><span>找相似题</span>${visible.map(f => ideaButton(f.name)).join('')}</div>` : fallback}
    ${hint ? `<p class="angle-hint"><strong>串题切入</strong> ${esc(hint)}</p>` : ''}
  </div>`;
}

function refreshBank(selectFirst = false) {
  if (selectFirst) selected = null;
  const terms = searchTerms(query, expandWords);
  $('#idea-panel').innerHTML = ideaPanel(terms);
  $('#topic-results').innerHTML = topicResults(terms);
  const active = $('.topic-list .active');
  if (active) {
    const list = $('.topic-list');
    const delta = active.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (delta > list.clientHeight - active.offsetHeight) list.scrollTop = delta - 45;
  }
}

function searchForIdea(name) {
  query = name;
  expandWords = true;
  matchAny = false;
  showAllIdeas = false;
  selected = null;
  render();
  $('.bank-tools').scrollIntoView({block:'nearest'});
}

function opts(arr,val){return arr.map(([v,l])=>`<option value="${v}" ${v===val?'selected':''}>${l}</option>`).join('')}
function topicDetail(t, hits = [], terms = []) {
  const stories = db.stories.filter(s => s.links.some(l => l.id === t.id));
  const cue = t.cue ? `<div class="cue">
      <div class="eyebrow">PART 2 · CUE CARD</div>
      <h3 lang="en">${esc(t.cue)}</h3>
      <ul>${t.points.map(p => `<li lang="en">${esc(p)}</li>`).join('')}</ul></div>
    <label>我的 Part 2 答案 / 关键词<textarea data-answer="${t.id}:cue" placeholder="先写关键词，也可以保存自己的完整英文答案…">${esc(db.answers[t.id + ':cue'] || '')}</textarea></label>
    <div class="actions">
      <button data-practice="${t.id}:cue">带到跟读室 ↗</button>
      <button data-action="timed">计时回答</button>
      <button data-link-topic="${t.id}">关联故事思路</button>
    </div><hr class="divider">` : '';
  const questions = t.sections.map(group => {
    const qs = group.questions.filter(q => source === 'all' || q.source === source);
    if (!qs.length) return '';
    return `<p class="small muted">${esc(group.title)}</p>` + qs.map(q => {
      const key = t.id + ':' + q.number;
      const answer = db.answers[key] || '';
      const field = fold(q.text + ' ' + answer);
      const matched = terms.some(term => term.match(field));
      return `<details class="${matched ? 'matched-question' : ''}">
        <summary lang="en">${q.number}. ${esc(q.text)} <span class="tag">${q.source === 'core' ? '主' : '补'}</span></summary>
        <p>记录自己的答案，可以朗读英文问题，或把答案带到跟读室。</p>
        <textarea aria-label="${esc(q.text)}的答案" data-answer="${key}" placeholder="我的答案 / 关键词">${esc(answer)}</textarea>
        <div class="actions">
          <button data-speak-question="${key}">听题目</button>
          <button data-practice="${key}">练我的答案 ↗</button>
          <button data-link-topic="${t.id}">关联故事思路</button>
        </div></details>`;
    }).join('');
  }).join('');
  return `<section class="card">
      <div class="eyebrow">${t.part === 'part1' ? 'PART 1' : 'PART 2 & 3'}</div>
      <div class="section-head" style="margin-top:8px">
        <h2>${esc(t.title)}</h2>
        <button data-action="review">${db.review.includes(t.id) ? '★ 已收藏' : '☆ 待复习'}</button>
      </div>
      ${topicIdeas(t, hits, terms)}
      ${cue}
      <h3>${t.part === 'part1' ? 'PART 1 · 逐题练习' : 'PART 3 · 延伸讨论'}</h3>
      <div class="questions">${questions}</div>
      <div class="actions" style="margin-top:20px">
        <button data-action="done" class="${db.done.includes(t.id) ? 'primary' : ''}">${db.done.includes(t.id) ? '✓ 已练习（点击撤销）' : '标记已练习'}</button>
      </div>
    </section>
    <section class="card" style="margin-top:20px">
      <div class="section-head" style="margin-top:0">
        <h2>这道题可以用什么故事？</h2><button data-link-topic="${t.id}">＋ 关联思路</button>
      </div>
      ${stories.length ? stories.map(s => `<div class="row">
        <div class="wrap"><strong>${esc(s.title)}</strong>
          <p>${esc(s.links.find(l => l.id === t.id).note || '还没有填写这道题的切入角度')}</p>
        </div>
        <button data-edit-story="${esc(s.id)}">查看串题</button>
      </div>`).join('') : '<p class="muted">还没有关联。将一个故事关联到这道题，就能看到其他共用素材的话题。</p>'}
      <p class="small muted">关联以话题为单位，可在切入角度里注明 Part 3 的具体问题。</p>
    </section>`;
}
function storiesPage() {
  const s = db.stories.find(x => x.id === storyId);
  if (s) return storyEditor(s);
  return `<div class="eyebrow">STORY CONNECTIONS</div>
    <div class="section-head" style="margin-top:0">
      <div><h1>串题思路库</h1><p class="muted">同一个故事，换一个切入角度。</p></div>
      <button class="primary" data-action="new-story">＋ 新建思路</button>
    </div>
    <div class="filters">
      <input id="story-search" type="search" aria-label="搜索故事" placeholder="用中英文同义词搜故事、标签或关联话题" value="${esc(storyQuery)}">
      <button data-action="example">添加演示故事</button>
    </div>
    <div id="story-results">${storyResults()}</div>`;
}

function storyResults() {
  const list = db.stories.filter(story => {
    const linked = story.links.map(link => [topic(link.id)?.title, topic(link.id)?.cue, link.note].join(' '));
    return matchesText([storyText(story), ...linked].join(' '), storyQuery);
  });
  if (!list.length && storyQuery.trim()) return '<p class="empty">没有匹配的故事，试试其他关键词。</p>';
  if (!list.length) return `<div class="empty"><h2>先存下一个真实的小故事</h2>
    <p>一次旅行、朋友的帮助、学会一项技能……</p><button class="primary" data-action="new-story">写下第一个思路</button></div>`;
  return `<div class="story-grid">${list.map(s => `<article class="card story-card">
    <div class="story-icon">⌘</div><h2 class="wrap">${esc(s.title || '未命名思路')}</h2>
    <p>${esc((s.background || s.event || s.english || '还没有写下故事内容。').slice(0, 100))}</p>
    <div>${tagsHTML([...new Set([...s.tags, ...detectedFamilies(storyText(s)).map(f => f.name)])].slice(0, 6))}</div>
    <div class="actions">
      <button class="primary" data-edit-story="${esc(s.id)}">整理与串题 →</button>
      <span class="small muted">${s.links.length} 个关联话题</span>
    </div></article>`).join('')}</div>`;
}
function storyEditor(s){return `<button class="ghost small" data-action="stories-back">← 全部思路</button><div class="section-head"><div><div class="eyebrow">ONE STORY, MANY ANGLES</div><h1>整理故事，连接话题</h1></div><button class="danger" data-delete-story="${esc(s.id)}">删除思路</button></div><div class="editor"><section class="card"><label>思路标题<input id="story-title" data-story-field="title" value="${esc(s.title)}" placeholder="例如：朋友教我做一道菜"></label><label>背景 · 谁 / 何时 / 哪里<textarea data-story-field="background" placeholder="先用中文写也没关系">${esc(s.background)}</textarea></label><label>经过 · 做了什么<textarea data-story-field="event">${esc(s.event)}</textarea></label><label>转折 · 困难 / 意外 / 解决办法<textarea data-story-field="turn">${esc(s.turn)}</textarea></label><label>结果与感受 · 为什么难忘<textarea data-story-field="result">${esc(s.result)}</textarea></label><label>英文素材 / 关键词<textarea data-story-field="english" placeholder="写适合自己水平的表达；完整英文句子可带到跟读室。">${esc(s.english)}</textarea></label><button data-story-practice="${esc(s.id)}">用这段英文跟读 ↗</button><hr class="divider"><label>主题标签（点击选择）</label><div class="chips">${Object.keys(themeRules).map(tag=>`<button data-tag="${tag}" class="${s.tags.includes(tag)?'active':''}">${tag}</button>`).join('')}</div></section><div><section class="card"><div class="section-head" style="margin-top:0"><h2>共用这套思路的话题</h2><button data-action="add-links">＋ 手动关联</button></div><div id="linked-topics">${linkedHTML(s)}</div></section><section class="card" style="margin-top:20px"><div class="section-head" style="margin-top:0"><h2>可以考虑串起来的题</h2><button data-action="refresh-suggestions">刷新</button></div><p class="small muted">输入中英文关键词后自动更新，优先推荐能共用细节的题。</p><div id="suggestions">${suggestionsHTML(s)}</div></section></div></div>`}
function linkedHTML(s){return s.links.map(l=>{const t=topic(l.id);return t?`<div class="linked"><div class="actions"><strong>${esc(t.title)}</strong><button class="small" data-unlink="${t.id}">移除关联</button></div><div class="small muted">${t.part==='part1'?'PART 1':'PART 2 & 3'}</div><label>这道题的切入角度<textarea data-angle="${t.id}" placeholder="例如：讲“教我技能的人”时，重点突出她如何耐心指导我。">${esc(l.note)}</textarea></label><button class="small ghost" data-open-topic="${t.id}">查看原题 →</button></div>`:''}).join('')||'<div class="empty">尚未关联话题。<br>从下方推荐选择，或手动添加。</div>'}
function suggestionsHTML(s) {
  const list = candidates(s);
  if (!list.length) return '<p class="muted">写下故事或添加标签，相关候选题会自动出现在这里。</p>';
  return list.map(({ t, common, angle }) => `<div class="suggest">
    <button data-add-link="${t.id}">＋ 关联</button><strong>${esc(t.title)}</strong>
    <p>共同灵感 · ${esc(common.join('、'))}</p>
    <p>${esc(angle || t.cue || t.sections[0]?.questions[0]?.text || '')}</p>
  </div>`).join('');
}
function makeStory(example) {
  return {id:uid(),title:example?'示例｜朋友教我做一道菜':'',background:example?'周末，我去朋友家学做一道家常菜。':'',event:example?'她先示范，再让我自己尝试，一边做一边解释步骤。':'',turn:example?'第一次火候没有掌握好，她帮我调整，我又尝试了一次。':'',result:example?'最后成功了。我很有成就感，也更珍惜她的耐心。':'',english:example?'A friend of mine taught me how to cook a simple dish. At first, I found it quite difficult. She was patient and encouraged me to try again. I felt proud when I finally got it right.':'',tags:example?['学习成长','朋友家人','帮助合作']:[],links:[]};
}
function newStory(example = false, firstTopic) {
  const story = makeStory(example);
  if (topic(firstTopic)) story.links.push({id: firstTopic, note: ''});
  db.stories.push(story);
  storyId = story.id;
  save();
  navigate('stories');
}

function wordGroupsModal() {
  const groups = db.wordGroups || [];
  const rows = groups.map(group => `<div class="word-group">
    <button data-use-group="${esc(group.id)}">${esc(group.words[0])}</button>
    <span class="small">${esc(group.words.slice(1).join(' · '))}</span>
    <button class="quiet-action" data-edit-words="${esc(group.id)}">编辑</button>
    <button class="quiet-action danger" data-remove-words="${esc(group.id)}">删除</button>
  </div>`).join('');
  modal('我的同义词', `
    <p>把常用的词放在一组，搜其中一个就能找到整组。第一个词会出现在灵感分组里。</p>
    <label>同一组词，用逗号分隔
      <input id="group-words" placeholder="例如 北海道，札幌，小樽，Hokkaido">
    </label>
    <div id="word-error" role="status"></div>
    <button class="primary" data-action="save-words">保存并搜索</button>
    ${rows ? `<div class="scroll">${rows}</div>` : ''}
  `, '');
  $('#group-words').focus();
}

function saveWords() {
  const input = $('#group-words');
  const id = input.dataset.id || uid();
  const words = [...new Map(input.value.split(/[,，、;；|/]+/).map(word => word.trim()).filter(Boolean)
    .map(word => [fold(word), word])).values()];
  const next = { id, words };
  if (!validWordGroups([next])) {
    $('#word-error').textContent = '每组填 2 到 24 个不同的词，每个词最多 60 个字。';
    return;
  }
  const rest = (db.wordGroups || []).filter(group => group.id !== id);
  const overlap = rest.find(group => group.words.some(word => words.some(other => fold(other) === fold(word))));
  if (overlap) {
    $('#word-error').textContent = `有词已经在「${overlap.words[0]}」里了，可以编辑这一组。`;
    return;
  }
  db.wordGroups = [next, ...rest];
  save();
  $('#dialog').close();
  searchForIdea(words[0]);
}

function batchModal() {
  const rows = matchingTopics(searchTerms(query, expandWords));
  if (!rows.length) {
    toast('当前没有可关联的话题，请调整筛选。');
    return;
  }
  const results = rows.map((row, i) => {
    const heading = row.hits.length && rows[i - 1]?.rank !== row.rank
      ? `<h3 class="match-heading">${resultGroups[row.rank]}</h3>` : '';
    const explanation = row.hits.find(hit => hit.angle)?.angle || matchReason(row);
    return `${heading}<label class="checkrow">
      <input type="checkbox" name="batch-topic" value="${row.t.id}">
      <span><b>${esc(row.t.title)}</b> · ${row.t.part === 'part1' ? 'P1' : 'P2 & 3'}
      <small>${esc(explanation)}</small><small class="existing-link" hidden>已关联</small></span>
    </label>`;
  }).join('');
  modal('批量串题', `
    <label>存到故事卡
      <select id="batch-story">
        <option value="">＋ 新建故事卡</option>
        ${db.stories.map(story => `<option value="${esc(story.id)}">${esc(story.title || '未命名思路')}</option>`).join('')}
      </select>
    </label>
    <label id="batch-title-row">故事名
      <input id="batch-title" value="${esc(query.trim())}" placeholder="例如 和朋友一起旅行">
    </label>
    <div class="batch-count">
      <span role="status" id="batch-count"></span>
      <button class="quiet-action" data-action="select-results">全选</button>
      <button class="quiet-action" data-action="clear-results">清空</button>
    </div>
    <div class="scroll batch-list">${results}</div>
  `, '<button class="primary" data-action="save-batch">保存到故事卡</button>');
  updateBatchSelection();
}

function updateBatchSelection(action) {
  const story = db.stories.find(s => s.id === $('#batch-story').value);
  const linked = new Set(story?.links.map(link => link.id));
  $('#batch-title-row').hidden = Boolean(story);
  let count = 0;
  for (const box of document.querySelectorAll('[name="batch-topic"]')) {
    box.disabled = linked.has(box.value);
    box.closest('label').querySelector('.existing-link').hidden = !box.disabled;
    if (box.disabled || action === 'clear-results') box.checked = false;
    else if (action === 'select-results') box.checked = true;
    if (box.checked) count++;
  }
  $('#batch-count').textContent = `已选 ${count} 个话题`;
  $('[data-action="save-batch"]').disabled = !count;
}

function saveBatch() {
  const story = db.stories.find(s => s.id === $('#batch-story').value);
  const title = $('#batch-title').value.trim();
  if (!story && !title) {
    $('#batch-title').focus();
    $('#batch-title').setCustomValidity('请给新故事起个名字');
    $('#batch-title').reportValidity();
    return;
  }
  const links = [...document.querySelectorAll('[name="batch-topic"]:checked')]
    .filter(box => topic(box.value) && !story?.links.some(link => link.id === box.value))
    .map(box => ({id: box.value, note: ''}));
  if (!links.length) return;
  if (story) {
    story.links.push(...links);
    storyId = story.id;
  } else {
    const card = makeStory(false);
    card.title = title;
    card.links = links;
    db.stories.push(card);
    storyId = card.id;
  }
  const saved = save();
  $('#dialog').close();
  navigate('stories');
  if (saved) toast(`已将 ${links.length} 个话题关联到「${story?.title || title}」`);
}
function modal(title,body,buttons){$('#dialog').innerHTML=`<h2>${esc(title)}</h2>${body}<div class="actions">${buttons}<button data-close-dialog>关闭</button></div>`;$('#dialog').showModal()}
function addLinksModal(){const s=db.stories.find(s=>s.id===storyId);modal('关联更多话题',`<input id="link-search" type="search" placeholder="搜同义词、题目或个人素材" style="width:100%"><div class="scroll" id="link-options">${linkOptions('',s)}</div>`,`<button class="primary" data-close-dialog>完成</button>`)}
function linkOptions(q, s) {
  const available = TOPICS.filter(t => !s.links.some(link => link.id === t.id));
  const rows = searchTopics(available, searchTerms(q));
  return rows.map(row => `<div class="row">
    <div>${esc(row.t.title)}${row.hits.length ? `<p>${esc(matchReason(row))}</p>` : ''}</div>
    <button data-modal-link="${row.t.id}">关联</button>
  </div>`).join('') || '<p class="muted">没有未关联的匹配话题</p>';
}
function linkStoryModal(id){modal('选择要共用的故事',db.stories.length?`<div class="scroll">${db.stories.map(s=>`<div class="row"><span>${esc(s.title||'未命名思路')}</span><button data-choose-story="${esc(s.id)}" data-target="${id}" ${s.links.some(l=>l.id===id)?'disabled':''}>${s.links.some(l=>l.id===id)?'已关联':'关联'}</button></div>`).join('')}</div>`:'<p>还没有故事，请先新建一张思路卡。</p>',`<button data-action="new-story" data-link-first="${id}">新建思路</button>`)}
function sentences(){return db.studioText.match(/[^.!?\n]+(?:[.!?]+|$)/g)?.map(s=>s.trim()).filter(Boolean)||[]}
function studioPage(){const lines=sentences();sentenceIndex=Math.min(sentenceIndex,Math.max(0,lines.length-1));return `<div class="eyebrow">LISTEN · SPEAK · REPEAT</div><h1>跟读录音室</h1><p class="muted">听清一句，录下一句，再比较自己的声音。基础练习完全免费。</p><div class="tabs"><button data-mode="shadow" class="${studioMode==='shadow'?'active':''}">逐句跟读</button><button data-mode="timed" class="${studioMode==='timed'?'active':''}">Part 2 计时回答</button></div><div class="studio-grid"><section class="card"><label>${studioMode==='shadow'?'练习文本 · 可粘贴你的英文答案':'题目 / 提纲 · 仅作提示，不自动朗读'}<textarea id="studio-source" placeholder="从题库或故事卡带入答案，也可以在这里粘贴英文…">${esc(db.studioText)}</textarea></label><div class="actions"><button data-action="split">更新句子</button><select id="voice" aria-label="示范语音"></select><select id="rate" aria-label="播放语速">${opts([['0.7','0.7× 慢速'],['0.85','0.85×'],['1','1× 正常']], '0.85')}</select></div><p id="voice-note" class="small muted">示范使用设备提供的语音。英音 / 美音取决于设备可用声音。</p><div id="sentences">${studioMode==='shadow'?linesHTML(lines):'<div class="cue"><h3>准备 1 分钟 → 回答最多 2 分钟</h3><p>准备结束后，点击录音开始回答。录音达到 2 分钟会自动停止。</p><button data-action="prepare">开始 / 重新准备 1 分钟</button><strong id="prep-status" style="margin-left:15px"></strong></div>'}</div></section><div><section class="card center"><div class="eyebrow">YOUR VOICE</div><div class="timer" id="record-time">00:00</div><p id="record-status" class="muted">准备好后，点击开始录音</p><button class="record-btn" id="record-button" data-action="record" aria-label="开始录音">●</button><p class="small muted">${studioMode==='shadow'?'单次最多 5 分钟；先停止示范播放再录音。':'回答最多 2 分钟；计时从录音真正开始时计算。'}</p><div class="notice" style="text-align:left">这里提供示范、录音与对比，不生成发音分数。请关注尾音、重音、意群停顿和语调；不会把转写准确率冒充发音评分。</div></section><section class="card" style="margin-top:20px"><div class="section-head" style="margin-top:0"><h2>我的录音</h2><span class="small muted">可回听 / 下载 / 删除</span></div><div id="recordings"><p class="muted">正在读取录音…</p></div></section></div></div>`}
function linesHTML(lines){return lines.length?lines.map((s,i)=>`<div class="sentence ${i===sentenceIndex?'active':''}" data-sentence="${i}"><small>${String(i+1).padStart(2,'0')}</small><span lang="en" style="flex:1">${esc(s)}</span><button data-play-line="${i}" aria-label="播放第${i+1}句">▶</button></div>`).join('')+'<button data-action="stop-speech">停止播放</button>':'<div class="empty" style="margin-top:20px">先输入英文文本，再点击「更新句子」。</div>'}
let voices=[];
function loadVoices(){if(!('speechSynthesis' in window)){$('#voice-note').textContent='这个浏览器不支持示范朗读；仍可录音回听。';return}voices=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('en'));const el=$('#voice');if(el){const prev=el.value;el.innerHTML=voices.length?voices.map((v,i)=>`<option value="${i}">${esc(v.name)} (${esc(v.lang)})</option>`).join(''):'<option value="">系统默认英语</option>';if(prev&&Number(prev)<voices.length)el.value=prev;}}
if('speechSynthesis' in window)speechSynthesis.addEventListener('voiceschanged',()=>{if(page==='studio')loadVoices()});
function speak(text){if(recordBusy){toast('录音时不能播放示范');return}if(!('speechSynthesis' in window)){toast('浏览器不支持示范朗读');return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=Number($('#rate')?.value||0.85);const v=voices[Number($('#voice')?.value)];if(v)u.voice=v;u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))toast('朗读失败，请更换语音或检查系统英语声音')};speechSynthesis.speak(u)}
let audioDB;
function openAudioDB(){if(!audioDB)audioDB=new Promise((resolve,reject)=>{const r=indexedDB.open('speaking-studio-plus-audio',1);r.onupgradeneeded=()=>r.result.createObjectStore('clips',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});return audioDB}
async function audioOp(method,value){const d=await openAudioDB();return new Promise((resolve,reject)=>{const tx=d.transaction('clips',method==='getAll'?'readonly':'readwrite'),store=tx.objectStore('clips'),req=method==='getAll'?store.getAll():store[method](value);let result;req.onsuccess=()=>result=req.result;tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
function downloadBlob(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
async function showRecordings(){try{const clips=(await audioOp('getAll')).sort((a,b)=>b.created-a.created);if(page!=='studio')return;urls.forEach(URL.revokeObjectURL);urls=[];$('#recordings').innerHTML=clips.length?clips.map(c=>{const u=URL.createObjectURL(c.blob);urls.push(u);return `<div class="recording-item"><strong class="small wrap">${esc(c.title)}</strong><p class="small muted">${esc(new Date(c.created).toLocaleString())} · ${c.duration} 秒 · ${c.mode==='timed'?'计时回答':'跟读'}</p><audio controls preload="metadata" src="${u}"></audio><div class="actions"><a class="small" href="${u}" download="speaking-${c.created}.${c.blob.type.includes('mp4')?'m4a':'webm'}">下载录音</a><button class="small danger" data-delete-recording="${esc(c.id)}">删除</button></div></div>`}).join(''):'<div class="empty">第一次录音会出现在这里。</div>'}catch(e){if($('#recordings'))$('#recordings').textContent='无法打开录音存储。请检查浏览器是否允许本地数据。'}}
function formatTime(ms){const n=Math.floor(ms/1000);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
async function toggleRecord(){if(recordBusy){if(record?.state==='recording')record.stop();return}if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('录音需要 HTTPS 或 localhost，以及支持录音的浏览器。');return}recordBusy=true;$('#record-status').textContent='正在请求麦克风…';$('#record-button').disabled=true;try{window.speechSynthesis?.cancel();stream=await navigator.mediaDevices.getUserMedia({audio:true});const mime=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));record=new MediaRecorder(stream,mime?{mimeType:mime}:{});chunks=[];const mode=studioMode;const title=(mode==='shadow'?(sentences()[sentenceIndex]||db.studioText):db.studioText)||'自由口语练习';record.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};record.onerror=()=>{toast('录音发生错误，请重试');if(record.state!=='inactive')record.stop();else cleanupRecord()};record.onstop=async()=>{const seconds=Math.max(1,Math.round((Date.now()-recordStart)/1000));const blob=new Blob(chunks,{type:record.mimeType});cleanupRecord();if(!blob.size){toast('没有收到录音数据，请检查麦克风');return}try{await audioOp('put',{id:uid(),created:Date.now(),duration:seconds,mode,title:title.slice(0,120),blob});db.sessions++;save();$('#record-status').textContent='录音已保存，可以回听和对比';await showRecordings()}catch(e){toast('录音保存失败，已为你下载文件');downloadBlob(blob,'speaking-recording.'+(blob.type.includes('mp4')?'m4a':'webm'))}};record.start();recordStart=Date.now();$('#record-button').disabled=false;$('#record-button').textContent='■';$('#record-button').classList.add('recording');$('#record-button').setAttribute('aria-label','停止录音');$('#record-status').textContent='正在录音 · 点击方块停止';clearInterval(prepHandle);$('#prep-status')&&($('#prep-status').textContent='');timerHandle=setInterval(()=>{$('#record-time').textContent=formatTime(Date.now()-recordStart);if(Date.now()-recordStart>=(mode==='timed'?120000:300000)&&record.state==='recording')record.stop()},200)}catch(e){cleanupRecord();$('#record-status').textContent='未能开始录音';toast(e.name==='NotAllowedError'?'未获得麦克风权限，请在浏览器地址栏允许使用麦克风。':'无法使用麦克风，请检查设备和浏览器。')}}
function cleanupRecord(){clearInterval(timerHandle);stream?.getTracks().forEach(t=>t.stop());stream=null;recordBusy=false;if($('#record-button')){$('#record-button').disabled=false;$('#record-button').textContent='●';$('#record-button').classList.remove('recording');$('#record-button').setAttribute('aria-label','开始录音')}}
function dataPage(){return `<div class="eyebrow">YOUR DATA, YOUR CONTROL</div><h1>备份与设置</h1><p class="muted">把你的答案、串题素材和录音一起带走。</p><div class="grid2"><section class="card"><h2>导出与恢复</h2><p>完整备份包含故事、关联角度、自定义同义词、答案、复习标记和录音。恢复时按编号合并，重复编号以备份内容为准。</p><div class="actions"><button class="primary" data-action="export">导出完整备份</button><button data-action="export-text">只导出文字</button><button data-action="import">导入备份</button><input type="file" id="import-file" accept="application/json,.json" hidden></div><p class="small muted">录音较多时完整备份可能较大，请等待导出完成。文字备份不包含音频。</p><div id="backup-status" class="status" role="status"></div></section><section class="card"><h2>数据保存在哪里？</h2><p>文字保存在浏览器本地，录音保存在浏览器音频数据库。网站不上传你的答案或录音到服务器，没有账号同步。</p><p class="small muted">清理浏览器数据、使用隐私模式或更换网址后，旧记录可能无法访问。请定期导出。GitHub 只存网站代码，不存你的个人练习。</p><p class="small muted">示范朗读由设备 / 浏览器提供，部分语音可能使用系统在线服务；本站没有接入付费语音接口。</p></section></div><section class="card" style="margin-top:22px"><h2>管理我的内容</h2><p>故事卡、单条录音都可以在对应页面删除。单题答案可在题库中清空；收藏和已练习标记可以点击撤销。</p><div class="notice">题目内容沿用原站题库，网站界面与练习功能为独立新版。题库不会自动更新到下一季度。</div><a href="https://tuuuutuu.github.io/ielts-speaking-study/" target="_blank" rel="noopener">查看原题库来源 ↗</a></section>`}
const blobData=b=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(b)});
async function exportData(audio){const el=$('#backup-status');el.textContent='正在准备备份…';try{const clips=audio?await audioOp('getAll'):[];const records=[];for(const c of clips){const {blob,...meta}=c;records.push({...meta,data:await blobData(blob)})}const out={format:'speaking-studio-plus-backup',version:1,exportedAt:new Date().toISOString(),data:db,recordings:records};downloadBlob(new Blob([JSON.stringify(out)],{type:'application/json'}),'speaking-studio-plus-backup-'+new Date().toISOString().slice(0,10)+'.json');el.textContent='已生成备份文件，请保管好下载的 JSON 文件。'}catch(e){el.textContent='完整备份失败，可尝试只导出文字。'}}
async function importData(file){if(!file)return;try{const x=JSON.parse(await file.text());if(x.format!=='speaking-studio-plus-backup'||!validData(x.data)||!Array.isArray(x.recordings))throw Error();const clips=x.recordings.map(c=>{if(typeof c.id!=='string'||typeof c.title!=='string'||!Number.isFinite(c.created)||!Number.isFinite(c.duration)||typeof c.data!=='string'||!/^data:audio\/[A-Za-z0-9.+-]+(?:;codecs=[A-Za-z0-9.,_-]+)?;base64,[A-Za-z0-9+/=]*$/.test(c.data))throw Error();const [head,b64]=c.data.split(',');const bytes=Uint8Array.from(atob(b64),v=>v.charCodeAt(0));return {id:c.id,title:c.title,created:c.created,duration:c.duration,mode:c.mode==='timed'?'timed':'shadow',blob:new Blob([bytes],{type:head.slice(5,-7)})}});modal('恢复这个备份？',`<p>包含 ${x.data.stories.length} 张故事卡、${Object.keys(x.data.answers).length} 条答案、${x.data.wordGroups?.length || 0} 组自定义词、${clips.length} 段录音。同编号的内容会被备份覆盖；其他现有记录保留。</p>`,`<button class="primary" id="confirm-import">合并恢复</button>`);$('#confirm-import').onclick=async()=>{try{for(const c of clips)await audioOp('put',c);const stories=new Map(db.stories.map(s=>[s.id,s]));x.data.stories.forEach(s=>stories.set(s.id,s));const wordGroups=new Map([...(db.wordGroups || []), ...(x.data.wordGroups || [])].map(group=>[group.id,group]));db={...db,wordGroups:[...wordGroups.values()],stories:[...stories.values()],answers:{...db.answers,...x.data.answers},review:[...new Set([...db.review,...x.data.review])],done:[...new Set([...db.done,...x.data.done])],studioText:x.data.studioText,sessions:Math.max(db.sessions,x.data.sessions)};const ok=save();$('#dialog').close();toast(ok?'备份恢复完成':'已载入，但本地保存失败；请导出备份');render()}catch(e){toast('恢复未完成，部分录音可能已导入，请重试同一备份。')}}}catch(e){toast('文件无效：请选择由本网站导出的 JSON 备份')}}
function askDelete(title,action){modal(title,'<p>删除后只能通过之前导出的备份恢复。</p>','<button class="danger" id="confirm-delete">确认删除</button>');$('#confirm-delete').onclick=async()=>{try{await action();$('#dialog').close();toast('已删除')}catch(e){toast('删除失败，请重试')}}}
function refreshConnections(){const s=db.stories.find(s=>s.id===storyId);if(s&&$('#linked-topics')){$('#linked-topics').innerHTML=linkedHTML(s);$('#suggestions').innerHTML=suggestionsHTML(s)}}
let suggestionTimer;
function refreshSuggestions() {
  const story = db.stories.find(s => s.id === storyId);
  if (story && $('#suggestions')) $('#suggestions').innerHTML = suggestionsHTML(story);
}
function handleSearch(el) {
  if (el.id === 'topic-search') {
    query = el.value;
    if (!query.trim()) matchAny = false;
    refreshBank(true);
  } else if (el.id === 'story-search') {
    storyQuery = el.value;
    $('#story-results').innerHTML = storyResults();
  } else if (el.id === 'link-search') {
    $('#link-options').innerHTML = linkOptions(el.value, db.stories.find(s => s.id === storyId));
  }
}

document.addEventListener('compositionend', e => handleSearch(e.target));
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.answer) {
    db.answers[el.dataset.answer] = el.value;
    save();
  } else if (el.dataset.storyField) {
    const s = db.stories.find(s => s.id === storyId);
    s[el.dataset.storyField] = el.value;
    save();
    clearTimeout(suggestionTimer);
    suggestionTimer = setTimeout(refreshSuggestions, 250);
  } else if (el.dataset.angle) {
    db.stories.find(s => s.id === storyId).links.find(l => l.id === el.dataset.angle).note = el.value;
    save();
  } else if (el.id === 'studio-source') {
    db.studioText = el.value;
    save();
  } else if (el.id === 'batch-title') {
    el.setCustomValidity('');
  } else if (!e.isComposing) {
    handleSearch(el);
  }
});

document.addEventListener('change', e => {
  const el = e.target;
  if (['part','category','source'].includes(el.id)) {
    if (el.id === 'part') {
      part = el.value;
      category = 'all';
    }
    if (el.id === 'category') {
      category = el.value;
      if (category !== 'all') part = 'part23';
    }
    if (el.id === 'source') source = el.value;
    render();
  }
  if (el.id === 'match-mode') {
    matchAny = el.value === 'any';
    refreshBank(true);
  }
  if (el.id === 'batch-story' || el.name === 'batch-topic') updateBatchSelection();
  if (el.id === 'import-file') importData(el.files[0]);
});

function ideaActions(d) {
  if (d.idea) {
    searchForIdea(d.idea);
    return true;
  }
  if (d.expand) {
    expandWords = d.expand === 'yes';
    selected = null;
    render();
    $('#topic-search').focus();
    return true;
  }
  if (d.useGroup || d.editWords || d.removeWords) {
    const group = db.wordGroups.find(g => g.id === (d.useGroup || d.editWords || d.removeWords));
    if (d.editWords) {
      const input = $('#group-words');
      input.dataset.id = group.id;
      input.value = group.words.join('，');
      input.focus();
    } else if (d.removeWords) {
      db.wordGroups = db.wordGroups.filter(g => g.id !== group.id);
      save();
      render();
      wordGroupsModal();
    } else {
      $('#dialog').close();
      searchForIdea(group.words[0]);
    }
    return true;
  }
  switch (d.action) {
    case 'reset-search':
      part = category = source = 'all';
      reviewOnly = false;
      searchForIdea('');
      break;
    case 'clear-query':
      query = '';
      matchAny = false;
      $('#topic-search').value = '';
      refreshBank();
      $('#topic-search').focus();
      break;
    case 'toggle-ideas':
      showAllIdeas = !showAllIdeas;
      $('#idea-panel').innerHTML = ideaPanel([]);
      break;
    case 'word-groups': wordGroupsModal(); break;
    case 'save-words': saveWords(); break;
    case 'group-topics': batchModal(); break;
    case 'clear-results':
    case 'select-results': updateBatchSelection(d.action); break;
    case 'save-batch': saveBatch(); break;
    default: return false;
  }
  return true;
}

function selectTopic(id) {
  selected = id;
  db.last = id;
  save();
  const terms = searchTerms(query, expandWords);
  const row = matchingTopics(terms).find(item => item.t.id === id);
  if (!row) {
    refreshBank();
    return;
  }
  for (const button of document.querySelectorAll('[data-topic]')) {
    const active = button.dataset.topic === id;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  $('#current-topic').innerHTML = topicDetail(row.t, row.hits, terms);
}

document.addEventListener('click',async e=>{const b=e.target.closest('button,[data-sentence],[data-nav]');if(!b||b.disabled)return;const d=b.dataset;if(ideaActions(d))return;if(d.closeDialog!==undefined){$('#dialog').close();return}if(d.nav||d.go){e.preventDefault();storyId=null;navigate(d.nav||d.go);return}if(d.topic){selectTopic(d.topic);return}if(d.openTopic){selected=d.openTopic;db.last=selected;save();part='all';category='all';query='';matchAny=false;reviewOnly=false;source='all';navigate('topics');return}if(d.editStory){storyId=d.editStory;navigate('stories');return}if(d.deleteStory){askDelete('删除这张思路卡？',()=>{db.stories=db.stories.filter(s=>s.id!==d.deleteStory);storyId=null;save();render()});return}if(d.tag){const s=db.stories.find(s=>s.id===storyId);s.tags=s.tags.includes(d.tag)?s.tags.filter(t=>t!==d.tag):[...s.tags,d.tag];save();b.classList.toggle('active');refreshConnections();return}if(d.addLink||d.modalLink){const s=db.stories.find(s=>s.id===storyId),id=d.addLink||d.modalLink;if(!s.links.some(l=>l.id===id))s.links.push({id,note:''});save();refreshConnections();if(d.modalLink)$('#link-options').innerHTML=linkOptions($('#link-search').value,s);return}if(d.unlink){const s=db.stories.find(s=>s.id===storyId);s.links=s.links.filter(l=>l.id!==d.unlink);save();refreshConnections();return}if(d.linkTopic){linkStoryModal(d.linkTopic);return}if(d.chooseStory){const s=db.stories.find(s=>s.id===d.chooseStory);s.links.push({id:d.target,note:''});save();$('#dialog').close();render();return}if(d.practice||d.storyPractice){const text=d.practice?db.answers[d.practice]:db.stories.find(s=>s.id===d.storyPractice).english;if(!text?.trim()){toast('先写下自己的英文答案，再带到跟读室');return}db.studioText=text;studioMode='shadow';sentenceIndex=0;save();navigate('studio');return}if(d.speakQuestion){const [id,num]=d.speakQuestion.split(':');speak(topic(id).sections.flatMap(g=>g.questions).find(q=>q.number===Number(num)).text);return}if(d.mode){if(recordBusy){toast('请先停止录音');return}studioMode=d.mode;window.speechSynthesis?.cancel();clearInterval(prepHandle);render();return}if(d.playLine!==undefined){sentenceIndex=Number(d.playLine);$('#sentences').innerHTML=linesHTML(sentences());speak(sentences()[sentenceIndex]);return}if(d.sentence!==undefined){if(recordBusy)return;sentenceIndex=Number(d.sentence);$('#sentences').innerHTML=linesHTML(sentences());return}if(d.deleteRecording){askDelete('删除这段录音？',async()=>{await audioOp('delete',d.deleteRecording);await showRecordings()});return}
switch(d.action){case 'continue':selected=db.last;query='';part='all';category='all';navigate('topics');break;case 'new-story':$('#dialog').close();newStory(false,d.linkFirst);break;case 'example':newStory(true);break;case 'stories-back':storyId=null;render();break;case 'refresh-suggestions':refreshConnections();toast('已更新候选题');break;case 'add-links':addLinksModal();break;case 'review-filter':reviewOnly=!reviewOnly;render();break;case 'review':db.review=db.review.includes(selected)?db.review.filter(id=>id!==selected):[...db.review,selected];save();render();break;case 'done':db.done=db.done.includes(selected)?db.done.filter(id=>id!==selected):[...db.done,selected];save();render();break;case 'timed':db.studioText=[topic(selected).cue,...topic(selected).points].join('\n');studioMode='timed';save();navigate('studio');break;case 'split':if(studioMode==='timed'){toast('计时模式直接使用上方题目或提纲');break}if(recordBusy){toast('请先停止录音');break}sentenceIndex=0;$('#sentences').innerHTML=linesHTML(sentences());toast('已更新练习句子');break;case 'stop-speech':window.speechSynthesis?.cancel();break;case 'record':await toggleRecord();break;case 'prepare':if(recordBusy){toast('请先停止录音');break}clearInterval(prepHandle);prepEnd=Date.now()+60000;$('#prep-status').textContent='01:00';prepHandle=setInterval(()=>{const left=Math.max(0,prepEnd-Date.now());$('#prep-status').textContent=formatTime(left);if(left===0){clearInterval(prepHandle);$('#prep-status').textContent='准备结束，请点击录音';toast('准备时间结束，点击录音开始回答')}},200);break;case 'export':await exportData(true);break;case 'export-text':await exportData(false);break;case 'import':$('#import-file').click();break;}
});
window.addEventListener('beforeunload',e=>{if(recordBusy){e.preventDefault();e.returnValue=''}});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{const next=JSON.parse(e.newValue);if(validData(next)){db=next;$('#saveState').textContent='另一标签页的数据已载入';if(!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)&&!recordBusy)render()}}catch{}}});
window.addEventListener('hashchange',()=>{const p=location.hash.slice(1);if(Object.hasOwn(labels,p)&&p!==page){if(recordBusy){history.replaceState(null,'','#'+page);toast('请先停止录音');return}page=p;storyId=null;window.speechSynthesis?.cancel();clearInterval(prepHandle);render()}});
page=Object.hasOwn(labels,location.hash.slice(1))?location.hash.slice(1):'home';render();
