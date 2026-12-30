const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const FILES={'/':['index.html','text/html'],'/index.html':['index.html','text/html'],'/sdk.js':['sdk.js','text/javascript'],'/game.js':['game.js','text/javascript']};
const server=http.createServer((req,res)=>{
  const f=FILES[req.url.split('?')[0].replace(/^\/\.proxy/,'')];
  if(!f){res.writeHead(404);return res.end('Not found')}
  // look in public/ first, then next to server.js; never crash on a missing file
  const file=[path.join(__dirname,'public',f[0]),path.join(__dirname,f[0])].find(x=>fs.existsSync(x));
  if(!file){console.error('MISSING FILE: public/'+f[0]);res.writeHead(404,{'Content-Type':'text/plain'});return res.end('Missing file: public/'+f[0])}
  res.writeHead(200,{'Content-Type':f[1]+'; charset=utf-8','Cache-Control':'no-cache'});
  fs.createReadStream(file).on('error',e=>{console.error(e);res.destroy()}).pipe(res);
});
const rooms=new Map(); // instance id -> {members, started, g}
const put=(ws,m)=>ws.readyState===1&&ws.send(JSON.stringify(m));
const lobby=r=>r.members.forEach((ws,i)=>put(ws,{t:'lobby',you:i,count:Math.min(4,r.members.length),started:r.started}));
new WebSocketServer({server,maxPayload:2048}).on('connection',(ws,req)=>{
  const id=(new URL(req.url,'http://x').searchParams.get('room')||'').slice(0,200);
  if(!id)return ws.close();
  const r=rooms.get(id)||{members:[],started:false,g:0};rooms.set(id,r);
  r.members.push(ws);ws.seat=null;ws.alive=true;ws.on('pong',()=>ws.alive=true);
  lobby(r);
  ws.on('message',d=>{
    let m;try{m=JSON.parse(d)}catch{return}
    if(!m)return;
    const host=r.members[0]===ws;
    if(m.t==='start'){
      const players=r.members.slice(0,4);
      if(!host||r.started||players.length<2||![50,70,100].includes(m.F))return;
      r.started=true;r.g++;
      r.members.forEach(c=>c.seat=null);
      players.forEach((c,i)=>{c.seat=i;put(c,{t:'start',seat:i,n:players.length,F:m.F,seed:m.seed|0,g:r.g})});
      lobby({...r,members:r.members}); // late people see "game running"
    }else if(m.t==='lobby'){
      if(!host)return;
      r.started=false;r.members.forEach(c=>c.seat=null);lobby(r);
    }else if(['roll','card','v','end'].includes(m.t)&&r.started&&ws.seat!==null&&m.g===r.g){
      r.members.forEach(c=>c!==ws&&c.seat!==null&&put(c,m));
    }
  });
  ws.on('close',()=>{
    r.members=r.members.filter(c=>c!==ws);
    if(!r.members.length)return rooms.delete(id);
    if(r.started&&ws.seat!==null){
      r.members.forEach(c=>c.seat!==null&&put(c,{t:'left',seat:ws.seat,g:r.g}));
      if(!r.members.some(c=>c.seat!==null))r.started=false;
    }
    lobby(r);
  });
});
setInterval(()=>rooms.forEach(r=>r.members.forEach(ws=>{if(!ws.alive)return ws.terminate();ws.alive=false;ws.ping()})),25000);
server.listen(process.env.PORT||3000,()=>console.log('Running on port '+(process.env.PORT||3000)));
