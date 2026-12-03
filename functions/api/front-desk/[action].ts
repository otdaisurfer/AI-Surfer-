const json=(body:unknown,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers}});
export async function onRequest({request:r,env,params}:any){
try{
const db=env.OTDAISURFER,url=new URL(r.url),action=params.action;
if(!db)return json({error:'Booking database unavailable'},503);
let owner=r.headers.get('Cookie')?.match(/(?:^|; )fd_owner=([a-f0-9-]{36})(?:;|$)/)?.[1];
const fresh=!owner;owner ||= crypto.randomUUID();
const headers=fresh?{'Set-Cookie':`fd_owner=${owner}; Path=/api/front-desk; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000`}:{};
const available=async()=> (await db.prepare('SELECT s.date,s.time FROM front_desk_slots s LEFT JOIN front_desk_bookings b ON s.date=b.date AND s.time=b.time WHERE b.id IS NULL AND s.date > ? ORDER BY s.date,s.time').bind(new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date())).all()).results;
if(r.method==='GET'&&action==='calendar'){const slots=await available();const bookings=(await db.prepare('SELECT id,name,service,date,time FROM front_desk_bookings WHERE owner=? ORDER BY date,time').bind(owner).all()).results;return json({slots,dates:[...new Set(slots.map((s:any)=>s.date))],bookings,live:!!env.OPENAI_API_KEY},200,headers)}
if(r.method!=='POST')return json({error:'Method not allowed'},405);
if(r.headers.get('Origin')!==url.origin||fresh)return json({error:'Reload the calendar and try again'},403,headers);
const raw=await r.text();if(raw.length>65536)return json({error:'Request too large'},413);const body=JSON.parse(raw);
if(action==='tool'){
if(body.action==='availability')return json({slots:await available(),timezone:'America/New_York'});
if(body.action!=='prepare'||body.service!=='AI Surfer consultation'||typeof body.name!=='string'||!body.name.trim()||body.name.length>100||!(await available()).some((s:any)=>s.date===body.date&&s.time===body.time))return json({error:'Choose an available consultation time and enter your name'},400);
const draft={id:crypto.randomUUID(),name:body.name.trim(),service:body.service,date:body.date,time:body.time};await db.prepare('INSERT INTO front_desk_drafts VALUES (?,?,?,?,?,?,?)').bind(draft.id,owner,draft.name,draft.service,draft.date,draft.time,Date.now()+600000).run();return json({draft,status:'Awaiting explicit confirmation in the review card'});
}
if(action==='confirm'){
const d=await db.prepare('SELECT * FROM front_desk_drafts WHERE id=? AND owner=? AND expires>?').bind(body.id,owner,Date.now()).first();if(!d)return json({error:'Review the appointment again; this confirmation expired'},400);
await db.prepare('INSERT OR IGNORE INTO front_desk_bookings SELECT id,owner,name,service,date,time,? FROM front_desk_drafts WHERE id=? AND EXISTS (SELECT 1 FROM front_desk_slots s WHERE s.date=front_desk_drafts.date AND s.time=front_desk_drafts.time)').bind(Date.now(),d.id).run();const b=await db.prepare('SELECT id,name,service,date,time FROM front_desk_bookings WHERE id=? AND owner=?').bind(d.id,owner).first();return b?json({booking:b}):json({error:'This time is no longer available'},409);
}
if(action==='session'){
if(!env.OPENAI_API_KEY)return json({error:'Voice is not configured yet'},503);
if(typeof body.sdp!=='string'||!body.sdp.startsWith('v=0'))return json({error:'Invalid voice connection'},400);
const day=new Date().toISOString().slice(0,10);const limit=await db.prepare('INSERT INTO front_desk_limits VALUES (?,?,1) ON CONFLICT(owner,day) DO UPDATE SET count=count+1 WHERE count<5 RETURNING count').bind(owner,day).first();if(!limit)return json({error:'Daily voice limit reached; please use the booking form'},429);
const instructions='You are Front Desk for AI Surfer. Help book an AI Surfer consultation. All times Eastern. Delegate availability and booking details to the backend. Users can interrupt and change preferences. Never invent times. Only an explicit click on Confirm booking saves an appointment. When done ask the user to press End conversation.';
const upstream=await fetch('https://api.openai.com/v1/live/sessions',{method:'POST',headers:{Authorization:`Bearer ${env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({session:{model:'gpt-live-1.1',instructions,delegation:{type:'responses',responses:{model:'gpt-6-luna',instructions,parallel_tool_calls:false,tools:[{type:'function',name:'calendar',description:'List availability or prepare a review card; never saves directly.',parameters:{type:'object',properties:{action:{type:'string',enum:['availability','prepare']},name:{type:'string'},service:{type:'string',enum:['AI Surfer consultation']},date:{type:'string'},time:{type:'string'}},required:['action'],additionalProperties:false}}]}}},transport:{type:'webrtc',sdp:body.sdp}}),signal:AbortSignal.timeout(30000)});return upstream.ok?json(await upstream.json(),201):json({error:'Voice service unavailable. Please use the booking form.'},502);
}
return json({error:'Not found'},404);
}catch{return json({error:'Unable to complete request. Please retry.'},500)}
}
