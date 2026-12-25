const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname;
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp','.woff2':'font/woff2','.wasm':'application/wasm','.mp3':'audio/mpeg','.mp4':'video/mp4','.m4v':'video/mp4','.webm':'video/webm','.mov':'video/quicktime','.jpeg':'image/jpeg','.jpg':'image/jpeg','.png':'image/png'};
http.createServer((req,res)=>{
  let file;
  try{const part=decodeURIComponent(new URL(req.url,'http://localhost').pathname);file=path.resolve(root,'.'+(part==='/'?'/index.html':part))}catch{res.writeHead(400).end();return}
  if(!file.startsWith(root+path.sep)||!(/^(index\.html|style\.css|config\.js|(assets|vendor|js)[\\/].+)$/.test(path.relative(root,file)))){res.writeHead(403).end();return}
  // Apple devices may ask for just the first bytes before streaming a video.
  fs.stat(file,(err,stat)=>{
    if(err||!stat.isFile()){res.writeHead(404).end();return}
    const type=types[path.extname(file).toLowerCase()]||'application/octet-stream';
    const headers={'Content-Type':type,'Cache-Control':'no-cache','Accept-Ranges':'bytes'};
    const size=stat.size,range=req.headers.range;
    let status=200,from=0,to=size-1;
    if(range){
      const match=/^bytes=(\d*)-(\d*)$/.exec(range);
      if(!match||(!match[1]&&!match[2])){res.writeHead(416,{'Content-Range':'bytes */'+size}).end();return}
      from=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
      if(match[1]&&match[2])to=Math.min(to,Number(match[2]));
      if(from>to||from>=size){res.writeHead(416,{'Content-Range':'bytes */'+size}).end();return}
      status=206;headers['Content-Range']='bytes '+from+'-'+to+'/'+size;
    }
    headers['Content-Length']=to-from+1;
    res.writeHead(status,headers);
    if(!size||req.method==='HEAD'){res.end();return}
    const stream=fs.createReadStream(file,{start:from,end:to});
    stream.on('error',()=>res.destroy());
    res.on('close',()=>stream.destroy());
    stream.pipe(res);
  })
}).listen(4270,'127.0.0.1',()=>console.log("http://127.0.0.1:4270/"));
