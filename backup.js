/* Parvis local backup: no network requests and no automatic writes. */
const backupKeys = Object.freeze([
 'arena-passed','arena-weak','parvis-glass-theme','parvis-review-v1','parvis-daily-v1',
 'parvis-workshop-queue-v1','parvis-workshop-deferred-v1','parvis-workshop-record-v1',
 'parvis-workshop-fails-v1','parvis-workshop-notes-v1','parvis-short-note-pins-v1',
 'parvis-short-note-personal-v1','parvis-workshop-accountability-v1'
]);
const backupOwn = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const backupObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const backupInt = v => Number.isSafeInteger(v) && v >= 0;
function backupMap(v, check) {
 return backupObject(v) && Object.entries(v).every(([k,x]) => !['__proto__','constructor','prototype'].includes(k) && check(x,k));
}
function backupValueValid(k,raw) {
 if(raw === null) return true;
 if(typeof raw !== 'string') return false;
 if(k === 'arena-passed') return /^\d+$/.test(raw) && backupInt(Number(raw));
 if(k === 'parvis-glass-theme') return ['light','dark'].includes(raw);
 let v; try {v=JSON.parse(raw)} catch(e) {return false}
 switch(k) {
  case 'arena-weak': case 'parvis-workshop-fails-v1': return backupMap(v,(x,key)=>/^\d+$/.test(key)&&backupInt(x));
  case 'parvis-review-v1': return backupMap(v,x=>backupObject(x)&&backupInt(x.stage)&&x.stage<=5&&backupInt(x.attempts)&&backupInt(x.misses)&&x.misses<=x.attempts&&Number.isFinite(x.due));
  case 'parvis-daily-v1': return backupObject(v)&&(Object.keys(v).length===0||typeof v.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v.day)&&Array.isArray(v.keys)&&v.keys.every(x=>typeof x==='string')&&(v.score===null||backupInt(v.score)&&v.score<=v.keys.length));
  case 'parvis-workshop-queue-v1': return Array.isArray(v)&&v.every(x=>typeof x==='string'&&(x==='gradient'||/^level-\d+$/.test(x)));
  case 'parvis-workshop-deferred-v1': return backupMap(v,(x,key)=>/^\d+$/.test(key)&&typeof x==='boolean');
  case 'parvis-workshop-record-v1': return backupMap(v,x=>backupObject(x)&&backupInt(x.attempts)&&backupInt(x.best)&&x.best<=100&&backupInt(x.last)&&x.last<=100);
  case 'parvis-workshop-accountability-v1': return backupObject(v)&&v.version===1&&backupMap(v.tutorSeeded,x=>typeof x==='boolean')&&backupMap(v.topics,(t,key)=>(key==='gradient'||/^level-\d+$/.test(key))&&backupObject(t)&&typeof t.source==='string'&&(t.addedAt===null||typeof t.addedAt==='string'&&Number.isFinite(Date.parse(t.addedAt)))&&(t.clearedAt===null||typeof t.clearedAt==='string'&&Number.isFinite(Date.parse(t.clearedAt)))&&Array.isArray(t.attempts)&&t.attempts.every(a=>backupObject(a)&&typeof a.id==='string'&&typeof a.at==='string'&&Number.isFinite(Date.parse(a.at))&&backupInt(a.score)&&a.score<=5&&a.total===5)&&backupMap(t.weak,w=>backupObject(w)&&backupInt(w.attempts)&&backupInt(w.misses)&&w.misses<=w.attempts&&typeof w.lastWrong==='boolean'));
  case 'parvis-workshop-notes-v1': case 'parvis-short-note-personal-v1': return backupMap(v,x=>typeof x==='string');
  case 'parvis-short-note-pins-v1': return Array.isArray(v)&&v.every(x=>typeof x==='string');
  default: return false;
 }
}
function backupSnapshot(storage=localStorage) {
 const data=Object.fromEntries(backupKeys.map(k=>[k,storage.getItem(k)]));
 return {format:'parvis-backup',version:1,exportedAt:new Date().toISOString(),data};
}
function backupParse(text) {
 if(typeof text!=='string'||text.length>10000000) throw Error('Choose a Parvis backup file under 10 MB.');
 let b;try{b=JSON.parse(text)}catch(e){throw Error('This is not valid backup text. Copy the entire code or choose the original JSON file.')}
 if(!backupObject(b)||b.format!=='parvis-backup'||b.version!==1||typeof b.exportedAt!=='string'||!Number.isFinite(Date.parse(b.exportedAt))||!backupObject(b.data)||!Object.keys(b.data).every(k=>backupKeys.includes(k))||!backupKeys.every(k=>(k==='parvis-workshop-accountability-v1'&&!backupOwn(b.data,k))||(backupOwn(b.data,k)&&backupValueValid(k,b.data[k]))))throw Error('This backup is incomplete, damaged or incompatible. Nothing was changed.');
 return b;
}
function backupApply(b,storage=localStorage) {
 // Validate completely before any write. Keep a rollback snapshot if writing fails.
 const validated=backupParse(JSON.stringify(b)), before=backupSnapshot(storage).data;
 const restoreKeys=backupKeys.filter(k=>backupOwn(validated.data,k));
 try {
  // Remove only Parvis keys that were absent in the backup; leave other site data alone.
  for(const k of restoreKeys) if(validated.data[k]===null) storage.removeItem(k);
  for(const k of restoreKeys) if(validated.data[k]!==null) storage.setItem(k,validated.data[k]);
  for(const k of restoreKeys) if(storage.getItem(k)!==validated.data[k]) throw Error('Storage verification failed.');
 } catch(e) {
  // Remove changed keys first to free space, then restore original values.
  try{
   const changed=backupKeys.filter(k=>storage.getItem(k)!==before[k]);
   for(const k of changed) storage.removeItem(k);
   for(const k of changed) if(before[k]!==null) storage.setItem(k,before[k]);
   if(backupKeys.some(k=>storage.getItem(k)!==before[k]))throw Error('Rollback verification failed.');
  }catch(rollback){throw Error('Restore failed and the browser could not verify rollback. Keep both backup files and do not delete this app.')}
  throw Error('Restore failed. Your previous local data was restored. Keep your backup file.');
 }
}
function backupEntry(){
 return '<footer style="text-align:center;padding:10px 0 0"><button type="button" class="theme-switch" style="margin:0 auto;width:auto" onclick="openBackup()">Backup &amp; Restore</button></footer>';
}
let backupExportText='', backupPending=null;
function backupStatus(text){const el=document.getElementById('backupStatus');if(el)el.textContent=text}
function backupSummary(b){
 const raw=b.data['arena-passed'],review=b.data['parvis-review-v1'],notes=b.data['parvis-short-note-personal-v1'];
 const number=v=>{try{return v?Object.keys(JSON.parse(v)).length:0}catch(e){return 0}};
 return 'Saved '+new Date(b.exportedAt).toLocaleString()+' · Level marker: '+(raw===null?'not saved':raw)+' · '+number(review)+' reviewed questions · '+number(notes)+' personal Short Notes.'+(backupOwn(b.data,'parvis-workshop-accountability-v1')?' Includes Workshop accountability history.':' Older backup: existing Workshop accountability history will be kept.');
}
function openBackup(){
 stopChallengeTimer();backupPending=null;backupExportText='';
 app.innerHTML='<button onclick="menu()">← Home</button><section class="panel"><h2>Backup &amp; Restore</h2><p>Your saved learning data stays on this device. Export it before reinstalling Parvis or moving to another phone.</p><h3>1. Save a backup</h3><button class="primary" onclick="backupDownload()">Download backup file</button><button onclick="backupCopy()">Copy backup code</button><p><small>Save the file in Files or paste the code into Notes. It contains your personal study notes; keep it private.</small></p><div id="backupExportArea" hidden><textarea id="backupExportField" class="ws-notes" aria-label="Backup code" readonly rows="4" style="width:100%"></textarea></div><hr><h3>2. Restore a backup</h3><p>Choose the saved JSON file or paste your complete backup code below. Preview before replacing any data.</p><label for="backupFile">Backup file</label><input id="backupFile" type="file" accept=".json,application/json,text/plain" onchange="backupReadFile(this)" style="display:block;max-width:100%;margin:8px 0 14px"><textarea id="backupImportField" class="ws-notes" aria-label="Paste backup code" placeholder="Paste backup code here" rows="4" style="width:100%" oninput="backupResetPreview()"></textarea><button onclick="backupPreview()">Check backup</button><p id="backupPreviewText" aria-live="polite"></p><button id="backupRestoreButton" class="primary" onclick="backupRestore()" disabled>Restore saved data</button><p id="backupStatus" role="status" aria-live="polite"></p></section>';
}
function backupMakeExport(){
 const snap=backupSnapshot();backupExportText=JSON.stringify(snap,null,2);
 // Do not prompt deletion if we cannot parse and validate our own export.
 backupParse(backupExportText);
 document.getElementById('backupExportArea').hidden=false;
 document.getElementById('backupExportField').value=backupExportText;
 return snap;
}
function backupDownload(){
 try{
  const snap=backupMakeExport(),url=URL.createObjectURL(new Blob([backupExportText],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download='Parvis-backup-'+snap.exportedAt.slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  backupStatus('Backup prepared. Confirm the JSON file appears in Files. '+backupSummary(snap));
 }catch(e){backupStatus('Could not export: '+e.message)}
}
async function backupCopy(){
 try{
  const snap=backupMakeExport();
  try{await navigator.clipboard.writeText(backupExportText);backupStatus('Copied. Paste into Notes now. '+backupSummary(snap))}
  catch(e){const f=document.getElementById('backupExportField');f.focus();f.select();backupStatus('Backup code selected. Use Copy, then paste into Notes. '+backupSummary(snap))}
 }catch(e){backupStatus('Could not export: '+e.message)}
}
function backupResetPreview(){
 backupPending=null;document.getElementById('backupRestoreButton').disabled=true;document.getElementById('backupPreviewText').textContent='';
}
async function backupReadFile(input){
 backupResetPreview();const f=input.files&&input.files[0];if(!f)return;
 try{if(f.size>10000000)throw Error('File is too large.');document.getElementById('backupImportField').value=await f.text();backupPreview()}
 catch(e){backupStatus('Could not read this file: '+e.message)}
}
function backupPreview(){
 backupResetPreview();try{
  backupPending=backupParse(document.getElementById('backupImportField').value);
  document.getElementById('backupPreviewText').textContent=backupSummary(backupPending);
  document.getElementById('backupRestoreButton').disabled=false;
  backupStatus('Backup is valid. Restoring replaces the saved Parvis data on this device.');
 }catch(e){backupStatus(e.message)}
}
function backupRestore(){
 if(!backupPending)return;
 let b;try{b=backupParse(document.getElementById('backupImportField').value)}catch(e){backupResetPreview();backupStatus(e.message);return}
 if(!window.confirm('Replace this device’s saved Parvis progress and notes with this backup? Save a backup of this device first if you want to keep its current data.'))return;
 try{backupApply(b);backupPending=null;backupStatus('Backup restored. Reopening Parvis…');window.location.reload()}
 catch(e){backupStatus(e.message)}
}
