/* Parvis Workshop accountability. Device-local, backed up; existing app scores stay intact. */
const WA_STORAGE='parvis-workshop-accountability-v1';
let waState=null;
function waValidKey(k){return k==='gradient'||(/^level-\d+$/.test(k)&&Number(k.slice(6))>=1&&Number(k.slice(6))<=names.length)}
function waSave(){writeStore(WA_STORAGE,waState);wsSaveQueue()}
function waTopic(key){return waState?.topics?.[key]||null}
function waNewTopic(source,at=null){return {source,addedAt:at,clearedAt:null,attempts:[],weak:{}}}
function waInit(){
 const saved=readStore(WA_STORAGE,null),valid=saved&&saved.version===1&&saved.topics&&typeof saved.topics==='object'&&!Array.isArray(saved.topics);
 waState=valid?saved:{version:1,topics:{},tutorSeeded:{}};
 if(!waState.tutorSeeded||typeof waState.tutorSeeded!=='object'||Array.isArray(waState.tutorSeeded))waState.tutorSeeded={};
 for(const key of wsQueue){if(!waValidKey(key))continue;if(!waTopic(key))waState.topics[key]=waNewTopic('Existing Workshop')}
 for(const [key,t] of Object.entries(waState.topics)){
   if(!waValidKey(key)||!t||typeof t!=='object'){delete waState.topics[key];continue}
   if(!Array.isArray(t.attempts))t.attempts=[];
   if(!t.weak||typeof t.weak!=='object'||Array.isArray(t.weak))t.weak={};
   if(typeof t.source!=='string')t.source='Existing Workshop';
   if(t.clearedAt)wsQueue=wsQueue.filter(k=>k!==key);
   else if(!wsQueue.includes(key))wsQueue.push(key);
 }
 // Migrate any existing two-failure streaks, without resurrecting archived topics.
 for(const [n,count] of Object.entries(wsFailures)){const key=wsKeyForLevel(Number(n));if(count>=2&&waValidKey(key)&&!waTopic(key)){waState.topics[key]=waNewTopic('Existing app level failure streak');wsQueue.push(key)}}
 // Genuine prior tutor results below the pass mark seed a reminder once, never re-add a cleared topic after a reload.
 for(const [n,r] of Object.entries(syllabusTutorScores)){
   const key=wsKeyForLevel(Number(n)),seed=n+'|'+r.date+'|'+r.score+'/'+r.total;
   if(r.total>0&&r.score/r.total<.8&&waValidKey(key)&&!waState.tutorSeeded[seed]){
     if(!waTopic(key)){waState.topics[key]=waNewTopic('Tutor assessment '+r.score+'/'+r.total,r.date);wsQueue.push(key)}
     else if(!waTopic(key).clearedAt&&!wsQueue.includes(key))wsQueue.push(key);
     if(Number(n)===23){const t=waTopic(key);for(const q of Q.filter(q=>q[0]===23).slice(0,2)){if(!t.weak[waQId(q)])waMarkWeak(t,waQId(q),false)}}
     waState.tutorSeeded[seed]=true;
   }
 }
 // Owner confirmed that both previous Workshop topics had already been cleared.
 // Restore status once; never invent an assessment attempt or mark Class 23 complete.
 const repairKey='restore-confirmed-pre-class23-2027-01-01';
 if(!waState.tutorSeeded[repairKey]){
   for(const key of ['gradient','level-20']){
     const t=waTopic(key);if(!t||t.clearedAt)continue;
     if(t.source==='Reopened for reinforcement'&&t.addedAt&&Date.parse(t.addedAt)>=Date.parse('2026-12-31T00:00:00Z'))continue;
     t.clearedAt=new Date().toISOString();t.restoredClear=true;
     wsQueue=wsQueue.filter(k=>k!==key);
   }
   waState.tutorSeeded[repairKey]=true;
 }
 // Record the two completed oral tutor mastery assessments once.
 const oralKey='class23-oral-mastery-2027-01-01';
 if(!waState.tutorSeeded[oralKey]){
   const key='level-23', at='2027-01-01';
   if(!waTopic(key))waState.topics[key]=waNewTopic('Tutor assessment 3/5',at);
   const t=waTopic(key);
   for(const [id,score] of [['oral-class23-20270101-1',3],['oral-class23-20270101-2',5]]){
     if(!t.attempts.some(a=>a.id===id))t.attempts.push({id,at,score,total:5,source:'Oral tutor assessment'});
   }
   if(!(t.source==='Reopened for reinforcement'&&t.addedAt&&Date.parse(t.addedAt)>Date.parse('2027-01-01T23:59:59Z'))){
     t.clearedAt=t.clearedAt||at;delete t.restoredClear;
     wsQueue=wsQueue.filter(k=>k!==key);
     wsFailures[23]=0;writeStore('parvis-workshop-fails-v1',wsFailures);
   }
   waState.tutorSeeded[oralKey]=true;
 }
 wsQueue=[...new Set(wsQueue)].filter(waValidKey);waSave();
}
function waAddTopic(key,source='Added manually'){
 if(!waValidKey(key))return false;
 if(!waTopic(key))waState.topics[key]=waNewTopic(source,new Date().toISOString());
 else if(waTopic(key).clearedAt){const t=waTopic(key);t.clearedAt=null;delete t.restoredClear;t.source=source;t.addedAt=new Date().toISOString();}
 if(!wsQueue.includes(key))wsQueue.push(key);
 waSave();return true;
}
function waPending(){return wsQueue.filter(key=>waTopic(key)&&!waTopic(key).clearedAt)}
function waCompleted(){return Object.keys(waState?.topics||{}).filter(k=>waTopic(k)?.clearedAt)}
function waBest(t){return t?.attempts?.length?Math.max(...t.attempts.map(a=>a.score)):null}
function waLast(t){return t?.attempts?.at(-1)||null}
function waShortDate(value){return value?new Date(value).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'Date not recorded'}
function waReminderMarkup(){
 const pending=waPending();if(!pending.length)return '';
 return '<button type="button" class="wa-reminder" onclick="showDashboard(\'workshop\')" aria-label="Workshop: '+pending.length+' outstanding topics"><span class="wa-reminder-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></span><span class="wa-reminder-copy"><strong>Workshop · '+pending.length+' outstanding</strong><small>'+esc(wsTitle(pending[0]))+(pending.length>1?' + '+(pending.length-1)+' more':'')+'</small></span><span aria-hidden="true" class="wa-reminder-arrow">→</span></button>';
}
function waRefreshReminders(){
 const place=document.getElementById('waTodayReminder');if(place){const markup=waReminderMarkup();if(place.innerHTML!==markup)place.innerHTML=markup;place.hidden=!waPending().length;}
 const badge=document.querySelector('[data-wa-menu-count]');if(badge){const n=waPending().length;badge.textContent=n?String(n):'';badge.hidden=!n;}
}
function waMasteryBadge(key){const t=waTopic(key);return t?.clearedAt?'<span class="wa-status wa-done">✓ Cleared</span>':'<span class="wa-status wa-pending">Outstanding</span>'}
function waTopicCard(key,i){
 const t=waTopic(key),last=waLast(t),best=waBest(t),old=wsRecords[key];return '<button class="wa-topic" onclick="wsOpen('+i+')"><span class="wa-topic-top"><strong>'+esc(wsTitle(key))+'</strong>'+waMasteryBadge(key)+'</span><span class="wa-topic-meta">'+t.attempts.length+' mastery attempt'+(t.attempts.length===1?'':'s')+' · '+(best===null?'No mastery score':'Best '+best+'/5')+' · Target 5/5</span>'+(t.source.startsWith('Tutor assessment')?'<small>'+esc(t.source)+'</small>':'')+(old?'<small>Earlier practice: '+old.attempts+' session'+(old.attempts===1?'':'s')+' · Best '+old.best+'%</small>':'')+'<span class="wa-topic-progress"><i style="width:'+(last?last.score*20:0)+'%"></i></span><span class="wa-topic-open">Review topic <span aria-hidden="true">→</span></span></button>';
}
function waArchiveCard(key){
 const t=waTopic(key),history=t.attempts.map(a=>'<div class="wa-history-line"><span>'+esc(waShortDate(a.at))+'</span><strong>'+a.score+'/5 · '+(a.score===5?'Passed':'Retry')+'</strong></div>').join('');
 return '<details class="wa-archive-card"><summary><span><strong>'+esc(wsTitle(key))+'</strong><small>'+(t.restoredClear?'Previously cleared · status restored':'Cleared '+esc(waShortDate(t.clearedAt)))+' · '+t.attempts.length+' mastery attempt'+(t.attempts.length===1?'':'s')+'</small></span><span class="wa-status wa-done">✓ Cleared</span></summary><div class="wa-history">'+(t.restoredClear?'<p class="wa-subtle">Restored from your confirmation. Any saved attempts are retained; no score was invented.</p>':'')+history+'</div><button class="wa-reopen" onclick="waReopen(\''+key+'\')">Return to Workshop</button></details>';
}
function waReopen(key){if(waAddTopic(key,'Reopened for reinforcement'))showDashboard('workshop')}
function waKnownLevel(n){return n<=Math.min(names.length,wsUnlockIndex()+1)||(syllabusTutorScores[n]!==undefined)||n<=Math.min(names.length,syllabusCurrent()-1)}
function waWorkshopMarkup(){
 const pending=waPending(),complete=waCompleted(),all=Object.keys(waState.topics),options=names.map((title,i)=>({n:i+1,title,key:wsKeyForLevel(i+1)})).filter(r=>waKnownLevel(r.n)&&!pending.includes(r.key)),attempts=all.reduce((a,k)=>a+waTopic(k).attempts.length,0);
 return '<section class="wa-page"><header class="wa-title"><h2>Workshop</h2><p>Clear each outstanding concept with a 5/5 mastery test.</p></header><div class="wa-stats"><div><small>Topics added</small><strong>'+all.length+'</strong></div><div><small>Cleared</small><strong class="wa-green">'+complete.length+'</strong></div><div><small>Outstanding</small><strong class="wa-gold">'+pending.length+'</strong></div></div><div class="wa-progress-wrap"><span>'+attempts+' mastery attempt'+(attempts===1?'':'s')+'</span><span>'+complete.length+'/'+all.length+' cleared</span><progress aria-label="Workshop mastery completion" value="'+complete.length+'" max="'+Math.max(1,all.length)+'"></progress></div><h3>Outstanding</h3>'+(pending.length?'<div class="wa-topic-list">'+pending.map(k=>waTopicCard(k,wsQueue.indexOf(k))).join('')+'</div>':'<div class="wa-empty"><span>✓</span><div><strong>Workshop clear</strong><p>No outstanding topics. You’re caught up.</p></div></div>')+wsDeferAction()+'<h3>Completed topics</h3>'+(complete.length?'<div class="wa-topic-list">'+complete.map(waArchiveCard).join('')+'</div>':'<p class="wa-subtle">Completed topics will appear here with their results.</p>')+'<div class="panel wa-add"><h3>Add a difficult class</h3><p>Automatic after two failed app level attempts. For tutor lessons, add a topic manually when it is still unclear.</p>'+(options.length?'<div class="ws-form"><label for="wsSelect">Class to revisit</label><select id="wsSelect">'+options.map(r=>'<option value="'+r.n+'">Class '+r.n+' · '+esc(r.title)+'</option>').join('')+'</select><button onclick="wsAddLevel(document.getElementById(\'wsSelect\').value)">Add to Workshop</button></div>':'<p>All eligible topics are already outstanding.</p>')+'</div></section>';
}
function waTopicMasteryMarkup(key){
 const t=waTopic(key);if(!t)return '';if(t.clearedAt)return '<div class="wa-empty"><span>✓</span><div><strong>'+(t.restoredClear?'Previous completion restored':'Mastery cleared')+'</strong><p>'+(t.restoredClear?'Previous status restored without inventing a score.':'Your result is saved in Workshop history.')+'</p></div></div>';
 const last=waLast(t);return '<div class="wa-mastery"><div><h3>Mastery test</h3><p>5 focused questions · 5/5 required · answers revealed at the end.</p><small>'+t.attempts.length+' attempt'+(t.attempts.length===1?'':'s')+(last?' · Latest '+last.score+'/5':'')+'</small></div><button class="primary" onclick="waStartMastery()">Start mastery test →</button>'+(t.attempts.length?'<details class="wa-attempt-history"><summary>Attempt history</summary>'+t.attempts.slice().reverse().map(a=>'<div class="wa-history-line"><span>'+esc(waShortDate(a.at))+'</span><strong>'+a.score+'/5</strong></div>').join('')+'</details>':'')+'</div>';
}
function waQId(q){return q[0]+'|'+q[1]}
function waTopicBank(key){
 const make=(prompt,opts,correct,explain,group,source=null)=>({id:(source?waQId(source):group+'|'+prompt),prompt,opts,correct,explain,group,source});
 if(key==='gradient'){
   const bank=wsModules.flatMap(m=>m.bank.map(q=>make(q[0],q[1],q[2],q[3],m.id)));
   for(const q of Q.filter(q=>q[0]===12||q[0]===17))bank.push(make(q[1],q[2],q[3],q[4]||'Review the corresponding lesson.',q[0]===12?'backprop':'update',q));
   return bank;
 }
 const n=Number(key.slice(6));return Q.filter(q=>q[0]===n).map((q,i)=>make(q[1],q[2],q[3],q[4]||vaultNotes[n-1]?.[1]||'Review the corresponding lesson.',n===23?["epoch","count","count","epoch","process","count","epoch","process","count","process","epoch"][i]||key:key,q));
}
function waQuestionPriority(q,t){
 const h=t?.weak?.[q.id],r=q.source?reviewBook[questionKey(q.source)]:null;
 return (h?.lastWrong?1000:0)+(r?.attempts&&r.stage===0&&r.misses?100:0)+(h?.misses||0)*10+(r?.misses||0)*2;
}
function waSelectQuestions(key){
 const t=waTopic(key),bank=shuffle(waTopicBank(key)).sort((a,b)=>waQuestionPriority(b,t)-waQuestionPriority(a,t)),out=[],ids=new Set();
 const add=q=>{if(q&&!ids.has(q.id)&&out.length<5){ids.add(q.id);out.push(q)}};
 if(key==='gradient'){for(const group of ['rate','loss','chain','update','backprop'])add(bank.find(q=>q.group===group))}
 if(key==='level-23'){for(const group of ['epoch','count','epoch','count','process'])add(bank.find(q=>q.group===group&&!ids.has(q.id)))}
 for(const q of bank)add(q);
 return shuffle(out);
}
function waRecordPractice(key,q,ok){
 const topic=key.startsWith('gradient:')?'gradient':key;
 const t=waTopic(topic);if(!t||!Array.isArray(q))return;
 const bank=waTopicBank(topic),candidate=bank.find(x=>x.prompt===q[0]);if(!candidate)return;
 waMarkWeak(t,candidate.id,ok);waSave();
}
function waMarkWeak(t,id,ok){const old=t.weak[id]||{attempts:0,misses:0,lastWrong:false};t.weak[id]={attempts:old.attempts+1,misses:old.misses+(ok?0:1),lastWrong:!ok}}
function waStartMastery(){
 if(!waPending().includes(wsTopic))return;
 const qs=waSelectQuestions(wsTopic);
 if(qs.length!==5){app.insertAdjacentHTML('beforeend','<p class="wa-subtle" role="alert">Five unique questions are needed. Return to Workshop and practise this topic.</p>');return}
 wsRound={mastery:true,id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),key:wsTopic,title:wsTitle(wsTopic),questions:qs,index:0,chosen:-1,answers:[],order:shuffle([0,1,2,3]),finished:false};
 waRenderMastery();
}
function waRenderMastery(){
 const r=wsRound;if(!r||!r.mastery||r.finished)return;const q=r.questions[r.index];
 app.innerHTML='<button onclick="wsTopicView()">← Workshop topic</button><div class="panel wa-master-quiz"><small>Mastery test · '+esc(r.title)+' · '+(r.index+1)+'/5</small>'+wsDots(5,r.index)+'<h2>'+esc(q.prompt)+'</h2><div class="ws-answers">'+r.order.map((j,i)=>'<button class="challenge-option '+(r.chosen===j?'selected-answer':'')+'" aria-pressed="'+(r.chosen===j)+'" onclick="waChoose('+j+')">'+String.fromCharCode(65+i)+'. '+esc(q.opts[j])+'</button>').join('')+'</div><button class="primary" '+(r.chosen<0?'disabled':'')+' onclick="waNext()">'+(r.index===4?'Submit assessment':'Next question')+'</button></div>';
}
function waChoose(j){const r=wsRound;if(!r||!r.mastery||r.finished)return;r.chosen=j;waRenderMastery()}
function waNext(){
 const r=wsRound;if(!r||!r.mastery||r.finished||r.chosen<0||r.answers.length!==r.index)return;
 const q=r.questions[r.index];r.answers.push(r.chosen===q.correct);
 if(r.index===4){waFinishMastery();return}r.index++;r.chosen=-1;r.order=shuffle([0,1,2,3]);waRenderMastery();
}
function waFinishMastery(){
 const r=wsRound;if(!r||!r.mastery||r.finished||r.answers.length!==5)return;const t=waTopic(r.key);if(!t)return;
 if(t.attempts.some(a=>a.id===r.id)||!waPending().includes(r.key)){r.finished=true;showDashboard('workshop');return}
 r.finished=true;const score=r.answers.filter(Boolean).length,passing=score===5;
 {
   const record={id:r.id,at:new Date().toISOString(),score,total:5};t.attempts.push(record);
   for(let i=0;i<r.questions.length;i++){const q=r.questions[i],ok=r.answers[i];waMarkWeak(t,q.id,ok);if(q.source)recordReview(q.source,ok)}
   if(passing){t.clearedAt=record.at;delete t.restoredClear;wsQueue=wsQueue.filter(k=>k!==r.key);const levels=r.key==='gradient'?[12,17]:[Number(r.key.slice(6))];for(const n of levels)wsFailures[n]=0;writeStore('parvis-workshop-fails-v1',wsFailures)}
   waSave();
 }
 const cleared=!!t.clearedAt;
 app.innerHTML='<section class="panel wa-master-result"><small>'+esc(r.title)+' · Mastery assessment</small><h2>'+(cleared?'Topic cleared':'Keep it in Workshop')+'</h2><p class="ws-result">'+score+'/5</p><p>'+(cleared?'You earned 100% mastery. Your reminder is cleared and this result is archived.':'You need 5/5 to clear this topic. Missed questions will be prioritised next time.')+'</p>'+r.questions.map((q,i)=>'<div class="wa-answer-review"><strong>'+(r.answers[i]?'✓':'✕')+' '+(i+1)+'. '+esc(q.prompt)+'</strong><p>Correct: '+esc(q.opts[q.correct])+'</p><p>'+esc(q.explain)+'</p></div>').join('')+(cleared?'':'<button class="primary" onclick="waStartMastery()">Retry focused test</button>')+'<button onclick="showDashboard(\'workshop\')">Return to Workshop</button></section>';
}
function waSyllabusNote(n){const key=wsKeyForLevel(n),t=waTopic(key);if(!t)return '';if(t.clearedAt&&t.restoredClear)return '<div class="sy-result"><span>Workshop · previous completion restored</span><span class="sy-grade excellent">Cleared</span></div>';if(t.clearedAt)return '<div class="sy-result"><span>Workshop '+(key==='gradient'?'combined topic':'mastery')+' · 5/5 · '+esc(waShortDate(t.clearedAt))+'</span><span class="sy-grade excellent">Cleared · 100%</span></div>';return '<div class="sy-result"><span>Workshop · outstanding</span><span class="sy-grade fair">Review required</span></div>'}
const waStyle=document.createElement('style');
waStyle.textContent=`
.wa-reminder{display:flex!important;align-items:center;gap:10px!important;text-align:left;padding:10px 13px!important;min-height:47px!important;margin:0!important;border:1px solid rgba(199,161,102,.37)!important;border-radius:12px!important;background:rgba(185,149,92,.075)!important;box-shadow:none!important;width:100%!important;animation:waAppear .3s ease}
#waTodayReminder[hidden]{display:none!important}.wa-reminder-icon{display:grid;place-items:center;flex:none;color:var(--pv-reading);width:27px}.wa-reminder-icon svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.wa-reminder-copy{display:grid;gap:2px;min-width:0;flex:1}.wa-reminder-copy strong{font-size:12px;color:var(--pv-reading);line-height:1.25}.wa-reminder-copy small{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wa-reminder-arrow{color:var(--pv-reading);font-size:18px}.wa-menu-count{margin-left:auto;padding:3px 7px;border-radius:99px;background:rgba(196,148,65,.18);color:#efd2a2;font-size:11px;flex:none}.wa-menu-count[hidden]{display:none!important}
.wa-page{display:grid;gap:15px;padding:8px 0 24px;max-width:700px;margin:auto}.wa-title h2{font:400 clamp(33px,7vw,46px)/1.1 var(--pv-serif);letter-spacing:-.04em;margin:0}.wa-title p,.wa-subtle,.wa-add p{font-size:13px;color:var(--muted);line-height:1.5;margin:6px 0 0}.wa-page>h3{font-size:16px;margin:5px 0 0;font-weight:600}
.wa-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:15px;border:1px solid var(--pv-rule);border-radius:14px;background:var(--surface)}.wa-stats div{display:grid;gap:5px}.wa-stats small{font-size:10px;color:var(--muted);white-space:nowrap}.wa-stats strong{font-size:25px;line-height:1;font-variant-numeric:tabular-nums}.wa-green{color:#83d6b1}.wa-gold{color:#e6be83}[data-theme="light"] .wa-green{color:#146944}[data-theme="light"] .wa-gold{color:#87531c}
.wa-progress-wrap{display:flex;justify-content:space-between;gap:7px;flex-wrap:wrap;color:var(--muted);font-size:11px}.wa-progress-wrap progress{width:100%;height:5px}.wa-topic-list{display:grid;gap:9px}.wa-topic{display:grid!important;gap:7px;text-align:left;padding:14px!important;border-radius:14px!important;margin:0!important;width:100%;background:var(--surface)!important;border:1px solid var(--pv-rule)!important;box-shadow:none!important}.wa-topic-top{display:flex;align-items:flex-start;gap:9px;justify-content:space-between}.wa-topic-top strong{font-size:14px;line-height:1.35;color:var(--ink)}.wa-status{font-size:10px;font-weight:600;white-space:nowrap}.wa-pending{color:#e6be83}.wa-done{color:#83d6b1}[data-theme="light"] .wa-pending{color:#87531c}[data-theme="light"] .wa-done{color:#146944}.wa-topic-meta,.wa-topic small{font-size:11px;color:var(--muted);line-height:1.45}
.wa-topic-progress{height:4px;border-radius:99px;background:rgba(133,148,145,.18);overflow:hidden}.wa-topic-progress i{display:block;height:100%;background:#d5ab74;border-radius:99px}.wa-topic-open{display:flex;justify-content:space-between;color:var(--accent);font-size:12px;align-items:center}
.wa-empty{display:flex;align-items:center;gap:13px;border:1px solid rgba(96,174,134,.4);background:rgba(68,166,115,.07);padding:16px;border-radius:13px}.wa-empty>span{font-size:26px;color:#79cf9c}.wa-empty strong{font-size:16px}.wa-empty p{margin:4px 0 0;font-size:12px;color:var(--muted)}
.wa-archive-card{border:1px solid var(--pv-rule);border-radius:13px;padding:0 13px;background:var(--surface)}.wa-archive-card summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:9px;cursor:pointer;padding:13px 0}.wa-archive-card summary::-webkit-details-marker{display:none}.wa-archive-card summary>span:first-child{display:grid;gap:4px;min-width:0}.wa-archive-card summary strong{font-size:14px}.wa-archive-card summary small{font-size:11px;color:var(--muted)}.wa-history-line{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-top:1px solid var(--pv-rule);font-size:12px;color:var(--muted)}.wa-history-line strong{color:var(--ink)}.wa-reopen{margin:0 0 13px!important;padding:9px!important;font-size:12px}
.wa-mastery{margin:12px 0 0;padding:14px;border:1px solid var(--pv-rule);border-radius:13px;background:rgba(137,183,160,.08)}.wa-mastery h3{margin:0 0 5px;font-size:17px}.wa-mastery p{font-size:12px;line-height:1.45;color:var(--muted);margin:5px 0}.wa-mastery small{font-size:11px;color:var(--muted)}.wa-attempt-history{margin-top:9px;font-size:12px;color:var(--muted)}.wa-answer-review{border-top:1px solid var(--pv-rule);padding:12px 0}.wa-answer-review strong{font-size:14px}.wa-answer-review p{margin:6px 0;font-size:13px;line-height:1.5;color:var(--muted)}.wa-master-quiz .selected-answer{border-color:var(--accent)!important;background:rgba(110,175,156,.15)!important}
@keyframes waAppear{from{opacity:.2;transform:translateY(-3px)}to{opacity:1;transform:translateY(0)}}@media(prefers-reduced-motion:reduce){.wa-reminder{animation:none}}
`;
document.head.append(waStyle);
