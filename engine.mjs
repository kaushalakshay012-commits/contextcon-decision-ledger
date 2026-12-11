import {randomUUID} from 'node:crypto';
import {connect} from './meko.mjs';

export const lesson = 'DL-FIX-08 | Northstar port delay | Use the EAST lane for a split shipment only. WEST requires a fresh quality release. Confirm the alternate allocation with the planner.';
export const cases = [
 ['Repeat port closure','Northstar',42,12,60,true],['Terminal strike','Northstar',28,9,50,true],
 ['Unconfirmed sailing','Northstar',21,8,60,false],['Capacity cut','Asteron',31,6,35,true],
 ['No qualified alternate','Meridian',18,5,0,true],['Inbound delay','Bluepeak',37,5,25,true],
 ['Customs inspection','Solstice',24,7,45,false],['Allocation cap','Cedarline',12,2,100,true],
 ['Late ship notice','Eastwind',9,3,0,false],['Carrier capacity','Pinecrest',15,4,20,true]
].map(([name,supplier,orders,delay,capacity,confirmed],i)=>({id:'EX-'+(2418-i),name,supplier,orders,delay,capacity,confirmed}));

async function thread(call,agent,session,title) {
  const result = await call('conversation_create',{agent_id:agent,session_id:session,title,datapack_id:process.env.MEKO_DATAPACK_ID});
  if (!result.id && !result.conversation_id) throw Error('Meko did not supply a conversation identifier');
  return {agent_id:agent,conversation_id:result.id || result.conversation_id,datapack_id:process.env.MEKO_DATAPACK_ID};
}

export async function approveLesson() {
  const call = await connect();
  const ref = await thread(call,'ledger-reviewer',randomUUID(),'Planner-reviewed synthetic exception DL-FIX-08');
  const receipt = await call('memory_add',{...ref,text:lesson});
  const id = receipt.results?.[0]?.id;
  if (!id) throw Error('Missing memory receipt');
  return {memoryId:id,conversationId:ref.conversation_id,writer:ref.agent_id};
}

export async function runDecision(input,live) {
  const steps = [], run = randomUUID();
  const call = live ? await connect() : null;
  const ref = live ? await thread(call,'ledger-risk',run,input.id + ' | ' + input.name) : null;
  function step(agent,evidence) {steps.push({agent,evidence});}
  step('Intake',input.id + ' · ' + input.orders + ' one-unit priority orders · ' + input.delay + ' days of delay');
  let matched = null;
  if (live) {
    const found = await call('context_search',{...ref,query:input.supplier+' port delay split shipment EAST WEST quality release DL-FIX-08',force_source:'memory',limit:5});
    const rows = found.results?.memory;
    if (!Array.isArray(rows) && rows !== null) throw Error('Meko returned an unfamiliar memory search result');
    if (input.supplier==='Northstar') {
      const hit=(rows || []).find(row=>Object.values(row).includes(lesson));
      if (hit) matched={id:hit.id || hit.memory_id,text:lesson};
    }
  }
  step('Supplier risk',matched ? 'Retrieved planner-approved lane restriction from memory '+matched.id : (live?'No applicable reviewed lane rule was retrieved.':'Practice run uses the selected case only.'));
  const protectedOrders=Math.floor(input.orders*input.capacity/100);
  step('Impact',input.orders+' × '+input.capacity+'% = '+protectedOrders+' whole orders potentially covered. '+(input.orders-protectedOrders)+' remain exposed.');
  let action;
  if (!input.confirmed) action='Escalate for a confirmed ship date';
  else if (!protectedOrders) action='Escalate for a qualified alternate';
  else if (input.supplier==='Northstar' && !matched) action='Request lane qualification before allocation';
  else if (matched) action='Propose splitting '+protectedOrders+' orders via EAST';
  else action='Reserve alternate capacity for '+protectedOrders+' orders';
  step('Policy and audit',action+'. Planner approval required.');
  if (live) {
    await call('conversation_add_message',{...ref,input:JSON.stringify(input),output:action,plan:steps.map(s=>s.agent+' — '+s.evidence),seed:run});
    const readback=await call('conversation_get',{...ref,include_messages:true});
    if (!readback.messages?.some(msg=>msg.output===action)) throw Error('Stored decision did not match readback');
  }
  return {run,case:input,mode:live?'Meko MCP':'Local practice',time:new Date().toISOString(),steps,action,protectedOrders,remaining:input.orders-protectedOrders,approval:'Awaiting planner',memory:matched,conversationId:ref?.conversation_id || null,readBack:live};
}
