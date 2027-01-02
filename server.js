const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const {DISCORD_CLIENT_ID:ID,DISCORD_CLIENT_SECRET:SECRET,PORT=3000}=process.env;
const FILES={'/':['index.html','text/html'],'/index.html':['index.html','text/html'],'/sdk.js':['sdk.js','text/javascript']};
const server=http.createServer((req,res)=>{
 const url=req.url.split('?')[0].replace(/^\/\.proxy/,'');
 if(url=='/api/token'&&req.method=='POST'){let body='';req.on('data',d=>{body+=d;if(body.length>2000)req.destroy()});
  return req.on('end',async()=>{try{
   const t=await fetch('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({client_id:ID,client_secret:SECRET,grant_type:'authorization_code',code:JSON.parse(body).code})});
   const j=await t.json();if(!t.ok)throw new Error(j.error);
   res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({access_token:j.access_token}));
  }catch(e){console.error('Token exchange failed:',e.message);res.writeHead(400);res.end('{}')}})}
 const f=FILES[url];if(!f){res.writeHead(404);return res.end('Not found')}
 fs.readFile(path.join(__dirname,f[0]),(e,data)=>{if(e){res.writeHead(404);return res.end('Missing '+f[0])}
  res.writeHead(200,{'Content-Type':f[1]+'; charset=utf-8','Cache-Control':'no-cache'});res.end(data)});
});
const cleanName=s=>Array.from(String(s||'').replace(/[<>&"'`\\\u0000-\u001f]/g,'')).slice(0,16).join('').trim();
function loadPeer(){return window.Peer?Promise.resolve():new Promise((ok,no)=>{const e=document.createElement('script');e.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';e.onload=ok;e.onerror=()=>{e.remove();no()};document.head.appendChild(e)})}
const okCfg=m=>[50,70,100].includes(m.F)&&[0,1,2,3,4,5].includes(m.bots)&&['easy','medium','hard'].includes(m.level);
function hub(sock){
 const r={members:[],started:false,g:0};
 const put=(c,m)=>c.put(JSON.stringify(m));
 const names=()=>r.members.slice(0,6).map(c=>c.name||'');
 const lobbyAll=()=>r.members.forEach((c,i)=>put(c,{t:'lobby',names:names(),you:i,count:Math.min(6,r.members.length),started:r.started,cfg:r.cfg}));
 function recv(c,d){let m;try{m=JSON.parse(d)}catch(e){return}
  if(!m||!r.members.includes(c))return;
  if(m.t==='name'){c.name=cleanName(m.name);return lobbyAll()}
  const host=r.members[0]===c;
  if(m.t==='start'){const players=r.members.slice(0,6);
   if(!host||r.started||!players.length||!okCfg(m))return;
   const n=Math.min(6,Math.max(2,players.length+m.bots));
   r.started=true;r.g++;r.members.forEach(x=>x.seat=null);
   players.forEach((x,i)=>{x.seat=i;put(x,{t:'start',names:names(),seat:i,n,humans:players.length,level:m.level,F:m.F,seed:m.seed|0,g:r.g})});lobbyAll()}
  else if(m.t==='cfg'){if(!host||!okCfg(m))return;r.cfg={F:m.F,bots:m.bots,level:m.level};lobbyAll()}
  else if(m.t==='lobby'){if(!host)return;r.started=false;r.members.forEach(x=>x.seat=null);lobbyAll()}
  else if(['roll','card','v','end'].includes(m.t)&&r.started&&c.seat!==null&&m.g===r.g)r.members.forEach(x=>x!==c&&x.seat!==null&&put(x,m))}
 function drop(c){if(!r.members.includes(c))return;r.members=r.members.filter(x=>x!==c);
  if(r.started&&c.seat!==null){r.members.forEach(x=>x.seat!==null&&put(x,{t:'left',seat:c.seat,g:r.g}));if(!r.members.some(x=>x.seat!==null))r.started=false}
  lobbyAll()}
 function add(c){c.seat=null;c.name='';r.members.push(c);lobbyAll()}
 return{add,recv,drop}}

const rooms=new Map(); // one table for each Discord activity instance
new WebSocketServer({server,maxPayload:2048}).on('connection',(ws,req)=>{
 const id=(new URL(req.url,'http://x').searchParams.get('room')||'').slice(0,200);if(!id)return ws.close();
 if(!rooms.has(id))rooms.set(id,hub());
 const room=rooms.get(id),c={put:d=>ws.readyState===1&&ws.send(d)};
 ws.alive=true;ws.on('pong',()=>ws.alive=true);ws.members=1;room.n=(room.n||0)+1;room.add(c);
 ws.on('message',d=>room.recv(c,String(d)));
 ws.on('close',()=>{room.drop(c);if(--room.n<=0)rooms.delete(id)});
 server.sockets.add(ws);ws.on('close',()=>server.sockets.delete(ws));
});
server.sockets=new Set();
setInterval(()=>server.sockets.forEach(ws=>{if(!ws.alive)return ws.terminate();ws.alive=false;ws.ping()}),25000);
server.listen(PORT,()=>console.log('Running on port '+PORT));
