"use strict";
const {series, inventories, references, parts, trials, courses, sources, motors, benchmark, motions} = DATA
const root=document.getElementById('root')
const $=id=>document.getElementById(id)
const h=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s#·_\/\-]/g,'').replace(/\.dat/g,'')
const num=(v,n=1)=>Number(v).toFixed(n).replace(/\.0+$/,'')
const count=v=>v.toLocaleString('en-US')
const png=(id,src='stills')=>`${src}/${id}.webp`
const specimen=id=>series.find(m=>m.id===id)
const pairName={M:'8883',XL:'8882',L:'88003',S:'88004'}
const aliases={m:'8883',m电机:'8883',l:'88003',l电机:'88003',xl:'8882',xl电机:'8882',servo:'88004',伺服:'88004',舵机:'88004'}
const kitRef={'PF M':'8883','PF XL':'8882','PF L':'88003','PF Servo':'88004'}
const referenceKey=x=>Object.entries(x.motors).map(([k,n])=>n+' × '+k).join(' · ')
const external=(label,url)=>`<a rel="noreferrer" target="_blank" href="${h(url)}">${h(label)}</a>`
function localUrl(url) {
 if(!url.endsWith('.md'))return url
 const here=new URL('./',location.href),path=new URL(url,location.href)
 return DATA.manual[decodeURI(path.href.slice(here.href.length))]||url
}
const local=(label,url,css='')=>`<a href="${h(localUrl(url))}" ${/\.csv$|^trials\/\d+\.json$/.test(url)?'download':''} class="btn ${css}">${h(label)}</a>`
const keycap=s=>`<kbd>${h(s)}</kbd>`
const folder=m=>'research/'+m.module+'/'
const empty=`<div class="sheet empty">没有找到匹配项。试试“8883”“履带”或套装号。</div>`
const opts=(values,active)=>values.map(([v,n])=>`<option value="${v}" ${active===v?'selected':''}>${h(n)}</option>`).join('')
const crumb=(label,id='#home')=>`<div class="bread"><a href="${id}">← ${id==='#references'?'装配库':id==='#lab'?'遥控试验':'机构图鉴'}</a><span>/</span>${h(label)}</div>`
const intro=(code,title,description)=>`<div><span class="eyebrow">${h(code)}</span><h1>${h(title)}</h1>${description?`<p class="lead">${h(description)}</p>`:''}</div>`
const mkTable=(titles,rows)=>`<div class="tableScroll"><table><thead><tr>${titles.map(v=>`<th>${h(v)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${h(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const navLocations=['home','tour','gaits','lab','grade','compare','curves','references','guide']
let query='',group='all',refQuery='',refMotor='',raf=0,rememberY={}
function filter(phrase,body,ids) {
  const s=norm(body)
  return phrase.trim().split(/\s+/).every(t=>{const k=norm(t);return aliases[k]?ids.includes(aliases[k]):s.includes(k)})
}
function tile(m){
 const inv=inventories[m.id]
 return `<a class="tile" href="#${m.id}" style="--c:#${m.color}">
 <div class="cover"><img loading="lazy" src="${png(m.id)}" alt="${h(m.name)}三维模型"><span class="number">${m.id}</span></div>
 <div class="copy"><div class="tint"></div><div class="spaced"><h3>${h(m.name)}</h3><span class="badge">${h(m.tag)}</span></div>
 <p class="minor">${h(m.by)}</p><p class="desc">${h(m.caption)}</p>
 <div class="tail"><span class="minor">${h(m.metric)}</span><b>查看传动 →</b></div></div></a>`
}
function home(){
 const n=series.reduce((s,m)=>s+m.specs.kinds.length,0)
 root.innerHTML=`<section class="feature"><div class="intro">
 ${intro('TECHNIC MOTION LAB    /    BLENDER 5.3','乐高科技组运动工坊','跟着动力从电机走到轮胎、足端和吊钩。逐帧看传动，再对比不同电池、坡度和负载下的试跑结果。')}
 <div class="count"><b>${series.length}</b> 动态机构 <b>${n}</b> 电机 <b>${references.length}</b> 装配参考</div>
 <div class="btns">${local('遥控试验 →','#lab','primary')}${local('一分钟导览','#tour')}${local('使用指南','#guide')}</div></div>
 <a class="heroImage" href="#01"><img fetchpriority="high" src="stills/01.webp" alt="红色底盘，前桥伺服与后桥差速器"><div class="caption"><i>▶</i>01　遥控车底盘　/　M + Servo</div></a>
 </section>
 <section class="section"><div class="spaced"><h2>选择机构</h2><span id="found" class="minor"></span></div>
 <div class="toolbar"><input id="q" type="search" placeholder="搜名称、作者、8883、齿条或 LDraw 零件号" aria-label="检索动态机构" value="${h(query)}">
 <div class="controls" id="groups">${[['all','全部'],['wheels','车轮与履带'],['feet','足式机器人'],['fixed','定置机械']].map(([k,t])=>`<button data-k="${k}">${t}</button>`).join('')}</div></div>
 <div class="catalog" id="cards"></div></section>
 <section class="section"><div class="spaced"><h2>同屏观察</h2><span class="minor">每段 8 秒，直接打开视频</span></div>
 <div class="catalog">${[['00','传动与行走机构','01 至 06'],['10','大型动力机械','07 至 09、11'],['20','步态与支承','双足、四足、六足、八足']].map(([id,title,sub])=>`<a class="tile" href="motion/${id}.mp4"><div class="cover"><img loading="lazy" src="stills/${id}.webp" alt="${title}"></div><div class="copy"><h3>▶　${title}</h3><p class="minor">${sub}</p></div></a>`).join('')}</div></section>
 <section class="section sheet"><div class="spaced"><div><h3>继续找装配图</h3><p class="minor">26 个套装的 32 种原始装配，按零件记录查找实物电机。</p></div>${local('进入装配库 →','#references')}</div></section>`
 function refresh(){
    const matches=series.filter(m=>{
      const groupName= !m.specs.box.length?'fixed':['02','03','05','12'].includes(m.id)?'feet':'wheels'
      const ids=m.specs.kinds.map(k=>pairName[k])
      const bag=[m.id,m.name,m.eng,m.module,m.by,m.tag,m.terms,m.spec,m.metric,m.path,m.caption,...ids,...parts[m.id].flatMap(r=>r.slice(0,2)),...inventories[m.id].groups]
      return (group==='all'||group===groupName)&&filter(query,bag.join(' '),ids)
    })
    $('cards').innerHTML=matches.map(tile).join('')||empty
    $('found').textContent=matches.length+' / '+series.length+' 台'
    for(const b of $('groups').children){b.classList.toggle('active',b.dataset.k===group);b.setAttribute('aria-pressed',b.dataset.k===group)}
 }
 $('q').oninput=e=>{query=e.target.value;refresh()}
 for(const b of $('groups').children)b.onclick=()=>{group=b.dataset.k;refresh()}
 refresh()
}
function shelf(){
 const fields=[...new Set(references.flatMap(x=>Object.keys(x.motors)))]
 const total=references.reduce((s,x)=>s+Object.values(x.motors).reduce((a,b)=>a+b,0),0)
 root.innerHTML=`<div class="spaced topline">
 ${intro('OMR    /    STATIC REFERENCE','原始装配库','从 LDraw OMR 选取含电机的 32 种静态装配，按世界坐标去重后共 '+total+' 台电机。按套装号、作者或电机筛选，点开卡片可查原作者和装配文件。')}
 <div class="btns">${local('如何看装配图','research/intake/README.md','primary')}${local('装配来源表','research/catalog/README.md')}</div></div>
 <div class="toolbar"><input type="search" id="refQ" aria-label="检索原始装配" placeholder="套装号、作者、车型、零件号或电机" value="${h(refQuery)}">
 <select id="refMotor" aria-label="按电机筛选">${opts([['','全部电机'],...fields.map(k=>[k,k])],refMotor)}</select><span id="refN" class="minor"></span></div>
 <div class="catalog small" id="refCards"></div>`
 function refresh(){
   const matches=references.filter(m=>{
      const ids=Object.keys(m.motors).map(k=>kitRef[k]||k)
      return (!refMotor||m.motors[refMotor])&&filter(refQuery,[m.key,m.cn,m.id,m.year,m.eng,m.author,m.variant,...Object.keys(m.parts),...Object.keys(m.motors),...ids].join(' '),ids)
   })
   $('refN').textContent=matches.length+' 项'
   $('refCards').innerHTML=matches.map(m=>`<a class="tile" href="#${m.key}"><div class="cover"><img loading="lazy" src="${png(m.key,'reference')}" alt="${h(m.cn)}"><span class="number">${h(m.id)}</span></div>
      <div class="copy"><div class="spaced"><h3>${h(m.cn)}</h3>${DATA.library_index[m.key]?'<span class="badge">可看改装</span>':''}</div><p class="minor">${referenceKey(m)}　·　${m.year}</p></div></a>`).join('')||empty
 }
 $('refQ').oninput=e=>{refQuery=e.target.value;refresh()}
 $('refMotor').onchange=e=>{refMotor=e.target.value;refresh()}
 refresh()
}
function reference(m){
 const twin=DATA.library_index[m.key]
 root.innerHTML=crumb(m.id+'  '+m.cn,'#references')+`<div class="split">
 <img class="cardimg" src="reference/${m.key}.webp" alt="${h(m.cn)}">
 <div class="sheet detail">${intro(m.key+'   /   '+m.year+'   /   '+m.id,m.cn,[m.eng,m.variant].filter(Boolean).join(' · '))}
 <p>${h(m.author)}</p><hr>
 <h3>静态装配</h3><p>${h(referenceKey(m))}</p><p>电机件号　${Object.keys(m.parts).join(' · ')}<br>网格实例　${count(m.meshes)}</p>
 <div class="btns">${twin?local('去看遥控改装 →','#'+twin,'bright'):''}${external('原始页面',m.url)}</div></div></div>
 <div class="sheet section"><h3>装配和许可说明</h3><p class="detail">模型按公开 MPD 的子模型路径递归装配。保留零件和原作者署名，模型不含关节动画。若有对应的运动改装，可从卡片上方查看传动和试跑。</p>
 ${m.substitutions.length?`<p class="note">${m.substitutions.map(h).join(' · ')}</p>`:''}
 <p class="minor">${m.path_cap_count?'识别到 '+m.path_cap_count+' 个 LDCad 线端电机。':''}${m.repeated?'剔除 '+m.repeated+' 个重复电机引用。':''}原装配声明 CC BY 2.0。${m.noncommercial_metadata?'原文件另含限非商业用途的 LDCad 元数据。':''}</p>
 <div class="btns">${external('原作者文件',m.source)}${local('零件署名与许可','library/Reference-Credits.txt')}${local('查找其他装配','#references')}</div></div>`
}
function player(file,still,fields,rows){
 const cover=file?'posters/'+(file.startsWith('trials/')?'P':'')+file.split('/').at(-1).replace('.mp4','.jpg'):''
 return `<div class="frame player">${file?`<video playsinline poster="${cover}" preload="auto" aria-label="点击播放或暂停" src="${file}" id="video"></video>`:`<img src="${still}" alt="机构画面">`}
 <div class="pad"><div class="plothead"><div class="controls">
 <button id="prev" aria-label="上一帧">−1</button><button id="toggle" ${!file?'disabled':''}>播放</button><button id="next" aria-label="下一帧">+1</button>
 ${file?[.25,.5,1].map(k=>`<button data-rate="${k}" class="${k===1?'active':''}">${k===.25?'¼':k===.5?'½':1}×</button>`).join(''):''}
 ${file?'<button id="wide" title="全屏观看">全屏</button>':''}</div>
 <span class="mono" id="frno">001 / 240</span></div>
 <input type="range" id="scrub" aria-label="选择帧" min="1" max="${rows.length}" step="1" value="1">
 <div class="meters">${fields.map((f,i)=>`<div><span>${h(f.label)}</span><b id="v${i}"></b><small>${h(f.unit)}</small></div>`).join('')}</div></div></div>`
}
function bindPlayer(fields,rows,fn=()=>{}){
 const video=$('video'),scrub=$('scrub')
 let frame=1
 function update(index){
    if(!scrub.isConnected || (video && !video.isConnected))return
    frame=Math.max(1,Math.min(rows.length,index));scrub.value=frame
    $('frno').textContent=String(frame).padStart(3,'0')+' / '+rows.length
    rows[frame-1].forEach((n,i)=>{$('v'+i).textContent=num(n,fields[i].digits??1)})
    fn(frame-1)
 }
 function seek(index){
    update(index)
    if(video){video.pause();video.currentTime=(frame-1+.05)/30}
 }
 function tick(){
    if(!video||!video.isConnected||video.paused)return
    update(1+Math.floor(30*video.currentTime+.0001))
    raf=requestAnimationFrame(tick)
 }
 if(video){
    $('toggle').onclick=video.onclick=()=>video.paused?video.play().catch(e=>{
       if(video.isConnected&&e.name!=='AbortError'){video.controls=true;$('toggle').textContent='重试'}
    }):video.pause()
    $('wide').onclick=video.ondblclick=async()=>{
        try {
           if(video.requestFullscreen)await video.requestFullscreen()
           else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen()
           else location.assign(video.src)
        }catch{location.assign(video.src)}
    }
    const fullscreen=()=>{video.controls=!!document.fullscreenElement}
    video.onfullscreenchange=fullscreen
    video.onplay=()=>{$('toggle').textContent='暂停';cancelAnimationFrame(raf);tick()}
    video.onpause=()=>{$('toggle').textContent='播放';cancelAnimationFrame(raf)}
    video.onseeked=()=>update(1+Math.floor(30*video.currentTime+.0001))
    video.onended=()=>update(rows.length)
    video.ontimeupdate=()=>{if(!video.seeking)update(1+Math.floor(30*video.currentTime+.0001))}
    for(const btn of document.querySelectorAll('[data-rate]'))btn.onclick=()=>{
       video.playbackRate=Number(btn.dataset.rate)
       document.querySelectorAll('[data-rate]').forEach(q=>q.classList.toggle('active',q===btn))
    }
 }
 $('prev').onclick=()=>seek(frame-1);$('next').onclick=()=>seek(frame+1)
 scrub.oninput=()=>seek(+scrub.value)
 for(const b of document.querySelectorAll('[data-frame]'))b.onclick=()=>seek(+b.dataset.frame)
 update(1)
 return seek
}

function model(m){
 const k=m.id,trace=motions[k],inv=inventories[k],i=series.indexOf(m),src=folder(m)
 const films={'01':[['车桥与差速器分屏','RC-drivetrain.mp4']],'03':[['足端轨迹与读数','Klann-drive-cycle.mp4'],['拆解连杆','Klann-cutaway.mp4']],'11':[['四路传动拆解','Drive-cutaway.mp4'],['铲耙连杆模拟','tools.html'],['四路安装说明','../pods/dozer.md']],'12':[['六足模块与线束','../pods/insect.md'],['接线图','../pods/insect-routing.svg']], '02':[['实时步态','drive.md']]}
 const prev=series[(i+series.length-1)%series.length],next=series[(i+1)%series.length]
 root.innerHTML=crumb(k+'  '+m.name)+`<div class="spaced descHead">${intro(k+'   /   '+m.eng,m.name,m.caption)}
 <div class="row">${local('← '+prev.id,'#'+prev.id)}${local(next.id+' →','#'+next.id)}</div></div>
 <section class="split">
 ${player('motion/'+k+'.mp4',png(k),trace.fields,trace.frames)}
 <aside class="sheet detail"><span class="eyebrow">DRIVETRAIN    /    ${inv.animated} NODES</span><h3>${h(m.spec)}</h3>
 <p>${h(m.path)}</p><p><strong>${h(m.metric)}</strong></p>
 <div class="btns">${m.trialkeys.map((q,i)=>local(i?'P'+q+'　'+trials[q].tag.split(' · ').pop():'看遥控试跑 →','#P'+q,i?'':'bright')).join('')}${DATA.footing[k]?local('步态时序','#gaits'):''}${local(m.card.endsWith('html')?'交互结构卡':'结构卡',src+m.card)}</div>
 <hr><h4>跳到关键帧</h4>
 <div class="btns">${m.marks.map(([t,l])=>`<button data-frame="${t}">${String(t).padStart(3,'0')}　${h(l)}</button>`).join('')}</div>
 <p class="minor" style="margin-top:16px">每秒 30 帧。台架演示按观察需要编排，读数来自演示轴角和位移。遥控试跑另用电机模型计算。</p></aside>
 </section>
 <section class="section split">
 <a href="${src+m.card}"><img src="${src}structure.svg" class="cardimg" alt="${h(m.name)}结构卡" loading="lazy"></a>
 <div class="sheet detail"><h3>重构依据</h3><p>${h(m.note)}</p><hr><h4>${h(m.by)}</h4>
 <div class="btns">${external('原作',m.url)}　${m.more.map(([l,u])=>external(l,u)).join('　')}</div>
 <div class="btns">${local('机构说明',src+'README.md')}${local('原始结构卡',src+'structure.svg')}
 ${m.reference?local('对照 OMR 装配','#'+m.reference):''}${(films[k]||[]).map(([title,file])=>local(title,src+file)).join('')}</div>
 <hr><h4>控制模块</h4><p class="minor detail">模块与原供电件按估算质量替换。切换时原机保留在演示场景。</p>
 ${mkTable(['配置','新增 g','拆下 g'],[['四通道',...m.rf],['ESP32',...m.esp]])}</div></section>
 <section class="sheet section"><div class="spaced"><h3>零件索引</h3><span class="minor">${count(inv.parts)} 个 LDraw 网格实例　/　${inv.unique} 组件号与颜色</span></div>
 <div class="toolbar"><input type="search" id="partQ" placeholder="搜 LDraw 件号或原文件英文说明" aria-label="查找当前机构零件">${local('全部机组 CSV','parts.csv')}</div>
 <div id="partTable"></div><p class="minor detail">单电机外壳和输出轴分开计数，部分软线和安装件单独建模。此表用于定位网格，采购前需结合原清单核对。</p></section>`
 const refresh=()=>{$('partTable').innerHTML=mkTable(['件号','LDraw 文件说明','色号','实例数'],parts[k].filter(row=>norm(row.slice(0,2).join(' ')).includes(norm($('partQ').value))))}
 $('partQ').oninput=refresh;refresh()
 bindPlayer(trace.fields,trace.frames)
}
function trialTile(t){
 const m=specimen(t.model)
 return `<a class="tile" href="#P${t.key}"><div class="cover"><img src="trials/${t.key}.webp" alt="${h(t.tag)}" loading="lazy"></div>
 <div class="copy"><div class="spaced"><span class="eyebrow">P${t.key}　/　${t.mode==='RF'?'2.4 GHz':'ESP32-C3'}</span><span class="minor">${h(m.name)}</span></div>
 <h3>${h(t.tag)}</h3><div class="tail"><span class="minor">${h(courses[t.terrain][0])}　·　${t.pace*8} s 仿真</span><b>查看数据 →</b></div></div></a>`
}
function lab(){
 root.innerHTML=`<section class="split">
 <div class="sheet">
 ${intro('REMOTE CONTROL    /    240 Hz','遥控试验场','选一段试跑，点击曲线查看同一时刻的动作、端口指令和电机读数。下方的对照表可按机组和供电方式筛选。')}
 <div class="btns">${local('坡中起步对照表','#grade','primary')}${local('模块与接线','#guide')}${local('比较驾驶记录','#compare')}</div>
 <hr><div class="grid2"><div><h4>四通道电池盒</h4>
 <p class="detail">A、B、C、D 四路可独立正反转。看推土机转向时，两条履带怎样配合前铲和后耙。</p>${local('P11　四路联动','#P11')}</div>
 <div><h4>ESP32 调速</h4><p class="detail">两块双路驱动板分别控制四台电机。对比 PWM 调速上坡时的电压与车速。</p>${local('P13　调速上坡','#P13')}</div></div>
 <div class="callout">网页回放 Blender 中的模拟驾驶。可交互查看数据和调整电机曲线，实时驾驶需要桌面工坊。网页不会连接硬件。</div></div>
 <aside class="stack"><a href="research/pods/Modules.webp"><img class="cardimg" src="research/pods/Modules.webp" alt="四通道无线电池、遥控器和 ESP32 模块"></a><div class="row">${local('查看四通道模块','research/pods/RF.webp')}${local('安装与质量说明','research/pods/README.md')}</div></aside></section>
 <section class="section sheet"><div class="spaced"><div><h3>静止起步能前进多远？</h3><p class="minor">7 台机、9 个坡角、4 种驱动、2 档附重。点格子可直接下载对应的 Blender 遥控指令。</p></div>${local('坡中起步 · 504 组 →','#grade','bright')}</div></section>
 <section class="section"><div class="spaced"><h2>试跑记录</h2><span class="minor">每段 240 帧　/　可下载遥测和控制指令</span></div>
 <div class="catalog">${Object.values(trials).sort((a,b)=>a.key.localeCompare(b.key)).map(trialTile).join('')}</div></section>
 <section class="section sheet"><div class="spaced"><h2>对照试验</h2>${local('导出 '+benchmark.length+' 组数据','physics/benchmark.csv')}</div>
 <p>电池开路 7.4 V，公共线阻与电池内阻合计 0.28 Ω。更换控制器时同步改变模块质量和桥臂压降。表内重量为估算，电流峰值取自仿真步。</p>
 <div class="toolbar">
 <label class="pick">机组 <select id="benchM">${opts(series.map(m=>[m.id,m.id+'　'+m.name]),'01')}</select></label>
 <label class="pick">配置 <select id="benchC">${opts([['','全部配置'],['RF100','四通道 100%'],['ESP100','ESP 100%'],['ESP60','ESP 60%']])}</select></label></div>
 <div id="benchTable"></div>
 <div class="btns">${local('查看电机曲线','#curves')}${local('动力学与局限','research/physics/README.md')}${local('回归报告','physics/checks.json')}</div></section>`
 function change(){
    const k=$('benchM').value
    const mobile=specimen(k).specs.box.length
    const results=benchmark.filter(b=>b.machine===k&&(!$('benchC').value||b.controller+b.duty_pct===$('benchC').value))
    results.sort((a,b)=>a.course.localeCompare(b.course)||a.slope_deg-b.slope_deg||a.payload_g-b.payload_g)
    $('benchTable').innerHTML=mkTable(['场景','附重 g','控制','时长 s',mobile?'前进 mm':results[0].metric+' '+results[0].unit,'均速 rpm','峰值 A','耗能 mWh',mobile?'累积滑差 mm':'峰值 W','状态'],results.map(b=>[
       courses[b.course][0]+(b.slope_deg?' '+b.slope_deg+'°':''),b.payload_g,b.controller+' '+b.duty_pct+'%',b.time_s,num(mobile?b.x_mm:b.output),num(b.mean_rpm),num(b.peak_battery_A,2),num(1000*b.battery_Wh,2),num(mobile?b.slip_mm:b.peak_output_W,2),b.status]))
       +`<p class="minor detail">均速为首台电机的整段平均转速。${mobile?'前进量取世界 X 轴净位移，累积滑差为接触面与车体纵向速度差绝对值的时间积分。':'台架载荷分别作用于笔尖、吊钩、抓斗或斗轮。'} 比较结果请使用相同机组和测试时长。</p>`
 }
 $('benchM').onchange=change;$('benchC').onchange=change;change()
}
function trial(t){
 const m=specimen(t.model),c=t.curves
 const mobile=m.specs.box.length>0
 const vars=[['1_rpm',m.specs.labels[0],'rpm',0],['bus_V','母线','V',2],['pack_A','电池','A',2],
            ['output_W','机械输出','W',2],['value',t.metric,t.unit,2],mobile?['speed_m_s','车速','mm/s',0,1000]:['1_rad','输入轴','转',2,1/(2*Math.PI)]]
 const fields=vars.map(([k,label,unit,digits])=>({label,unit,digits}))
 const rows=c.seconds.map((unused,i)=>vars.map(([k,a,b,d,f])=>c[k][i]*(f||1)))
 const v=t.options
 root.innerHTML=crumb('P'+t.key,'#lab')+`<div class="descHead">${intro('P'+t.key+'    /    '+(t.mode==='RF'?'2.4 GHz':'ESP32-C3')+'    /    '+courses[t.terrain][0],m.name,t.tag+'　·　仿真 '+t.pace*8+' 秒　·　回放倍率 '+t.pace+'×')}</div>
 <section class="split">${player(t.video?'trials/'+t.key+'.mp4':'','trials/'+t.key+'.webp',fields,rows)}
 <div class="sheet"><span class="eyebrow">RUN LOG</span><h3>${h(courses[t.terrain][0])}${v.slope?'　'+v.slope+'°':''}</h3>
 <p class="detail">${h(courses[t.terrain][1])}</p>
 <div class="grid2 section" style="margin-top:18px">
 <div><h4 id="elapsed">0</h4><span class="minor">仿真时间</span></div>
 <div><h4 id="range">0</h4><span class="minor">${mobile?'累计路程':'附加载荷'}</span></div>
 </div><hr>
 <h4>电机与输入指令</h4><div id="portData" class="detail"></div>
 <div class="btns">${local('回到机构','#'+m.id,'primary')}<a href="#compare" class="btn" id="compareThis">加入对比</a>${local('数据 CSV','trials/'+t.key+'.csv')}${local('指令 JSON','trials/'+t.key+'.json')}</div>
 <p class="minor detail">CSV 保存逐帧读数，可在「对比」中加载。JSON 保存仿真参数及控制输入，适用于桌面工坊。</p></div></section>
 <section class="section sheet"><div class="spaced"><h3>试验曲线</h3><select id="traceSel" aria-label="曲线指标">${opts([['1_rpm','电机 1 · rpm'],['2_rpm','电机 2 · rpm'],['3_rpm','电机 3 · rpm'],['4_rpm','电机 4 · rpm'],['output_W','机械输出 · W'],['pack_A','电池电流 · A'],['bus_V','母线电压 · V'],['value',t.metric+' · '+t.unit],...(mobile?[['speed_m_s','车速 · m/s'],['slip_m_s','滑差 · m/s'],['grade_deg','坡度 · °'],['ripper_mm','后耙 · mm'],['blade_clearance_mm','铲具离地 · mm'],['ripper_clearance_mm','耙尖离地 · mm']]:[])].filter(([key])=>c[key]))}</select></div>
 <div class="trace" id="line"></div><p class="minor">横轴为仿真秒数。点击曲线可定位到对应帧。</p></section>`
 $('compareThis').onclick=()=>{compareSelection[0]='P'+t.key;if(compareSelection[0]===compareSelection[1])compareSelection[1]=Object.keys(trials).find(k=>k!==t.key&&trials[k].model===t.model)?'P'+Object.keys(trials).find(k=>k!==t.key&&trials[k].model===t.model):''}
 const routing=t.options.route||[0,1,2,3]
 function chart(){
   const a=c[$('traceSel').value]
   let min=Math.min(0,...a),max=Math.max(0,...a)
   const scale=max-min||1
   const x=i=>64+i/239*920,y=v=>19+(max-v)*176/scale
   $('line').innerHTML=`<svg viewBox="0 0 1000 240" class="chart" id="timeChart" style="cursor:crosshair">${[0,.25,.5,.75,1].map(q=>`<path d="M64 ${y(min+q*scale)}h920" stroke="#dce5e8"/><text x="54" y="${y(min+q*scale)+4}" text-anchor="end" fill="#536878">${num(min+q*scale,2)}</text><text x="${x(q*239)}" y="223" fill="#536878" text-anchor="middle">${num(t.pace*8*q)}s</text>`).join('')}
 <polyline points="${a.map((v,i)=>[x(i),y(v)].join(',')).join(' ')}" fill="none" stroke="#008278" stroke-width="2.6" stroke-linejoin="round"/>
 <path id="cursor" d="M64 8V200" stroke="#ed5a2c" stroke-width="2"/></svg>`
   $('timeChart').onclick=e=>{
     const b=$('timeChart').getBoundingClientRect()
     seek(Math.round(((e.clientX-b.left)*1000/b.width-64)/920*239)+1)
   }
 }
 function show(j){
    $('elapsed').textContent=num(c.seconds[j],2)+' s'
    $('range').textContent=mobile?num(c.path_m[j]*1000)+' mm':num((v.payload||0)*1000)+' g'
    $('portData').innerHTML=m.specs.labels.map((label,i)=>{
        const letter='ABCD'[routing[i]]
        return `<div class="spaced"><span>${letter}　${h(label)}</span><span class="mono">${num(c['port_'+letter][j]*100,0)}%　${num(c[(i+1)+'_rpm'][j],0)} rpm</span></div>`
    }).join('')
    if($('cursor'))$('cursor').setAttribute('transform','translate('+(j*920/239)+' 0)')
 }
 const seek=bindPlayer(fields,rows,show)
 $('traceSel').onchange=()=>{chart();show($('scrub').value-1)}
 chart();show(0)
}

// Same three-knot model as src/motors.py. One motor at a steady load.
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
function anchors(m,V){
 const low=clamp(V/4.5,0,1)
 let [v,n,i]=m.points[0]
 for(const [vv,nn,ii] of m.points.slice(1)){
   if(V<=vv){const t=clamp((V-v)/(vv-v),0,1);n+=(nn-n)*t;i+=(ii-i)*t;break}
   v=vv;n=nn;i=ii
 }
 return [[0,m.rpm9*V/9,m.idle9*low],[m.load*100*low,n*low,i*low],[m.stall9*100*V/9,0,m.amp9*V/9]]
}
function ideal(m,V,T){
 const [a,b,c]=anchors(m,V)
 if(V<1e-6)return {rpm:0,I:0,W:0,T:0,cap:0,V,stall:T>0}
 const [u,v]=T>b[0]?[b,c]:[a,b],q=clamp((T-u[0])/(v[0]-u[0]),0,1)
 const rpm=u[1]+q*(v[1]-u[1]),I=u[2]+q*(v[2]-u[2])
 return {rpm,I,W:rpm*Math.PI/30*Math.min(T,c[0])*.01,T:Math.min(T,c[0]),cap:c[0],V,stall:T>=c[0]}
}
function terminal(m,T,volts,duty,mode,R){
 if(mode==='DIRECT')return ideal(m,volts,T)
 const bridge=mode==='ESP'?.50:.24,idle=mode==='ESP'?.058:.022
 let result=ideal(m,volts*duty,T)
 for(let j=0;j<14;j++){
    let bus=Math.max(0,volts-(idle+duty*result.I)*R/(mode==='REG'?.91:1))
    if(mode==='REG')bus=Math.min(5,bus)
    result=ideal(m,Math.max(0,bus*duty-bridge*result.I),T)
 }
 return result
}
function slider(id,name,min,max,step,value){
 return `<div class="slider"><div><label for="${id}">${h(name)}</label><output id="${id}V"></output></div><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"></div>`
}
function curves(){
 root.innerHTML=`<div class="descHead">${intro('MOTOR BENCH    /    STEADY STATE','电机工作点','选一台电机，拖动电压、扭矩和占空比。图中圆点是当前负载的估算工作点，下面的表格列出原始测试数据。')}</div>
 <section class="split narrow">
 <aside class="sheet">
 <div class="cardTitle"><h3>输入条件</h3><button id="curveReset">复位</button></div>
 <div class="controls" id="motorChoice">${Object.keys(motors).map(k=>`<button data-m="${k}">${k}　${motors[k].code}</button>`).join('')}</div>
 <select style="width:100%;margin-top:16px" id="powerMode" aria-label="电源和驱动器">
 <option value="DIRECT">直接设定电机端电压</option>
 <option value="RF">四通道比例电池盒</option>
 <option value="REG">四通道电池盒 · 5 V 限压</option>
 <option value="ESP">ESP32 · 双路 PWM</option></select>
 ${slider('volts','电压',4.5,9,.05,9)}${slider('torque','轴端负载',0,12,.01,3.63)}
 <div id="chopped">${slider('duty','占空比',0,100,1,100)}${slider('impedance','内阻和线阻',0,1.5,.01,.28)}</div>
 <div class="callout" id="operating"></div>
 <p class="minor detail">功率按输出轴扭矩与角速度的乘积计算。仅计算单台电机的稳态，实际驾驶还会计入多台同时运行的压降和机构阻力。</p>
 </aside>
 <section class="sheet">
 <div class="spaced"><h3 id="curveTitle"></h3><span class="badge" id="type"></span></div>
 <div class="calcs" id="values"></div>
 <div class="spaced minor"><b style="color:#047b76">● 转速 rpm</b><b style="color:#dc571c">● 轴端功率 W</b></div>
 <div id="motorPlot" style="margin-top:13px"></div>
 <p class="minor">横轴为输出轴扭矩，单位 N·cm。点击图中任意位置可选定负载。</p>
 </section></section>
 <section class="sheet section"><div class="spaced"><h3>实测锚点</h3>${external('Philippe Hurbain · LEGO 9V motors','https://www.philohome.com/motors/motorcomp.htm')}</div>
 <div id="anchors"></div><div class="btns">${local('完整标定表','physics/calibration.csv')}${local('用自己的台架数据校正','research/benchfit/README.md')}${local('模型参数和近似条件','research/physics/README.md')}</div>
 <p class="minor detail">表内功率取原始转速和扭矩换算值。堵转点用于建立边界，不能作为持续工作额定值。不同实物的磨损、温度和电源状态会改变结果。</p></section>
 <section class="sheet section"><div class="spaced"><h3>独立试验对照</h3>${external('Brick Experiment Channel · 电池盒搭载测试',DATA.comparison[0].source)}</div>
 <div id="validation"></div>
 <p class="minor detail">使用另一位作者的电池盒输出电压作为近似输入，未用这组数据拟合。三款电机的空载转速差在 2.3% 内。堵转扭矩按各自报告的堵转电压粗略外推，差异可达约 48%。两套试验的电源与测量方法不同，作者也没有给出同一时刻的绕组端电压和扭矩。请优先参考直接测得的带载点。</p>
 <div class="btns">${local('跨来源对照表','physics/comparison.csv')}</div></section>
 <section class="sheet section"><h3>88004 是位置伺服</h3>
 <p class="detail">位置由中位及左右各七档表示。台架使用全行程，底盘将转向限制在左右第四档，避免齿条越界。仿真采用独立的四线供电与位置控制适配。普通两线驱动模型只用于 M、L、XL。</p>
 <div class="btns">${local('看 15 档连杆仪','#06')}${external('PF 伺服测试','https://philohome.com/pfservo/pfservo.htm')}　${external('官方器件说明','https://www.lego.com/en-at/themes/power-functions/element-spec')}</div></section>`
 let choice='M'
 function select(k){
  choice=k
  for(const b of $('motorChoice').children)b.classList.toggle('active',b.dataset.m===k)
  const m=motors[k]
  $('torque').max=m.stall9*105
  $('torque').value=m.load*100
  $('curveTitle').textContent='PF '+k+'　/　'+m.code
  $('validation').innerHTML=mkTable(['项目','电池盒端 V','公开结果','模型估算','相对差'],DATA.comparison.filter(q=>q.kind===k).map(q=>[(q.state==='idle'?'空载':'堵转')+' '+q.measure,num(q.supply_V),num(q.observed,3),num(q.predicted,3),num(q.error_percent,2)+'%']))
  const raw=[[9,0,m.rpm9,m.idle9],...m.points.map(([v,n,i])=>[v,m.load*100,n,i]),[9,m.stall9*100,0,m.amp9]]
  $('anchors').innerHTML=mkTable(['端电压 V','负载 N·cm','转速 rpm','电流 A','轴端功率 W'],raw.map(([v,t,n,i])=>[v,num(t,2),n,i,num(n*Math.PI/30*t*.01,3)]))
  update()
 }
 function update(){
  const m=motors[choice],mode=$('powerMode').value
  const V=+$('volts').value,load=+$('torque').value,duty=+$('duty').value/100,R=+$('impedance').value
  $('chopped').hidden=mode==='DIRECT'
  const at=t=>terminal(m,t,V,duty,mode,R),pt=at(load)
  const X=m.stall9*105,N=m.rpm9*1.08
  const curve=Array.from({length:221},(_,j)=>at(X*j/220))
  const P=Math.max(.15,1.12*Math.max(...curve.map(p=>p.W)))
  const series=[['端电压',pt.V,'V',2],['转速',pt.rpm,'rpm',1],['电流',pt.I,'A',3],['机械功率',pt.W,'W',3]]
  $('values').innerHTML=series.map(([title,v,u,n],i)=>`<div class="${i===1?'hl':''}"><label>${title}</label><strong>${num(v,n)}<small> ${u}</small></strong></div>`).join('')
  $('voltsV').value=num(V,2)+' V'
  $('torqueV').value=num(load,2)+' N·cm'
  $('dutyV').value=Math.round(duty*100)+' %'
  $('impedanceV').value=num(R,2)+' Ω'
  const w0=at(0).rpm,stall=at(X).cap
  const blocked=pt.stall||!pt.V
  $('type').textContent=pt.V<.001?'未供电':blocked?'达到堵转边界':pt.V<4.5?'低压外推':'估算运行点'
  $('operating').className=blocked?'note':'callout'
  $('operating').textContent='此配置空载约 '+num(w0,1)+' rpm，估算堵转扭矩 '+num(stall,2)+' N·cm。'+(blocked?'当前转速和机械功率为零。':'此处未计齿轮损耗。')
  const x=t=>55+570*t/X, y=(v,H)=>266-v*248/H
  const points=(name,hi)=>curve.map((o,i)=>x(X*i/220)+','+y(o[name],hi)).join(' ')
  $('motorPlot').innerHTML=`<svg id="plot" class="chart" viewBox="0 0 683 308" style="cursor:crosshair" role="img" aria-label="转速和功率随负载变化">
  ${[0,.2,.4,.6,.8,1].map(t=>`<path d="M55 ${y(t,1)}H625 M${x(t*X)} 18V266" stroke="#dce5e8" fill="none"/>
  <text x="45" y="${y(t,1)+4}" fill="#345462" text-anchor="end">${num(N*t,0)}</text>
  <text x="636" y="${y(t,1)+4}" fill="#a8471c">${num(P*t,2)}</text>
  <text x="${x(t*X)}" y="289" fill="#536878" text-anchor="middle">${num(X*t,1)}</text>`).join('')}
  <polyline points="${points('rpm',N)}" fill="none" stroke="#008278" stroke-width="3.2" stroke-linejoin="round"/>
  <polyline points="${points('W',P)}" fill="none" stroke="#e95a20" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M${x(load)} 13V266" stroke="#2e4652" stroke-dasharray="4 4"/>
  <circle cx="${x(load)}" cy="${y(pt.rpm,N)}" r="6" stroke="white" stroke-width="2" fill="#008278"/>
  <circle cx="${x(load)}" cy="${y(pt.W,P)}" r="6" stroke="white" stroke-width="2" fill="#e95a20"/></svg>`
  $('plot').onclick=e=>{const b=$('plot').getBoundingClientRect();$('torque').value=clamp(((e.clientX-b.left)*683/b.width-55)/570*X,0,X);update()}
 }
 for(const id of ['powerMode','volts','torque','duty','impedance'])$(id).oninput=update
 for(const b of $('motorChoice').children)b.onclick=()=>select(b.dataset.m)
 $('curveReset').onclick=()=>{$('powerMode').value='DIRECT';$('duty').value=100;$('volts').value=9;$('impedance').value=.28;select(choice)}
 select('M')
}


function guide(){
 const online=[
   ['Philo · PF 电机各电压、转速、电流和扭矩','https://www.philohome.com/motors/motorcomp.htm'],
   ['Philo · PF 舵机角度和响应','https://philohome.com/pfservo/pfservo.htm'],
   ['Philo · PF 接口和电气信号','https://www.philohome.com/pf/pf.htm'],
   ['东芝 · TB6612FNG 数据手册','https://toshiba.semicon-storage.com/info/TB6612FNG_datasheet_en_20141001.pdf?did=10660&prodName=TB6612FNG'],
   ['乐鑫 · ESP32-C3','https://www.espressif.com/en/products/socs/esp32-c3'],
   ['CaDA · 2.4 GHz 电源套件实例','https://inshobby.com/en-eu/products/cada-pro-power-system-pack-s059-001'],
   ['Mould King · 四通道 5 V 实例拆测','https://reluctantcitydwellers2.wordpress.com/2025/01/30/mould-king-4-0-v2-battery-box-teardown-lego-alternative/']
 ]
 const list=items=>`<ul>${items.map(([l,u])=>`<li>${external(l,u)}</li>`).join('')}</ul>`
 root.innerHTML=`<div class="descHead">${intro('FIELD MANUAL    /    WEB','使用与来源','浏览器里可以逐帧查看机构、比较模拟试跑、调节电机工作点。实时驾驶和修改三维装配需要桌面工程。')}</div>
 <section class="split even">
 <article class="sheet"><span class="eyebrow">01　/　MECHANISMS</span><h3>看一台机器怎样动</h3>
 <ol><li>在「机构图鉴」里搜索电机、零件或作者。试试 8883、Klann、8275。</li>
 <li>打开单机，选择关键帧，拖动进度条或用 −1 和 +1 查看相邻帧。也可以用 ¼ 倍速看传动。</li>
 <li>点结构图查看传动比、连杆和支承。装配库还收录 32 份静态参考图，附原作页面和作者文件。</li></ol>
 <div class="btns">${local('一分钟导览','#tour','primary')}${local('阅读手册','README.md')}${local('装配库','#references')}</div></article>
 <article class="sheet"><span class="eyebrow">02　/　TRIALS</span><h3>从试跑看到曲线</h3>
 <ol><li>打开 P15，观察推土机受阻时的履带和铲耙。点曲线查看同一时刻的转速与车速。</li>
 <li>在「坡中起步」切换无线电池盒与 ESP32。选中同一坡角，比较不同驱动方案的净进给。</li>
 <li>在「电机曲线」选择电机、供电和负载。图中圆点随输入移动，原始测试数据在下方。</li></ol>
 <div class="btns">${local('P15　抬铲脱困','#P15','bright')}${local('坡中起步','#grade')}${local('试跑说明','research/physics/README.md')}</div></article></section>
 <section class="section split even">
 <a href="console/pilot-baseline.webp"><img class="cardimg" src="console/pilot-baseline.webp" alt="Blender 桌面工坊的实时时序对照"></a>
 <article class="sheet"><span class="eyebrow">03　/　A + B</span><h3>比较两次试车</h3>
 <p>左图是生成记录的 Blender 控制台。点「比较试车数据」后选 A 和 B，可看同一时刻的电流、电压、车速和位置。</p>
 <p>点「对比两条轨迹」看左右电机偏差怎样让履带车跑偏。也可下载单次试跑的 CSV 再导入，文件只在当前标签页处理。</p>
 <div class="btns">${local('比较试车数据','#compare','primary')}${local('数据格式','src/API.md')}</div></article></section>
 <section class="section split even">
 <div class="sheet"><h3>电池盒与控制板</h3>
 <p class="detail">无线电池盒默认按正转、停、反转工作，也能切比例模式。在 8275 上，A、B 口分别带动左、右履带，C 口升降前铲，D 口升降后耙。默认同一负载占一个通道。</p>
 ${mkTable(['端口','桌面控制键','8275 默认作用'],[['A','R / F','左履带'],['B','T / G','右履带'],['C','Y / H','前铲'],['D','U / J','后耙']])}
 <p class="detail">ESP32-C3 模块用 TB6612FNG 双桥调速，四电机版用两块。88004 使用独立四线适配器，保留中位回正和档位。桌面控制器还可调整摇杆死区、起步 PWM 和响应指数。在低电压、高负载和多路并用时，可查看各电机端电压和母线电流。</p>
 <div class="btns">${local('四路模块图','research/pods/dozer-ESP4.webp')}${local('推土机装机与插口','research/pods/dozer.md')}</div>
 <div class="btns">${local('看电机曲线','#curves')}${local('模块说明','research/pods/README.md')}${local('动力学说明','research/physics/README.md')}</div></div>
 <div class="stack"><a href="research/pods/ESP-open.webp"><img class="cardimg" src="research/pods/ESP-open.webp" alt="打开保护盖的 ESP32 组件"></a>
 <div class="callout">仿真不发射无线信号，也不连接实物。模拟档位、压降和安装尺寸需按实际套件复核。堵转电流和峰值电流不能作为持续工作值。</div></div></section>
 <section class="section sheet"><h3>范围与精度</h3><div class="grid2 detail">
 <p>动态机构使用 LDraw 零件和公开结构资料。对照装配保留原作者记录，补建、改驱、估算零件会在对应机组说明里注明。公开展示、提供搭建图和开源许可的范围各不相同。</p>
 <p>试验使用 240 Hz 固定步长，按机构角度求解连杆和足端，再计算接触力、动力和位姿。适合比较不同工况。未求解所有齿面接触、结构弹性、热保护、倾覆或飞行，未做实物验收。</p>
 </div><div class="btns">${local('署名与许可','library/LDraw-Credits.txt')}${local('装配库说明','research/catalog/README.md')}${local('动作校验','verification.json')}${local('装配校验','reference-checks.json')}</div></section>
 <section class="section grid2"><article class="sheet"><h3>机构原作与零件库</h3>${list([...series.map(m=>[m.id+'　'+m.by,m.url]),...sources])}</article>
 <article class="sheet"><h3>动力、电气与控制参考</h3>${list(online)}<p class="minor">外部资料链接会在浏览器新标签页打开。网页包可离线使用，访问外部来源需要联网。</p></article></section>`
}

// Contact timetable and offline comparison of Blender drive records.
const compareSelection=['P11','P13']
const imported=new Map()
const matched=new Map(DATA.matched.map((text,i)=>['M'+i,readCSV(text,i?'04  模拟校正后 · 左 92.5%':'04  模拟跑偏 · 双路 100%')]))
let currentMetric='speed_m_s'
function gaits(){
 const order=['02','05','12','03'].filter(key=>DATA.footing[key])
 const fields=order.map(key=>({label:specimen(key).name,unit:' 处',digits:0}))
 const rows=Array.from({length:240},(_,i)=>order.map(key=>{
   const d=DATA.footing[key]
   return d.gaps_mm[i].filter(v=>v<d.tolerance_mm).length
 }))
 root.innerHTML=`<div class="descHead">${intro('FOOT CONTACT    /    30 FPS','步态与支承','在 20 号场景逐帧观察四种行走机构。下方横条按足端到支撑平面的最小间隙着色，点击任意位置可切到对应帧。')}</div>
 <section class="split">${player(DATA.gaitfilm?'motion/20.mp4':'','stills/20.webp',fields,rows)}
 <div class="sheet detail"><span class="eyebrow">CONTACT    /    &lt; 0.10 mm</span><h3>读懂右侧的足迹图</h3>
 <p>机头朝右，左足在上。色块表示至少一个采样点离平面小于 0.10 mm。灰色位置表示抬起。计数包含双足机的底橇与尾拨。</p>
 <hr><p><b>双足</b>　两侧宽脚同步，底橇在换步时托住机身，短尾拨负责转向。</p>
 <p><b>四足</b>　斜对角的两条腿成对工作。</p>
 <p><b>六足</b>　中段与前后段错相，三点交替支承。</p>
 <p><b>八足</b>　左、右曲柄可独立变速，转向时两侧的支撑时序不同。</p>
 <div class="btns">${local('原始间隙数据','footing.json')}${local('看地形试跑','#lab')}</div></div></section>
 <section class="grid2 section">${order.map(k=>`<section class="sheet"><div class="spaced"><h3>${k}　${h(specimen(k).name)}</h3>${local('查看机构','#'+k)}</div><div id="foot${k}" class="stepPlot"></div></section>`).join('')}</section>
 <div class="note">上方模型按各自包围尺寸缩放，足迹图用于识别支点，左右间距不代表实物宽度。时序采样取自等速播放的机构演示，表示几何接触。各脚承担的法向载荷、坡面滑差和稳定性需结合试验场分析。</div>`
 function show(i){
   for(const key of order){
     const data=DATA.footing[key]
     const indicator=$('footCursor'+key)
     if(!indicator)continue
     indicator.setAttribute('transform','translate('+(i/239*383)+' 0)')
     data.parts.forEach((_,j)=>{
       const g=data.gaps_mm[i][j]
       const n=$('footGap'+key+j)
       n.textContent=g<.10?'着地':g.toFixed(1)+' mm'
       n.setAttribute('fill',g<.10?'#007269':'#667887')
     })
   }
 }
 const seek=bindPlayer(fields,rows,show)
 for(const key of order){
   const data=DATA.footing[key],Y=data.parts.length*25+10,offset=68
   function bars(j){
       let start=-1,pieces=''
       for(let i=0;i<=240;i++){
           const low=i<240&&data.gaps_mm[i][j]<data.tolerance_mm
           if(low&&start<0)start=i
           if(!low&&start>=0){
              pieces+=`<rect x="${offset+start*1.6}" y="${j*25+6}" width="${(i-start)*1.6}" height="15" rx="2" fill="#${specimen(key).color}"/>`;start=-1
           }
       }
       return pieces
   }
   $('foot'+key).innerHTML=`<svg role="img" aria-label="接地时间分布" class="chart" viewBox="0 0 530 ${Y+22}" style="cursor:crosshair;font-size:13px">
   ${data.parts.map(([label],j)=>`<text x="0" y="${j*25+18}" fill="#314956">${h(label)}</text><rect x="68" y="${j*25+6}" width="384" height="15" rx="2" fill="#e4eaee"/>${bars(j)}<text x="529" y="${j*25+18}" text-anchor="end" id="footGap${key}${j}"></text>`).join('')}
   ${[1,61,121,181,240].map(f=>`<text x="${offset+(f-1)*1.6}" text-anchor="middle" y="${Y+13}" fill="#647481">F${f}</text>`).join('')}
   <path d="M68 0 V${Y-7}" id="footCursor${key}" stroke="#142936" stroke-width="1.5"/></svg>`
   const g=$('foot'+key).firstElementChild
   g.onclick=e=>{const r=g.getBoundingClientRect();seek(Math.round(((e.clientX-r.left)/r.width*530-offset)/384*239)+1)}
 }
 show(0)
}
function readCSV(text,fileName){
 // Quoted fields are supported. Never interpret a value as markup or a formula.
 const rows=[]
 let value='',line=[],quote=false
 text=text.replace(/^\uFEFF/,'')
 for(let i=0;i<=text.length;i++){
    const c=i===text.length?'\n':text[i]
    if(c==='"'){
       if(quote&&text[i+1]==='"'){value+=c;i++}
       else quote=!quote
    }else if(!quote&&(c===','||c==='\n')){
       line.push(value.trim());value=''
       if(c==='\n'){if(line.length>1)rows.push(line);line=[]}
    }else value+=c
 }
 if(quote||rows.length<2)throw new Error('没有可读取的采样记录。请选择工坊导出的 CSV。')
 const fields=rows.shift(),model=rows[0][fields.indexOf('model')],m=specimen(model)
 const get=(key)=>rows[0][fields.indexOf(key)]
 if(!m||!get('signal')||!get('unit')||!['seconds','bus_V','1_rpm','x_m','y_m','output_W','pack_A','speed_m_s','Wh','path_m','value'].every(k=>fields.includes(k)))throw new Error('表头或机组不匹配。请选择从试跑页下载的驾驶 CSV。')
 const curves=Object.create(null)
 for(const key of fields){
   if(!/^[a-z0-9_]+$/i.test(key)||['model','status','terrain','mode','unit','signal'].includes(key))continue
   const j=fields.indexOf(key),column=rows.map(r=>r[j]?.length?Number(r[j]):NaN)
   if(!column.every(Number.isFinite))throw new Error('数值列有缺失或格式错误。')
   curves[key]=column
 }
 if(rows.some((r,i)=>r[fields.indexOf('model')]!==model||curves.seconds[i]<0||(i&&curves.seconds[i]<=curves.seconds[i-1])))throw new Error('记录须来自同一机组并按仿真时间严格递增。')
 const list=k=>[...new Set(rows.map(r=>r[fields.indexOf(k)]))].join(' / ')
 return {model,curves,mode:list('mode'),terrain:list('terrain'),tag:fileName.slice(0,95),metric:get('signal'),unit:get('unit')}
}
function fetchTrial(k){return !k?null:k[0]==='P'?trials[k.slice(1)]:(matched.get(k)||imported.get(k))}
function band(a){
 let lower=0,upper=0
 for(const x of a)if(x<lower)lower=x;else if(x>upper)upper=x
 if(upper===lower)upper=lower+1
 return [lower,upper]
}
function nearest(a,t){
 let l=0,r=a.length-1
 while(l<r){let mid=(l+r)>>1;if(a[mid]<t)l=mid+1;else r=mid}
 return l>0&&t-a[l-1]<a[l]-t?l-1:l
}
function drawComparison(data,field,color){
 const current=field[0],units=field[2],scale=field[3]||1
 const range=data.map(t=>band(t.curves[current]))
 let low=Math.min(...range.map(r=>r[0])),high=Math.max(...range.map(r=>r[1]))
 const duration=Math.max(.001,...data.map(t=>t.curves.seconds.at(-1)))
 const x=s=>75+s/duration*954,y=v=>34+(high-v)*220/(high-low)
 const labels=[0,1,2,3,4,5].map(j=>`<path d="M75 ${y(low+j*(high-low)/5)}h954" stroke="#d6e2e6"/>
 <text x="65" y="${y(low+j*(high-low)/5)+4}" text-anchor="end" fill="#425963">${num((low+j*(high-low)/5)*scale,2)}</text>
 <text x="${x(j*duration/5)}" y="280" fill="#425963" text-anchor="middle">${num(j*duration/5,2)} s</text>`).join('')
 function line(t,j){
   const a=t.curves[current],times=t.curves.seconds
   const bucket=Math.max(1,Math.floor(a.length/1450))
   let indices=[]
   for(let i=0;i<a.length;i+=bucket){
      let p=i,q=i
      for(let k=i+1;k<Math.min(i+bucket,a.length);k++){if(a[k]<a[p])p=k;if(a[k]>a[q])q=k}
      indices.push(Math.min(p,q))
      if(p!==q)indices.push(Math.max(p,q))
   }
   return `<polyline stroke="${color[j]}" stroke-width="2.4" fill="none" points="${indices.map(i=>x(times[i])+','+y(a[i])).join(' ')}" stroke-linejoin="round" stroke-linecap="round"/>`
 }
 $('compareChart').innerHTML=`<svg class="chart" viewBox="0 0 1060 297" role="img" aria-label="行驶记录对比曲线" style="font-size:14px;cursor:crosshair"><text x="75" y="16" fill="#425963">${h(units)}</text>${labels}${data.map(line).join('')}
 <path id="compareCursor" d="M75 23v237" stroke="#1d3647" stroke-width="1.4"/>
 ${data.map((t,j)=>`<circle id="point${j}" r="5" stroke="white" stroke-width="2" fill="${color[j]}"/>`).join('')}</svg>`
 const out=$('compareTime')
 function update(s){
    out.value=clamp(s,0,duration)
    $('compareCursor').setAttribute('transform','translate('+(x(+out.value)-75)+' 0)')
    $('targetTime').textContent=(+out.value).toFixed(2)+' s'
    const readings=[]
    data.forEach((t,j)=>{
       const at=nearest(t.curves.seconds,+out.value),pt=$('point'+j)
       const v=t.curves[current][at]
       pt.setAttribute('cx',x(t.curves.seconds[at]));pt.setAttribute('cy',y(v))
       const okay=(+out.value)<=t.curves.seconds.at(-1)+.000001
       pt.setAttribute('visibility',okay?'visible':'hidden')
       $('reading'+j).textContent=okay?num(v*scale,3)+' '+units:'已结束'
       if(okay)readings.push(v)
    })
    $('difference').textContent=readings.length===2?'B − A　'+num((readings[1]-readings[0])*scale,3)+' '+units:''
 }
 out.min=0;out.max=duration;out.step=.001
 out.oninput=()=>update(+out.value)
 const g=$('compareChart').firstElementChild
 const pick=e=>{const r=g.getBoundingClientRect();update(((e.clientX-r.left)/r.width*1060-75)/954*duration)}
 g.onpointerdown=pick;g.onpointermove=e=>{if(e.buttons)pick(e)}
 update(0.45*duration)
}


function compare(){
 const colors=['#007d75','#cb4c16']
 root.innerHTML=`<div class="spaced descHead">
 ${intro('RUN COMPARISON    /    LOCAL','比较两次试验','选两条示例或载入自己在 Blender 中导出的 CSV。两条曲线沿用原始仿真时间，未按完成进度拉伸。')}
 <div class="row"><input id="openLog" type="file" accept=".csv,text/csv" multiple hidden>
 <button id="importLog" class="primary">载入驾驶 CSV</button><button id="forget">清除本地记录</button></div></div>
 <div class="sheet spaced" style="margin-bottom:16px"><div><b>04　履带车跑偏</b><p class="minor">假设左右电机的转速各偏差 +5% 和 −5%，将左侧 PWM 调到 92.5%，观察两秒后的航向。使用合成测点。</p></div>
 <div class="btns"><button id="loadMatch">对比两条轨迹</button>${local('台架数据与指令','research/benchfit/README.md')}</div></div>
 <div class="grid2" id="twins">${colors.map((c,i)=>`<section class="sheet">
 <div class="spaced"><span class="eyebrow" style="color:${c}">${'AB'[i]}　/　${i?'对照':'基准'}</span><a id="focus${i}" class="link" href="#lab">查看试跑</a></div>
 <select aria-label="${'AB'[i]} 记录" id="sel${i}" class="longPick"></select><div class="specSmall" id="meta${i}"></div></section>`).join('')}</div>
 <div id="warning" class="note" role="alert" hidden></div>
 <div id="result" class="section">
 <section class="sheet"><div class="spaced">
 <select id="metric" aria-label="对比的量"></select>
 <div class="row mono"><span id="targetTime"></span>
 ${colors.map((c,i)=>`<span style="color:${c}">${'AB'[i]}　<b id="reading${i}"></b></span>`).join('')}
 <span id="difference"></span></div></div>
 <div id="compareChart" class="trace"></div>
 <input type="range" id="compareTime" aria-label="比较时刻">
 <p class="minor detail">拖动游标按最近的原始采样点读数。较短的记录结束后停止比较。图线过密时每段保留极值。</p></section>
 <section class="section sheet"><h3>整段结果</h3><div id="stats"></div>
 <p class="minor detail">电池电量取自求解器积分，峰值取文件中记录的最大样本。行进量指世界坐标 X 轴的净位移，路程包含倒车和转弯。不同地形、操作和持续时间会影响结果。</p></section>
 <section class="section sheet" id="pathSheet"><div class="spaced"><h3>俯视轨迹</h3><span class="minor">X 向前　/　Y 向左　/　格线 0.5 m</span></div><div id="tracks"></div></section></div>
 <div class="callout">在试跑页面下载数据 CSV，再点「载入驾驶 CSV」即可比较两条记录。文件只在当前标签页内存中处理，刷新即清空。</div>`
 function updateOptions(){
   const list=[...Array.from(imported,([k,v])=>[k,'我的记录　'+v.tag]),...Object.values(trials).sort((a,b)=>a.key.localeCompare(b.key)).map(t=>['P'+t.key,'P'+t.key+'　'+t.tag]),...Array.from(matched,([k,v])=>[k,v.tag])]
   for(let i=0;i<2;i++){
      if(!fetchTrial(compareSelection[i]))compareSelection[i]=i?'':list[0][0]
      $('sel'+i).innerHTML=opts(i?[['','单条分析'],...list]:list,compareSelection[i])
      $('sel'+i).onchange=e=>{compareSelection[i]=e.target.value;refresh()}
   }
   $('forget').disabled=imported.size===0
 }
 function refresh(){
   const rows=compareSelection.map(fetchTrial).filter(Boolean)
   for(let i=0;i<2;i++){
      const t=rows[i],el=$('meta'+i)
      $('focus'+i).hidden=!t||!t.key
      if(!t){el.innerHTML='';continue}
      if(t.key)$('focus'+i).href='#P'+t.key
      const c=t.curves
      el.innerHTML=`<span>${h(specimen(t.model).name)}　·　${h(t.mode)}　·　${h(courses[t.terrain]?.[0]||t.terrain)}</span><span class="mono">${num(c.seconds.at(-1),2)} s</span>`
   }
   $('reading1').parentNode.hidden=rows.length<2
   const metrics=[
     ['speed_m_s','行驶速度','mm/s',1000],['progress_m','净进给','mm',1000],['x_m','场地 X','mm',1000],['y_m','横移','mm',1000],
     ['path_m','路程','mm',1000],['slip_m_s','滑差','mm/s',1000],['grade_deg','纵坡','°'],['roll_deg','横滚','°'],['yaw_deg','航向','°'],
     ['pack_V','电池端电压','V'],['bus_V','母线电压','V'],['pack_A','电池电流','A'],['output_W','机械输出','W'],['Wh','电池能量','mWh',1000],['work_J','轴端累计做功','J'],
     ['payload_kg','附加载荷','g',1000],['mass_kg','整机估算质量','g',1000],
     ['value',rows[0].metric,rows[0].unit],['ripper_mm','后耙高度','mm'],
     ['blade_clearance_mm','铲具离地','mm'],['ripper_clearance_mm','耙齿离地','mm'],
     ['blade_support_fraction','铲具支承估计','%',100],['ripper_support_fraction','耙齿支承估计','%',100]]
   for(let j=1;j<=4;j++){
      const label=rows.every(t=>t.model===rows[0].model)?specimen(rows[0].model).specs.labels[j-1]||'电机 '+j:'电机 '+j
      for(const [type,title,unit,factor] of [
         ['rpm','转速','rpm'],['V','端电压','V'],['A','电流','A'],['Nm','输出扭矩','N·cm',100],
         ['W','轴端功率','W'],['rad','累计转角','°',180/Math.PI],['command','指令','%',100],['rpm_gain','转速校正','×'],['torque_gain','扭矩校正','×'],['current_gain','电流校正','×']]){
         metrics.push([j+'_'+type,label+' · '+title,unit,factor||1])
      }
      metrics.push(['port_'+'ABCD'[j-1],'端口 '+'ABCD'[j-1],'% ',100])
   }
   const show=metrics.filter(([k])=>rows.every(t=>t.curves[k])&&(k!=='value'||rows.every(t=>t.metric===rows[0].metric&&t.unit===rows[0].unit))&&(!['speed_m_s','progress_m','x_m','y_m','path_m','slip_m_s','grade_deg','roll_deg','yaw_deg'].includes(k)||rows.every(t=>specimen(t.model).specs.box.length)))
   if(!show.some(v=>v[0]===currentMetric))currentMetric=show[0][0]
   $('metric').innerHTML=opts(show.map(([k,t,u])=>[k,t+'　/　'+u]),currentMetric)
   function view(){
      currentMetric=$('metric').value
      drawComparison(rows,show.find(e=>e[0]===currentMetric),colors)
   }
   $('metric').onchange=view;view()
   $('stats').innerHTML=mkTable(['记录','持续 s','前进 mm','路程 mm','母线最低 V','电流峰值 A','最大输出 W','电池 mWh','碰撞次数'],
      rows.map(({curves:c},i)=>['AB'[i],num(c.seconds.at(-1),2),num((c.progress_m||c.x_m).at(-1)*1e3),num(c.path_m.at(-1)*1e3),num(c.bus_V.reduce((a,b)=>Math.min(a,b)),3),num(band(c.pack_A)[1],3),num(band(c.output_W)[1],3),num(c.Wh.at(-1)*1e3,3),c.collisions?.at(-1)??'–']))
   const mobile=rows.filter(t=>specimen(t.model).specs.box.length)
   $('pathSheet').hidden=!mobile.length
   if(mobile.length){
      const X=x=>40+(x+.60)*240,Y=y=>36+(.98-y)*240
      const path=rows.map(({model,curves:c},i)=>{
         if(!specimen(model).specs.box.length)return ''
         let line=X(c.start_x_m?.[0]||0)+','+Y(0)+' ';const n=c.x_m.length
         for(let t=0;t<n;t+=Math.max(1,Math.ceil(n/6000)))line+=X(c.x_m[t])+','+Y(c.y_m[t])+' '
         const end=X(c.x_m.at(-1)),ey=Y(c.y_m.at(-1))
         return `<circle cx="${X(c.start_x_m?.[0]||0)}" cy="${Y(0)}" r="6" fill="${colors[i]}"/><polyline fill="none" stroke="${colors[i]}" stroke-width="4.5" ${i?'stroke-dasharray="9 6"':''} stroke-linecap="round" stroke-linejoin="round" points="${line}${end},${ey}"/><circle fill="${colors[i]}" cx="${end}" cy="${ey}" r="7" stroke="#fff" stroke-width="2"/>`
      }).join('')
      $('tracks').innerHTML=`<svg class="chart" role="img" aria-label="按比例的俯视轨迹" viewBox="0 0 1040 537">
      <rect x="40" y="36" width="960" height="470.4" rx="10" fill="#f3f6f8" stroke="#78919e"/>
      ${Array.from({length:8},(_,i)=>`<path d="M${X((i-1)*.5)} 36v470.4" stroke="${i===1||i===7?'#748e9a':'#d3dfe5'}"/>
      <text x="${X((i-1)*.5)}" y="528" text-anchor="middle" fill="#536878">${(i-1)*.5}</text>`).join('')}
      ${[-.5,0,.5].map(y=>`<path d="M40 ${Y(y)}h960" stroke="#c7d5dc"/><text x="32" y="${Y(y)+5}" text-anchor="end" fill="#536878">${y}</text>`).join('')}
      <text x="${X(0)}" y="25" text-anchor="middle" fill="#007d75">0 m</text>
      <text x="${X(3)}" y="25" text-anchor="middle" fill="#007d75">3 m</text>
      ${path}<circle cx="${X(0)}" cy="${Y(0)}" r="5" fill="#172633" stroke="white" stroke-width="1.5"/>
      </svg>`
   }
 }
 async function loadFiles(files){
   $('warning').hidden=true
   const added=[]
   try{
      for(const f of files){
        if(!/\.csv$/i.test(f.name)||f.size>30*1024*1024)throw new Error('请选择小于 30 MB 的 CSV。')
        const t=readCSV(await f.text(),f.name)
        const key='L'+(imported.size+1)
        imported.set(key,t);added.push(key)
      }
   }catch(e){$('warning').hidden=false;$('warning').textContent=e.message}
   if(added.length){compareSelection[0]=added[0];if(added.length>1)compareSelection[1]=added[1]}
   updateOptions();refresh()
 }
 $('loadMatch').onclick=()=>{
   compareSelection.splice(0,2,'M0','M1')
   $('warning').hidden=true
   currentMetric='yaw_deg';updateOptions();refresh()
   $('compareTime').value='2';$('compareTime').oninput()
   $('twins').scrollIntoView({block:'start'})
 }
 $('openLog').onchange=async e=>{await loadFiles(e.target.files);e.target.value=''}
 $('importLog').onclick=()=>$('openLog').click()
 $('forget').onclick=()=>{imported.clear();compareSelection.splice(0,2,'P11','P13');currentMetric='speed_m_s';$('warning').hidden=true;updateOptions();refresh()}
 updateOptions();refresh()
}

function tour(){
 const segments=DATA.tour
 root.innerHTML=crumb('一分钟导览')+`
 <div class="spaced descHead"><div>${intro('TECHNIC  /  60 s','从电机到机构','选章节跳转。左侧读数与 Blender 画面同帧，绿色标主演示，橙色标注遥控试跑。')}</div>
 <div class="btns">${local('打开影片','tour.mp4')}${local('遥控试验','#lab','primary')}</div></div>
 <section class="tourgrid"><div class="frame"><video id="tourPlayer" aria-label="工坊导览，静音 60 秒" controls playsinline preload="metadata" poster="posters/tour.jpg" src="tour.mp4"></video>
 <div class="pad spaced" id="tourDetail"></div></div>
 <aside class="sheet linksheet"><span class="eyebrow">CHAPTERS　/　11</span>
 <div class="jump">${segments.map((s,i)=>`<button data-chapter="${i}"><span>00:${String(s.start).padStart(2,'0')}</span><b>${h(s.title)}</b><i>${s.source}</i></button>`).join('')}</div></aside></section>
 <section class="section grid2"><div class="sheet"><h3>看到哪些变化？</h3>
 <p>试车时观察电机转速、输出电压与机身速度。最后一段中履带在转，推土机的前进速度却接近零。提升铲耙后，履带能重新获得牵引。</p>
 <div class="btns">${local('坡中起步','#grade')}${local('四路传动分解','research/dozer/Drive-cutaway.mp4')}</div></div>
 <div class="sheet"><h3>亲手试一次</h3><p>进入「对比」，点「对比两条轨迹」。把履带车左侧 PWM 从 100% 降到 92.5% 后，两秒内的行驶方向有什么变化？</p>
 <div class="btns">${local('操作手册','README.md')}${local('比较记录','#compare')}</div></div></section>`
 const video=$('tourPlayer')
 let now=-1
 function mark(){
   if(!video.isConnected)return
   let i=segments.findLastIndex(q=>video.currentTime+.001>=q.start)
   if(i<0)i=0
   if(i===now)return
   now=i
   for(const q of root.querySelectorAll('[data-chapter]'))q.setAttribute('aria-pressed',String(+q.dataset.chapter===i))
   const a=segments[i]
   $('tourDetail').innerHTML=`<b>${h(a.hint)}</b>${local(a.url==='home'?'查看全部机构':a.url[0]==='P'?'打开试车与曲线':'逐帧观察 →','#'+a.url,'bright')}`
 }
 video.ontimeupdate=video.onseeked=mark
 for(const q of root.querySelectorAll('[data-chapter]'))q.onclick=()=>{
    video.currentTime=segments[+q.dataset.chapter].start
    mark()
    video.play().catch(()=>{})
 }
 mark()
}

// Fixed 0.75 s restarts. The delivered TL-DRIVE/1 JSON contains inputs only.
function hillRecord(t){
  const config=DATA.gradeCommands[t.model][t.profile]
  return {format:'TL-DRIVE/1',key:t.model,hz:240,
    configs:[{...config.settings,payload:t.payload_g/1000,slope:t.grade_deg}],
    inputs:[[180,config.forward,true,0]]}
}
function grade(){
 const profiles={RF:'四通道 · 直通',REG:'四通道 · 限 5 V',ESP:'ESP · 100% PWM',PWM:'ESP · 60% PWM'}
 const machines=series.filter(m=>m.specs.box.length),angles=Array.from({length:9},(_,i)=>4*i)
 let current='01',angle=28
 root.innerHTML=crumb('坡中起步','#lab')+`
 <div class="spaced gradehead">${intro('INCLINE   /   180 TICKS','坡中起步','在坡面中央静止起步，向前给满输入 0.75 秒。表中是车体水平净进给，负数表示向后滑。')}
 <div class="btns">${local('504 组 CSV','physics/grade.csv')}${local('读试验方法','research/physics/README.md')}</div></div>
 <section class="sheet gradeblock">
 <div class="spaced"><div class="row"><select id="profile" aria-label="驱动方案">${opts(Object.entries(profiles))}</select>
 <select id="ballast" aria-label="附加重量">${opts([['0','原配置'],['200','额外 200 g']])}</select></div>
 <div class="legend"><span class="up">前进</span><span class="same">±1 mm 内</span><span class="back">后滑</span><b>mm</b></div></div>
 <div class="gradegrid" id="risegrid"></div><p class="minor">点格子看对应机组的轴速、滑差和电量。0° 列沿用坡道材料，和标定直道的摩擦系数不同。</p></section>
 <section class="section split" id="hilldetail"></section>
 <section class="section grid2"><article class="sheet"><h3>怎样读这组数据</h3><ol class="detail">
 <li>选一台机器和一个坡角。正值表示前进，负值表示后滑，接近零表示起步时净位移很小。</li>
 <li>保持机型和坡度不变，换供电方案或增加 200 g 载荷。比较平均轴速、末端电压和净进给。</li>
 <li>CSV 含全部 504 组结果。单格 JSON 记录初始配置与 180 步输入，可用于桌面工坊的同机型复算。</li></ol></article>
 <article class="sheet"><h3>这些数字能说明什么</h3>
 <p>9 个坡度、2 档附重、4 套供电参数。电池开路 7.4 V，等效内阻及线阻 0.28 Ω，接触面附着系数 0.84。11 号铲耙在低位。相同旋转方向也可能出现倒滑，原因包括接地牵引受限和坡向重力。</p>
 <p>这里只测起步。足式机在短时间内可能只走过一部分步态。要判定持续通过能力，还需检验完整机身、起步相位和更长行程。模型没有求解倾覆和零件强度。</p>
 <div class="btns">${local('查看步态','#gaits')}${local('比较两组记录','#compare')}${local('电机曲线','#curves')}</div>
 </article></section>`
 function show(){
   const match=DATA.grade.filter(r=>r.profile===$('profile').value&&r.payload_g===+$('ballast').value)
   const pick=(k,g)=>match.find(r=>r.model===k&&r.grade_deg===g)
   const tint=r=>Math.abs(r.progress_mm)<=1?'same':r.progress_mm>0?'up':'back'
   $('risegrid').innerHTML=`<table aria-label="坡中起步的水平净进给"><thead><tr><th>机组</th>${angles.map(g=>`<th>${g}°</th>`).join('')}</tr></thead><tbody>
   ${machines.map(m=>`<tr><th>${m.id}　${h(m.name)}</th>${angles.map(g=>{
       const r=pick(m.id,g)
       return `<td><button class="${tint(r)}" data-engine="${m.id}" data-slope="${g}" aria-label="${m.id} 号，${g} 度，${num(r.progress_mm)} 毫米">${num(r.progress_mm)}</button></td>`
   }).join('')}</tr>`).join('')}</tbody></table>`
   function detail(){
      const t=pick(current,angle),m=specimen(current)
      for(const b of $('risegrid').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.engine===current && +b.dataset.slope===angle))
      const rows=[['水平净进给',num(t.progress_mm,2)+' mm'],['路面高度变化',num(t.delta_ground_mm,2)+' mm'],
        [m.specs.labels[0]+'平均转速',num(t.rpm_1_mean)+' rpm'],['累计纵向滑差',num(t.slip_mm)+' mm'],
        ['末时刻电机端',num(t.motor_V,2)+' V'],['电池峰值电流',num(t.peak_current_A,2)+' A'],
        ['轴端累计做功',num(t.work_J,3)+' J'],['电池电量消耗',num(t.battery_mWh,3)+' mWh']]
      const all=Object.keys(profiles).map(k=>DATA.grade.find(q=>q.profile===k&&q.model===current&&q.payload_g===t.payload_g&&q.grade_deg===angle))
      $('hilldetail').innerHTML=`
      <article class="sheet"><div class="spaced"><div><span class="eyebrow">${profiles[t.profile]}　/　+${t.payload_g} g</span><h3>${m.name}　·　${angle}°</h3></div>
      <a href="#${current}"><img class="smallmachine" alt="${h(m.name)}" src="stills/${current}.webp"></a></div>
      <div class="matrixvalues">${rows.map(([k,v])=>`<div><span>${h(k)}</span><b>${v}</b></div>`).join('')}</div>
      <div class="btns"><a id="gradefile" class="btn primary" download="slope-${current}-${angle}deg-${t.profile}-${t.payload_g}g.json" href="data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(hillRecord(t)))}">下载本次遥控指令</a>${local('看机组','#'+current)}</div></article>
      <article class="sheet"><div class="spaced"><h3>同一坡角，换控制器</h3><span class="minor">${angle}°　/　附重 ${t.payload_g} g</span></div>
      ${mkTable(['设置','总重 g','进给 mm','平均 rpm'],all.map(q=>[profiles[q.profile],num(q.mass_g,0),num(q.progress_mm,2),num(q.rpm_1_mean,1)]))}
      <p class="minor detail">平均转速按第一台动力电机轴的有符号总转角计算。各控制器的质量与电桥压降不同。限压或调低 PWM 后，电机端电压还会随负载变化。</p>
      <div class="callout">${tint(t)==='back'&&t.rpm_1_mean>0?'电机平均正转，机身仍向下滑。可以提高 PWM 或改用附着更好的表面，分别复试。':tint(t)==='same'?'水平净位移在 ±1 mm 内。延长仿真时间可区分短时换脚与持续受阻。':tint(t)==='back'?'起步后机身向下坡移动。观察转速与电机端电压，再对照同机不同供电。':'本次起步能向前移动。继续观察整段爬坡，可以判断是否有足够的持续牵引。'}</div>
      </article>`
   }
   for(const b of $('risegrid').querySelectorAll('button'))b.onclick=()=>{current=b.dataset.engine;angle=+b.dataset.slope;detail()}
   detail()
 }
 $('profile').onchange=$('ballast').onchange=show
 show()
}

let previous=''
function navigate(){
 const k=location.hash.slice(1)||'home'
 const ref=references.find(m=>m.key===k),m=specimen(k),t=k.startsWith('P')&&trials[k.slice(1)]
 const tab=ref?'references':t?'lab':navLocations.includes(k)?k:'home'
 if(previous)rememberY[previous]=window.scrollY
 const oldVideo=$('video')||$('tourPlayer')
 if(oldVideo){
    for(const name of ['onplay','onpause','ontimeupdate','onended','onseeked','onfullscreenchange'])oldVideo[name]=null
    oldVideo.pause()
    oldVideo.removeAttribute('src')
    oldVideo.load()
 }
 cancelAnimationFrame(raf)
 for(const a of $('nav').children){
    const on=a.hash==='#'+(tab==='grade'?'lab':tab==='tour'?'home':tab)
    a.classList.toggle('current',on)
    if(on)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
 }
 if(m)model(m)
 else if(ref)reference(ref)
 else if(t)trial(t)
 else ({home,tour,lab,curves,references:shelf,guide,gaits,compare,grade})[tab]()
 document.title=(root.querySelector('h1')?.textContent||'运动工坊')+'　/　TECHNIC'
 window.scrollTo(0,k!==previous&&navLocations.includes(k)&&!navLocations.includes(previous)?(rememberY[k]||0):0)
 previous=k
}
if('scrollRestoration' in history)history.scrollRestoration='manual'
window.addEventListener('hashchange',navigate)
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!$('scrub')||/INPUT|SELECT|BUTTON|VIDEO|A/.test(e.target.tagName)&&e.target!==document.body)return
 const id={ArrowLeft:'prev',ArrowRight:'next',' ':'toggle'}[e.key]
 if(id){e.preventDefault();$(id).click()}
})
navigate()

