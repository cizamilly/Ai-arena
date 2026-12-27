/* Parvis class summary archive. Add a short summary when a class is actually taught.
   Published summaries never expire. The syllabus continues to own assessment results. */
const parvisClassSummaries = Object.freeze([
 ["Understanding AI","AI systems perform tasks normally associated with human intelligence, such as recognising patterns or making predictions. They do not need to be conscious.","AI recognises patterns; it does not need human consciousness."],
 ["How AI learns","Supervised learning learns from labelled examples. Unsupervised learning finds patterns. Reinforcement learning learns from rewards.","Labels, patterns, rewards."],
 ["Inference","Inference uses a trained model to generate a prediction or output. Ordinary inference does not update its weights.","Training learns; inference uses what was learnt."],
 ["Types of AI","Predictive AI estimates an outcome; generative AI creates content. Computer vision works with images, and natural language processing works with language.","Predictive estimates. Generative creates."],
 ["How ChatGPT works","A language model uses learned parameters and context to predict tokens. Fluent output does not guarantee factual accuracy.","The model predicts tokens, not guaranteed truths."],
 ["Tokens","A tokenizer divides text into units such as words, fragments or punctuation. A model processes numerical representations of these units.","Tokens are the pieces of text a model processes."],
 ["Transformers","Attention helps tokens use relevant information from other tokens. Positional information helps the transformer understand sequence order.","Attention connects relevant context."],
 ["Answer generation","An autoregressive language model predicts the next token, adds it to the context, and repeats. Sampling affects which token is selected.","Predict, append, repeat."],
 ["Training vs inference","Training computes a loss and updates weights. Inference uses the trained weights to produce predictions without normally changing them.","Training changes weights; inference uses weights."],
 ["Human feedback","Human preferences can shape a model's behaviour. Reinforcement learning from human feedback is one way to do this, but it does not guarantee perfect answers.","Feedback steers behaviour."],
 ["Neural networks","Inputs are multiplied by learned weights, combined with a learned bias and often passed through an activation function. Neurons connect into layers.","Weighted inputs + bias → activation."],
 ["Backpropagation","After the prediction and loss calculation, backpropagation computes each parameter's gradient using the chain rule. The optimiser uses those gradients to update parameters.","Backward = calculate gradients, not update weights."],
 ["Model evaluation","Accuracy measures overall correctness; precision asks how many flagged cases were real; recall asks how many real cases we caught. F1 combines precision and recall.","Precision: how many flagged were correct? Recall: how many real cases were caught?"],
 ["Overfitting and underfitting","Overfitting means a model learns training-specific patterns that generalise poorly. Underfitting means it fails to learn useful patterns even on training data.","Overfit: memorises. Underfit: learns too little."],
 ["Training, validation and test data","Training data helps learn parameters. Validation data guides model selection and tuning. Held-out test data estimates final performance on unseen examples.","Train to learn. Validate to choose. Test to evaluate."],
 ["Parameters and hyperparameters","Weights and biases are learned parameters. Learning rate, batch size and epoch count are examples of training settings called hyperparameters.","Parameters are learned; hyperparameters are configured."],
 ["Gradient descent","Basic gradient descent subtracts learning rate multiplied by the gradient from the current weight. Gradient sign determines the local update direction.","New weight = old weight − learning rate × gradient."],
 ["Forward propagation","Inputs move through the network as weighted sums, biases and activations to create a prediction. Loss and backpropagation follow during training.","Forward predicts. Backward calculates gradients."],
 ["Activation functions","An activation transforms a neuron's combined input. Nonlinear activations let networks represent complex relationships. ReLU returns zero for negative inputs and keeps positive inputs.","Combine inputs and bias, then activate."],
 ["Loss functions","Loss measures a model's error. MAE averages absolute errors; MSE averages squared errors; cross-entropy penalises low probability for the correct class.","Absolute ignores signs. Squared amplifies large errors. Mean averages."],
 ["Optimisers","Batch size decides how much data contributes to a gradient. Basic gradient descent uses the current gradient; momentum carries information from previous gradients; Adam adapts individual parameter updates using gradient statistics.","Momentum remembers previous gradients. It does not predict future ones."],
 ["Learning rate","The learning rate is a hyperparameter that scales each basic gradient descent update. Too small can slow training; too large can cause overshooting or divergence.","The gradient tells us how loss changes. Learning rate scales the update."]
].map((row,i)=>Object.freeze({n:i+1,title:row[0],summary:row[1],recall:row[2]})));

function parvisSummaryRows(){return parvisClassSummaries.slice()}
function parvisSummaryText(row){return '<div class="pv-summary-copy"><h2>'+esc(row.title)+'</h2><p>'+esc(row.summary)+'</p><div class="pv-summary-recall"><span>'+esc(row.recall)+'</span></div></div>'}
function parvisSummaryMarkup(){
 const rows=parvisSummaryRows(),idx=rows.length-1,row=rows[idx],auto=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 return '<section id="pvSummary" class="pv-summary" aria-label="Class summary carousel" data-index="'+idx+'" data-auto="'+auto+'" data-due="'+(Date.now()+16000)+'"><div class="pv-summary-top"><span class="pv-summary-label" id="pvSummaryClass">Class '+row.n+' · Summary</span><button type="button" class="pv-summary-archive" onclick="showDashboard(\'summaries\')">All summaries <span aria-hidden="true">↗</span></button></div><div id="pvSummaryContent" class="pv-summary-content" aria-live="off">'+parvisSummaryText(row)+'</div><div class="pv-summary-bottom"><span id="pvSummaryPosition" class="pv-summary-position">'+(idx+1)+' / '+rows.length+'</span><div class="pv-summary-controls"><button type="button" aria-label="Previous class summary" title="Previous class summary" onclick="parvisSummaryStep(-1,true)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg></button><button type="button" id="pvSummaryAuto" title="'+(auto?'Pause automatic summaries':'Play automatic summaries')+'" aria-label="'+(auto?'Pause automatic summaries':'Play automatic summaries')+'" onclick="parvisSummaryToggle()">'+parvisSummaryPlayIcon(auto)+'</button><button type="button" aria-label="Next class summary" title="Next class summary" onclick="parvisSummaryStep(1,true)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></div></div></section>';
}
function parvisSummaryPlayIcon(auto){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(auto?'<path d="M9 5v14M15 5v14"/>':'<path d="m9 5 11 7-11 7z"/>')+'</svg>'}
function parvisSummarySetAuto(card,auto){
 card.dataset.auto=String(auto);card.dataset.due=String(Date.now()+16000);
 const b=card.querySelector('#pvSummaryAuto');b.innerHTML=parvisSummaryPlayIcon(auto);b.title=auto?'Pause automatic summaries':'Play automatic summaries';b.setAttribute('aria-label',b.title);
}
function parvisSummaryToggle(){const card=document.getElementById('pvSummary');if(card)parvisSummarySetAuto(card,card.dataset.auto!=='true')}
function parvisSummaryStep(delta,manual=false){
 const card=document.getElementById('pvSummary'),rows=parvisSummaryRows();if(!card||!rows.length)return;
 const idx=(Number(card.dataset.index)+delta+rows.length)%rows.length,row=rows[idx];card.dataset.index=String(idx);card.dataset.due=String(Date.now()+16000);
 if(manual)parvisSummarySetAuto(card,false);
 card.querySelector('#pvSummaryClass').textContent='Class '+row.n+' · Summary';
 card.querySelector('#pvSummaryPosition').textContent=(idx+1)+' / '+rows.length;
 const target=card.querySelector('#pvSummaryContent');target.setAttribute('aria-live',manual?'polite':'off');target.innerHTML=parvisSummaryText(row);
}
function parvisSummaryArchiveMarkup(){
 return '<section class="pv-summary-archive-page"><h2 class="dash-heading">Class summaries</h2><p class="pv-archive-intro">Every published class, available whenever you need it.</p><input class="vault-search" type="search" aria-label="Search class summaries" placeholder="Search momentum, class 22, gradients…" oninput="parvisSummarySearch(this.value)"><div class="pv-archive-list" id="pvArchiveList">'+parvisSummaryArchiveRows('')+'</div></section>';
}
function parvisSummaryArchiveRows(query){
 const terms=query.toLowerCase().trim().split(/\s+/).filter(Boolean),rows=parvisSummaryRows().reverse().filter(r=>terms.every(t=>('class '+r.n+' '+r.title+' '+r.summary+' '+r.recall).toLowerCase().includes(t)));
 return rows.length?rows.map((r,i)=>'<details class="pv-archive-row" '+(i===0||terms.length?'open':'')+'><summary><span><small>Class '+r.n+'</small><strong>'+esc(r.title)+'</strong></span><span class="pv-archive-chevron" aria-hidden="true">+</span></summary><p>'+esc(r.summary)+'</p><div class="pv-summary-recall">'+esc(r.recall)+'</div></details>').join(''):'<p>No matching summary. Try another term.</p>';
}
function parvisSummarySearch(query){const el=document.getElementById('pvArchiveList');if(el)el.innerHTML=parvisSummaryArchiveRows(query)}
function parvisSummaryTick(){
 const card=document.getElementById('pvSummary');if(!card||card.dataset.auto!=='true'||document.hidden||document.querySelector('.pv-drawer.open'))return;
 if(card.contains(document.activeElement)||(window.matchMedia('(hover: hover)').matches&&card.matches(':hover'))){card.dataset.due=String(Date.now()+16000);return}
 if(Date.now()>=Number(card.dataset.due))parvisSummaryStep(-1);
}
setInterval(parvisSummaryTick,1000);
let parvisSummaryTouch=null;
document.addEventListener('touchstart',e=>{const t=e.touches[0];parvisSummaryTouch=e.touches.length===1&&e.target.closest('#pvSummaryContent')?{x:t.clientX,y:t.clientY}:null},{passive:true});
document.addEventListener('touchend',e=>{if(!parvisSummaryTouch)return;const t=e.changedTouches[0],dx=t.clientX-parvisSummaryTouch.x,dy=t.clientY-parvisSummaryTouch.y;parvisSummaryTouch=null;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5)parvisSummaryStep(dx>0?-1:1,true)},{passive:true});
document.addEventListener('touchcancel',()=>{parvisSummaryTouch=null},{passive:true});

const parvisSummaryStyle=document.createElement('style');
parvisSummaryStyle.textContent=`
.focus-home.pv-study{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:16px!important;padding-bottom:78px}
.pv-study .pv-today,.pv-study .pv-course{grid-column:auto!important;grid-row:auto!important}
.pv-summary{position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;gap:18px;min-height:252px;padding:23px 23px 17px;border:1px solid var(--pv-rule);border-radius:22px;background:linear-gradient(142deg,rgba(170,144,105,.10),transparent 85%),var(--surface);box-shadow:var(--shadow)}
[data-theme="dark"] .pv-summary{background:radial-gradient(ellipse at 100% 0%,rgba(164,194,185,.13),transparent 65%),linear-gradient(145deg,rgba(185,211,218,.095),rgba(12,21,31,.18));border-color:rgba(211,233,229,.24);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}
.pv-summary:after{content:"";position:absolute;z-index:-1;right:-58px;top:-80px;width:190px;height:190px;border:1px solid var(--pv-rule);border-radius:50%;box-shadow:0 0 0 27px rgba(153,180,168,.045);pointer-events:none}
.pv-summary-top,.pv-summary-bottom{display:flex;align-items:center;justify-content:space-between;gap:12px}
.pv-summary-label{color:var(--pv-reading);font-size:12px;font-weight:600;letter-spacing:.025em}
.pv-summary button.pv-summary-archive{flex:none;width:auto;margin:0;padding:5px 0 5px 8px;min-height:33px;background:none!important;border:0!important;box-shadow:none!important;color:var(--muted);font-size:12px;font-weight:550;text-align:right}
.pv-summary-content{flex:1;min-height:155px;touch-action:pan-y}
.pv-summary-copy{animation:pvSummaryAppear .26s ease;display:grid;gap:9px}
.pv-summary-copy h2{font:400 clamp(28px,6.1vw,38px)/1.06 var(--pv-serif);letter-spacing:-.045em;margin:0;color:var(--ink)}
.pv-summary-copy p{font-size:14px;line-height:1.55;max-width:59ch;margin:0;color:var(--ink)}
.pv-summary-recall{border-left:2px solid var(--pv-reading);padding:2px 0 2px 10px;margin:5px 0 0;color:var(--muted);font-size:12px;line-height:1.45}
.pv-summary-position{color:var(--muted);font-size:11px;font-variant-numeric:tabular-nums}
.pv-summary-controls{display:flex;align-items:center;gap:4px}
.pv-summary-controls button{display:grid;place-items:center;width:38px!important;min-width:38px;min-height:38px;margin:0!important;padding:8px!important;background:transparent!important;border:1px solid var(--pv-rule);box-shadow:none!important;color:var(--ink);border-radius:10px}
.pv-summary-controls button svg,.pv-float-notes svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.pv-study .pv-quick-practice{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:3px 2px 5px}
.pv-quick-practice .pv-quick-copy{display:grid;gap:4px;flex:1;min-width:0}.pv-quick-copy strong{color:var(--ink);font-size:18px;line-height:1.2;font-weight:550}.pv-quick-copy small{font-size:12px;color:var(--muted)}
.pv-quick-practice button.primary{width:auto;flex:none;margin:0;padding:11px 16px;min-height:45px;min-width:116px;white-space:nowrap;border-radius:11px;box-shadow:none}
.pv-study .pv-float-notes{position:fixed;z-index:90;right:max(19px,env(safe-area-inset-right));bottom:calc(19px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:7px;min-height:46px;width:auto;margin:0;padding:11px 14px;background:var(--surface);color:var(--ink);border:1px solid var(--pv-rule);border-radius:100px;box-shadow:0 8px 26px rgba(0,0,0,.17);font-size:12px;font-weight:600}
[data-theme="dark"] .pv-study .pv-float-notes{background:rgba(30,43,46,.97);border-color:rgba(181,211,202,.38);color:#dfebe5}
.pv-float-notes svg{color:var(--pv-reading)}
.pv-summary-archive-page{display:grid;gap:13px}.pv-archive-intro{color:var(--muted);font-size:13px;margin:0}.pv-archive-list{display:grid;gap:10px}
.pv-archive-row{border:1px solid var(--pv-rule);border-radius:13px;padding:0 15px;background:var(--surface)}.pv-archive-row summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 0}.pv-archive-row summary::-webkit-details-marker{display:none}.pv-archive-row summary span:first-child{display:grid;gap:4px;min-width:0}.pv-archive-row summary small{color:var(--muted);font-size:11px}.pv-archive-row summary strong{font-size:16px;color:var(--ink)}.pv-archive-chevron{color:var(--muted);font-size:19px}.pv-archive-row[open] .pv-archive-chevron{font-size:0}.pv-archive-row[open] .pv-archive-chevron:after{content:'−';font-size:19px}.pv-archive-row p{font-size:14px;line-height:1.55;margin:0 0 11px;color:var(--ink)}.pv-archive-row .pv-summary-recall{margin-bottom:15px}
@keyframes pvSummaryAppear{from{opacity:.5;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}
@media(min-width:650px){.focus-home.pv-study{max-width:690px;gap:20px!important}.pv-summary{padding:27px 28px 19px;min-height:260px}.pv-study .pv-float-notes{right:max(25px,calc((100vw - 760px)/2));bottom:24px}.pv-quick-practice button.primary{min-width:150px}}
@media(max-width:370px){.pv-summary{padding:17px 17px 13px;gap:14px}.pv-summary-copy h2{font-size:28px}.pv-summary-copy p{font-size:13px}.pv-summary-controls button{width:35px!important;min-width:35px;min-height:35px}.pv-quick-practice button.primary{min-width:100px;padding:10px 12px}}
@media(prefers-reduced-motion:reduce){.pv-summary-copy{animation:none}}
`;
document.head.append(parvisSummaryStyle);
