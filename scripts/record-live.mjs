// Capture the running Ledger UI in a separate, fresh synthetic Meko datapack.
// Requires Chrome, ffmpeg, and playwright-core; see README.
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {once} from 'node:events';
import {setTimeout as wait} from 'node:timers/promises';
import {configured} from '../meko.mjs';
if(!configured())throw Error('A dedicated Meko datapack is required for the live recording.');
await mkdir('evidence',{recursive:true});
const port=4514;
const app=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port)}});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome',headless:true});
let capture,stream,done;
try{
  const page=await browser.newPage({viewport:{width:1280,height:850}});
  await page.goto('http://127.0.0.1:'+port);
  await page.waitForFunction(()=>document.querySelector('#mode').textContent==='Meko configured');
  stream=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','5','-vcodec','mjpeg','-i','pipe:0','-vf','format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','23','-movflags','+faststart','evidence/live-demo.mp4'],{stdio:['pipe','ignore','inherit']});
  done=once(stream,'close');let recording=true;
  capture={stop:()=>{recording=false},frames:(async()=>{
    const start=Date.now();
    for(let f=0;recording && f<1300;f++){
      const frame=await page.screenshot({type:'jpeg',quality:83});
      if(!stream.stdin.write(frame))await once(stream.stdin,'drain');
      await wait(Math.max(0,start+200*(f+1)-Date.now()));
    }
  })()};
  await wait(2500);
  await page.click('#run');
  await page.waitForFunction(()=>document.querySelector('#action').textContent==='Request lane qualification before allocation',null,{timeout:50000});
  await wait(3500);
  await page.click('#save');
  await page.waitForFunction(()=>document.querySelector('#saveStatus').textContent.startsWith('Saved in Meko'),null,{timeout:50000});
  await wait(3500);
  await page.click('#run');
  await page.waitForFunction(()=>document.querySelector('#action').textContent.includes('via EAST'),null,{timeout:50000});
  await wait(6500);
  await page.click('#review');await page.waitForFunction(()=>document.querySelector('#approval').textContent==='Reviewed');
  const download=page.waitForEvent('download');await page.click('#download');
  await(await download).saveAs('evidence/live-audit.json');
  await wait(4500);
}finally{
  if(capture){capture.stop();await capture.frames;stream.stdin.end();if((await done)[0]!==0)throw Error('Video encoding failed');}
  await browser.close();app.kill();
}
