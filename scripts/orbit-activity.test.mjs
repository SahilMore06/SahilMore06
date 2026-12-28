import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, writeFile, rm, readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {analyze,windowFor,generate,makeCards,render,fetchCalendar} from './orbit-activity.mjs';

const period = windowFor(Date.parse('2026-12-28T06:00:00Z'));
function series(countFn=()=>0,range=period){
  return Array.from({length:365},(_,i)=>({date:new Date(Date.parse(range.from)+i*86400000).toISOString().slice(0,10),contributionCount:countFn(i)}));
}
test('365 finished UTC dates, including leap days and partial weeks',()=>{
  assert.equal(period.from,'2025-12-28T00:00:00.000Z');
  assert.equal(period.to,'2026-12-27T23:59:59.000Z');
  for(let i=0;i<7;i++){
    const p=windowFor(Date.parse('2024-03-05T23:59:59Z')+i*86400000);
    const s=analyze(series(()=>1,p).reverse(),p);
    assert.equal(s.days.length,365); assert.equal(s.longest,365);
    assert.equal(s.days.at(-1).week,52);
    assert(s.days.some(d=>d.date==='2024-02-29'));
  }
});
test('zero activity has no invented peak or animated sweep',()=>{
 const s=analyze(series(),period);
 assert.deepEqual([s.total,s.longest,s.active,s.best],[0,0,0,null]);
 assert(!render(s).includes('<animate'));
});
test('tied peak selects the latest day, and streaks reset on gaps',()=>{
 const s=analyze(series(i=>[0,1,2,53,54].includes(i)?1:[91,364].includes(i)?10:0),period);
 assert.deepEqual([s.total,s.longest,s.active,s.best.date],[25,3,7,'2026-12-27']);
});
test('reject incomplete, duplicate, or invalid rows',()=>{
 assert.throws(()=>analyze(series().slice(1),period));
 assert.throws(()=>analyze([...series(),series()[1]],period));
 assert.throws(()=>analyze(series(()=>-3),period));
 assert.throws(()=>analyze(series(()=>2.4),period));
});
test('all eight SVGs render, still versions disable motion and demo labels stay out',()=>{
 const cards=makeCards(analyze(series(i=>i%18),period));
 assert.equal(Object.keys(cards).length,8);
 for(const [name,svg] of Object.entries(cards)){
   assert(svg.includes('width="'+(name.includes('small')?'414':'810')+'"'));
   assert.equal(svg.includes('<animate'), !name.includes('still'));
   assert(!svg.includes('SAMPLE DATA'));
   assert.equal((svg.match(/fill="inherit"/g)||[]).length,365);
 }
});
test('no credentials, HTTP errors or GraphQL errors cannot silently produce data',async()=>{
 await assert.rejects(fetchCalendar('',period),/Set GH_TOKEN/);
 await assert.rejects(fetchCalendar('test',period,async()=>({ok:false,status:403})),/403/);
 await assert.rejects(fetchCalendar('test',period,async()=>({ok:true,json:async()=>({errors:[{}]})})),/complete calendar/);
});
test('simulated GraphQL refresh writes only cards and a failed refresh preserves them',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'orbit-test-'));
 try {
  await writeFile(join(dir,'keep.txt'),'untouched');
  const api=days=>async(url,options)=>{
   assert.equal(url,'https://api.github.com/graphql');
   assert.deepEqual(JSON.parse(options.body).variables,period);
   const weeks=Array.from({length:53},(_,i)=>({contributionDays:days.slice(i*7,(i+1)*7)}));
   return {ok:true,json:async()=>({data:{user:{contributionsCollection:{contributionCalendar:{weeks}}}}})};
  };
  const run=days=>generate({dir,period,token:'fake-local-test',request:api(days)});
  await run(series(i=>i%3));
  const read=()=>readFile(join(dir,'activity-dark.svg'),'utf8');
  const before=await read();
  assert(!before.includes('fake-local-test'));
  await assert.rejects(run(series().slice(1)),/Incomplete/);
  assert.equal(await read(),before);
  assert.equal((await readdir(dir)).length,9);
  assert.equal(await readFile(join(dir,'keep.txt'),'utf8'),'untouched');
 } finally { await rm(dir,{recursive:true,force:true}); }
});
