{
const D=window.JISU, A=window.ALIAS, KEY='jisu-rows-v1';
const rowsEl=document.getElementById('rows'), tpl=document.getElementById('rowTpl');
const fmt=n=>(Math.round(n*1000)/1000).toLocaleString('ko-KR',{maximumFractionDigits:3});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opts='<option value="">품명 고르기</option>'+D.map(g=>`<optgroup label="${g.t} ${g.p}">${g.items.map(([n,q])=>`<option value="${g.c}|${esc(n)}">${esc(n)} · ${q.toLocaleString('ko-KR')}${g.u}</option>`).join('')}</optgroup>`).join('')+'<option value="custom">직접 입력 (지정수량 알고 있을 때)</option>';
function find(v){if(!v||v==='custom')return null;const [c,n]=v.split('|');const g=D.find(x=>x.c==c);const it=g&&g.items.find(i=>i[0]===n);return it?{g,n,q:it[1],u:g.u}:null}
function addRow(st={}){
  const r=tpl.content.firstElementChild.cloneNode(true);
  const sel=r.querySelector('.sel'),qty=r.querySelector('.qty'),unit=r.querySelector('.unit'),cq=r.querySelector('.cq');
  sel.innerHTML=opts;sel.value=st.v||'';qty.value=st.q||'';cq.value=st.cq||'';
  const sync=()=>{const f=find(sel.value);const liquid=f?f.u==='L':true;unit.innerHTML=liquid&&sel.value!=='custom'?'<option value="1">L</option><option value="200">드럼(200L)</option><option value="18">말통(18L)</option>':(sel.value==='custom'?'<option value="1">L 또는 kg</option>':'<option value="1">kg</option>');if(st.m&&[...unit.options].some(o=>o.value==st.m))unit.value=st.m;r.querySelector('.cqw').hidden=sel.value!=='custom'};
  sel.addEventListener('change',()=>{st.m=null;sync();calc()});[qty,unit,cq].forEach(e=>e.addEventListener('input',calc));
  r.querySelector('.x').addEventListener('click',()=>{r.remove();if(!rowsEl.children.length)addRow();calc()});
  rowsEl.appendChild(r);sync();return r;
}
function calc(){
  let sum=0,last=null;const saved=[];
  for(const r of rowsEl.children){
    const v=r.querySelector('.sel').value,q=parseFloat(r.querySelector('.qty').value)||0,m=parseFloat(r.querySelector('.unit').value)||1,cqv=parseFloat(r.querySelector('.cq').value)||0;
    const f=find(v);const jq=f?f.q:(v==='custom'?cqv:0);const amt=q*m;const meta=r.querySelector('.meta');
    saved.push({v,q:r.querySelector('.qty').value,m:r.querySelector('.unit').value,cq:r.querySelector('.cq').value});
    if(jq>0&&amt>0){const b=amt/jq;sum+=b;last={jq,u:f?f.u:''};meta.innerHTML=`${fmt(amt)}${f?f.u:''} ÷ 지정수량 ${fmt(jq)}${f?f.u:''} = <b>${fmt(b)}배</b>`}
    else meta.textContent=jq>0?`지정수량 ${fmt(jq)}${f?f.u:''}`:'';
  }
  try{localStorage.setItem(KEY,JSON.stringify(saved))}catch(e){}
  document.getElementById('sum').textContent=fmt(sum)+'배';
  document.getElementById('bar').style.width=Math.min(sum,1)*100+'%';
  const v=document.getElementById('verdict');
  if(sum>=1){v.className='verdict over';v.innerHTML='지정수량 이상이에요<p>허가받은 제조소등이 아닌 곳에서는 저장·취급할 수 없어요(법 제5조 제1항). 90일 이내로 임시 저장하려면 관할 소방서장 승인이 필요해요(제5조 제2항).</p>'}
  else if(sum>0){v.className='verdict under';const left=last?` 마지막 줄 품명 기준으로 약 ${fmt((1-sum)*last.jq)}${last.u}를 더 두면 1배가 돼요.`:'';v.innerHTML=`지정수량 미만이에요<p>시·도 조례의 기준을 따라요(법 제4조).${left}</p>`}
  else{v.className='verdict';v.innerHTML='<span class="small">품명과 수량을 넣으면 바로 계산돼요.</span>'}
  window.__lastSum=sum;
}
document.getElementById('add').addEventListener('click',()=>{addRow().querySelector('.sel').focus();calc()});
document.getElementById('reset').addEventListener('click',()=>{rowsEl.innerHTML='';addRow();calc()});
document.getElementById('copy').addEventListener('click',async()=>{
  const lines=[...rowsEl.children].map(r=>{const s=r.querySelector('.sel');const t=s.selectedOptions[0]?s.selectedOptions[0].textContent:'';return t&&r.querySelector('.meta').textContent?`- ${t}: ${r.querySelector('.meta').textContent}`:''}).filter(Boolean);
  const txt=`[지정수량 배수 계산]\n${lines.join('\n')}\n합계 ${document.getElementById('sum').textContent}`;
  const t=document.getElementById('toast');try{await navigator.clipboard.writeText(txt);t.textContent='결과를 복사했어요.'}catch(e){t.textContent='복사가 막혀 있어요. 화면을 캡처해 주세요.'}
});
const search=document.getElementById('find');
document.getElementById('aliasList').innerHTML=A.map(a=>`<option value="${esc(a[0])}">`).join('');
search.addEventListener('change',()=>{
  const a=A.find(x=>x[0]===search.value.trim());if(!a)return;
  let target=[...rowsEl.children].find(r=>!r.querySelector('.sel').value)||addRow();
  target.querySelector('.sel').value=`${a[1]}|${a[2]}`;target.querySelector('.sel').dispatchEvent(new Event('change'));target.querySelector('.qty').focus();search.value='';
});
document.querySelectorAll('[data-ex]').forEach(b=>b.addEventListener('click',()=>{
  rowsEl.innerHTML='';JSON.parse(b.dataset.ex).forEach(x=>addRow(x));calc();
}));
let st=[];try{st=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
(st.length?st:[{}]).forEach(x=>addRow(x));calc();
if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').catch(()=>{})}
}
