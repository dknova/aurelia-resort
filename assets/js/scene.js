const $=s=>document.querySelector(s), canvas=$('#gl');
if(!window.THREE){
 $('#caption').textContent='The 3D engine could not load. Refresh the page or try another browser.';
}else{
 try{start()}catch(e){
  console.error('AURELIA WebGL initialization failed:',e);
  $('#caption').textContent='The 3D view could not start in this browser. Room details are below.';
 }
}

function start(){
const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- CORE: renderer, scenes, resize, loop, dispose ---- */
const CORE={
 r:new T.WebGLRenderer({canvas,antialias:true}),
 cam:new T.PerspectiveCamera(60,1,.1,600),
 scene:null,targets:[],running:true,
 resize(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
  this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
 },
 free(root){root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}})},
 dispose(){this.running=false;this.r.setAnimationLoop(null);sources.forEach(s=>this.free(s));this.targets.forEach(t=>t.dispose());this.r.dispose()}
};
CORE.r.setPixelRatio(Math.min(devicePixelRatio,1.5));
CORE.r.debug.checkShaderErrors=false; /* lets the browser compile shaders without stopping the page to ask about errors */
CORE.r.outputEncoding=T.sRGBEncoding;
CORE.r.shadowMap.enabled=true;CORE.r.shadowMap.type=T.PCFSoftShadowMap;

/* ---- scene building ---- */
const col=c=>new T.Color(c).convertSRGBToLinear();
const mat=c=>new T.MeshStandardMaterial({color:col(c),roughness:.8});
const glow=c=>new T.MeshBasicMaterial({color:col(c)});
function add(g,geo,m,x,y,z){const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o}
const box=(g,w,h,d,c,x,y,z)=>add(g,new T.BoxGeometry(w,h,d),mat(c),x,y,z);
const cyl=(g,a,b,h,c,x,y,z,n=16)=>add(g,new T.CylinderGeometry(a,b,h,n),mat(c),x,y,z);
function sky(g){
 const geo=new T.SphereGeometry(300,32,16),p=geo.attributes.position,c=[],hi=col('#3f7fb5'),lo=col('#f6d9b8');
 for(let i=0;i<p.count;i++){const k=lo.clone().lerp(hi,Math.min(1,Math.max(0,p.getY(i)/150)));c.push(k.r,k.g,k.b)}
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
 add(g,geo,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide}),0,0,0);
 add(g,new T.SphereGeometry(8,16,16),glow('#fff2cf'),90,50,-250);
 g.add(new T.HemisphereLight(0xcfe6ff,0x8a6a4a,.7));
 const sun=new T.DirectionalLight(0xffe2b8,.9);sun.position.set(30,40,-50);g.add(sun);
}
function sea(g,y){add(g,new T.CircleGeometry(290,48),mat('#1f6d80'),0,y,0).rotation.x=-Math.PI/2}
function palm(g,x,z){
 cyl(g,.15,.28,5,'#80603f',x,2.5,z,8);
 for(let i=0;i<7;i++){const a=i/7*6.283,l=add(g,new T.SphereGeometry(1,8,6),mat('#2f6b3c'),x+Math.cos(a)*1.2,4.9,z+Math.sin(a)*1.2);l.scale.set(1.5,.1,.35);l.rotation.set(0,-a,-.3)}
}
function lounger(g,x,z){box(g,.8,.25,1.9,'#f1ede3',x,.4,z);box(g,.8,.8,.15,'#f1ede3',x,.8,z+.95).rotation.x=.4}

let water,ripple;
function property(){
 const g=new T.Group(),R=(n=>()=>(n=(n*16807)%2147483647)/2147483647)(7);
 const tile=(t,n,srgb=true)=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(n,n);t.anisotropy=8;if(srgb)t.encoding=T.sRGBEncoding;return t};
 const paint=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));return new T.CanvasTexture(c)};
 const grain=(base,n)=>tile(paint(256,256,x=>{x.fillStyle=base;x.fillRect(0,0,256,256);for(let i=0;i<5000;i++){x.fillStyle=R()<.5?'#0000000d':'#ffffff14';x.fillRect(R()*256,R()*256,2,2)}}),n);
 const std=o=>new T.MeshStandardMaterial(Object.assign({roughness:.85},o));
 const put=(geo,m,x,y,z,cast=true)=>{const o=add(g,geo,m,x,y,z);o.castShadow=cast;o.receiveShadow=true;return o};
 const B=(w,h,d,m,x,y,z)=>put(new T.BoxGeometry(w,h,d),m,x,y,z);
 const wall=std({map:grain('#f2ece0',2)}),sand=std({map:grain('#d9c296',14)}),wood=std({map:grain('#80603f',2)}),
  stone=std({map:grain('#cfc5b2',4)}),white=std({color:col('#f6f3ec')}),
  glass=std({color:col('#27444f'),roughness:.1,metalness:.6}),
  roofTex=tile(paint(128,128,x=>{x.fillStyle='#9c5538';x.fillRect(0,0,128,128);for(let r=0;r<8;r++)for(let c=0;c<9;c++){x.fillStyle=`rgba(${R()<.5?'0,0,0':'255,190,140'},${R()*.18})`;x.fillRect(c*16-(r%2)*8,r*16,15,14);x.fillStyle='#0005';x.fillRect(c*16-(r%2)*8,r*16+13,15,3)}}),4),
  roof=std({map:roofTex,flatShading:true}),
  grass=std({map:tile(new T.TextureLoader().load(GRASS),18),color:col('#cfe0b8')});

 /* sky and sun */
 const sunDir=V(.5,.55,-.65).normalize();
 const heroSky=realSky(sunDir.toArray());skyDome(g,heroSky,450);
 g.add(new T.HemisphereLight(0xbfdcff,0x7a6a4a,.8));
 const sun=new T.DirectionalLight(0xfff0d8,2.2);sun.position.copy(sunDir).multiplyScalar(90);sun.castShadow=true;
 sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,far:200});sun.shadow.bias=-.0005;g.add(sun);

 /* open sea */
 water=realSea(g,heroSky,sunDir,-.45,224);

 /* uneven island: beach and lawn */
 function land(r,y,h,m,wob){const geo=new T.CylinderGeometry(r,r+h*3,h,96),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=1+wob*(Math.sin(a*3+1)+.5*Math.sin(a*7));p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}
  geo.computeVertexNormals();put(geo,m,0,y,0,false)}
 land(34,-.55,.9,sand,.05);land(27,0,.3,grass,.06);

  /* sky reflections for glass and water */
 const env=paint(512,256,x=>{const q=x.createLinearGradient(0,0,0,256);[[0,'#4f86bd'],[.48,'#e6eef2'],[.52,'#5f7a4c'],[1,'#3b4a30']].forEach(s=>q.addColorStop(s[0],s[1]));x.fillStyle=q;x.fillRect(0,0,512,256)});
 env.mapping=T.EquirectangularReflectionMapping;env.encoding=T.sRGBEncoding;
 glass.envMap=env;glass.metalness=.9;glass.roughness=.05;glass.color=col('#7f9aa8');
 const trim=std({color:col('#fbf8f1'),roughness:.6}),dark=std({map:grain('#5a3d27',1),roughness:.6}),
  rail=std({color:col('#cfe6ea'),transparent:true,opacity:.3,roughness:.05,metalness:.6,envMap:env}),
  tiles=std({map:tile(paint(256,256,x=>{for(let i=0;i<64;i++){x.fillStyle=`hsl(${18+R()*7},${48+R()*12}%,${34+R()*14}%)`;const c=i%8*32,r=(i/8|0)*32;x.fillRect(c,r,32,32);
   const q=x.createLinearGradient(c,0,c+32,0);q.addColorStop(0,'#0007');q.addColorStop(.5,'#fff3');q.addColorStop(1,'#0007');x.fillStyle=q;x.fillRect(c,r,32,32);x.fillStyle='#0006';x.fillRect(c,r+28,32,4)}}),1),side:T.DoubleSide,roughness:.7});
 tiles.bumpMap=tiles.map;tiles.bumpScale=.06;
 function hip(W,D,H,x,y,z){const r=Math.max(.01,(W-D)/2),A=[-W/2,0,-D/2],Bq=[W/2,0,-D/2],C=[W/2,0,D/2],E=[-W/2,0,D/2],P=[-r,H,0],Q=[r,H,0],pos=[],uv=[];
  [[Bq,A,P,Q,0],[A,E,P,P,2],[E,C,Q,P,0],[C,Bq,Q,Q,2]].forEach(([a,b,t,s,k])=>[a,b,t,a,t,s].forEach(v=>{pos.push(...v);uv.push(v[k]*.5,v[1]*1.1)}));
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));q.computeVertexNormals();put(q,tiles,x,y,z);
  B(r*2+.2,.14,.22,dark,x,y+H,z);B(W,.14,D,trim,x,y-.07,z)}
 function win(x,y,z,f,door){const h=door?1.7:1.2;B(1.08,h+.16,.08,trim,x,y,z+f*.03);B(.9,h,.06,glass,x,y,z+f*.08);
  B(.05,h,.04,trim,x,y,z+f*.12);B(.9,.05,.04,trim,x,y+h*.18,z+f*.12);
  if(!door){B(1.25,.1,.22,stone,x,y-h/2-.12,z+f*.1);[-1,1].forEach(s=>B(.24,h,.07,dark,x+s*.68,y,z+f*.07))}}
 function house(x,z,w,d,h){
  const two=h>3,fy=two?h/2+.4:.4,n=Math.max(2,Math.round(w/2.1));
  B(w+1.4,.3,d+2.6,stone,x,.25,z-.5);B(w+.14,.35,d+.14,stone,x,.55,z);B(w,h,d,wall,x,h/2+.4,z);
  hip(w+1.3,d+1.3,two?2.1:1.7,x,h+.56,z);
  for(let i=0;i<n;i++){const px=x-w/2+w/n*(i+.5),mid=i===(n>>1);
   [-1,1].forEach(f=>{win(px,1.45,z+f*d/2,f,f<0&&(mid||!two));if(two)win(px,fy+1.05,z+f*d/2,f)})}
  [-1,1].forEach(f=>{B(.08,1.2,1.3,glass,x+f*(w/2+.02),1.6,z);B(.12,.1,1.5,trim,x+f*(w/2+.03),2.25,z)});
  const by=two?fy:h*.78,ez=z-d/2-1.35;
  B(w+.3,.16,1.6,two?trim:dark,x,by,z-d/2-.75);
  for(let i=0;i<=n;i++){const px=x-w/2+i*w/n;put(new T.CylinderGeometry(.08,.1,(two?h:by)-.1,12),trim,px,((two?h:by)-.1)/2+.4,ez)}
  if(two){B(w,.7,.03,rail,x,by+.45,ez);B(w+.2,.07,.1,dark,x,by+.82,ez);B(w+.3,.18,1.6,trim,x,h+.35,z-d/2-.75)}
  else for(let i=-w/2;i<=w/2;i+=.45)B(.1,.06,1.6,dark,x+i,by+.14,z-d/2-.75)}
 house(0,10,12,6,4.6);[-15,-9,9,15].forEach(x=>house(x,0,4,4,2.6));[-13,13].forEach(x=>house(x,12,4,4,2.6));

 /* pool: tiled basin, clear water, coping, steps, ladder */
 const mosaic=(a)=>std({map:tile(paint(256,256,x=>{for(let i=0;i<256;i++){x.fillStyle=`hsl(${186+R()*14},68%,${42+R()*20}%)`;x.fillRect(i%16*16,(i/16|0)*16,15,15)}x.strokeStyle='#fff5';x.lineWidth=3;for(let i=0;i<40;i++){x.beginPath();x.ellipse(R()*256,R()*256,10+R()*22,6+R()*14,R()*3,0,6.3);x.stroke()}}),a),roughness:.4});
 B(9,.06,4.4,mosaic(3),0,.19,-4);const side=mosaic(1);
 [-6.13,-1.87].forEach(z=>B(9,.4,.06,side,0,.38,z));[-4.47,4.47].forEach(x=>B(.06,.4,4.4,side,x,.38,-4));
 ripple=tile(new T.TextureLoader().load(RIPPLE),2,false);
 put(new T.PlaneGeometry(9,4.4),std({color:col('#3fd0e0'),transparent:true,opacity:.55,roughness:.02,metalness:.4,envMap:env,normalMap:ripple,normalScale:new T.Vector2(.35,.35),depthWrite:false}),0,.53,-4,false).rotation.x=-Math.PI/2;
 [-7.1,-.9].forEach(z=>B(13,.45,1.8,stone,0,.38,z));[-5.5,5.5].forEach(x=>B(2,.45,4.4,stone,x,.38,-4));
 [-6.32,-1.68].forEach(z=>B(9.7,.12,.35,trim,0,.65,z));[-4.67,4.67].forEach(x=>B(.35,.12,4.4,trim,x,.65,-4));
 [0,1,2].forEach(i=>B(.45,.3-i*.09,2,trim,-4.2+i*.45,.37-i*.045,-4));
 const chrome=std({color:col('#e8eef0'),metalness:1,roughness:.15,envMap:env});
 [-.3,.3].forEach(o=>put(new T.TorusGeometry(.3,.035,8,20,Math.PI),chrome,4.5,.7,-4+o));
 B(2,.08,19,stone,0,.18,-17);B(34,.08,1.4,stone,0,.17,4);
 const cush=std({color:col('#e9e2d2'),roughness:1});
 [-5,-3.3,3.3,5].forEach(x=>{B(.8,.12,1.8,dark,x,.78,-1.15);B(.72,.12,1.3,cush,x,.9,-1.35);B(.72,.12,.75,cush,x,1.12,-.45).rotation.x=-.65});
 [-5.5,5.5].forEach(x=>{put(new T.CylinderGeometry(.05,.05,2.4,8),dark,x,1.8,-6.6);put(new T.ConeGeometry(1.5,.55,16,1,true),std({color:col('#f4efe2'),side:T.DoubleSide}),x,3.1,-6.6)});
 B(2.2,.2,20,wood,0,-.05,-40);for(let z=-31;z>=-49;z-=3)[-1,1].forEach(x=>put(new T.CylinderGeometry(.12,.12,1.4,6),wood,x,-.6,z));

 /* palms: ringed tapered trunks, feathered fronds, coconuts */
 const leafy=(tex)=>{tex.encoding=T.sRGBEncoding;tex.anisotropy=8;return[std({map:tex,alphaTest:.45,side:T.DoubleSide,roughness:.65}),new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tex,alphaTest:.45})]};
 const [frond,fd]=leafy(paint(256,512,x=>{for(let y=500;y>24;y-=7){const len=124*Math.pow(Math.sin((y-10)/520*3.14),.6);[-1,1].forEach(f=>{x.fillStyle=`hsl(${82+R()*30},${45+R()*20}%,${22+R()*18}%)`;x.beginPath();x.moveTo(128,y+5);x.quadraticCurveTo(128+f*len*.6,y-30,128+f*len,y-55-R()*20);x.quadraticCurveTo(128+f*len*.45,y-18,128,y-4);x.fill()})}x.fillStyle='#8a8f3a';x.fillRect(125,20,6,492)}));
 const lg=new T.PlaneGeometry(2,4.8,4,14);lg.translate(0,2.4,0);lg.rotateX(Math.PI/2);
 {const p=lg.attributes.position;for(let i=0;i<p.count;i++){const t=p.getZ(i)/4.8;p.setY(i,1.9*t-3.2*t*t-Math.abs(p.getX(i))*.45)}lg.computeVertexNormals()}
 const bark=std({map:tile(paint(64,64,x=>{x.fillStyle='#8b7458';x.fillRect(0,0,64,64);for(let i=0;i<260;i++){x.fillStyle=R()<.5?'#4a3a2866':'#c2ab8855';x.fillRect(R()*64,R()*64,2+R()*8,2)}x.fillStyle='#3d2f2088';x.fillRect(0,0,9,64)}),1),roughness:1});bark.map.repeat.set(14,1);
 const fronds=new T.InstancedMesh(lg,frond,34*18),nuts=std({color:col('#6f6a2c'),roughness:.6}),o=new T.Object3D();let k=0;
 o.rotation.order='YXZ';
 function palm(x,z){const h=4.5+R()*2.5,bx=(R()-.5)*1.8,bz=(R()-.5)*1.8,c=new T.QuadraticBezierCurve3(V(x,0,z),V(x,h*.6,z),V(x+bx,h,z+bz));
  const t=new T.TubeGeometry(c,28,.2,9),p=t.attributes.position,v=V(0,0,0);
  for(let i=0;i<=28;i++){const m=c.getPointAt(i/28),s=1.45-.65*i/28+(i%2)*.16;for(let j=0;j<=9;j++){const a=i*10+j;v.fromBufferAttribute(p,a).sub(m).multiplyScalar(s).add(m);p.setXYZ(a,v.x,v.y,v.z)}}
  put(t,bark,0,0,0);
  for(let i=0;i<5;i++)put(new T.SphereGeometry(.2,10,8),nuts,x+bx+Math.cos(i*1.26)*.26,h-.2,z+bz+Math.sin(i*1.26)*.26);
  for(let i=0;i<18;i++){o.position.set(x+bx,h,z+bz);o.rotation.set([-.65,-.2,.3][i%3]+R()*.2,i*2.4+R()*.3,(R()-.5)*.5);o.scale.setScalar(.7+R()*.3);o.updateMatrix();fronds.setMatrixAt(k,o.matrix);fronds.setColorAt(k++,col(`hsl(${70+R()*30|0},30%,${78+R()*18|0}%)`))}}
 for(let i=0;i<34;i++){const a=i/34*6.283+R()*.15,r=21+R()*5;if(Math.abs(Math.cos(a))>.12||Math.sin(a)>0)palm(Math.cos(a)*r,Math.sin(a)*r)}
 fronds.count=k;

 /* shrubs: clusters of real leaf cards */
 const [shrub,sd]=leafy(paint(256,256,x=>{for(let i=0;i<260;i++){const a=R()*6.283,r=Math.sqrt(R())*108;x.fillStyle=`hsl(${85+R()*40},${38+R()*22}%,${20+R()*24}%)`;x.beginPath();x.ellipse(128+Math.cos(a)*r,128+Math.sin(a)*r,17,8,R()*3.14,0,6.3);x.fill()}}));
 const n=420*5,bush=new T.InstancedMesh(new T.PlaneGeometry(1.2,1.2),shrub,n);o.rotation.order='XYZ';
 for(let i=0;i<420;i++){let x,z;do{x=(R()-.5)*50;z=(R()-.5)*50}while(x*x+z*z>625||(Math.abs(x)<19&&z>-9&&z<16)||Math.abs(x)<2.5);
  const s=.6+R()*.8,c=col(`hsl(${75+R()*40|0},28%,${70+R()*25|0}%)`);
  for(let j=0;j<5;j++){o.position.set(x+(R()-.5)*s,.2+s*.35+(R()-.5)*.3,z+(R()-.5)*s);o.rotation.set((R()-.5)*1.2,j*1.26+R(),0);o.scale.setScalar(s);o.updateMatrix();bush.setMatrixAt(i*5+j,o.matrix);bush.setColorAt(i*5+j,c)}}
 [[fronds,fd],[bush,sd]].forEach(([m,dm])=>{m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.customDepthMaterial=dm;g.add(m)});
 return g;
}
/* realistic props shared by the room and pool views */
function canvasTex(w,h,draw,r=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(r,r);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t}
function cast(g,geo,m,x,y,z){const o=add(g,geo,m,x,y,z);o.castShadow=o.receiveShadow=true;return o}
function leafMat(hue){const t=canvasTex(128,256,x=>{x.beginPath();x.moveTo(64,252);x.bezierCurveTo(-8,190,6,70,64,4);x.bezierCurveTo(122,70,136,190,64,252);const q=x.createLinearGradient(0,0,128,0);q.addColorStop(0,`hsl(${hue},48%,19%)`);q.addColorStop(.5,`hsl(${hue},52%,32%)`);q.addColorStop(1,`hsl(${hue+6},46%,23%)`);x.fillStyle=q;x.fill();x.strokeStyle=`hsla(${hue-14},50%,58%,.8)`;x.lineWidth=3;x.beginPath();x.moveTo(64,252);x.lineTo(64,14);x.stroke();x.lineWidth=1;for(let y=40;y<230;y+=18)[-1,1].forEach(f=>{x.beginPath();x.moveTo(64,y+16);x.quadraticCurveTo(64+f*24,y,64+f*50,y-18);x.stroke()})});
 return new THREE.MeshStandardMaterial({map:t,alphaTest:.5,side:THREE.DoubleSide,roughness:.45})}
function leafGeo(w,l,droop){const q=new THREE.PlaneGeometry(w,l,6,12);q.translate(0,l/2,0);const p=q.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)/l;p.setZ(i,Math.abs(p.getX(i))*.45-droop*t*t*l)}q.computeVertexNormals();return q}
function plant(g,x,z,k=1){
 const P=(a,b)=>new THREE.Vector2(a,b),stoneware=new THREE.MeshStandardMaterial({color:col('#d9d2c4'),roughness:.35}),stem=mat('#47602c'),leaf=leafMat(112),geo=leafGeo(.34,.62,.45);
 const pot=cast(g,new THREE.LatheGeometry([P(0,0),P(.22,0),P(.3,.06),P(.4,.34),P(.39,.55),P(.33,.66),P(.36,.7),P(.31,.71),P(.29,.62)],48),stoneware,x,0,z);pot.scale.setScalar(k);
 cast(g,new THREE.CircleGeometry(.3*k,32),mat('#2a1d12'),x,.63*k,z).rotation.x=-Math.PI/2;
 for(let i=0;i<22;i++){const a=i*2.4,r=(.16+(i%5)*.09)*k,h=(.95+(i*7%11)*.1)*k,end=new THREE.Vector3(x+Math.cos(a)*r,h,z+Math.sin(a)*r);
  cast(g,new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x,.62*k,z),new THREE.Vector3(x,h*.9,z),end),10,.011*k,6),stem,0,0,0);
  const o=cast(g,geo,leaf,end.x,end.y,end.z);o.rotation.order='YXZ';o.rotation.set(.75+(i%4)*.2,Math.PI/2-a,0);o.scale.setScalar(k*(.75+(i%3)*.16))}
}
function pillow(g,w,h,d,m,x,y,z){const q=new THREE.BoxGeometry(w,h,d,28,18,4),p=q.attributes.position;
 for(let i=0;i<p.count;i++){const u=Math.abs(2*p.getX(i)/w),v=Math.abs(2*p.getY(i)/h),f=Math.pow(Math.max(0,(1-u*u*u*u)*(1-v*v*v*v)),.45);
  p.setZ(i,p.getZ(i)*(.08+.92*f)+Math.sin(p.getX(i)*11+p.getY(i)*7)*.008);p.setX(i,p.getX(i)*(1-.05*(1-v*v)*u));p.setY(i,p.getY(i)*(1-.07*(1-u*u)*v))}
 q.computeVertexNormals();return cast(g,q,m,x,y,z)}
/* sky with fractal clouds, haze and a sun that lines up with the scene light */
function realSky(sun,dusk){const key=sun+'|'+!!dusk,skies=realSky.cache||(realSky.cache=new Map());if(!skies.has(key))skies.set(key,paintSky(sun,dusk));return skies.get(key)}
function paintSky(sun,dusk){
 const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),im=x.createImageData(W,H),D=im.data;
 const tb=new Float32Array(65536);for(let k=0,q=7;k<65536;k++){q=(q*16807)%2147483647;tb[k]=q/2147483647}
 const hash=(a,b)=>tb[((b&255)<<8)|(a&255)];
 const noise=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),f=a-i,g=b-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v};
 const fbm=(a,b)=>{let t=0,k=.5;for(let o=0;o<5;o++){t+=k*noise(a,b);a*=2.1;b*=2.1;k*=.5}return t};
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),S=new THREE.Vector3(...sun).normalize();
 const zen=dusk?[52,92,142]:[46,108,180],hor=dusk?[250,206,160]:[198,222,240],warm=dusk?[255,170,95]:[255,236,200],lit=dusk?[255,214,170]:[255,255,255],shadow=dusk?[140,112,128]:[170,186,205];
 for(let j=0;j<H;j++){const th=(j+.5)/H*Math.PI,y=Math.cos(th),r=Math.sin(th);for(let i=0;i<W;i++){const ph=(i+.5)/W*Math.PI*2,dx=-Math.cos(ph)*r,dz=Math.sin(ph)*r,d=Math.max(0,dx*S.x+y*S.y+dz*S.z),h=Math.max(0,y);
  let col=mix(hor,zen,Math.pow(h,.45));col=mix(col,warm,Math.min(1,Math.pow(d,8)*.75*(1-h*.6)));
  if(y>.015){const u=dx/(y+.12),v=dz/(y+.12),n=fbm(u*1.6+3,v*1.6+7),cov=Math.min(1,Math.max(0,(n-.48)*3.6))*Math.min(1,y*9);
   if(cov>0){const thick=Math.min(1,Math.max(0,(fbm(u*1.6+3+S.x*.18,v*1.6+7+S.z*.18)-.48)*3));col=mix(col,mix(mix(lit,warm,Math.pow(d,4)),shadow,thick*.75),cov*.92)}}
  const glow=Math.pow(d,900)*.95+Math.pow(d,90)*.3,disc=d>.99985?1:0,k=(j*W+i)*4;
  col=mix(col,[255,246,222],Math.min(1,glow+disc));
  if(y<0)col=mix(hor,[70,92,96],Math.min(1,-y*7));
  D[k]=col[0];D[k+1]=col[1];D[k+2]=col[2];D[k+3]=255}}
 x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=THREE.RepeatWrapping;return t}
function skyDome(g,t,r){return add(g,new THREE.SphereGeometry(r,64,32),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,toneMapped:false}),0,0,0)}
/* upholstery: true rounded boxes with a crowned top and stitched piping */
function cushion(g,w,h,d,r,m,x,y,z,crown=0){const q=new THREE.BoxGeometry(w,h,d,24,14,24),p=q.attributes.position,v=new THREE.Vector3(),n=new THREE.Vector3(),a=[w/2-r,h/2-r,d/2-r];
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);n.set(Math.max(-a[0],Math.min(a[0],v.x)),Math.max(-a[1],Math.min(a[1],v.y)),Math.max(-a[2],Math.min(a[2],v.z)));v.sub(n).normalize().multiplyScalar(r).add(n);
  if(v.y>0)v.y+=crown*Math.max(0,1-Math.pow(2*v.x/w,4))*Math.max(0,1-Math.pow(2*v.z/d,4));p.setXYZ(i,v.x,v.y,v.z)}
 q.computeVertexNormals();return cast(g,q,m,x,y,z)}
function sofa(g,seats,fab,legs,x,z,turn){const s=new THREE.Group(),sw=.82,W=seats*sw+.4,pipe=new THREE.MeshStandardMaterial({color:fab.color.clone().multiplyScalar(.62),roughness:1});
 cushion(s,W,.24,1.02,.07,fab,0,.33,0);
 for(let i=0;i<seats;i++){const px=(i-(seats-1)/2)*sw;cushion(s,sw-.015,.2,.78,.085,fab,px,.53,.1,.045);
  cushion(s,sw-.03,.56,.24,.11,fab,px,.93,-.28).rotation.x=-.17;
  const a=sw/2-.05,pts=[[-a,-.27],[a,-.27],[a,.47],[-a,.47]].map(e=>new THREE.Vector3(px+e[0],.615,e[1]));
  for(let e=0;e<4;e++)cast(s,new THREE.TubeGeometry(new THREE.LineCurve3(pts[e],pts[(e+1)%4]),1,.011,6),pipe,0,0,0)}
 cushion(s,W,.62,.2,.09,fab,0,.7,-.46);
 [-1,1].forEach(f=>{cushion(s,.22,.46,1.04,.105,fab,f*(W/2-.09),.6,0,.02);[-.4,.42].forEach(b=>cast(s,new THREE.CylinderGeometry(.035,.018,.22,12),legs,f*(W/2-.12),.11,b))});
 s.position.set(x,0,z);s.rotation.y=turn;g.add(s);return s}
/* curved ringed trunk, feathered fronds in three ages, coconuts */
function coconutPalm(g,x,z,h,lean,seed){
 const T=THREE,V=(a,b,c)=>new T.Vector3(a,b,c);let n=seed*97;const R=()=>(n=(n*16807)%2147483647)/2147483647;
 const tx=canvasTex(512,1024,c=>{for(let y=1000;y>30;y-=9){const len=250*Math.pow(Math.sin((y-20)/1040*Math.PI),.55);[-1,1].forEach(f=>{const e=256+f*len*(.85+R()*.15),ty=y-110-R()*45;
   c.fillStyle=`hsl(${80+R()*30},${48+R()*20}%,${19+R()*20}%)`;c.beginPath();c.moveTo(256,y+7);c.quadraticCurveTo(256+f*len*.55,y-62,e,ty);c.quadraticCurveTo(256+f*len*.45,y-36,256,y-6);c.fill()})}c.fillStyle='#8c9440';c.fillRect(251,20,10,1000)});
 const frond=new T.MeshStandardMaterial({map:tx,alphaTest:.45,side:T.DoubleSide,roughness:.55}),depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tx,alphaTest:.45});
 const bt=canvasTex(128,128,c=>{c.fillStyle='#8d775b';c.fillRect(0,0,128,128);for(let i=0;i<900;i++){c.fillStyle=R()<.5?'#4632207a':'#cbb48f66';c.fillRect(R()*128,R()*128,3+R()*14,2)}c.fillStyle='#33261999';c.fillRect(0,0,14,128)});bt.repeat.set(16,1);
 const bark=new T.MeshStandardMaterial({map:bt,bumpMap:bt,bumpScale:.04,roughness:1});
 const path=new T.QuadraticBezierCurve3(V(x,0,z),V(x,h*.55,z),V(x+lean,h,z+.3)),tube=new T.TubeGeometry(path,32,.15,12),p=tube.attributes.position,v=V(0,0,0);
 for(let i=0;i<=32;i++){const m=path.getPointAt(i/32),k=1.55-.75*i/32+(i%2)*.17+(i<3?(3-i)*.16:0);for(let j=0;j<=12;j++){const q=i*13+j;v.fromBufferAttribute(p,q).sub(m).multiplyScalar(k).add(m);p.setXYZ(q,v.x,v.y,v.z)}}
 cast(g,tube,bark,0,0,0);
 const nut=mat('#6d6428'),husk=mat('#7b8a34');
 for(let i=0;i<7;i++){const o=cast(g,new T.SphereGeometry(.15,14,12),i%2?nut:husk,x+lean+Math.cos(i*.9)*.22,h-.18-(i%3)*.08,z+.3+Math.sin(i*.9)*.22);o.scale.y=1.25}
 const geo=(droop)=>{const q=new T.PlaneGeometry(1.5,3.4,6,20);q.translate(0,1.7,0);q.rotateX(Math.PI/2);const a=q.attributes.position;for(let i=0;i<a.count;i++){const t=a.getZ(i)/3.4;a.setY(i,1.5*t-droop*t*t-Math.abs(a.getX(i))*.4)}q.computeVertexNormals();return q};
 const ages=[geo(1.3),geo(2.4),geo(3.3)];
 for(let i=0;i<24;i++){const age=i%3,o=cast(g,ages[age],frond,x+lean,h,z+.3);o.customDepthMaterial=depth;o.rotation.order='YXZ';o.rotation.set([-.65,-.15,.3][age]+R()*.2,i*2.4+R()*.3,(R()-.5)*.6);o.scale.setScalar(.8+R()*.3)}
}
/* open sea: layered swell and chop, sky reflection, sun glitter, crest foam, horizon haze */
function realSea(g,sky,sun,y,radius){
 const mm=new THREE.ShaderMaterial({uniforms:{time:{value:0},sky:{value:sky},sun:{value:sun.clone().normalize()}},
 vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:`uniform float time;uniform sampler2D sky;uniform vec3 sun;varying vec3 w;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float height(vec2 p,float d){float h=0.,a=.55,f=.11,k;vec2 dir=vec2(.8,.6);
  for(int i=0;i<6;i++){k=clamp(2.2-d*f*.022,0.,1.);h+=a*k*(1.-abs(noise(p*f+dir*time*(.25+float(i)*.12))*2.-1.));p=mat2(.8,-.6,.6,.8)*p;a*=.52;f*=2.05;}return h;}
 vec3 env(vec3 r){return texture2D(sky,vec2(fract(atan(r.z,-r.x)/6.28318),1.-acos(clamp(r.y,-1.,1.))/3.14159)).rgb;}
 void main(){vec3 v=cameraPosition-w;float d=length(v);v/=d;vec2 p=w.xz;float e=.12+d*.004,h=height(p,d);
  vec3 n=normalize(vec3(h-height(p+vec2(e,0),d),e*1.15,h-height(p+vec2(0,e),d))),r=reflect(-v,n);r.y=abs(r.y)+.02;r=normalize(r);
  float f=.02+.98*pow(1.-max(dot(n,v),0.),5.);
  vec3 body=mix(vec3(.01,.14,.22),vec3(.04,.38,.42),clamp(h-.35+max(dot(n,sun),0.)*.25,0.,1.));
  vec3 c=mix(body,env(r)*.92,clamp(f*1.25+.04,0.,1.));
  c+=vec3(1.,.86,.62)*(pow(max(dot(r,sun),0.),320.)*2.2+pow(max(dot(r,sun),0.),40.)*.22);
  float foam=smoothstep(.92,1.12,h)*noise(p*3.+time*.4)*clamp(1.-d/90.,0.,1.);
  c=mix(c,vec3(.92,.96,.97),foam*.7);
  vec3 haze=env(normalize(vec3(-v.x,.012,-v.z)));
  gl_FragColor=vec4(mix(c,haze,smoothstep(70.,radius,d)),1.);}`.replace('radius',radius.toFixed(1))});
 const o=add(g,new THREE.CircleGeometry(radius,96),mm,0,y,0);o.rotation.x=-Math.PI/2;o.onBeforeRender=()=>{mm.uniforms.time.value=performance.now()/1000};return o}
function terrace(){
 const V3=(a,b,c)=>new THREE.Vector3(a,b,c);
 const g=new THREE.Group(),T=THREE;let n=5;const R=()=>(n=(n*16807)%2147483647)/2147483647;
 const sky=realSky([5,7,-14]),env=sky.clone();env.needsUpdate=true;env.mapping=T.EquirectangularReflectionMapping;
 const m=o=>new T.MeshStandardMaterial(Object.assign({roughness:.75},o)),c=(h,r=.8,k=0)=>m({color:col(h),roughness:r,metalness:k});
 const B=(w,h,d,mm,x,y,z)=>cast(g,new T.BoxGeometry(w,h,d),mm,x,y,z);
 skyDome(g,sky,300);
 realSea(g,sky,V3(10,14,-28),-3,290);
 const deckT=canvasTex(512,512,x=>{for(let i=0;i<12;i++){x.fillStyle=`hsl(${26+R()*8},${34+R()*10}%,${42+R()*12}%)`;x.fillRect(i*42.7,0,42.7,512);for(let j=0;j<60;j++){x.fillStyle=`rgba(50,28,10,${R()*.16})`;x.fillRect(i*42.7+R()*42,R()*512,1,40+R()*120)}x.fillStyle='#0007';x.fillRect(i*42.7,0,3,512)}},3);
 const deck=m({map:deckT,bumpMap:deckT,bumpScale:.02,roughness:.6}),stone=c('#e8e1d2',.55);
 /* deck built around a sunken pool */
 B(24,3,9,deck,0,-1.5,6.5);B(24,3,2,deck,0,-1.5,-9);[-8.5,8.5].forEach(x=>B(7,3,10,deck,x,-1.5,-3));
 const tiles=a=>{const t=canvasTex(512,512,x=>{x.fillStyle='#c9dede';x.fillRect(0,0,512,512);for(let i=0;i<256;i++){const u=i%16*32+2,v=(i/16|0)*32+2,q=x.createLinearGradient(u,v,u+28,v+28),h=188+R()*20,l=34+R()*22;q.addColorStop(0,`hsl(${h},66%,${l+14}%)`);q.addColorStop(.4,`hsl(${h},68%,${l}%)`);q.addColorStop(1,`hsl(${h},70%,${l-9}%)`);x.fillStyle=q;x.fillRect(u,v,28,28)}},a);return m({map:t,bumpMap:t,bumpScale:.012,roughness:.2,envMap:env,envMapIntensity:.25})};
 B(10,.2,10,tiles(5),0,-1.5,-3);const side=tiles(2);[-7.98,1.98].forEach(z=>B(10,1.4,.05,side,0,-.7,z));[-4.98,4.98].forEach(x=>B(.05,1.4,10,side,x,-.7,-3));
 [0,1,2].forEach(i=>B(3,1.2-i*.35,.45,stone,0,-.8-i*.17,1.72-i*.45));
 /* moving caustic light on the tiles */
 const caus=canvasTex(256,256,x=>{const im=x.createImageData(256,256),pts=[];for(let i=0;i<30;i++)pts.push([R()*256,R()*256]);
  for(let b=0;b<256;b++)for(let a=0;a<256;a++){let d1=1e9,d2=1e9;for(const q of pts){let u=Math.abs(a-q[0]),v=Math.abs(b-q[1]);u=Math.min(u,256-u);v=Math.min(v,256-v);const d=u*u+v*v;if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d}
   const l=Math.pow(Math.max(0,1-(Math.sqrt(d2)-Math.sqrt(d1))/13),2.4)*255,k=(b*256+a)*4;im.data[k]=l*.75;im.data[k+1]=l;im.data[k+2]=l;im.data[k+3]=255}x.putImageData(im,0,0)},3);
 const glowNet=new T.MeshBasicMaterial({map:caus,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false});
 const net=add(g,new T.PlaneGeometry(10,10),glowNet,0,-1.385,-3);net.rotation.x=-Math.PI/2;
 net.onBeforeRender=()=>{const t=performance.now()/1000;caus.offset.set(Math.sin(t*.23)*.15+t*.012,Math.cos(t*.19)*.15)};
 [[0,-7.94,0],[-4.94,-3,Math.PI/2],[4.94,-3,-Math.PI/2]].forEach(([x,z,r])=>{add(g,new T.PlaneGeometry(10,1.25),glowNet,x,-.76,z).rotation.y=r});
 /* water: rippled surface with sky reflection, depth tint and sun glitter */
 const water=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},sky:{value:sky},sun:{value:V3(10,14,-28).normalize()}},
  vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`uniform float t;uniform sampler2D sky;uniform vec3 sun;varying vec3 w;
   vec2 wave(vec2 p,vec2 d,float f,float s,float a){return d*cos(dot(p,d)*f+t*s)*a;}
   void main(){vec2 p=w.xz;p+=.18*vec2(sin(p.y*1.7+t*.6),cos(p.x*1.4-t*.5));
    vec2 g=wave(p,vec2(.8,.6),2.3,1.4,.035)+wave(p,vec2(-.55,.83),3.7,1.9,.027)+wave(p,vec2(.2,-.98),6.1,2.6,.018)+wave(p,vec2(-.93,-.37),9.7,3.3,.012)+wave(p,vec2(.99,.1),15.,4.1,.007);
    vec3 n=normalize(vec3(-g.x,1.,-g.y)),e=normalize(cameraPosition-w),r=reflect(-e,n);r.y=abs(r.y);
    vec2 uv=vec2(fract(atan(r.z,-r.x)/6.28318),1.-acos(clamp(r.y,-1.,1.))/3.14159);
    float f=.03+.97*pow(1.-max(dot(n,e),0.),5.);
    vec3 deep=mix(vec3(.20,.72,.78),vec3(.02,.34,.47),clamp(1.-e.y*1.6,0.,1.));
    vec3 c=mix(deep,texture2D(sky,uv).rgb,clamp(f*1.5,0.,1.));
    float glint=pow(max(dot(r,sun),0.),260.);
    gl_FragColor=vec4(c+vec3(1.,.95,.8)*glint*1.6,clamp(.34+f*.8+glint,0.,.96));}`});
 const surf=add(g,new T.PlaneGeometry(10,10),water,0,-.14,-3);surf.rotation.x=-Math.PI/2;surf.renderOrder=2;
 surf.onBeforeRender=()=>{water.uniforms.t.value=performance.now()/1000};
 /* wet tile line, drain grille and chrome ladder */
 const chrome=m({color:col('#eef2f4'),metalness:1,roughness:.12,envMap:env}),navy=c('#12495c',.2);
 [-7.95,1.95].forEach(z=>B(10,.14,.04,navy,0,-.08,z));[-4.95,4.95].forEach(x=>B(.04,.14,10,navy,x,-.08,-3));
 for(let x=-5;x<=5;x+=.14)B(.07,.02,.22,stone,x,.015,-8.55);
 [-3.9,-3.3].forEach(z=>{const a=cast(g,new T.TorusGeometry(.34,.035,10,32,Math.PI),chrome,4.9,.42,z);cast(g,new T.CylinderGeometry(.035,.035,1.5,12),chrome,4.56,-.33,z);cast(g,new T.CylinderGeometry(.035,.035,.42,12),chrome,5.24,.21,z)});
 [-.4,-.7,-1].forEach(y=>B(.14,.04,.6,chrome,4.56,y,-3.6));
 const travertine=canvasTex(256,256,x=>{x.fillStyle='#e6dcc8';x.fillRect(0,0,256,256);for(let i=0;i<2600;i++){x.fillStyle=R()<.6?`rgba(150,128,96,${R()*.22})`:'#ffffff2a';x.fillRect(R()*256,R()*256,1+R()*(i<300?14:3),1+R()*2)}});
 const cope=m({map:travertine,bumpMap:travertine,bumpScale:.015,roughness:.5});
 for(let i=0;i<11;i++){const x=-5.2+i*1.04;[-8.2,2.2].forEach(z=>cushion(g,1.02,.14,.55,.06,cope,x,.05,z))}
 for(let i=0;i<10;i++){const z=-7.45+i*.99;[-5.2,5.2].forEach(x=>cushion(g,.55,.14,.975,.06,cope,x,.05,z))}
 const bench=tiles(1);B(10,.7,.6,bench,0,-1.05,-7.66);B(10,.06,.66,cope,0,-.68,-7.64);
 [-3,0,3].forEach(x=>{add(g,new T.CircleGeometry(.13,32),new T.MeshBasicMaterial({color:'#eaffff'}),x,-.48,-7.93);
  const h=add(g,new T.CircleGeometry(.6,32),new T.MeshBasicMaterial({map:canvasTex(128,128,q=>{const r=q.createRadialGradient(64,64,6,64,64,64);r.addColorStop(0,'#bff8ff');r.addColorStop(1,'#000');q.fillStyle=r;q.fillRect(0,0,128,128)}),transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.7}),x,-.48,-7.92);
  cast(g,new T.TorusGeometry(.14,.022,10,32),m({color:col('#dfe6e8'),metalness:1,roughness:.2,envMap:env}),x,-.48,-7.92)});
 const steel=m({color:col('#eef2f4'),metalness:1,roughness:.1,envMap:env});
 cast(g,new T.TubeGeometry(new T.CatmullRomCurve3([V3(-1.25,.05,2.25),V3(-1.25,.8,2.1),V3(-1.25,.72,1.6),V3(-1.25,-.1,.95),V3(-1.25,-.9,.55)]),48,.032,12),steel,0,0,0);
 const wood=c('#6b4a30',.5),cloth=c('#f1ece0',1),accent=c('#2f6f76',1);
 [-1,1].forEach(f=>[-4,-.6].forEach(z=>{const x=f*6.6;B(.95,.1,2,wood,x,.34,z);[-.4,.4].forEach(a=>[-.85,.85].forEach(b=>B(.08,.3,.08,wood,x+a,.15,z+b)));
  pillow(g,.85,1.4,.2,cloth,x,.48,z-.25).rotation.x=Math.PI/2;pillow(g,.85,.85,.2,cloth,x,.72,z+.75).rotation.x=.95;pillow(g,.6,.3,.18,accent,x,.95,z+.82).rotation.x=.95}));
 /* parasols: eight sagging fabric panels, scalloped valance, ribs, struts, hub and weighted base */
 const canvasT=canvasTex(128,128,q=>{q.fillStyle='#f1e8d4';q.fillRect(0,0,128,128);for(let i=0;i<128;i+=2){q.fillStyle=i%4?'#8a735012':'#ffffff30';q.fillRect(i,0,1,128);q.fillRect(0,i,128,1)}},3);
 const fabricTop=m({map:canvasT,bumpMap:canvasT,bumpScale:.008,roughness:.92,side:T.DoubleSide,emissive:col('#f1e3c4'),emissiveIntensity:.12});
 const teak=c('#8a5c38',.45),brassy=c('#c9a45c',.3,.9),base=c('#3b3d3e',.7,.3);
 const R0=1.75,TOP=3.12,DROP=.62,N=8;
 const at=(k,r,t)=>{const a0=k/N*Math.PI*2,a1=(k+1)/N*Math.PI*2,sag=Math.sin(Math.PI*t),
   px=Math.cos(a0)+(Math.cos(a1)-Math.cos(a0))*t,pz=Math.sin(a0)+(Math.sin(a1)-Math.sin(a0))*t,
   len=Math.hypot(px,pz),out=(t<.5?len+(1-len)*(1-2*t):len+(1-len)*(2*t-1))*r*R0/len;
  return V3(px*out,TOP-DROP*Math.pow(r,1.5)-.07*sag*r,pz*out)};
 const sheet=(nu,nv,f)=>{const pos=[],uv=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=f(i/nu,j/nv);pos.push(p.x,p.y,p.z);uv.push(i/nu,j/nv)}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;ix.push(a,b,a+1,a+1,b,b+1)}
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));q.setIndex(ix);q.computeVertexNormals();return q};
 const stick=(a,b,r,mm,x,z)=>{const d=b.clone().sub(a),o=cast(g,new T.CylinderGeometry(r,r,d.length(),8),mm,x+(a.x+b.x)/2,(a.y+b.y)/2,z+(a.z+b.z)/2);o.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize())};
 [-7.9,7.9].forEach(x=>{const z=-2.3;
  for(let k=0;k<N;k++){
   cast(g,sheet(14,14,(t,r)=>at(k,.03+.97*r,t)),fabricTop,x,0,z);
   cast(g,sheet(14,2,(t,v)=>{const p=at(k,1,t);p.y-=v*(.11+.07*Math.sin(Math.PI*t));return p}),fabricTop,x,0,z);
   const rib=[0,.25,.5,.75,1].map(r=>at(k,r,0).add(V3(0,-.025,0)));
   cast(g,new T.TubeGeometry(new T.CatmullRomCurve3(rib),20,.016,6),teak,x,0,z);
   const mid=at(k,.52,0);mid.y-=.04;stick(V3(0,2.2,0),mid,.012,teak,x,z)}
  cast(g,new T.CylinderGeometry(.042,.042,3.1,16),teak,x,1.55,z);
  [2.2,TOP-.07].forEach(y=>cast(g,new T.CylinderGeometry(.08,.08,.1,16),brassy,x,y,z));
  cast(g,new T.SphereGeometry(.065,16,12),brassy,x,TOP+.07,z);
  cast(g,new T.CylinderGeometry(.34,.4,.09,32),base,x,.045,z);cast(g,new T.CylinderGeometry(.07,.09,.28,16),brassy,x,.23,z)});
 [[-3.4,4.2],[3.4,4.2],[-9.5,1.5],[9.5,1.5],[-6,-9],[6,-9]].forEach(a=>plant(g,a[0],a[1],1.15));
 /* coconut palms; two lean into the view beyond the pool */
 [[-7.6,-9.2,4.4,1.1],[7.8,-9.4,4.9,-1.3],[-11,-6,5.6,.7],[11.2,-5,5.2,-.8],[-11,5,5.4,.9],[11,5.5,5,-.9]].forEach((a,i)=>coconutPalm(g,a[0],a[1],a[2],a[3],i+3));
 B(24,.9,.03,m({color:col('#d5eef2'),transparent:true,opacity:.2,roughness:.05,envMap:env}),0,.45,-10);B(24,.07,.1,c('#c9a45c',.25,.9),0,.93,-10);
 g.add(new T.HemisphereLight(0xd8ecff,0x8a6a48,.65));
 const sun=new T.DirectionalLight(0xffedcf,1.3);sun.position.set(10,14,-28);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,far:50});sun.shadow.bias=-.0004;g.add(sun);
 return g;
}
function suite(wall="#e7dfd0",back="#3f7377",royal=false){
 const g=new T.Group();let n=11;const R=()=>(n=(n*16807)%2147483647)/2147483647;
 const tex=(w,h,draw,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t};
 const speckles=suite.cache||(suite.cache={});
 const noise=(base,rx,ry,a=.05)=>{const k=base+a;if(!speckles[k]){const q=speckles[k]=document.createElement('canvas');q.width=q.height=256;const x=q.getContext('2d');x.fillStyle=base;x.fillRect(0,0,256,256);
  for(const [rgb,f] of [['0,0,0',1],['255,255,255',2]])for(let l=1;l<=4;l++){x.fillStyle=`rgba(${rgb},${a*f*l/4.5})`;for(let i=0;i<550;i++)x.fillRect(R()*256,R()*256,2,2)}}
  return tex(256,256,x=>x.drawImage(speckles[k],0,0),rx,ry)};
 const m=(o)=>new T.MeshStandardMaterial(Object.assign({roughness:.8},o)),c=(hex,r=.8,k=0)=>m({color:col(hex),roughness:r,metalness:k});
 const fabric=(hex,r=4)=>m({map:noise(hex,r,r,.09),roughness:1}),plaster=hex=>m({map:noise(hex,3,2),roughness:.95});
 const planks=tex(512,512,x=>{for(let r=0;r<10;r++){let p=-R()*300;while(p<512){const l=200+R()*200;x.fillStyle=`hsl(${25+R()*7},${36+R()*10}%,${34+R()*12}%)`;x.fillRect(p,r*51.2,l,51.2);for(let i=0;i<26;i++){x.fillStyle=`rgba(50,25,8,${R()*.18})`;x.fillRect(p+R()*l*.5,r*51.2+R()*51,l*R()*.6,1)}x.fillStyle='#0006';x.fillRect(p,r*51.2,2,51.2);p+=l}x.fillStyle='#0005';x.fillRect(0,r*51.2,512,1.5)}},3,3);
 const floor=m({map:planks,roughness:.35}),walnut=m({map:noise('#5b3d29',1,3,.14),roughness:.45}),linen=fabric('#f4f1ea'),brass=c('#c9a45c',.25,.9),dark=c('#2b2a28',.4,.6);
 const put=(geo,mm,x,y,z,cast=true)=>{const o=add(g,geo,mm,x,y,z);o.castShadow=cast;o.receiveShadow=true;return o};
 const B=(w,h,d,mm,x,y,z,cast)=>put(new T.BoxGeometry(w,h,d),mm,x,y,z,cast);
 const soft=(w,h,d,r,mm,x,y,z)=>{const s=new T.Shape(),a=w/2-r,b=h/2-r;s.absarc(a,b,r,0,Math.PI/2);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.absarc(-a,-b,r,Math.PI,Math.PI*1.5);s.absarc(a,-b,r,Math.PI*1.5,Math.PI*2);
  const e=Math.min(r,d/2.2),q=new T.ExtrudeGeometry(s,{depth:d-2*e,bevelSize:e*.6,bevelOffset:-e*.6,bevelThickness:e,bevelSegments:4,curveSegments:8});q.translate(0,0,-d/2+e);
  const uv=q.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.5,uv.getY(i)*.5);return put(q,mm,x,y,z)};
 const rod=(a,b,h,mm,x,y,z,s=24)=>put(new T.CylinderGeometry(a,b,h,s),mm,x,y,z);
 const blot=tex(128,128,x=>{const q=x.createRadialGradient(64,64,8,64,64,64);q.addColorStop(0,'#000c');q.addColorStop(1,'#0000');x.fillStyle=q;x.fillRect(0,0,128,128)});
 const shade=(w,d,x,z)=>{const o=add(g,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:blot,transparent:true,opacity:.55,depthWrite:false}),x,.035,z);o.rotation.x=-Math.PI/2};

 /* evening sky and sun */
 const sky=realSky([45,32,-270],true);skyDome(g,sky,300);
 realSea(g,sky,new T.Vector3(45,32,-270),-6,290);

 const env=sky.clone();env.needsUpdate=true;env.mapping=T.EquirectangularReflectionMapping;
 [floor,walnut,brass,dark].forEach(q=>{q.envMap=env;q.envMapIntensity=q===brass||q===dark?1:.22});
 [floor,walnut,linen].forEach(q=>{q.bumpMap=q.map;q.bumpScale=q===floor?.008:.015});

 /* shell */
 B(12,.2,12,floor,0,-.1,0,false);B(12,.2,12,plaster('#f3efe7'),0,4.1,0);
 /* the presidential suite opens into a room on each side */
 [-6,6].forEach(x=>{if(!royal)return B(.2,4,12,plaster(wall),x,2,0);[-4.35,4.35].forEach(z=>B(.2,4,3.3,plaster(wall),x,2,z));B(.2,.6,5.4,plaster(wall),x,3.7,0);[-2.7,2.7].forEach(z=>B(.3,3.4,.14,walnut,x,1.7,z));B(.3,.14,5.54,walnut,x,3.4,0)});B(12,4,.2,plaster(back),0,2,6);
 [-5,5].forEach(x=>B(2,4,.25,plaster(wall),x,2,-6));B(8,.5,.25,plaster(wall),0,3.75,-6);
 [-4,-1.33,1.33,4].forEach(x=>B(.07,3.5,.12,dark,x,1.75,-6));[.04,3.48].forEach(y=>B(8,.08,.14,dark,0,y,-6));
 [-5.89,5.89].forEach(x=>(royal?[-4.35,4.35]:[0]).forEach(z=>B(.03,.14,royal?3.3:12,walnut,x,.07,z)));
 B(12,.15,2.4,walnut,0,-.14,-7.3);B(12,.95,.02,new T.MeshStandardMaterial({color:col('#d5eef2'),transparent:true,opacity:.18,roughness:.05}),0,.45,-8.4,false);B(12,.06,.1,brass,0,.96,-8.4);
 /* pleated curtains */
 const drape=m({map:noise('#e9e0cd',3,6,.1),roughness:1,side:T.DoubleSide});
 [-4.45,4.45].forEach(x=>{const q=new T.PlaneGeometry(1.7,3.9,60,1),p=q.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*22)*.09);q.computeVertexNormals();put(q,drape,x,1.96,-5.7)});
 B(11,.06,.12,brass,0,3.93,-5.7);
 [-3,0,3].forEach(x=>[-3,.5,3.5].forEach(z=>{const o=add(g,new T.CircleGeometry(.11,20),glow('#fff1d2'),x,3.99,z);o.rotation.x=Math.PI/2}));

 /* bed with fluted headboard */
 shade(4.8,4.2,0,4);
 soft(3.7,.4,3.2,.08,walnut,0,.28,3.9);soft(3.4,.42,3,.18,linen,0,.66,3.85);
 /* draped quilt: rounds over the mattress edges and falls in soft folds */
 const drapeOn=(z0,z1,foot,lift,hang,mm)=>{const a=1.7,r=.11,arc=r*Math.PI/2,q=new T.PlaneGeometry(1,1,150,110),p=q.attributes.position,uv=q.attributes.uv;
  for(let i=0;i<p.count;i++){const U=(uv.getX(i)-.5)*2*(a+hang),V=z0-(foot?hang:0)+uv.getY(i)*(z1-z0+(foot?hang:0));
   const ex=Math.max(0,Math.abs(U)-a),ez=foot?Math.max(0,z0-V):0,e=Math.hypot(ex,ez),sx=Math.sign(U);
   let x=Math.max(-a,Math.min(a,U)),z=foot?Math.max(z0,V):V,y=.9+lift;
   const puff=.028*Math.pow(Math.abs(Math.sin(U*4.6)*Math.sin((V-z0)*4.6)),.35),crease=Math.sin(U*3.1+V*5.3)*.014+Math.sin(U*8.7-V*6.1)*.007+Math.sin(U*1.7-V*2.3)*.018;
   if(e>0){const nx=sx*ex/e,nz=-ez/e,t=Math.min(e,arc)/r,down=Math.max(0,e-arc),along=ex>ez?V:U,fold=(Math.sin(along*11+Math.sin(along*3.7)*2)*.055+.035)*Math.min(1,down*2.6),out=r*Math.sin(t)+fold+lift;
    x+=nx*out;z+=nz*out;y-=r*(1-Math.cos(t))+down*(.98-Math.abs(fold))}
   else y+=puff+crease;
   p.setXYZ(i,x,y,z);uv.setXY(i,U*.6,V*.6)}
  q.computeVertexNormals();return put(q,mm,0,0,0)};
 const stitched=tex(256,256,x=>{x.fillStyle='#f6f3ec';x.fillRect(0,0,256,256);for(let i=0;i<7000;i++){x.fillStyle=R()<.5?'#00000008':'#ffffff22';x.fillRect(R()*256,R()*256,2,2)}});
 const quilt=m({map:stitched,bumpMap:stitched,bumpScale:.02,roughness:.92,side:T.DoubleSide}),knit=tex(256,256,x=>{x.fillStyle='#b0803c';x.fillRect(0,0,256,256);for(let a=0;a<256;a+=8)for(let b=0;b<256;b+=8){x.strokeStyle=R()<.5?'#d6a766':'#8a5f28';x.lineWidth=3;x.beginPath();x.moveTo(a,b);x.lineTo(a+4,b+7);x.lineTo(a+8,b);x.stroke()}},2,2);
 drapeOn(2.35,4.5,true,0,.62,quilt);
 drapeOn(2.62,3.3,false,.04,.5,m({map:knit,bumpMap:knit,bumpScale:.03,roughness:1,side:T.DoubleSide}));
 /* turned-down edge and the sheet beneath it */
 cushion(g,3.56,.13,.36,.062,quilt,0,.97,4.48,.025);
 cushion(g,3.42,.04,.95,.018,linen,0,.885,4.98);
 [-.85,.85].forEach(x=>{pillow(g,1.5,.75,.42,linen,x,1.27,5.38).rotation.x=.3;pillow(g,1.05,.55,.3,linen,x*.95,1.16,5.05).rotation.x=.38;pillow(g,.72,.45,.24,fabric(back),x*.55,1.12,4.75).rotation.x=.45});
 B(6,2.3,.08,walnut,0,1.15,5.85);for(let x=-2.1;x<=2.11;x+=.3)soft(.28,1.75,.18,.11,fabric('#c8b496'),x,1.35,5.74);
 [-2.6,2.6].forEach(x=>{shade(1.4,1.2,x,5.1);soft(.95,.45,.75,.04,walnut,x,.42,5.2);[-.36,.36].forEach(a=>rod(.025,.025,.2,brass,x+a,.1,5.2));
  rod(.11,.15,.32,brass,x,.83,5.2);const s=rod(.24,.34,.4,new T.MeshBasicMaterial({color:col('#ffe2ad'),side:T.DoubleSide}),x,1.22,5.2);s.castShadow=false;
  const l=new T.PointLight(0xffb866,.55,6,2);l.position.set(x,1.35,4.9);g.add(l)});

 /* lounge by the window */
 B(5.4,.025,3.6,m({map:tex(512,340,x=>{x.fillStyle='#d8ccb4';x.fillRect(0,0,512,340);x.strokeStyle='#8d7a5c';x.lineWidth=5;[18,34].forEach(i=>x.strokeRect(i,i,512-2*i,340-2*i));for(let i=0;i<9000;i++){x.fillStyle=R()<.5?'#0001':'#fff3';x.fillRect(R()*512,R()*340,2,3)}}),roughness:1}),0,.015,-3.1,false);
 const seat=fabric('#d9d0bd');
 const weave=m({color:col('#d8cdb8'),map:noise('#f4f0e8',5,5,.16),roughness:1});weave.bumpMap=weave.map;weave.bumpScale=.02;
 [-1,1].forEach(f=>{shade(1.9,1.8,f*1.85,-3.2);const a=sofa(g,1,weave,walnut,f*1.85,-3.2,-f*1.15);pillow(a,.55,.42,.2,fabric(back),0,.86,-.1).rotation.x=-.25});
 if(!royal){shade(2,4,-4.9,.2);const a=sofa(g,3,weave,walnut,-5.2,.2,Math.PI/2);[-.95,.95].forEach(px=>{const q=pillow(a,.56,.46,.2,fabric(px<0?back:'#b0803c'),px,.86,-.08);q.rotation.set(-.26,0,px*.12)})}
 /* marble coffee tables with styled tops */
 const marble=m({map:tex(512,512,x=>{x.fillStyle='#ece9e3';x.fillRect(0,0,512,512);for(let i=0;i<70;i++){let a=R()*512,b=R()*512;x.strokeStyle=`rgba(${110+R()*40|0},${108+R()*30|0},105,${.08+R()*(i<9?.45:.14)})`;x.lineWidth=.5+R()*(i<9?2.5:1);x.beginPath();x.moveTo(a,b);for(let k=0;k<14;k++){a+=R()*44-12;b+=R()*36-18;x.lineTo(a,b)}x.stroke()}}),roughness:.12,envMap:env,envMapIntensity:.45});
 const china=m({color:col('#f4f1ea'),roughness:.15,envMap:env,envMapIntensity:.4}),paper=c('#eee7d8',.9),petal=c('#f2d9d0',.7),stalk=c('#4c6b33'),coffee=c('#3a2214',.2),wood=walnut;
 const turned=(pts,mm,x,y,z)=>put(new T.LatheGeometry(pts.map(a=>new T.Vector2(a[0],a[1])),64),mm,x,y,z);
 const table=(x,z)=>{shade(1.7,1.7,x,z);
  turned([[0,0],[.6,0],[.63,.012],[.64,.033],[.63,.054],[.6,.066],[0,.066]],marble,x,.47,z);
  turned([[0,0],[.4,0],[.41,.02],[.38,.035],[.1,.05],[.06,.12],[.055,.34],[.09,.42],[.28,.45],[.28,.47],[0,.47]],brass,x,0,z);
  const y=.536;
  [['#24505a',.42,.3,.05,0],['#b0803c',.36,.26,.04,.28]].reduce((h,[hue,w,d,t,a])=>{const bx=x-.2,bz=z+.14;[[0,hue],[t/2,null],[t-.008,hue]].forEach(([o,cv])=>{B(cv?w:w-.02,cv?.008:t-.016,cv?d:d-.02,cv?c(cv,.55):paper,bx,y+h+(cv?o+.004:o),bz).rotation.y=a});return h+t},0);
  turned([[0,0],[.06,0],[.1,.05],[.11,.11],[.05,.2],[.04,.25],[.055,.27],[.04,.27]],china,x+.17,y,z-.17);
  for(let i=0;i<9;i++){const a=i*2.4,r=.04+(i%3)*.04,e=new T.Vector3(x+.17+Math.cos(a)*r,y+.42+(i%4)*.045,z-.17+Math.sin(a)*r);
   put(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(x+.17,y+.2,z-.17),new T.Vector3(x+.17,e.y-.05,z-.17),e),8,.005,5),stalk,0,0,0);
   put(new T.SphereGeometry(.014,8,6),brass,e.x,e.y,e.z);for(let k=0;k<6;k++){const f=put(new T.SphereGeometry(.028,10,8),petal,e.x+Math.cos(k*1.05)*.03,e.y,e.z+Math.sin(k*1.05)*.03);f.scale.set(1,.45,1)}}
  turned([[0,0],[.09,0],[.11,.008],[.11,.014],[0,.01]],china,x+.24,y,z+.2);
  turned([[0,0],[.04,0],[.055,.02],[.062,.085],[.055,.085],[.048,.025],[0,.02]],china,x+.24,y+.012,z+.2);
  put(new T.CircleGeometry(.053,32),coffee,x+.24,y+.082,z+.2,false).rotation.x=-Math.PI/2;
  put(new T.TorusGeometry(.027,.007,8,20),china,x+.305,y+.058,z+.2)};
 table(0,-3.3);if(!royal)table(-3.75,.2);

 if(royal){
  const white=c('#f6f3ec',.3),silver=c('#dfe3e6',.2,.9),crystal=m({color:col('#e8f4f6'),transparent:true,opacity:.4,roughness:.05,metalness:.3}),flame=glow('#ffd58a');
  [-1,1].forEach(s=>{const cx=s*8.55;B(4.9,.2,7,floor,cx,-.1,0,false);B(4.9,.2,7,plaster('#f3efe7'),cx,4.1,0,false);B(.2,4,7,plaster(back),s*11,2,0);[-3.5,3.5].forEach(z=>B(4.9,4,.2,plaster(wall),cx,2,z));
   const l=new T.PointLight(0xffdfb0,.7,8,2);l.position.set(s*8.3,3,0);g.add(l);B(.05,1.3,2,brass,s*10.88,2.35,0);B(.03,1.18,1.88,m({map:noise(s<0?'#2f6b66':'#c8a98a',2,2,.25)}),s*10.85,2.35,0)});

  /* dining room: table for six */
  B(3,.02,4.4,fabric('#8f3f34'),-8.5,.015,0,false);B(1.3,.08,3,marble,-8.5,.76,0);[-.95,.95].forEach(z=>{rod(.09,.16,.7,walnut,-8.5,.37,z);rod(.36,.38,.05,walnut,-8.5,.04,z)});
  const chair=(x,z,turn)=>{const q=new T.Group();cushion(q,.56,.12,.54,.05,fabric('#d9d0bd'),0,.48,0,.02);cushion(q,.54,.66,.1,.045,fabric('#24503c'),0,.91,-.26).rotation.x=-.08;
   [-.23,.23].forEach(a=>[-.22,.22].forEach(b=>cast(q,new T.CylinderGeometry(.028,.018,.43,10),walnut,a,.215,b)));q.position.set(x,0,z);q.rotation.y=turn;g.add(q)};
  const setting=(x,z)=>{rod(.17,.15,.015,white,x,.808,z,32);rod(.11,.1,.012,brass,x,.821,z,32);rod(.04,.04,.008,crystal,x+.2,.804,z+.14);rod(.006,.006,.1,crystal,x+.2,.855,z+.14);rod(.045,.02,.09,crystal,x+.2,.95,z+.14);B(.02,.006,.22,silver,x,.804,z+.23)};
  [-.9,0,.9].forEach(z=>[-1,1].forEach(f=>{chair(-8.5+f*.92,z,-f*Math.PI/2);setting(-8.5+f*.38,z)}));
  [-.45,.45].forEach(z=>{rod(.07,.09,.03,brass,-8.5,.815,z);rod(.012,.012,.28,brass,-8.5,.96,z);rod(.025,.025,.16,white,-8.5,1.18,z);put(new T.SphereGeometry(.022,8,8),flame,-8.5,1.29,z,false).scale.y=1.8});
  rod(.012,.012,1.2,brass,-8.5,3.4,0);[[.62,2.8],[.36,3.05]].forEach(([r,y])=>{put(new T.TorusGeometry(r,.022,8,48),brass,-8.5,y,0,false).rotation.x=Math.PI/2;for(let i=0;i<14;i++){const a=i/14*6.283;put(new T.SphereGeometry(.045,10,8),flame,-8.5+Math.cos(a)*r,y+.06,Math.sin(a)*r,false);put(new T.ConeGeometry(.025,.16,6),crystal,-8.5+Math.cos(a)*r,y-.1,Math.sin(a)*r,false).rotation.x=Math.PI}});

  /* second bedroom: head of the bed against the far wall */
  const bed=new T.Group();bed.position.set(9.55,0,0);bed.rotation.y=Math.PI/2;g.add(bed);
  cushion(bed,2.3,.34,2.5,.06,walnut,0,.24,0);cushion(bed,2.16,.34,2.38,.14,linen,0,.56,-.02);cushion(bed,2.26,.14,1.65,.07,white,0,.74,-.45,.05);cushion(bed,2.3,.05,.5,.024,fabric(back),0,.84,-.85);
  [-.52,.52].forEach(x=>{pillow(bed,.95,.55,.3,linen,x,1,.95).rotation.x=.35;pillow(bed,.55,.38,.2,fabric('#24503c'),x,.95,.65).rotation.x=.45});
  cushion(bed,2.7,1.5,.16,.07,fabric('#c8b496'),0,1.05,1.3);
  [-1.65,1.65].forEach(z=>{B(.6,.55,.55,walnut,10.5,.28,z);rod(.05,.11,.34,brass,10.5,.73,z);rod(.17,.25,.3,m({color:col('#f6e3bd'),emissive:col('#ffcf85'),emissiveIntensity:.7,side:T.DoubleSide}),10.5,1.05,z)});
  B(2.8,.02,3.4,fabric('#d8ccb4'),8.7,.015,0,false);

  /* concierge desk, front right, facing the centre of the suite */
  const desk=new T.Group();desk.position.set(4.75,0,-3.55);desk.rotation.y=Math.atan2(-4.75,3.55);g.add(desk);
  const D=(w,h,d,mm,x,y,z)=>cast(desk,new T.BoxGeometry(w,h,d),mm,x,y,z);
  D(1.7,1,.6,walnut,0,.5,0);D(1.86,.07,.74,marble,0,1.04,0);D(1.72,.05,.62,brass,0,.08,0);for(let x=-.78;x<=.8;x+=.13)D(.045,.86,.03,walnut,x,.53,.31);
  const sign=tex(512,128,x=>{x.fillStyle='#142b22';x.fillRect(0,0,512,128);x.strokeStyle='#d9c089';x.lineWidth=6;x.strokeRect(8,8,496,112);x.fillStyle='#ecd59c';x.font='54px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText('CONCIERGE',256,68)});
  cast(desk,new T.PlaneGeometry(1.1,.275),m({map:sign,roughness:.4}),0,.68,.335);
  cast(desk,new T.CylinderGeometry(.09,.1,.02,24),walnut,.45,1.085,.12);cast(desk,new T.SphereGeometry(.075,24,12,0,6.3,0,1.57),brass,.45,1.095,.12);cast(desk,new T.SphereGeometry(.018,10,8),brass,.45,1.18,.12);
  D(.34,.03,.26,fabric('#24503c'),0,1.09,.08);D(.3,.012,.22,white,0,1.112,.08);
  cast(desk,new T.CylinderGeometry(.09,.11,.03,20),brass,-.6,1.09,0);cast(desk,new T.CylinderGeometry(.014,.014,.34,10),brass,-.6,1.27,0);cast(desk,new T.CylinderGeometry(.1,.17,.17,24,1,true),m({color:col('#f6e3bd'),emissive:col('#ffcf85'),emissiveIntensity:.7,side:T.DoubleSide}),-.6,1.5,0);
 }

 /* art and planters */
 const art=m({map:tex(512,340,x=>{const q=x.createLinearGradient(0,0,0,340);q.addColorStop(0,'#e9d9bd');q.addColorStop(.6,'#c98f66');q.addColorStop(.62,'#3f7377');q.addColorStop(1,'#173a44');x.fillStyle=q;x.fillRect(0,0,512,340);for(let i=0;i<500;i++){x.fillStyle=`rgba(255,240,215,${R()*.2})`;x.fillRect(R()*512,190+R()*150,10+R()*60,2)}x.fillStyle='#f6e7c4';x.beginPath();x.arc(340,120,42,0,6.3);x.fill()})});
 if(!royal)[-1,1].forEach(s=>{B(.06,1.6,2.5,walnut,s*5.86,2.2,.3);const p=put(new T.PlaneGeometry(2.3,1.42),art,s*5.82,2.2,.3);p.rotation.y=-s*Math.PI/2});
 const leaf=c('#2f6b3c',.55);leaf.side=T.DoubleSide;
 (royal?[-4.9]:[-4.9,4.9]).forEach(x=>{shade(1.5,1.5,x,-4.6);plant(g,x,-4.6,1.1)});

 /* daylight through the glazing plus soft fill */
 g.add(new T.HemisphereLight(0xfff4e6,0x8a6f55,.55));
 const sun=new T.DirectionalLight(0xffd6a0,1.1);sun.position.set(5,6.5,-14);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,far:40});sun.shadow.bias=-.0004;sun.shadow.radius=4;g.add(sun);
 const fill=new T.PointLight(0xfff0dc,.4,16,2);fill.position.set(0,3.4,.5);fill.castShadow=true;fill.shadow.mapSize.set(1024,1024);fill.shadow.bias=-.002;fill.shadow.radius=6;g.add(fill);
 return g;
}
function hall(floor,wall){const g=new T.Group();sky(g);sea(g,-6);
 box(g,16,.2,16,floor,0,-.1,0);box(g,16,.2,16,'#f1ede4',0,5.1,0);
 [-8,8].forEach(x=>box(g,.2,5,16,wall,x,2.5,0));box(g,16,5,.2,wall,0,2.5,8);
 for(let x=-8;x<=8;x+=4)box(g,.35,5,.35,'#b99a5b',x,2.5,-8);
 [-5,5].forEach(x=>[-4,4].forEach(z=>{add(g,new T.SphereGeometry(.3,12,8),glow('#ffe0a8'),x,4.3,z);const l=new T.PointLight(0xffc27a,.35,10);l.position.set(x,4,z);g.add(l)}));
 return g}
function lobby(){const g=hall('#d8cfbb','#24503c');box(g,5,1.2,1,'#6b4a33',0,.6,5.5);box(g,5.2,.1,1.2,'#d9c089',0,1.25,5.5);
 [-5,5].forEach(x=>{box(g,1.4,.6,3.5,'#e9e2d0',x,.4,0);cyl(g,.5,.4,.8,'#b99a5b',x,.4,5);add(g,new T.SphereGeometry(.9,12,10),mat('#2f6b3c'),x,1.5,5)});return g}
function dining(){
 const T=THREE,g=new T.Group();let n=23;const R=()=>(n=(n*16807)%2147483647)/2147483647;
 const m=o=>new T.MeshStandardMaterial(Object.assign({roughness:.8},o)),c=(h,r=.8,k=0)=>m({color:col(h),roughness:r,metalness:k});
 const V2=(a,b)=>new T.Vector2(a,b),V3=(a,b,d)=>new T.Vector3(a,b,d);
 const B=(w,h,d,mm,x,y,z,p=g)=>cast(p,new T.BoxGeometry(w,h,d),mm,x,y,z),cy=(a,b,h,mm,x,y,z,p=g,s=20)=>cast(p,new T.CylinderGeometry(a,b,h,s),mm,x,y,z);
 const lathe=(pts,mm,x,y,z,p)=>cast(p,new T.LatheGeometry(pts.map(a=>V2(a[0],a[1])),40),mm,x,y,z);
 const sky=realSky([60,48,-270],true);skyDome(g,sky,300).material.color.set('#a9b0c9');
 /* soft halo shared by bulbs and candles */
 const haloMap=canvasTex(128,128,x=>{const q=x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,226,170,1)');q.addColorStop(.12,'rgba(255,190,100,.55)');q.addColorStop(.4,'rgba(255,150,60,.13)');q.addColorStop(1,'rgba(255,140,50,0)');x.fillStyle=q;x.fillRect(0,0,128,128)});
 const haloMat=new T.SpriteMaterial({map:haloMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const halo=(p,s,x,y,z)=>{const o=new T.Sprite(haloMat);o.position.set(x,y,z);o.scale.setScalar(s);p.add(o)};realSea(g,sky,V3(60,48,-270),-5,290);
 const env=sky.clone();env.needsUpdate=true;env.mapping=T.EquirectangularReflectionMapping;
 const grain=(base,rx,ry)=>canvasTex(512,512,x=>{x.fillStyle=base;x.fillRect(0,0,512,512);for(let i=0;i<2200;i++){x.fillStyle=R()<.5?`rgba(30,14,4,${R()*.16})`:`rgba(255,225,190,${R()*.08})`;x.fillRect(R()*512,R()*512,20+R()*120,1+R()*2)}for(let i=0;i<512;i+=64){x.fillStyle='#0005';x.fillRect(0,i,512,2)}},1);
 const plank=grain('#6e4a30');plank.repeat.set(3,3);
 const floor=m({map:plank,bumpMap:plank,bumpScale:.008,roughness:.3,envMap:env,envMapIntensity:.2}),walnut=m({map:grain('#4a2f1f'),roughness:.4}),
  plaster=c('#e9dfcd',.95),green=c('#1f4636',.95),linen=m({color:col('#f7f4ec'),roughness:.95,side:T.DoubleSide}),
  velvet=c('#24503c',.9),brass=m({color:col('#c9a45c'),roughness:.25,metalness:.9,envMap:env}),silver=m({color:col('#e6e9ec'),roughness:.18,metalness:1,envMap:env}),
  china=m({color:col('#f8f6f0'),roughness:.12,envMap:env,envMapIntensity:.4}),glass=m({color:col('#eef8fa'),transparent:true,opacity:.28,roughness:.03,metalness:.5,envMap:env,side:T.DoubleSide,depthWrite:false}),
  flame=glow('#ffd58a'),bulb=m({color:col('#f6e3bd'),emissive:col('#ffcf85'),emissiveIntensity:.8,side:T.DoubleSide});
 /* open-air deck over the sea: glass balustrade, coconut palms, festoon lights */
 B(16,3,16,floor,0,-1.5,0);
 [-7.95,7.95].forEach(e=>{B(15.9,.85,.03,glass,0,.45,e);B(15.9,.07,.09,brass,0,.92,e);B(.03,.85,15.9,glass,e,.45,0);B(.09,.07,15.9,brass,e,.92,0);
  for(let a=-7.95;a<=8;a+=2.65){cy(.03,.03,.92,brass,a,.46,e,g,10);cy(.03,.03,.92,brass,e,.46,a,g,10)}});
 [[-7.1,-7.1,4.8,.9],[7.1,-7.1,5.2,-1],[-7.2,0,5.7,.8],[7.2,.5,5.4,-.8],[-7,6.8,5,1],[7,6.8,5.5,-1]].forEach((a,i)=>coconutPalm(g,a[0],a[1],a[2],a[3],i+9));
 /* filament bulbs: black socket, amber glass envelope, glowing wire */
 const socketGeo=new T.CylinderGeometry(.022,.028,.07,10),socketMat=c('#1c1a18',.5,.5),
  bulbGeo=new T.LatheGeometry([[0,0],[.035,.008],[.058,.04],[.06,.07],[.046,.105],[.025,.135],[.022,.155]].map(a=>V2(a[0],a[1])),20),
  bulbGlass=m({color:col('#ffd9a0'),emissive:col('#ff9d3c'),emissiveIntensity:.55,transparent:true,opacity:.55,roughness:.05,metalness:.3,envMap:env,depthWrite:false}),
  filamentGeo=new T.CylinderGeometry(.007,.007,.065,6),filament=new T.MeshBasicMaterial({color:'#fff4d0'});
 const posts=[[-6,-6],[6,-6],[6,5.5],[-6,5.5]];
 posts.forEach(([x,z])=>{cy(.05,.07,3.6,walnut,x,1.8,z);cy(.2,.25,.08,walnut,x,.04,z)});
 [[0,1],[1,2],[2,3],[3,0],[0,2],[1,3]].forEach(([a,b],k)=>{const A=V3(posts[a][0],3.55,posts[a][1]),Z=V3(posts[b][0],3.55,posts[b][1]),mid=A.clone().add(Z).multiplyScalar(.5);mid.y=k>3?2.5+(k-4)*.12:2.65;
  const wire=new T.QuadraticBezierCurve3(A,mid,Z);cast(g,new T.TubeGeometry(wire,40,.008,5),walnut,0,0,0);
  for(let i=1;i<18;i++){const q=wire.getPoint(i/18);
   add(g,socketGeo,socketMat,q.x,q.y-.045,q.z);add(g,bulbGeo,bulbGlass,q.x,q.y-.2,q.z);add(g,filamentGeo,filament,q.x,q.y-.13,q.z);halo(g,.5,q.x,q.y-.13,q.z)}});
 /* woven linen, and flat silverware cut to shape */
 linen.bumpMap=canvasTex(256,256,x=>{x.fillStyle='#888';x.fillRect(0,0,256,256);for(let i=0;i<256;i+=3){x.fillStyle=i%2?'#aaa':'#666';x.fillRect(i,0,1,256);x.fillRect(0,i,256,1)}},4);linen.bumpScale=.006;
 const flat=pts=>{const q=new T.ExtrudeGeometry(new T.Shape(pts.map(a=>V2(a[0]/1000,a[1]/1000))),{depth:.003,bevelThickness:.0015,bevelSize:.0012,bevelSegments:2});q.rotateX(-Math.PI/2);return q};
 const knife=flat([[-6,-100],[6,-100],[7,-10],[11,10],[12,75],[4,108],[-7,95],[-6,-10]]),
  fork=flat([[-5,-100],[5,-100],[4,10],[15,40],[15,105],[10,105],[9,55],[3,55],[3,105],[-3,105],[-3,55],[-9,55],[-10,105],[-15,105],[-15,40],[-4,10]]),
  spoon=flat([[-5,-100],[5,-100],[3,35],[14,50],[20,72],[16,95],[0,108],[-16,95],[-20,72],[-14,50],[-3,35]]);
 /* one chair and one laid table, then copied around the room */
 const chair=new T.Group();cushion(chair,.52,.11,.5,.045,velvet,0,.48,0,.02);cushion(chair,.5,.5,.09,.04,velvet,0,.9,-.25).rotation.x=-.1;
 [-.22,.22].forEach(a=>{cy(.026,.016,.44,walnut,a,.22,.2,chair,10);cy(.026,.018,1.05,walnut,a,.52,-.26,chair,10)});
 const table=new T.Group(),cloth=new T.CylinderGeometry(.72,.8,.56,128,10,true),p=cloth.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),d=Math.max(0,(.28-p.getY(i))/.56),w=Math.sin(a*9+1.3*Math.sin(a*3)),k=1+Math.pow(d,1.3)*(.095*w+.028*Math.sin(a*21+2))+.012*Math.sin(Math.min(1,d*5)*1.57);p.setX(i,x*k);p.setZ(i,z*k);p.setY(i,p.getY(i)+d*d*.028*Math.sin(a*9+2))}cloth.computeVertexNormals();
 cast(table,cloth,linen,0,.48,0);cast(table,new T.CircleGeometry(.72,128),linen,0,.76,0).rotation.x=-Math.PI/2;cy(.07,.09,.5,walnut,0,.25,0,table);cy(.36,.4,.05,walnut,0,.03,0,table);
 for(let i=0;i<4;i++){const s=new T.Group();s.rotation.y=i*Math.PI/2;table.add(s);
  lathe([[0,0],[.1,0],[.155,.018],[.16,.024],[.1,.012],[0,.012]],china,0,.762,.5,s);lathe([[0,0],[.07,0],[.095,.035],[.09,.035],[.065,.01],[0,.01]],china,0,.776,.5,s);
  B(.09,.015,.14,c('#8f3f34',.95),0,.792,.5,s);cast(s,fork,silver,-.215,.766,.5);cast(s,knife,silver,.205,.766,.5);cast(s,spoon,silver,.26,.766,.5);
  lathe([[0,0],[.14,0],[.18,.008],[.182,.012],[.14,.007],[0,.007]],brass,0,.759,.5,s);lathe([[0,0],[.05,0],[.075,.012],[.07,.013],[.045,.006],[0,.006]],china,-.26,.762,.33,s);
  const bun=cast(s,new T.SphereGeometry(.038,14,10),c('#b9813f',.9),-.26,.79,.33);bun.scale.set(1.15,.65,.9);
  lathe([[0,0],[.04,0],[.006,.008],[.005,.095],[.035,.115],[.047,.16],[.038,.215]],glass,.18,.762,.3,s);lathe([[0,0],[.028,0],[.033,.11]],glass,.08,.762,.26,s)}
 lathe([[0,0],[.05,0],[.085,.05],[.075,.11],[.04,.15],[.05,.17]],china,0,.762,0,table);
 for(let i=0;i<14;i++){const a=i*2.4,r=.02+(i%4)*.025,y=.95+(i%3)*.035;cy(.004,.004,.14,velvet,Math.cos(a)*r*.6,y-.05,Math.sin(a)*r*.6,table,5);cast(table,new T.IcosahedronGeometry(.032,1),c(['#f4e6dc','#e7a9a0','#fbf6ee'][i%3],.8),Math.cos(a)*r*1.5,y+.03,Math.sin(a)*r*1.5)}
 [[.16,.1],[-.15,-.11]].forEach(([x,z])=>{cy(.035,.04,.05,glass,x,.787,z,table);cy(.02,.02,.04,china,x,.785,z,table);cast(table,new T.SphereGeometry(.012,8,8),flame,x,.82,z).scale.y=1.9;halo(table,.2,x,.825,z)});
 for(let i=0;i<4;i++){const q=chair.clone(),a=i*Math.PI/2;q.position.set(-Math.sin(a)*.93,0,-Math.cos(a)*.93);q.rotation.y=a;table.add(q)}
 [[0,-4.6],[-3.3,-3.4],[3.3,-3.4],[-4.4,0],[4.4,0],[-3,3],[3,3]].forEach(([x,z],i)=>{const t=table.clone();t.position.set(x,0,z);t.rotation.y=.6+i*.35;g.add(t);});
 [[-4.8,-7.1],[4.8,-7.1],[-4.8,6.8],[4.8,6.8]].forEach(a=>plant(g,a[0],a[1],1.35));
 g.add(new T.HemisphereLight(0xaebfe8,0x5a3c28,.5));
 [[-4,-4],[4,-4],[-4.5,1],[4.5,1],[0,-1.5],[0,4]].forEach(([x,z])=>{const l=new T.PointLight(0xffac5c,.75,8,2);l.position.set(x,2.4,z);g.add(l)});
 const sun=new T.DirectionalLight(0xffb987,.65);sun.position.set(3,4.5,-14);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,far:40});sun.shadow.bias=-.0004;g.add(sun);
 return g}
function spa(){
 const T=THREE,g=new T.Group();let n=41;const R=()=>(n=(n*16807)%2147483647)/2147483647;
 const m=o=>new T.MeshStandardMaterial(Object.assign({roughness:.8},o)),c=(h,r=.8,k=0)=>m({color:col(h),roughness:r,metalness:k});
 const V3=(a,b,d)=>new T.Vector3(a,b,d);
 const B=(w,h,d,mm,x,y,z)=>cast(g,new T.BoxGeometry(w,h,d),mm,x,y,z),cy=(a,b,h,mm,x,y,z,s=24)=>cast(g,new T.CylinderGeometry(a,b,h,s),mm,x,y,z);
 const sky=realSky([50,40,-270],true);skyDome(g,sky,300);realSea(g,sky,V3(50,40,-270),-5,290);
 const env=sky.clone();env.needsUpdate=true;env.mapping=T.EquirectangularReflectionMapping;
 const speck=(base,k,a)=>canvasTex(512,512,x=>{x.fillStyle=base;x.fillRect(0,0,512,512);for(let i=0;i<k;i++){x.fillStyle=R()<.5?`rgba(0,0,0,${R()*a})`:`rgba(255,255,255,${R()*a})`;x.fillRect(R()*512,R()*512,1+R()*4,1+R()*3)}},2);
 const wood=base=>canvasTex(512,512,x=>{x.fillStyle=base;x.fillRect(0,0,512,512);for(let i=0;i<1800;i++){x.fillStyle=R()<.5?`rgba(40,20,5,${R()*.16})`:`rgba(255,230,195,${R()*.09})`;x.fillRect(R()*512,R()*512,20+R()*140,1+R()*2)}for(let i=0;i<512;i+=64){x.fillStyle='#0004';x.fillRect(0,i,512,2)}},3);
 const oak=wood('#a7784e'),floor=m({map:oak,bumpMap:oak,bumpScale:.006,roughness:.4,envMap:env,envMapIntensity:.18}),teak=m({map:wood('#7a5034'),roughness:.5}),
  stoneT=speck('#b8ad9c',9000,.16),stone=m({map:stoneT,bumpMap:stoneT,bumpScale:.02,roughness:.6}),plaster=m({map:speck('#e4d9c6',5000,.05),roughness:.95}),
  towelT=speck('#f5f1e8',14000,.09),towel=m({map:towelT,bumpMap:towelT,bumpScale:.025,roughness:1}),sage=m({map:speck('#7d9079',12000,.12),roughness:1}),
  brass=m({color:col('#c9a45c'),roughness:.28,metalness:.9,envMap:env}),dark=c('#2d2b29',.35),leaf=c('#3f6b35',.6),petal=c('#efb7b2',.7),wax=c('#f4ead6',.6),flame=glow('#ffd58a');
 const haloMat=new T.SpriteMaterial({map:canvasTex(128,128,x=>{const q=x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,220,160,.9)');q.addColorStop(.2,'rgba(255,170,80,.3)');q.addColorStop(1,'rgba(255,150,60,0)');x.fillStyle=q;x.fillRect(0,0,128,128)}),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const halo=(s,x,y,z)=>{const o=new T.Sprite(haloMat);o.position.set(x,y,z);o.scale.setScalar(s);g.add(o)};
 const candle=(x,y,z,h=.16)=>{cy(.045,.045,h,wax,x,y+h/2,z,16);cast(g,new T.SphereGeometry(.014,8,8),flame,x,y+h+.025,z).scale.y=1.9;halo(.24,x,y+h+.03,z)};
 /* rolled towel: fleecy body, coiled ends with real depth, loose outer flap */
 const coil=base=>canvasTex(256,256,x=>{x.fillStyle=base;x.fillRect(0,0,256,256);for(const [w,cl,o] of [[9,'#0000003a',0],[5,'#ffffff55',5]]){x.strokeStyle=cl;x.lineWidth=w;x.beginPath();for(let t=0;t<31;t+=.1){const r=8+t*3.8+o;x.lineTo(128+Math.cos(t)*r,128+Math.sin(t)*r)}x.stroke()}for(let i=0;i<3500;i++){x.fillStyle=R()<.5?'#00000012':'#ffffff30';x.fillRect(R()*256,R()*256,2,2)}});
 const coils=new Map([[towel,m({map:coil('#f3eee3'),roughness:1})],[sage,m({map:coil('#7d9079'),roughness:1})]]);
 const rollGeo=new T.CylinderGeometry(.093,.093,.4,48,16,true);{const p=rollGeo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),edge=Math.pow(Math.abs(y)/.2,8),k=1-.13*edge+.018*Math.sin(a*5+y*31)+.012*Math.sin(a*13-y*57);p.setX(i,x*k);p.setZ(i,z*k)}rollGeo.computeVertexNormals()}
 const roll=(x,y,z,turn=0,mm=towel)=>{const o=new T.Group();cast(o,rollGeo,mm,0,0,0);[1,-1].forEach(f=>{const e=cast(o,new T.CircleGeometry(.082,48),coils.get(mm),0,f*.2,0);e.rotation.x=-f*Math.PI/2;
   const pts=[];for(let t=0;t<19;t+=.25){const r=.012+t*.0037;pts.push(V3(Math.cos(t)*r,f*.2,Math.sin(t)*r))}cast(o,new T.TubeGeometry(new T.CatmullRomCurve3(pts),150,.0045,5),mm,0,0,0)});
  cast(o,new T.CylinderGeometry(.099,.099,.37,24,1,true,R()*6,1.3),mm,0,0,0);o.position.set(x,y,z);o.rotation.set(0,turn,Math.PI/2);o.scale.z=.95;g.add(o)};
 const lathe=(pts,mm,x,y,z)=>cast(g,new T.LatheGeometry(pts.map(a=>new T.Vector2(a[0],a[1])),40),mm,x,y,z);
 const ceramic=m({color:col('#d8cfc0'),roughness:.25,envMap:env,envMapIntensity:.35}),strip=glow('#ffdca6');

 /* shell: oak floor, timber ceiling, glazed sea front */
 B(12,.2,12,floor,0,-.1,0);B(12,.2,12,plaster,0,4.1,0);for(let x=-5;x<=5;x+=1.25)B(.16,.18,12,teak,x,3.93,0);
 [-6,6].forEach(x=>B(.2,4,12,plaster,x,2,0));[-6,-3,0,3,6].forEach(x=>B(.1,4,.12,teak,x,2,-6));[.05,3.2].forEach(y=>B(12,.09,.14,teak,0,y,-6));
 B(12,.2,1.6,teak,0,-.12,-6.8);
 /* back wall: stone with timber slats and towel shelves */
 B(12,4,.2,stone,0,2,6);for(let x=-5.8;x<=5.8;x+=.22)if(Math.abs(x)>1.7)B(.08,3.9,.07,teak,x,1.95,5.86);
 B(3.3,2.35,.06,plaster,0,1.45,5.88);[-1.68,1.68].forEach(x=>B(.09,2.45,.5,teak,x,1.45,5.66));B(3.45,.09,.52,teak,0,2.68,5.66);
 [.7,1.35,2].forEach((y,row)=>{cushion(g,3.3,.075,.48,.016,teak,0,y,5.66);B(3.1,.014,.02,strip,0,y-.047,5.47);
  if(row<2)[-1.3,-.88,-.46].forEach((x,i)=>{roll(x,y+.13,5.66,Math.PI/2,row?towel:sage);if(i<2)roll(x+.21,y+.3,5.66,Math.PI/2,row?sage:towel)});
  const fx=row<2?.45:-1.05;for(let k=0;k<4;k++)cushion(g,.56,.062,.36,.028,k===2?sage:towel,fx+(R()-.5)*.025,y+.07+k*.064,5.64);
  lathe([[0,0],[.09,0],[.13,.07],[.12,.19],[.06,.25],[.065,.28]],ceramic,row<2?1.18:0,y+.04,5.66);
  if(row===2)[.55,1.15].forEach(x=>lathe([[0,0],[.1,0],[.17,.06],[.185,.1],[.17,.1],[.09,.025],[0,.02]],ceramic,x,y+.04,5.66))});

 /* two treatment beds */
 [-1.9,1.9].forEach(x=>{[-.36,.36].forEach(a=>[-.85,.85].forEach(b=>cy(.045,.03,.6,teak,x+a,.3,-2.4+b)));B(.9,.1,2.05,teak,x,.62,-2.4);
  cushion(g,.86,.16,2,.07,towel,x,.75,-2.4,.015);cushion(g,.92,.07,1.15,.033,sage,x,.86,-2.05,.01);cushion(g,.93,.04,.22,.018,towel,x,.895,-2.65);
  cushion(g,.5,.13,.3,.06,towel,x,.88,-3.15,.03);roll(x,.99,-1.6);for(let k=0;k<5;k++){const a=k*1.256,f=cast(g,new T.SphereGeometry(.04,10,8),petal,x+Math.cos(a)*.045,.93,-2.2+Math.sin(a)*.045);f.scale.y=.35}cast(g,new T.SphereGeometry(.018,8,8),brass,x,.945,-2.2)});

 /* treatment tables: pleated sheet skirt and face cradle */
 [-1.9,1.9].forEach(x=>{const q=new T.PlaneGeometry(1,1,220,8),p=q.attributes.position,uv=q.attributes.uv,W=.45,L=1.02;
  for(let i=0;i<p.count;i++){const a=uv.getX(i)*Math.PI*2,d=1-uv.getY(i),ca=Math.cos(a),sa=Math.sin(a),f=1+d*(.035*Math.sin(a*34)+.018*Math.sin(a*13+1));
   p.setXYZ(i,Math.sign(ca)*Math.pow(Math.abs(ca),.25)*W*f,.79-d*.4,Math.sign(sa)*Math.pow(Math.abs(sa),.12)*L*(1+(f-1)*.4))}
  q.computeVertexNormals();const mm=towel.clone();mm.side=T.DoubleSide;cast(g,q,mm,x,0,-2.4);
  const ring=cast(g,new T.TorusGeometry(.13,.06,16,40),towel,x,.73,-3.6);ring.rotation.x=Math.PI/2;
  [-.1,.1].forEach(a=>cy(.014,.014,.3,brass,x+a,.68,-3.45,10).rotation.x=Math.PI/2)});

 /* stone soaking pool before the window */
 [-5.35,-3.85].forEach(z=>B(3.9,.5,.25,stone,0,.25,z));[-1.83,1.83].forEach(x=>B(.25,.5,1.3,stone,x,.25,-4.6));
 const rip=new T.TextureLoader().load(RIPPLE);rip.wrapS=rip.wrapT=T.RepeatWrapping;
 const water=add(g,new T.PlaneGeometry(3.4,1.3),m({color:col('#4fb3ae'),roughness:.04,metalness:.5,envMap:env,normalMap:rip,normalScale:new T.Vector2(.3,.3),transparent:true,opacity:.88}),0,.4,-4.6);water.rotation.x=-Math.PI/2;water.onBeforeRender=()=>{rip.offset.x=performance.now()/40000};
 for(let i=0;i<45;i++){const o=cast(g,new T.SphereGeometry(.045,8,6),petal,(R()-.5)*3.1,.41,-4.6+(R()-.5)*1.1);o.scale.set(1,.12,.65);o.rotation.y=R()*6}
 [-1.6,-1.2,1.3,1.65].forEach((x,i)=>candle(x,.5,-3.85,.1+i%2*.09));

 /* left: yoga and meditation corner */
 [-1.6,0,1.6].forEach(z=>{B(1.9,.03,.75,sage,-4.5,.02,z);roll(-5.3,.12,z,Math.PI/2,towel);cushion(g,.5,.18,.5,.085,towel,-3.9,.12,z,.03)});
 /* right: oils, hot stones and tea */
 cushion(g,.74,.09,2.7,.022,teak,5.4,.85,0);cushion(g,.64,.055,2.45,.015,teak,5.4,.3,0);[-1.2,1.2].forEach(z=>[-.27,.27].forEach(a=>cushion(g,.08,.82,.09,.02,teak,5.4+a,.41,z)));
 cushion(g,.42,.035,.66,.012,stone,5.35,.915,-.6);
 ['#9a5f1c','#2f5a36','#6e2a26','#c29238'].forEach((h,i)=>{const z=-.82+i*.145,x=5.35+(i%2)*.06,y=.934,tall=1+(i%3)*.14,
   gl=m({color:col(h),roughness:.05,metalness:.35,envMap:env,transparent:true,opacity:.88});
  lathe([[0,0],[.047,0],[.055,.012],[.055,.15*tall],[.045,.178*tall],[.019,.2*tall],[.019,.228*tall]],gl,x,y,z);cy(.0565,.0565,.07,c('#efe6d2',.9),x,y+.08,z,32);
  cy(.023,.023,.035,brass,x,y+.24*tall,z);lathe([[.012,0],[.015,.03],[.011,.048],[0,.052]],dark,x,y+.256*tall,z)});
 cushion(g,.44,.03,.55,.01,teak,5.33,.913,.25);
 const basalt=m({color:col('#33312f'),roughness:.28,envMap:env,envMapIntensity:.5});
 [[0,.1,0],[.1,.2,0],[-.09,.26,0],[.06,.38,0],[-.07,.42,0],[.01,.19,1],[0,.3,1],[0,.245,2]].forEach(([a,z,l])=>{const o=cast(g,new T.SphereGeometry(.072,28,18),basalt,5.33+a,.955+l*.055,z);o.scale.set(1.05+R()*.25,.42,.82+R()*.2);o.rotation.y=R()*3});
 [[.78,.24],[.95,.16],[1.1,.1]].forEach(([z,h],i)=>{const x=5.36+(i===1?-.12:.02),y=.897;cy(.085,.085,.012,brass,x,y+.006,z,32);
  lathe([[0,0],[.055,0],[.057,h-.008],[.052,h],[.04,h-.006],[0,h-.018]],m({color:col('#f4ead6'),emissive:col('#ffb45c'),emissiveIntensity:.16,roughness:.55}),x,y+.012,z);
  cy(.003,.003,.028,dark,x,y+h+.006,z,6);lathe([[0,0],[.012,.012],[.009,.03],[0,.058]],flame,x,y+h+.015,z).castShadow=false;halo(.3,x,y+h+.045,z)});
 lathe([[0,0],[.07,0],[.11,.1],[.08,.24],[.035,.3],[.045,.33]],ceramic,5.45,.895,-1.15);
 for(let k=0;k<5;k++){const end=V3(5.45+(R()-.5)*.3,1.6+R()*.35,-1.15+(R()-.5)*.45);cast(g,new T.TubeGeometry(new T.QuadraticBezierCurve3(V3(5.45,1.18,-1.15),V3(5.45,1.48,-1.15),end),12,.005,5),teak,0,0,0);
  for(let j=0;j<7;j++){const o=cast(g,new T.SphereGeometry(.035,10,8),leaf,end.x+(R()-.5)*.12,end.y-j*.045,end.z+(R()-.5)*.12);o.scale.set(1,.2,.55);o.rotation.set(R(),R()*6,R())}}
 [-.75,-.52].forEach(z=>roll(5.38,.42,z,0));roll(5.38,.585,-.635,0,sage);for(let k=0;k<3;k++)cushion(g,.42,.062,.56,.028,towel,5.38,.36+k*.064,.55);

 /* bamboo, planters and floor lanterns */
 const cane=c('#8a9a45',.45);[-5.4,5.4].forEach(x=>{B(.6,.45,1.2,stone,x,.22,-5);for(let i=0;i<9;i++){const bx=x+(R()-.5)*.4,bz=-5+(R()-.5)*.9,h=2.2+R()*1.3;cy(.022,.028,h,cane,bx,h/2+.4,bz,8);
  for(let j=0;j<14;j++){const o=cast(g,new T.SphereGeometry(.14,8,6),leaf,bx+(R()-.5)*.45,h*.55+R()*h*.5,bz+(R()-.5)*.45);o.scale.set(1,.08,.22);o.rotation.set((R()-.5),R()*6,(R()-.5))}}});
 [[-5,3.6],[5,3.6],[-2.9,-3.4],[2.9,-3.4]].forEach(a=>plant(g,a[0],a[1],.9));
 [[-3,3.4],[3,3.4],[-.55,-2.4],[.55,-2.4]].forEach(([x,z])=>{B(.28,.04,.28,dark,x,.02,z);[-.12,.12].forEach(a=>[-.12,.12].forEach(b=>B(.018,.4,.018,brass,x+a,.23,z+b)));B(.3,.03,.3,brass,x,.45,z);candle(x,.04,z,.2)});
 /* paper pendant lamps */
 const paper=m({color:col('#f6e6c4'),emissive:col('#ffc77a'),emissiveIntensity:.65,roughness:.9});
 [[-1.9,-2.4],[1.9,-2.4],[-4.3,0],[4.3,0],[0,2.8]].forEach(([x,z])=>{cy(.006,.006,.9,dark,x,3.55,z,6);const o=cast(g,new T.SphereGeometry(.3,24,16),paper,x,2.9,z);o.scale.y=.8;o.castShadow=false;halo(1.2,x,2.9,z)});
 g.add(new T.HemisphereLight(0xfff0dc,0x6a4a32,.55));
 [[-2.5,-1.5],[2.5,-1.5],[0,3]].forEach(([x,z])=>{const l=new T.PointLight(0xffb368,.6,9,2);l.position.set(x,2.5,z);g.add(l)});
 const sun=new T.DirectionalLight(0xffd0a0,.85);sun.position.set(4,4.5,-14);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,far:40});sun.shadow.bias=-.0004;g.add(sun);
 return g}
const makers={suite:()=>suite(),deluxe:()=>suite('#d9cbb4','#8a6a4a'),royal:()=>suite('#24503c','#b99a5b',true),terrace,lobby,dining,spa,garden:property};
const world=new T.Scene(),ground=property();world.add(ground);
const sources=[ground],pano={};
function bake(v){
 const src=makers[v]();
 if(v!=='garden'){const live=new T.Scene();live.add(src);sources.push(src);return live}
 const rt=new T.WebGLCubeRenderTarget(768,{type:T.HalfFloatType,format:T.RGBAFormat}),cc=new T.CubeCamera(.1,600,rt),s=new T.Scene();
 s.add(src);cc.position.set(v==='garden'?18:0,1.7,v==='garden'?-6:0);s.add(cc);cc.update(CORE.r,s);CORE.targets.push(rt);sources.push(src);
 const out=new T.Scene();out.background=rt.texture;return out;
}

/* ---- CAM: orbit, dolly, spline fly-through, intro ---- */
const CAM={
 yaw:0,pitch:0,dx:0,dy:0,zoom:null,dist:62,fov:60,fly:null,spin:false,
 reset(v){this.fly=null;this.dx=this.dy=0;this.zoom=null;this.yaw=0;this.pitch=v==='property'?.45:v==='aerial'?-.42:0;this.dist=62;this.fov=v==='property'?50:v==='aerial'?70:v==='lobby'?88:75},
 orbit(dx,dy){this.fly=null;this.dx+=dx*1.15;this.dy+=dy*1.15},
 dolly(k){this.fly=null;if(view==='property')this.dist=Math.max(28,Math.min(110,this.dist*k));else this.fov=Math.max(35,Math.min(95,this.fov*k))},
 flyThrough(done){
  this.fly={t:0,done,path:new T.CatmullRomCurve3([V(5,38,-105),V(-38,16,-48),V(-22,7,-12),V(4,6,-18),V(30,14,-22),V(0,this.dist*Math.sin(.45),-this.dist*Math.cos(.45))])};
 },
 update(dt){
  const c=CORE.cam,a=1-Math.pow(.86,dt*60),lo=view==='property'?.08:-1.3,hi=view==='property'?1.4:1.3;
  this.yaw+=this.dx*a;this.pitch=Math.max(lo,Math.min(hi,this.pitch+this.dy*a));this.dx*=1-a;this.dy*=1-a;
  this.zoom=this.zoom===null?this.fov:this.zoom+(this.fov-this.zoom)*a;c.fov=view==='property'?50:this.zoom;c.updateProjectionMatrix();
  if(this.fly){const f=this.fly;f.t=Math.min(1,f.t+dt/11);const e=f.t*f.t*(3-2*f.t);c.position.copy(f.path.getPoint(e));c.lookAt(0,2,0);if(f.t===1){this.yaw=0;this.pitch=.45;this.fly=null;if(f.done)f.done()}return}
  if(this.spin)this.yaw+=dt*.12;
  const cp=Math.cos(this.pitch),sp=Math.sin(this.pitch),sx=Math.sin(this.yaw),cz=Math.cos(this.yaw);
  if(view==='property'){c.position.set(this.dist*cp*sx,this.dist*sp,-this.dist*cp*cz);c.lookAt(0,2,0)}
  else{c.position.set(0,1.7,0);c.lookAt(sx*cp,1.7+sp,-cz*cp)}
 }
};

const captions={aerial:'The resort from above. Drag to look around. Design visualisation.',waterfront:'Lake and forest views. Drag to look around. Sample photo.',property:'Drag to circle the grounds.',suite:'Premium Suite. Design visualisation.',deluxe:'Deluxe Room',royal:'Presidential Suite. Drag to look around: dining room on the left, second bedroom on the right, concierge desk front right, main bedroom behind.',terrace:'Pool and villa terrace',lobby:'Reception and lobby. Sample photo.',dining:'The Grand Table. Open-air dining by the sea. Drag to look around.',spa:'Spa and wellness. Drag to look around: soaking pool ahead, treatment beds, yoga corner on the left.',garden:'Open grounds at sunrise. Sample photo.',custom:'Your panorama'};
/* Photographic panoramas (CC0 sample photos, not the resort) */
Object.entries(PHOTOS).forEach(([k,u])=>{const tex=new T.TextureLoader().load(u);tex.encoding=T.sRGBEncoding;tex.anisotropy=CORE.r.capabilities.getMaxAnisotropy();
 const geo=new T.SphereGeometry(100,64,40);geo.scale(-1,1,1);const sc=new T.Scene();sc.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:tex})));pano[k]=sc;sources.push(sc)});
let view,timer;
function show(v,now){
 clearTimeout(timer);canvas.style.opacity=0;
 const swap=()=>{view=v;CORE.scene=v==='property'?world:v==='custom'?pano.custom:(pano[v]||(pano[v]=bake(v)));CAM.reset(v);
  CORE.r.toneMappingExposure=v==='property'?.6:1;
  CORE.r.toneMapping=v==='custom'||v==='property'?T.ACESFilmicToneMapping:T.NoToneMapping;
  $('#caption').textContent=captions[v];$('#spots').hidden=v!=='property'&&v!=='aerial';if(v==='aerial'){CAM.spin=false;$('#spin').setAttribute('aria-pressed','false')}canvas.style.opacity=1};
 const ready=v==='property'||v==='custom'||pano[v];
 if(!ready&&view){$('#caption').textContent='Preparing view…';timer=setTimeout(swap,60)}
 else if(!view||calm||now){canvas.style.opacity=1;swap()}else timer=setTimeout(swap,350);
}
function tour(){
 $('#hero').scrollIntoView();
 if(calm)return show('lobby');
 clearTimeout(timer);view='property';CORE.scene=world;CAM.reset(view);CORE.r.toneMapping=T.ACESFilmicToneMapping;CORE.r.toneMappingExposure=.6;
 canvas.style.opacity=1;$('#spots').hidden=false;$('#caption').textContent='Arriving at AURELIA';
 CAM.flyThrough(()=>show('lobby'));
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{const card=!b.closest('#hero');show(b.dataset.view,card);if(card)$('#hero').scrollIntoView({behavior:'instant'})});
/* each room card shows its own 360 view and carries its details into the tour */
const info=document.createElement('aside');info.id='roominfo';info.hidden=true;$('#hero').appendChild(info);
document.addEventListener('click',e=>{
 const card=e.target.closest('#stay article button[data-view]'),other=e.target.closest('[data-view],#fly,#tour2,#roominfo .close,#hero a');
 if(card){const c=card.closest('article'),q=x=>c.querySelector(x).outerHTML;
  info.innerHTML='<button class="close" aria-label="Close room details">×</button>'+q('h3')+q('.art span')+q('.body p')+q('ul')+q('.rate')+'<a class="go" href="#contact">Reserve now</a>';info.hidden=false}
 else if(other)info.hidden=true},true);
function preview(btn){
 const v=btn.dataset.view,art=btn.closest('article').querySelector('.art');
 const paint=(url,size)=>{art.style.background=`linear-gradient(#0000 45%,#0b1f2ae6),url(${url}) center/${size}`};
 if(PHOTOS[v]){
  paint(PHOTOS[v],'auto 190%'); /* show the photo first, so it never depends on the 3D renderer */
  if(pano[v]){CORE.r.render(pano[v],CORE.cam);if(CORE.scene)CORE.r.render(CORE.scene,CORE.cam)}
  return}
 const sc=pano[v]||(pano[v]=bake(v)),W=Math.round(Math.max(1600,Math.min(2560,art.clientWidth*Math.min(devicePixelRatio,2)))),H=Math.round(W*.525),pr=CORE.r.getPixelRatio(),cam=new T.PerspectiveCamera(75,W/H,.1,600),tm=CORE.r.toneMapping,ex=CORE.r.toneMappingExposure;
 if(v==='royal'){cam.position.set(4.8,2.5,3.4);cam.lookAt(-3,.9,-2.5)} /* corner view: bed, dining room, sea and concierge */
 else{cam.position.set(0,1.7,0);cam.lookAt(0,1.45,-1)}CORE.r.toneMapping=T.NoToneMapping;CORE.r.toneMappingExposure=1;CORE.r.shadowMap.needsUpdate=true;CORE.r.setPixelRatio(1);CORE.r.setSize(W,H,false);CORE.r.render(sc,cam); /* draw at card size so it stays sharp */
 const out=document.createElement('canvas');out.width=W;out.height=H;
 out.getContext('2d').drawImage(canvas,0,0,W,H);CORE.r.setPixelRatio(pr);CORE.resize();
 CORE.r.toneMapping=tm;CORE.r.toneMappingExposure=ex;paint(out.toDataURL('image/jpeg',.92),'cover');
 if(CORE.scene)CORE.r.render(CORE.scene,CORE.cam); /* put the visible view straight back */
}
/* prepare every card's view shortly after the page opens, one at a time, so a later click has nothing left to build */
const queue=[...document.querySelectorAll('#stay button[data-view],#explore button[data-view]')];
function drawNext(){const b=queue.shift();if(!b)return;try{preview(b)}catch(e){console.warn(e)}setTimeout(drawNext,250)}
queue.forEach(b=>{const u=PHOTOS[b.dataset.view];if(u)b.closest('article').querySelector('.art').style.background=`linear-gradient(#0000 45%,#0b1f2ae6),url(${u}) center/auto 190%`});
setTimeout(drawNext,900);
$('#fly').onclick=()=>{show('property');setTimeout(()=>CAM.flyThrough(()=>show('aerial')),calm?0:400)};$('#tour').onclick=$('#tour2').onclick=tour;
const spots=[...$('#spots').children],anchors=[V(-15,5,0),V(0,1,-4),V(13,6,12),V(0,7,9)];
$('#spin').onclick=e=>{CAM.spin=!CAM.spin;e.target.setAttribute('aria-pressed',CAM.spin)};
$('#in').onclick=()=>CAM.dolly(.85);$('#out').onclick=()=>CAM.dolly(1.18);

/* Real HDRI or equirectangular photo */
$('#load').onclick=()=>$('#file').click();
$('#file').onchange=e=>{
 const f=e.target.files[0];if(!f)return;
 const url=URL.createObjectURL(f),hdr=/\.hdr$/i.test(f.name);
 const fail=()=>{URL.revokeObjectURL(url);$('#caption').textContent='That file could not be read. Choose a 2:1 panorama in .hdr, .jpg or .png.'};
 if(hdr&&!T.RGBELoader)return fail();
 (hdr?new T.RGBELoader():new T.TextureLoader()).load(url,tex=>{
  URL.revokeObjectURL(url);
  if(!hdr)tex.encoding=T.sRGBEncoding;
  if(pano.custom)CORE.free(pano.custom);
  const s=new T.Scene(),geo=new T.SphereGeometry(100,64,40);geo.scale(-1,1,1);
  s.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:tex})));pano.custom=s;show('custom');
 },undefined,fail);
 e.target.value='';
};

let drag=null;
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
canvas.onpointermove=e=>{if(!drag)return;const s=view==='property'?1:-1;CAM.orbit(s*(e.clientX-drag[0])*.005,(view==='property'?1:1)*(e.clientY-drag[1])*.004);drag=[e.clientX,e.clientY]};
canvas.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();CAM.dolly(e.deltaY>0?1.08:.93)}},{passive:false});
canvas.onkeydown=e=>{const k={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key];if(k){e.preventDefault();CAM.orbit(...k)}if(e.key==='+'||e.key==='=')CAM.dolly(.85);if(e.key==='-')CAM.dolly(1.18)};

new ResizeObserver(()=>CORE.resize()).observe(canvas);
let visible=true;
new IntersectionObserver(a=>visible=a[0].isIntersecting).observe(canvas);
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault();visible=false;$('#caption').textContent='The 3D graphics context was interrupted. Refresh to restore the resort view.';
});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
CORE.resize();show('waterfront');if(!calm){CAM.spin=true;$('#spin').setAttribute('aria-pressed','true')}
/* Looping tour: each view in turn, then start again */
const STEPS=['arrival','waterfront','lobby','suite'];
let step=0,loopT,flyT,resumeT,playing=false;
const mark=v=>document.querySelectorAll('.bar [data-view],#fly').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.view||'arrival')===v));
function spin(on){CAM.spin=on;$('#spin').setAttribute('aria-pressed',on)}
function next(){
 if(!visible||document.hidden){loopT=setTimeout(next,1000);return}
 const v=STEPS[step++%STEPS.length];mark(v);
 if(v==='arrival'){spin(false);show('property');flyT=setTimeout(()=>CAM.flyThrough(),450)}
 else{spin(v!=='aerial');show(v)}
 loopT=setTimeout(next,v==='arrival'?12500:8000);
}
function stop(){playing=false;clearTimeout(loopT);clearTimeout(flyT);$('#play').textContent='Play tour';mark(null)}
function play(){stop();playing=true;$('#play').textContent='Pause tour';next()}
$('#play').onclick=()=>{if(playing){stop();spin(false)}else play()};
/* any other choice by the visitor pauses the tour */
['pointerdown','keydown','click'].forEach(type=>document.addEventListener(type,e=>{
 if(!playing||e.target.closest('#play')||(type==='keydown'&&e.key==='Tab'))return;
 /* on phones a swipe to scroll starts on the picture, so touching it must not stop the loop */
 if(type==='pointerdown'&&e.pointerType==='touch'&&e.target.closest('#gl'))return;
 if(e.target.closest('#gl,#hero button,#hero a,[data-view],#tour2')){stop();
  /* on touch screens the loop starts again a little after a tap in the hero */
  clearTimeout(resumeT);if(matchMedia('(pointer:coarse)').matches&&e.target.closest('#hero'))resumeT=setTimeout(play,10000)}
},true));
/* a tour opened from further down the page stays until the visitor leaves it */
document.addEventListener('click',e=>{if(e.target.closest('[data-view],#tour2')&&!e.target.closest('#hero'))clearTimeout(resumeT)},true);
if(!calm)play();
const clock=new T.Clock();
let shadowed=null;CORE.r.shadowMap.autoUpdate=false;
CORE.r.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),.05);if(!visible)return;CAM.update(dt);if(CORE.scene!==shadowed){shadowed=CORE.scene;CORE.r.shadowMap.needsUpdate=true}if(view==='property'){if(water.material.uniforms)water.material.uniforms.time.value+=dt*.6;ripple.offset.x+=dt*.03}CORE.r.render(CORE.scene,CORE.cam);if(view==='property'||view==='aerial')(view==='aerial'?[[-14,0,4],[0,.5,1],[14,9,5],[0,13,7]].map(q=>V(q[0],1.7+q[2]-23,-(q[1]+38))):anchors).forEach((a,i)=>{const p=a.clone().project(CORE.cam);spots[i].hidden=p.z>1||!!CAM.fly;spots[i].style.left=(p.x+1)*50+'%';spots[i].style.top=(1-p.y)*50+'%'})});
addEventListener('pagehide',e=>{if(!e.persisted)CORE.dispose()});
}

$('#check').onclick=()=>{
 const n=Math.round((new Date($('#d2').value)-new Date($('#d1').value))/864e5),o=$('#room').selectedOptions[0],g=+$('#g').value;
 $('#msg').textContent=!$('#nm').value.trim()||!$('#em').value.includes('@')?'Add your name and a valid email address.':!(n>0)?'Choose a check-out date after your check-in date.':!(g>=1&&g<=+o.dataset.cap)?`${o.text} sleeps up to ${o.dataset.cap}. Change the guest count or room.`:`${n} night${n>1?'s':''} in the ${o.text} starts at ₹${(n*o.value).toLocaleString('en-IN')}. This is a sample site, so your enquiry was not sent.`;
};
