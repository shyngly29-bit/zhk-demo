/*
 * Kvartira3D — генератор 3D-планировки квартиры (Three.js)
 * Автор: shyngly29-bit · из демо ЖК Aspan (https://shyngly29-bit.github.io/zhk-demo/)
 *
 * Использование:
 *   import {buildApartment, FINISHES} from './kvartira3d.js';
 *   const flat = buildApartment({rooms:3, area:82.8, finish:0, balcony:true});
 *   scene.add(flat);                    // THREE.Group, 1 единица = 1 метр
 *   flat.userData.rooms                 // [{key,name,text,area,x0,x1,z0,z1}]
 *   flat.userData.floors                // меши полов комнат (для клика/raycast)
 *
 * Опции: rooms 1–4 · area м² · finish 0–2 (FINISHES) · balcony · windows (стена с окнами, по умолч. да)
 *        width/depth (м, по умолч. 9.8×7.25) · lights (лампы, да) · shadows (тени, да) · seed (мебель/книги)
 * Окна смотрят в −Z, вход в квартиру со стороны +Z. Нужен renderer с shadowMap и окружением (envMap) для красоты.
 */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
export const FINISHES=[
 {name:'Скандинавия',floor:'#c9a57c',wall:'#f3efe8',accent:'#7d8f6f',furn:'#ece6db',text:'#bdb4a6',wood:'#b48a5e',top:'#dcd8d0'},
 {name:'Тёплый минимализм',floor:'#a8774f',wall:'#eee4d5',accent:'#b8693f',furn:'#d9ccb9',text:'#8e7c69',wood:'#7a5539',top:'#efe9df'},
 {name:'Графит',floor:'#8a7462',wall:'#e6e4df',accent:'#c9a25a',furn:'#4a4f55',text:'#9a9ea3',wood:'#5a4a3d',top:'#2b2e32'}];
export const ROOM_NAMES={
 kl:['Кухня-гостиная','Большое окно и стол на всю семью'],st:['Студия','Кухня, спальня и гостиная в одном светлом объёме'],
 bed:['Спальня','Тихая комната, место для кровати 160 и комода'],kid:['Детская','Рабочее место у окна и своё хранение'],
 cab:['Кабинет','Отдельная комната для работы из дома'],bath:['Санузел','Ванна, тумба и место под стиральную машину'],
 hall:['Прихожая','Шкаф на всю стену, ничего не стоит на проходе'],ward:['Гардеробная','Вещи в одном месте — в комнатах свободно'],
 balc:['Балкон','Утренний кофе с видом на парк и реку']};
function woodTex(hex){return canvasTex(512,512,(g,w,h)=>{const base=new THREE.Color(hex);for(let y=0;y<8;y++){let x=-(y%2)*160;while(x<w){const len=180+rnd()*160,c=base.clone().offsetHSL(0,(rnd()-.5)*.02,(rnd()-.5)*.035);g.fillStyle='#'+c.getHexString();g.fillRect(x,y*64,len,64);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x,y*64,2,64);x+=len}g.fillStyle='rgba(0,0,0,.12)';g.fillRect(0,y*64,w,2)}
  for(let i=0;i<500;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.05})`;g.fillRect(rnd()*w,rnd()*h,40+rnd()*80,1)}})}
const tileTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#e6e3de';g.fillRect(0,0,w,h);g.strokeStyle='#c9c4bc';g.lineWidth=3;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,h);g.stroke();g.beginPath();g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke()}});
tileTex.wrapS=tileTex.wrapT=THREE.RepeatWrapping;

const FIN=FINISHES,ROOMTXT=ROOM_NAMES;
export function buildApartment(opts={}){
  const a={rooms:Math.min(4,Math.max(1,opts.rooms||2)),area:opts.area||60,south:!!opts.balcony};
  const lights=opts.lights!==false,shadows=opts.shadows!==false;
  seed=(opts.seed||1)*97+5;
  const F=typeof opts.finish==='object'?{...FIN[0],...opts.finish}:FIN[(opts.finish||0)%FIN.length];
  const S=new THREE.Group();const hard=new Set();
  const mc={};const mat=(c,o)=>{const k=c+JSON.stringify(o||{});return mc[k]||(mc[k]=M(c,{roughness:c===F.text?.95:c===F.wood?.55:c===F.furn?.45:.8,...o}))};
  const add=(geo,m,x,y,z,ry=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=shadows;o.receiveShadow=true;S.add(o);return o};
  const bx=(w,h,d,c,x,yb,z,o)=>{const m=typeof c==='string'?mat(c,o):c,mn=Math.min(w,h,d);const g=(!hard.has(m)&&mn>.05)?new RoundedBoxGeometry(w,h,d,3,Math.min(.045,mn/3)):new THREE.BoxGeometry(w,h,d);return add(g,m,x,yb+h/2,z)};
  const cy=(rt,rb,h,c,x,yb,z,o)=>add(new THREE.CylinderGeometry(rt,rb,h,20),typeof c==='string'?mat(c,o):c,x,yb+h/2,z);
  if(lights){const fillL=new THREE.PointLight(0xfff0dc,10,16,1.6);fillL.position.set(0,3.2,1);S.add(fillL)}

  const Wt=opts.width||9.8,Dp=opts.depth||7.25,z0=-Dp/2,zc=z0+Dp*.647,zs=z0+Dp*.776,z1=Dp/2,x0=-Wt/2,x1=Wt/2,WH=2.7;
  const FR={1:[['st',1]],2:[['kl',.58],['bed',.42]],3:[['kl',.44],['bed',.29],['kid',.27]],4:[['kl',.36],['bed',.22],['kid',.21],['cab',.21]]}[a.rooms];
  const SV=a.rooms===1?[['hall',.5],['bath',.5]]:[['hall',.42],['bath',.3],['ward',.28]];
  const rooms=[];let x=x0;
  for(const[k,f]of FR){const w=Wt*f;rooms.push({k,x0:x,x1:x+w,z0,z1:zc});x+=w}
  x=x0;for(const[k,f]of SV){const w=Wt*f;rooms.push({k,x0:x,x1:x+w,z0:k==='hall'?zc:zs,z1});x+=w}
  // floors
  const woodMat=M('#ffffff',{map:woodTex(F.floor),roughness:.55});woodMat.map.wrapS=woodMat.map.wrapT=THREE.RepeatWrapping;woodMat.map.repeat.set(Wt/5,Dp/5);
  const tileMat=M('#ffffff',{map:tileTex.clone(),roughness:.3});
  const floors=[];
  const floorOf=(r,m)=>{const g=new THREE.PlaneGeometry(r.x1-r.x0,r.z1-r.z0).rotateX(-Math.PI/2);const o=new THREE.Mesh(g,m);o.position.set((r.x0+r.x1)/2,.005,(r.z0+r.z1)/2);o.receiveShadow=true;S.add(o);o.userData.room=r;floors.push(o)};
  // corridor floor (part of hall)
  const corr=new THREE.Mesh(new THREE.PlaneGeometry(Wt,zs-zc).rotateX(-Math.PI/2),woodMat);corr.position.set(0,.004,(zc+zs)/2);corr.receiveShadow=true;S.add(corr);
  for(const r of rooms){if(r.k==='bath'){const m=tileMat.clone();m.map=tileTex.clone();m.map.repeat.set((r.x1-r.x0)/1.2,(r.z1-r.z0)/1.2);m.map.needsUpdate=true;floorOf(r,m)}else floorOf(r,woodMat)}
  const hall=rooms.find(r=>r.k==='hall');hall.z0=zc;
  // walls
  const wallM=mat(F.wall,{roughness:.92}),capM=mat('#20262d');hard.add(wallM);hard.add(capM);
  const wall=(xa,za,xb,zb,h=WH,th=.12)=>{const L=Math.hypot(xb-xa,zb-za);if(L<.05)return;const alongX=Math.abs(zb-za)<1e-3;
    const w=alongX?L:th,d=alongX?th:L,cx=(xa+xb)/2,cz=(za+zb)/2;bx(w,h,d,wallM,cx,0,cz);bx(w+.002,.025,d+.002,capM,cx,h,cz)};
  const wallGaps=(xa,xb,z,h,gaps)=>{let s=xa;for(const[g0,g1]of gaps.sort((p,q)=>p[0]-q[0])){wall(s,z,g0,z,h);s=g1}wall(s,z,xb,z,h)};
  // window wall
  const front=rooms.filter(r=>r.z1===zc);
  const glassM=new THREE.MeshStandardMaterial({color:0xbcd7e4,transparent:true,opacity:.22,roughness:.03,metalness:.1,depthWrite:false});
  const frM=mat('#2c2f33',{roughness:.5});
  if(opts.windows!==false){bx(Wt+.12,.6,.2,wallM,0,0,z0);bx(Wt+.12,.35,.2,wallM,0,2.35,z0);bx(Wt+.14,.025,.22,capM,0,WH,z0);
  const bounds=[x0,...front.map(r=>r.x1)];
  bounds.forEach(b=>bx(b===x0||b===x1?.5:.6,1.75,.2,wallM,b===x0?b+.25:b===x1?b-.25:b,.6,z0));
  for(const r of front){const g0=r.x0+(r.x0===x0?.5:.3),g1=r.x1-(r.x1===x1?.5:.3),gw=g1-g0,gc=(g0+g1)/2;
    const gl=new THREE.Mesh(new THREE.PlaneGeometry(gw,1.75),glassM);gl.position.set(gc,1.475,z0);S.add(gl);
    bx(gw,.05,.08,frM,gc,.6,z0);bx(gw,.05,.08,frM,gc,2.3,z0);const n=Math.max(1,Math.round(gw/1.3));for(let i=1;i<n;i++)bx(.05,1.75,.08,frM,g0+gw*i/n,.6,z0)}}
  // side walls
  wall(x0,z0,x0,z1);wall(x1,z0,x1,z1);
  // partitions between front rooms
  front.slice(0,-1).forEach(r=>wall(r.x1,z0+.1,r.x1,zc));
  // front rooms / corridor partition (cut low) with doors
  wallGaps(x0,x1,zc,1.0,front.map(r=>{const c=Math.min(r.x1-.7,r.x0+1.1);return[c-.45,c+.45]}));
  // service partitions
  const serv=rooms.filter(r=>r.z0===zs||r.k==='hall');
  wallGaps(serv[1].x0,x1,zs,1.0,serv.slice(1).map(r=>{const c=(r.x0+r.x1)/2;return[c-.4,c+.4]}));
  serv.slice(0,-1).forEach(r=>wall(r.x1,zs,r.x1,z1,1.0));
  // back wall (cut) with entry door
  const hw=hall.x1-hall.x0,dX=Math.min(hall.x1-.65,hall.x0+Math.max(1.2,hw-1.6)+.75);wallGaps(x0,x1,z1,1.0,[[dX-.5,dX+.5]]);
  {const th=1.15;const dr=bx(.95,2.1,.05,'#3a2f27',dX-.5+.475*Math.cos(th),0,z1-.475*Math.sin(th),{roughness:.5});dr.rotation.y=th}

  const lamps=[];
  const pendant=(x,z)=>{cy(.006,.006,.7,'#222',x,2.0,z);const s=cy(.2,.12,.22,F.accent,x,1.8,z,{emissive:'#ffcf94',emissiveIntensity:.35});if(!lights)return;const p=new THREE.PointLight(0xffcf94,5,6,2);p.position.set(x,1.65,z);S.add(p);lamps.push(p)};
  const plant=(x,z,s=1)=>{cy(.2*s,.15*s,.42*s,'#c8b8a4',x,0,z);add(new THREE.IcosahedronGeometry(.42*s,1),mat('#5d7a4a',{roughness:.9}),x,.85*s,z);add(new THREE.IcosahedronGeometry(.3*s,1),mat('#6f8b55',{roughness:.9}),x+.15*s,1.15*s,z-.1)};
  const chair=(x,z,ry)=>{bx(.44,.06,.44,F.wood,x,.42,z);[[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]].forEach(([dx,dz])=>cy(.018,.018,.42,F.wood,x+dx,0,z+dz));const b=bx(.44,.45,.05,F.text,x,.48,z+.2*Math.cos(ry));b.position.x=x+.2*Math.sin(ry)}
  const bed=(cx,cz,wid,len,alongX,headSign)=>{const W2=alongX?len:wid,D2=alongX?wid:len;
    bx(W2,.3,D2,F.wood,cx,0,cz);bx(W2-.06,.22,D2-.06,'#f4f1ec',cx,.3,cz);
    const hx=alongX?cx+headSign*(len/2-.05):cx,hz=alongX?cz:cz+headSign*(len/2-.05);
    bx(alongX?.1:wid+.15,1.0,alongX?wid+.15:.1,F.accent,hx,0,hz);
    const dx=alongX?-headSign*len*.16:0,dz=alongX?0:-headSign*len*.16;
    bx(alongX?len*.66:wid+.02,.07,alongX?wid+.02:len*.66,F.text,cx+dx,.5,cz+dz);
    for(const s of(wid>1.2?[-1,1]:[0])){const px=alongX?hx-headSign*.3:cx+s*wid*.25,pz=alongX?cz+s*wid*.25:hz-headSign*.3;bx(alongX?.35:wid>1.2?.55:.6,.13,alongX?(wid>1.2?.55:.6):.35,'#fbfaf7',px,.52,pz)}};

  for(const r of rooms){
    const w=r.x1-r.x0,d=r.z1-r.z0,cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2;
    if(r.k==='kl'||r.k==='st'){
      const L=Math.min(3,d-2.3),zk=r.z1-.2-L/2;
      bx(.6,.86,L,F.furn,r.x0+.36,0,zk);bx(.64,.04,L+.02,F.top,r.x0+.37,.86,zk,{roughness:.3});
      bx(.34,.72,L,F.furn,r.x0+.23,1.5,zk);
      for(const s of[-1,1])for(const t of[-1,1])cy(.09,.09,.012,'#16181a',r.x0+.4+t*.13,.9,zk-.3+s*.13);
      bx(.42,.015,.5,'#9aa0a6',r.x0+.4,.9,zk+L/2-.5,{metalness:.6,roughness:.3});
      bx(.66,2.0,.66,'#c9ccd0',r.x0+.4,0,zk-L/2-.36,{metalness:.5,roughness:.35});
      const tx=r.k==='st'?r.x0+1.55:r.x0+Math.min(2.1,w*.38),tz=r.z0+1.45;
      bx(1.5,.04,.85,F.wood,tx,.72,tz,{roughness:.5});for(const s of[-1,1])for(const t of[-1,1])cy(.025,.025,.72,F.wood,tx+s*.65,0,tz+t*.33);
      chair(tx-.4,tz-.62,Math.PI);chair(tx+.4,tz-.62,Math.PI);chair(tx-.4,tz+.62,0);chair(tx+.4,tz+.62,0);
      pendant(tx,tz);
      if(r.k==='kl'){const sx=r.x1-Math.min(1.6,w*.3),sz=r.z1-.75;
        bx(2.1,.42,.9,F.text,sx,0,sz);bx(2.1,.45,.22,F.text,sx,.42,sz+.34);for(const s of[-1,1])bx(.2,.25,.9,F.text,sx+s*.95,.42,sz);
        bx(.45,.32,.12,F.accent,sx-.5,.45,sz+.18);bx(.45,.32,.12,F.accent,sx+.5,.45,sz+.18);
        bx(2.4,.012,1.7,'#d6cdbf',sx,0,sz-.95);cy(.42,.42,.36,F.wood,sx,0,sz-1.2);
        cy(.015,.015,1.45,'#222',sx+1.35,0,sz-.2);cy(.16,.22,.28,'#f3e7d2',sx+1.35,1.4,sz-.2,{emissive:'#ffd9a8',emissiveIntensity:.6});
        bx(1.6,.45,.4,F.furn,sx,0,r.z0+.35);bx(1.2,.7,.04,'#111418',sx,.75,r.z0+.36,{roughness:.2});
        plant(r.x1-.4,r.z0+.45,1.1);
      }else{bed(r.x1-1.1,r.z1-1.1,1.4,2.0,false,1);plant(r.x1-.35,r.z0+.4)}
    }
    if(r.k==='bed'){
      const bcz=cz+.2;bed(r.x1-1.05,bcz,1.6,2.05,true,1);
      for(const s of[-1,1]){bx(.42,.5,.4,F.furn,r.x1-.28,0,bcz+s*1.05);cy(.08,.11,.3,'#f3e7d2',r.x1-.28,.5,bcz+s*1.05,{emissive:'#ffd9a8',emissiveIntensity:.5})}
      bx(.45,.8,1.4,F.furn,r.x0+.28,0,bcz);bx(1.7,.012,2.4,'#d3cabd',r.x1-1.3,0,bcz);plant(r.x0+.4,r.z0+.4);
    }
    if(r.k==='kid'){
      bed(r.x1-.5,r.z1-1.15,.9,1.9,false,1);
      bx(1.2,.04,.6,F.wood,cx-.1,.72,r.z0+.42);for(const s of[-1,1])bx(.04,.72,.56,F.wood,cx-.1+s*.56,0,r.z0+.42);chair(cx-.1,r.z0+.95,0);
      cy(.75,.75,.012,F.accent,cx-.2,0,cz+.2);
      ['#e0a93b','#4f8fb8','#d9664a'].forEach((c,i)=>bx(.25,.25,.25,c,r.x0+.4+i*.15,i===2?.25:0,r.z1-.5+(i===2?0:.0)));
      bx(.35,1.6,1.0,F.furn,r.x0+.2,0,r.z1-1.2);
    }
    if(r.k==='cab'){
      bx(1.4,.04,.7,F.wood,cx,.74,r.z0+.45);for(const s of[-1,1])bx(.04,.74,.66,F.wood,cx+s*.66,0,r.z0+.45);
      bx(.62,.38,.03,'#111418',cx,.95,r.z0+.25,{emissive:'#6fa8dc',emissiveIntensity:.25});chair(cx,r.z0+1.05,0);
      bx(.35,2.0,1.8,F.furn,r.x1-.2,0,cz+.6);
      for(let s=0;s<4;s++)for(let b=0;b<6;b++)if(rnd()<.8)bx(.22,.26,.06,['#8a5a44','#3f5b6b','#c9a25a','#6b7a5a'][Math.floor(rnd()*4)],r.x1-.24,.35+s*.45,cz+.6-.75+b*.28);
      bx(.8,.42,.8,F.text,cx,0,r.z1-.9);bx(.8,.5,.15,F.text,cx,.42,r.z1-.55);
    }
    if(r.k==='bath'){
      bx(1.7,.55,.75,'#f7f7f5',r.x0+.95,0,r.z1-.45,{roughness:.2});bx(1.5,.02,.55,'#bcd7e4',r.x0+.95,.5,r.z1-.45,{roughness:.05});
      bx(.38,.4,.55,'#fafafa',r.x1-.35,0,r.z1-.4,{roughness:.2});bx(.38,.3,.16,'#fafafa',r.x1-.35,.4,r.z1-.12,{roughness:.2});
      if(w>2.2){bx(.6,.85,.58,'#eeeeee',r.x1-.45,0,r.z0+.4,{roughness:.3});cy(.2,.2,.02,'#3a4a55',r.x1-.45,.55,r.z0+.12)}
      bx(.8,.8,.45,F.wood,r.x0+.6,0,r.z0+.3);bx(.5,.06,.36,'#fafafa',r.x0+.6,.8,r.z0+.3);
    }
    if(r.k==='hall'){
      const L=Math.max(1.2,w-1.6);bx(L,2.2,.6,F.furn,r.x0+.1+L/2,0,r.z1-.36);
      for(let i=1;i<Math.round(L/.6);i++)bx(.01,2.1,.01,'#555555',r.x0+.1+i*L/Math.round(L/.6),.05,r.z1-.05);
      bx(1.0,.45,.38,F.wood,r.x0+.7,0,zc+.3);plant(r.x1-.35,zc+.35,.8);
      bx(1.2,.012,.8,F.accent,dX,0,z1-.9);
    }
    if(r.k==='ward'){bx(w-.2,2.2,.5,F.furn,cx,0,r.z1-.3);if(w>1.6)bx(.45,2.2,1.0,F.furn,r.x0+.28,0,r.z0+.65);cy(.33,.33,.42,F.accent,cx+.2,0,r.z0+.6)}
  }
  // balcony (south apartments)
  if(a.south){
    const bw=Math.min(6.5,Wt-.6),bxc=x0+.3+bw/2,bz=z0-.7;
    cy(.28,.28,.03,F.wood,bxc+1.2,.55,bz);cy(.03,.03,.55,'#333',bxc+1.2,0,bz);chair(bxc+.6,bz,Math.PI/2);chair(bxc+1.8,bz,-Math.PI/2);plant(bxc-bw/2+.4,bz,.8);
    rooms.push({k:'balc',x0:bxc-bw/2,x1:bxc+bw/2,z0:z0-1.3,z1:z0});
  }
  if(a.south&&opts.balconySlab!==false){const bw=Math.min(6.5,Wt-.6),bxc=x0+.3+bw/2,bz=z0-.7;
    bx(bw,.15,1.3,'#cfc6b4',bxc,-.15,bz);const rail=new THREE.Mesh(new THREE.BoxGeometry(bw,1.05,.03),glassM);rail.position.set(bxc,.52,z0-1.33);S.add(rail);
    for(const s2 of[-1,1]){const r2=new THREE.Mesh(new THREE.BoxGeometry(.03,1.05,1.3),glassM);r2.position.set(bxc+s2*bw/2,.52,bz);S.add(r2)}
    bx(bw,.04,.05,'#806044',bxc,1.05,z0-1.33,{metalness:.5,roughness:.4})}
  const af=a.area/(Wt*Dp);
  const info=rooms.map(r=>{const[name,text]=ROOMTXT[r.k],w=r.x1-r.x0,d=r.z1-r.z0;return{key:r.k,name,text,area:Math.round((r.k==='hall'?w*(z1-zc):w*d)*af*10)/10,x0:r.x0,x1:r.x1,z0:r.z0,z1:r.z1,cx:(r.x0+r.x1)/2,cz:(r.z0+r.z1)/2}});
  floors.forEach(f=>f.userData.room=info[rooms.indexOf(f.userData.room)]);
  S.userData={width:Wt,depth:Dp,rooms:info,floors,lamps,finish:F};
  return S;
}
export function disposeApartment(g){g.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
