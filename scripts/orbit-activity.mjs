// Node 22+. No packages, private repo names or event details required.
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DAY = 86400000;
const dateOf = ms => new Date(ms).toISOString().slice(0,10);
const fmt = (date, year=true) => new Date(date).toLocaleDateString('en-GB',
  {timeZone:'UTC',day:'numeric',month:'short',...(year ? {year:'numeric'} : {})});
const n = v => v.toLocaleString('en-US');
export function windowFor(now = Date.now()) {
  const cutoff = Date.parse(dateOf(now));
  return {from: new Date(cutoff - 365 * DAY).toISOString(),
          to: new Date(cutoff - 1000).toISOString()};
}

export async function fetchCalendar(token, period, request=fetch) {
  if (!token) throw Error('Set GH_TOKEN or GITHUB_TOKEN in the environment. No files were changed.');
  const query = `query Orbit($from: DateTime!, $to: DateTime!) {
    user(login: "SahilMore06") {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar { weeks { contributionDays { date contributionCount } } }
      }
    }
  }`;
  const r = await request('https://api.github.com/graphql', {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(30000),
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','User-Agent':'SahilMore06-orbit'},
    body:JSON.stringify({query,variables:period})
  });
  if (!r.ok) throw Error('GitHub GraphQL returned HTTP '+r.status+'. Keeping the last good cards.');
  const body=await r.json();
  const weeks=body.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (body.errors?.length || !Array.isArray(weeks)) throw Error('GitHub did not return a complete calendar. Check token access.');
  return weeks.flatMap(w=>w.contributionDays);
}

// Count full UTC dates only. The most recent day wins a tie.
export function analyze(rows, period) {
  const start=Date.parse(period.from), end=Date.parse(period.to);
  const counts=new Map();
  for (const row of rows) {
    const date=row?.date, count=row?.contributionCount, ms=Date.parse(date);
    if (!Number.isFinite(ms) || dateOf(ms)!==date) throw Error('Invalid calendar date');
    if (ms<start || ms>end) continue;
    if (counts.has(date) || !Number.isSafeInteger(count) || count<0) throw Error('Duplicate or invalid contribution count');
    counts.set(date,count);
  }
  let total=0, active=0, run=0, longest=0, best=null;
  const days=[];
  const offset=new Date(start).getUTCDay();
  for (let ms=start,i=0;ms<=end;ms+=DAY,i++) {
    const date=dateOf(ms), count=counts.get(date);
    if (count===undefined) throw Error('Incomplete calendar at '+date+'. Keeping the previous cards.');
    const day={date,count,week:Math.floor((offset+i)/7),row:(offset+i)%7};
    days.push(day);
    total+=count;
    if(count>0) { active++; run++; if(count>=(best?.count??0))best=day; }
    else run=0;
    longest=Math.max(longest,run);
  }
  if (days.length!==365) throw Error('A complete 365-day period is required.');
  return {total,active,longest,best,days};
}

const f = x=>Number(x.toFixed(2));
const t = (x,y,txt,size,color,w=400,opts='') =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${w}" ${opts}>${txt}</text>`;
const box=(x,y,w,h,bg,r=0,attrs='')=>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${bg}" ${attrs}/>`;
const path=(d,c,w=1,attrs='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${attrs}/>`;
const pulse=(x,y,c)=>path(`M${x} ${y}h5l3-7 5 14 3-7h5`,c,1.7);

function header(w,h,description,theme) {
  const light = theme.light;
  const clipId = 'lgClip';
  const gBg = light
    ? `<linearGradient id="lgBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#EEF1F6" stop-opacity="0.82"/><stop offset="50%" stop-color="#E3E7EE" stop-opacity="0.72"/><stop offset="100%" stop-color="#D8DEE7" stop-opacity="0.78"/></linearGradient>`
    : `<linearGradient id="lgBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3A404B" stop-opacity="0.54"/><stop offset="48%" stop-color="#22262E" stop-opacity="0.60"/><stop offset="100%" stop-color="#171A20" stop-opacity="0.70"/></linearGradient>`;
  const gStroke = light
    ? `<linearGradient id="lgRim" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95"/><stop offset="35%" stop-color="#B0B9C6" stop-opacity="0.55"/><stop offset="100%" stop-color="#8F99A8" stop-opacity="0.45"/></linearGradient>`
    : `<linearGradient id="lgRim" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.32"/><stop offset="32%" stop-color="#B8C0CC" stop-opacity="0.16"/><stop offset="76%" stop-color="#8B94A3" stop-opacity="0.11"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.22"/></linearGradient>`;
  const gSheen = `<linearGradient id="lgSheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="22%" stop-color="#FFFFFF" stop-opacity="${light ? '0.85' : '0.26'}"/><stop offset="78%" stop-color="#FFFFFF" stop-opacity="${light ? '0.55' : '0.14'}"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>`;
  const orbs = light
    ? `<ellipse cx="${f(w*0.18)}" cy="${f(h*0.08)}" rx="${f(w*0.26)}" ry="${f(h*0.52)}" fill="#FFFFFF" fill-opacity="0.72"/><ellipse cx="${f(w*0.84)}" cy="${f(h*0.92)}" rx="${f(w*0.24)}" ry="${f(h*0.46)}" fill="#B7C0CE" fill-opacity="0.24"/>`
    : `<ellipse cx="${f(w*0.18)}" cy="${f(h*0.08)}" rx="${f(w*0.26)}" ry="${f(h*0.52)}" fill="#FFFFFF" fill-opacity="0.12"/><ellipse cx="${f(w*0.84)}" cy="${f(h*0.92)}" rx="${f(w*0.24)}" ry="${f(h*0.46)}" fill="#C4CDD9" fill-opacity="0.09"/><ellipse cx="${f(w*0.54)}" cy="${f(h*0.22)}" rx="${f(w*0.28)}" ry="${f(h*0.26)}" fill="#9BA4B3" fill-opacity="0.05"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Arial,Helvetica,sans-serif" role="img" aria-labelledby="title">
<title id="title">${description}</title>
<defs>${gBg}${gStroke}${gSheen}<filter id="lgBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter><clipPath id="${clipId}"><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="11"/></clipPath></defs>
<style>@media(prefers-reduced-motion:reduce){.comet{display:none}}</style>
<rect x="1" y="1" width="${w-2}" height="${h-2}" rx="11" fill="url(#lgBg)"/>
<g clip-path="url(#${clipId})" filter="url(#lgBlur)">${orbs}</g>
<line x1="16" y1="2" x2="${w-16}" y2="2" stroke="url(#lgSheen)" stroke-width="1"/>
<rect x="1" y="1" width="${w-2}" height="${h-2}" rx="11" fill="none" stroke="url(#lgRim)" stroke-width="1.1"/>`;
}
function colors(light) {
  return light?{light:true,bg:'#E6EAF0',ink:'#15181E',sub:'#4E5766',border:'rgba(140,150,166,0.38)',grid:['rgba(148,158,174,0.22)','rgba(116,126,142,0.42)','rgba(84,94,110,0.62)','rgba(50,58,70,0.82)','#15181E']}:
  {light:false,bg:'#1D2128',ink:'#F6F8FA',sub:'#C0C7D2',border:'rgba(255,255,255,0.14)',grid:['rgba(255,255,255,0.08)','rgba(255,255,255,0.22)','rgba(255,255,255,0.44)','rgba(255,255,255,0.70)','#F5F7FA']};
}

export function waiting(light=false){
 const c=colors(light);
 return header(620,60,'Open SahilMore06’s contribution calendar on GitHub',c)
  +pulse(21,30,c.ink)+t(57,36,'View GitHub contributions',19,c.ink,600)
  +path('M580 38l15-15m-14 0h14v14',c.ink,2)+'</svg>';
}

// The sweep is decorative. It crosses the exact busiest-day tile.
// A time value renders a still for a filmstrip. SVGs use native animation.
function comet(g,peak,c,time) {
  const {x,y,step}=g, travel=52*step, s=step/10.6;
  const px=peak.week/52, py=peak.row;
  const start=-.09, span=1.32, hit=(px-start)/span;
  function point(a) {
    const d=a-px, pull=Math.exp(-Math.pow(d/.098,2));
    const mid=3+1.94*Math.sin(13.9*a-.46)+.79*Math.sin(24*a+.46);
    return [f(x+travel*a),f(y+step*(mid*(1-pull)+py*pull))];
  }
  const frames=81;
  const at=fn=>Array.from({length:frames},(_,i)=>fn(i/(frames-1))).join(';');
  const anim=(attr,fn)=>time==null?`<animate attributeName="${attr}" values="${at(fn)}" dur="8s" repeatCount="indefinite"/>`:'';
  const coord=a=>point(start+span*a);
  const translate=a=>coord(a).join(' ');
  const tail=(a,offset=0)=>Array.from({length:17},(_,i)=>point(start+span*a-(16-i+offset)*.006).join(',')).join(' ');
  const phase=a=>Math.min(1,Math.max(0,(a-hit)/.18));
  const bright=a=>f((1-phase(a))*.96);
  const radius=a=>f((6+18*phase(a))*s);
  const fire=time??0;
  const [hx,hy]=point(px);
  const glow=`<defs><clipPath id="track"><rect x="${x-step*.62}" y="${y-step*1.25}" width="${53.24*step}" height="${8.5*step}"/></clipPath>
<radialGradient id="shine"><stop stop-color="${c.ink}" stop-opacity=".95"/><stop offset=".27" stop-color="${c.ink}" stop-opacity=".42"/><stop offset="1" stop-color="${c.ink}" stop-opacity="0"/></radialGradient></defs>`;
  let out=glow+'<g class="comet" clip-path="url(#track)">';
  for(const [r,w,op] of [[0,4.5,.5],[10,1.5,.20],[4,1.8,.48],[0,2.05,.95]]){
   out+=`<polyline points="${tail(fire,r)}" stroke="${w>4?c.bg:c.ink}" stroke-width="${f(w*s)}" stroke-opacity="${op}" fill="none" stroke-linecap="round" stroke-linejoin="round">${anim('points',a=>tail(a,r))}</polyline>`;
  }
  out+=`<g transform="translate(${translate(fire)})">`;
  if(time==null)out+=`<animateTransform attributeName="transform" type="translate" values="${at(translate)}" dur="8s" repeatCount="indefinite"/>`;
  out+=`<g transform="scale(${s})"><circle r="19" fill="url(#shine)"/><path d="M-11 0 Q-1.4 -1.4 0 -11Q1.4 -1.4 11 0Q1.4 1.4 0 11Q-1.4 1.4 -11 0" fill="${c.ink}"/><circle r="3.6" fill="${c.ink}"/></g></g>`;
  const ring=a=>a<hit?0:bright(a);
  return out+`<circle cx="${hx}" cy="${hy}" r="${radius(fire)}" stroke="${c.ink}" opacity="${ring(fire)}" stroke-width="${1.6*s}" fill="none">${anim('opacity',ring)}${anim('r',radius)}</circle></g>`;
}

export function render(stats,{light=false,small=false,sample=false,still=false,time=null}={}){
  const c=colors(light), {total,active,longest,best,days}=stats;
  const w=small?414:810,h=small?222:174;
  const range=fmt(days[0].date)+' – '+fmt(days.at(-1).date);
  const label=(sample?'Sample data. ':'')+range+'. '+n(total)+' contributions, '+active+' active days, longest streak '+longest+' days.'+
        (best?' Busiest day '+fmt(best.date)+', '+n(best.count)+' contributions.':'');
  let svg=header(w,h,label,c);
  const mono='font-family="Courier New,monospace"';
  const nums='letter-spacing="-.8"';
  const tail='text-anchor="end"';
  if(!small){
    svg+=pulse(21,25,c.ink)+t(50,30,'Contributions',16,c.ink,600)
        +t(20,77,n(total),40,c.ink,700,nums)+t(21,98,range,12.2,c.sub)
        +t(21,132,active,21,c.ink,700)+t(111,132,longest+'d',21,c.ink,700)
        +t(21,151,'Active days',12.5,c.sub)+t(111,151,'Best streak',12.5,c.sub)
        +path('M202 21V153',c.border);
  } else {
    svg+=pulse(17,23,c.ink)+t(45,28,'Contributions',16,c.ink,600)+t(397,28,range,12.5,c.sub,400,tail)
        +t(17,65,n(total),28,c.ink,700,nums)+t(17,83,'Total',13,c.sub)
        +t(158,65,active,24,c.ink,700)+t(158,83,'Active days',13,c.sub)
        +t(293,65,longest+'d',24,c.ink,700)+t(293,83,'Best streak',13,c.sub);
  }
  const step=small?7.18:10.6, side=small?5.68:8.55;
  const g={x:small?20.3:226.5, y:small?125:49, step};
  const counts=days.filter(d=>d.count>0).map(d=>d.count).sort((a,b)=>a-b);
  const cuts=[.25,.5,.75].map(q=>counts[Math.floor(q*(counts.length-1))]);
  const groups=c.grid.map(()=>[]);
  let prev=-6;
  for (const d of days){
    const level=d.count===0?0:1+cuts.filter(z=>d.count>z).length;
    const x=g.x+step*d.week,y=g.y+step*d.row;
    if(d.date.endsWith('-01')&&d.week-prev>=4&&d.week<=50){
      svg+=t(f(x-side/2),small?108:30,new Date(d.date).toLocaleDateString('en-US',{month:'short',timeZone:'UTC'}),small?11:12.4,c.sub);
      prev=d.week;
    }
    groups[level].push(box(x-side/2,y-side/2,side,side,'inherit',small?1.25:1.8));
  }
  svg+=groups.map((cells,i)=>'<g fill="'+c.grid[i]+'">'+cells.join('')+'</g>').join('');
  const baseline=small?199:147;
  const left=small?17:223;
  if(best){
    const xx=f(g.x+step*best.week), yy=f(g.y+step*best.row);
    svg+=`<circle cx="${xx}" cy="${yy}" r="${step*.62}" fill="${c.bg}" stroke="${c.ink}" stroke-width="1.3"/><circle cx="${xx}" cy="${yy}" r="${step*.31}" fill="${c.ink}"/>`;
    if(!still)svg+=comet(g,best,c,time);
    svg+=`<circle cx="${left+6}" cy="${baseline-4.5}" r="5.2" fill="none" stroke="${c.ink}"/><circle cx="${left+6}" cy="${baseline-4.5}" r="2.1" fill="${c.ink}"/>`;
    svg+=t(left+22,baseline,'Best day',small?13.6:14.5,c.ink,600);
    const bestLabel=fmt(best.date)+'  ·  '+n(best.count)+(small?'':best.count===1?' contribution':' contributions');
    svg+=t(left+(small?86:94),baseline,bestLabel,small?13.6:14,c.sub);
  }else svg+=t(left,baseline,'No contributions in this period',13.5,c.sub);
  if(sample){
    svg+=box(w-123,baseline-16,106,23,light?'#e5e5e5':'#242424',5)+t(w-70,baseline,'SAMPLE DATA',12,c.ink,700,mono+' text-anchor="middle" letter-spacing=".7"');
  } else if (!small) {
    svg+=t(653,baseline,'Less',12,c.sub);
    c.grid.forEach((color,i)=>{svg+=box(688+i*12,baseline-9.6,9.5,9.5,color,1.6)});
    svg+=t(755,baseline,'More',12,c.sub);
  } else svg+=t(397,baseline,'365 days',12,c.sub,400,tail);
  return svg+'</svg>\n';
}

export function makeCards(stats){
  const cards={};
  for(const light of [false,true])for(const small of [false,true])for(const still of [false,true]){
    const name='activity-'+(light?'light':'dark')+(small?'-small':'')+(still?'-still':'')+'.svg';
    cards[name]=stats ? render(stats,{light,small,still}) : waiting(light);
  }
  return cards;
}
export async function generate({dir,token,period=windowFor(),request=fetch}){
  const stats=analyze(await fetchCalendar(token,period,request),period);
  const cards=makeCards(stats);
  await mkdir(dir,{recursive:true});
  for (const [name,body] of Object.entries(cards)) await writeFile(join(dir,name+'.tmp'),body);
  for (const name of Object.keys(cards)) await rename(join(dir,name+'.tmp'),join(dir,name));
  console.log('Updated eight contribution cards through '+stats.days.at(-1).date);
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const dir=fileURLToPath(new URL('../profile/orbit/',import.meta.url));
  generate({dir,token:process.env.GH_TOKEN || process.env.GITHUB_TOKEN}).catch(e=>{
    console.error(e.message); process.exitCode=1;
  });
}
