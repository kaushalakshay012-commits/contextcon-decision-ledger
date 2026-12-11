const $=id=>document.getElementById(id);
let catalog=[], result=null;
async function request(path,body){
  const response=await fetch('/api/'+path,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{});
  const value=await response.json();
  if(!response.ok) throw Error(value.error || 'Request failed');
  return value;
}
function resetCase(){
  const row=catalog.find(c=>c.id===$('cases').value);
  $('orders').value=row.orders; $('capacity').value=row.capacity; $('confirmed').checked=row.confirmed;
  $('supplier').textContent=row.supplier+' · '+row.delay+' day delay estimate';
}
function output(row){
  result=row;
  $('reference').textContent=row.case.id+' / '+row.case.supplier;
  $('action').textContent=row.action; $('covered').textContent=row.protectedOrders+' orders';
  $('remaining').textContent=row.remaining+' orders'; $('approval').textContent=row.approval;
  $('explanation').textContent=row.memory ? row.memory.text : 'Planners must confirm any allocation before placing an order.';
  const nodes=row.steps.map(s=>{const li=document.createElement('li'),b=document.createElement('b');b.textContent=s.agent;li.append(b,s.evidence);return li});
  $('trace').replaceChildren(...nodes);
  $('evidence').textContent=row.readBack?'Meko conversation read back · '+row.conversationId:'Local calculation · '+row.run;
  for(const b of ['review','escalate','download']) $(b).disabled=false;
}
$('cases').onchange=resetCase;
$('form').onsubmit=async event=>{
  event.preventDefault();$('run').disabled=true;$('message').textContent='Processing case…';
  try{output(await request('run',{id:$('cases').value,orders:+$('orders').value,capacity:+$('capacity').value,confirmed:$('confirmed').checked}));$('message').textContent='';}
  catch(error){$('message').textContent=error.message;}finally{$('run').disabled=false}
};
for(const [id,status] of [['review','Reviewed'],['escalate','Escalated']]) $(id).onclick=async()=>{try{output(await request('review',{run:result.run,status}));}catch(e){$('message').textContent=e.message}};
$('save').onclick=async()=>{const button=$('save');button.disabled=true;try{const receipt=await request('approve-lesson',{reviewed:true});$('saveStatus').textContent='Saved in Meko · '+receipt.memoryId;}catch(e){$('saveStatus').textContent=e.message;button.disabled=false}};
$('download').onclick=()=>{const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));a.href=url;a.download=result.case.id+'-audit.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
try{const info=await request('cases');catalog=info.cases;for(const row of catalog){const option=document.createElement('option');option.value=row.id;option.textContent=row.id+' · '+row.name;$('cases').append(option)}resetCase();$('mode').textContent=info.configured?'Meko configured':'Local practice · Meko offline';$('save').disabled=!info.configured;}catch(e){$('message').textContent=e.message}
