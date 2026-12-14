import {PAIRS,IDS,replay} from './model.mjs';
const $=id=>document.getElementById(id);let scores=[2,8,8,8,8,8],mode='baseline',stage=0,state=null,timer=null;
const desktopChart=$('result-chart').innerHTML;
const stop=()=>{clearInterval(timer);timer=null;$('play').textContent='Walk through';};
function scoreControls(){
 $('scores').innerHTML=PAIRS.map(([a,b],i)=>`<div class="score-row"><span>Camera ${a}–${b}</span><div class="score-options" role="group" aria-label="Score for cameras ${a} and ${b}">${[2,5,8].map(s=>`<button type="button" data-pair="${i}" data-score="${s}" aria-label="Cameras ${a} and ${b} score ${s/10}" aria-pressed="${scores[i]===s}">${s/10}</button>`).join('')}</div></div>`).join('');
 for(const btn of document.querySelectorAll('[data-pair]'))btn.onclick=()=>{scores[Number(btn.dataset.pair)]=Number(btn.dataset.score);stop();stage=0;scoreControls();draw();};
}
function draw(){
 const threshold=Number($('cutoff').value),fault=document.querySelector('input[name=fault]:checked').value;
 const r=replay(scores,threshold,fault,mode);state={scores:[...scores],threshold,fault,mode,result:r};$('cutoff-value').textContent=(threshold/10).toFixed(1);
 $('baseline').setAttribute('aria-pressed',String(mode==='baseline'));$('atomic').setAttribute('aria-pressed',String(mode==='atomic'));
 $('verdict').textContent=!r.consistent?'The tables disagree. The handoff is incomplete.':r.operation==='rolled_back'?'Rolled back. Consistent, but not pruned.':'Both tables match the removal plan.';
 const nodes=[[95,55],[455,55],[95,205],[455,205]];
 $('graph').innerHTML=PAIRS.map(([a,b],i)=>{const inM=r.matches.includes(IDS[i]),inG=r.two_view_geometries.includes(IDS[i]),kind=inM!==inG?'mismatch':inM?'keep':'removed';return `<line class="edge ${kind}" x1="${nodes[a-1][0]}" y1="${nodes[a-1][1]}" x2="${nodes[b-1][0]}" y2="${nodes[b-1][1]}"/>`;}).join('')+nodes.map(([x,y],i)=>`<circle class="camera" cx="${x}" cy="${y}" r="29"/><text x="${x}" y="${y+5}" text-anchor="middle">C${i+1}</text>`).join('');
 const plan=`${r.removed.length} of 6 pairs score below ${(threshold/10).toFixed(1)}. Equality stays. This decision uses assigned fixture scores.`;
 const write=mode==='baseline'?'The released helper commits matches and geometry separately. A deletion exception is printed inside the helper.':'The extension puts both table deletions inside one transaction. An exception rolls back both and returns an explicit failure.';
 const verify=!r.consistent?'Compare the final tables: one contains selected pairs that the other removed. This operation must not be treated as a clean handoff.':r.operation==='rolled_back'?'The original pair sets remain in the output copy. Integrity is preserved; intended pruning did not complete.':'The final pair sets agree with the planned deletion. This says nothing about image matching or reconstruction correctness.';
 $('explanation').textContent=[plan,write,verify][stage];$('step').textContent=`${stage+1} / 3`;
 $('table').innerHTML=PAIRS.map(([a,b],i)=>`<tr><th scope="row">${a}–${b}</th><td>${r.removed.includes(IDS[i])?'Remove':'Keep'}</td><td>${r.matches.includes(IDS[i])?'Present':'Absent'}</td><td>${r.two_view_geometries.includes(IDS[i])?'Present':'Absent'}</td></tr>`).join('');
 $('operation').textContent=r.operation==='rolled_back'?'Operation failed explicitly. Both changes rolled back.':r.operation==='error_printed_then_returned'?'Deletion error printed; helper returned without propagating a failure.':'Operation committed. No deletion fault fired.';
 if(matchMedia('(max-width:760px)').matches){$('result-chart').setAttribute('viewBox','0 0 370 275');$('result-chart').innerHTML=`<text x="0" y="20">Failure in matches</text><rect x="0" y="32" width="220" height="22" class="result-bar"/><text x="235" y="49">1,393</text><text x="0" y="89">Failure in geometry</text><rect x="0" y="101" width="220" height="22" class="result-bar"/><text x="235" y="118">1,393</text><text x="0" y="158">One transaction, either fault</text><text x="0" y="185">0 disagreements</text><text x="0" y="211">Failures rolled back</text><text class="chart-note" x="0" y="254">Each condition: 2,187 authored fixtures.</text>`;}else{$('result-chart').setAttribute('viewBox','0 0 850 180');$('result-chart').innerHTML=desktopChart;}
}
for(const key of ['baseline','atomic'])$(key).onclick=()=>{stop();mode=key;stage=0;draw();};
$('cutoff').oninput=()=>{stop();stage=0;draw();};for(const radio of document.querySelectorAll('[name=fault]'))radio.onchange=()=>{stop();stage=0;draw();};
function preset(failure){stop();scores=[2,8,8,8,8,8];$('cutoff').value='5';document.querySelector(`input[name=fault][value="${failure?'two_view_geometries':'none'}"]`).checked=true;mode='baseline';stage=0;scoreControls();draw();}
$('clean').onclick=()=>preset(false);$('failure').onclick=()=>preset(true);
$('next').onclick=()=>{stop();stage=(stage+1)%3;draw();};$('reset').onclick=()=>{stop();stage=0;draw();};
$('play').onclick=()=>{if(timer){stop();return;}stage=0;draw();if(matchMedia('(prefers-reduced-motion: reduce)').matches){$('explanation').textContent+=' Use Next for static stepping.';return;}$('play').textContent='Pause';timer=setInterval(()=>{stage++;draw();$('graph').classList.remove('pulse');void $('graph').getBoundingClientRect();$('graph').classList.add('pulse');if(stage===2)stop();},1100);};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
window.addEventListener('resize',draw);$('theme').onclick=()=>document.body.classList.toggle('dark');
try{$('note').value=localStorage.getItem('pair-ledger-note')||'';}catch{}
$('save').onclick=()=>{try{localStorage.setItem('pair-ledger-note',$('note').value);$('saved').textContent='Saved in this browser.';}catch{$('saved').textContent='Storage unavailable. Download a receipt to keep your note.';}};
$('clear').onclick=()=>{try{localStorage.removeItem('pair-ledger-note');}catch{}$('note').value='';$('saved').textContent='Cleared.';};
$('export').onclick=()=>{const receipt={schema:'pair-ledger/1',kind:'authored fixture replay',...state,note:$('note').value,pairs:PAIRS.map((pair,i)=>({pair,pair_id:IDS[i],score:scores[i]/10})),limits:['Not a SQLite execution in the browser','Not neural predictions','No COLMAP reconstruction','Injected faults do not estimate real failure incidence']};const url=URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='pair-ledger-receipt.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
scoreControls();draw();
