import zlib from 'zlib';
export function PNG(buf){let o=8,w,h,ct,id=[];while(o<buf.length){const n=buf.readUInt32BE(o),t=buf.toString('latin1',o+4,o+8),d=buf.subarray(o+8,o+8+n);if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);ct=d[9]}if(t==='IDAT')id.push(d);o+=12+n}
const bpp=ct===6?4:3,raw=zlib.inflateSync(Buffer.concat(id)),s=w*bpp,px=Buffer.alloc(h*s);
for(let y=0;y<h;y++){const f=raw[y*(s+1)];for(let x=0;x<s;x++){const r=raw[y*(s+1)+1+x],a=x>=bpp?px[y*s+x-bpp]:0,b=y?px[(y-1)*s+x]:0,c=x>=bpp&&y?px[(y-1)*s+x-bpp]:0;let v=r;if(f===1)v+=a;else if(f===2)v+=b;else if(f===3)v+=(a+b)>>1;else if(f===4){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);v+=pa<=pb&&pa<=pc?a:pb<=pc?b:c}px[y*s+x]=v&255}}
return{w,h,bpp,px,at:(x,y)=>[...px.subarray(y*s+x*bpp,y*s+x*bpp+bpp)]}}
