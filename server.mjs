import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {approveLesson,cases,runDecision} from './engine.mjs';
import {configured} from './meko.mjs';

const port=Number(process.env.PORT || 4173);
const origin='http://127.0.0.1:'+port;
const pages=new Map([['/',['index.html','text/html']],['/style.css',['style.css','text/css']],['/app.js',['app.js','text/javascript']]]);
const traces=new Map();
let writeBusy=false;
function send(res,status,data) {
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}
const server=http.createServer(async(req,res)=>{
  try {
    if (![new URL(origin).host,'localhost:'+port].includes(req.headers.host)) return send(res,403,{error:'Open this app on localhost.'});
    if(req.method==='GET' && pages.has(req.url)) {
      const [path,type]=pages.get(req.url);
      const bytes=await readFile(new URL('./public/'+path,import.meta.url));
      res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff'});
      return res.end(bytes);
    }
    if(req.method==='GET' && req.url==='/api/cases') return send(res,200,{cases,configured:configured()});
    if(req.method!=='POST') return send(res,404,{error:'Unknown resource'});
    if(req.headers.origin && ![origin,'http://localhost:'+port].includes(req.headers.origin)) return send(res,403,{error:'Local origin required'});
    if(req.headers['content-type']!=='application/json')return send(res,415,{error:'Use JSON'});
    let body='';
    for await(const chunk of req) {body+=chunk;if(body.length>4000)return send(res,413,{error:'Request too large'});}
    let data;try{data=JSON.parse(body);}catch{return send(res,400,{error:'Invalid JSON'});}
    if(req.url==='/api/approve-lesson') {
      if(!configured() || data.reviewed!==true) return send(res,400,{error:'Connect a datapack and review the lane rule first.'});
      if(writeBusy)return send(res,409,{error:'An approval is in progress'});
      writeBusy=true;
      try{return send(res,200,await approveLesson());}finally{writeBusy=false;}
    }
    if(req.url==='/api/review') {
      const row=traces.get(data.run);
      if(!row || !['Reviewed','Escalated'].includes(data.status))return send(res,400,{error:'Choose a current run and a valid review action'});
      row.approval=data.status;
      return send(res,200,row);
    }
    if(req.url!=='/api/run')return send(res,404,{error:'Unknown action'});
    const preset=cases.find(c=>c.id===data.id);
    if(!preset || !Number.isInteger(data.orders) || data.orders<1 || data.orders>500 || !Number.isInteger(data.capacity) || data.capacity<0 || data.capacity>100 || typeof data.confirmed!=='boolean')return send(res,400,{error:'Check the case, order count and capacity inputs.'});
    const row=await runDecision({...preset,orders:data.orders,capacity:data.capacity,confirmed:data.confirmed},configured());
    traces.set(row.run,row);
    return send(res,200,row);
  }catch(error){send(res,502,{error:error.message.slice(0,240)});}
});
server.listen(port,'127.0.0.1',()=>console.log('Decision Ledger available at '+origin));
