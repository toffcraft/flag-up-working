/* Flagfall visual upgrade. Wraps existing functions; gameplay is untouched. */
(()=>{
const low=()=>potatoMode||!Q;
const COLORS={pistol:0xffd38b,rifle:0xffc56e,smg:0xff67d5,shotgun:0xff8a45,sniper:0x8ee8ff,lmg:0xffdf83,carbine:0x63efd5,burst:0x9c8cff,revolver:0xffdfa0,arc:0x55edff,crossbow:0x9cffc9};
const tex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.25,'#ffffffcc');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const live=[];
function glow(pos,color,size,life,vel,gravity=0,grow=0,map=tex){
 if(potatoMode||live.length>(Q?420:110))return;
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map,color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
 s.position.copy(pos);s.scale.setScalar(size);scene.add(s);
 live.push({s,size,life,max:life,v:vel||new THREE.Vector3(),gravity,grow});
}
const spread=n=>new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(n);

const oldMuzzle=muzzleVFX;
muzzleVFX=function(origin,direction,weapon){
 oldMuzzle.apply(this,arguments);
 const color=COLORS[weapon]||0xffd28a,p=origin.clone().addScaledVector(direction,.8),heavy=/shotgun|sniper|lmg|revolver/.test(weapon);
 glow(p,color,heavy?.55:.32,.07);
 for(let i=0,n=low()?2:heavy?10:5;i<n;i++)glow(p,color,.045,.12+Math.random()*.12,direction.clone().multiplyScalar(5+Math.random()*8).add(spread(4)),6);
 if(!low())glow(p,0x667088,.18,.35,direction.clone().multiplyScalar(.8),-.6,.9);
};

const oldImpact=addImpactVFX;
addImpactVFX=function(pos,color=0x8feaff,head=false){
 oldImpact.apply(this,arguments);
 const c=head?0xffd23f:color;
 glow(pos,c,head?.9:.45,.14,null,0,head?3:1.5);
 for(let i=0,n=low()?3:head?22:11;i<n;i++)glow(pos,c,head?.09:.06,.2+Math.random()*.3,spread(head?11:7),12);
 if(head&&!low())addShockwave(pos.clone(),c,1.6,.35);
};

/* Horizon haze and drifting motes follow the camera. */
const dome=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,
 vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 p;void main(){float h=exp(-abs(p.y)*9.);vec3 c=mix(vec3(.12,.42,1.),vec3(1.,.22,.3),smoothstep(-.6,.6,p.x));gl_FragColor=vec4(c,h*.28);}'}));
const N=320,arr=new Float32Array(N*3);
for(let i=0;i<N;i++){arr[i*3]=(Math.random()-.5)*50;arr[i*3+1]=Math.random()*14;arr[i*3+2]=(Math.random()-.5)*50}
const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(arr,3));
const motes=new THREE.Points(geo,new THREE.PointsMaterial({map:tex,color:0xbfd8ff,size:.09,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));
motes.frustumCulled=false;scene.add(dome,motes);

/* Each weapon leaves its own trail. */
const bolts=[];
const along=(a,b,step,max,fn)=>{const n=Math.min(max,Math.floor(a.distanceTo(b)/step));for(let i=1;i<=n;i++)fn(a.clone().lerp(b,i/(n+1)),i,n)};
function lightning(a,b,color){
 const pts=[a.clone()];along(a,b,1.2,24,p=>pts.push(p.add(spread(.7))));pts.push(b.clone());
 const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
 scene.add(l);bolts.push({l,life:.18});
}
const oldTracer=tracer;
tracer=function(sh,a,b){
 oldTracer.apply(this,arguments);
 if(low()||!sh)return;
 const w=sh.w,c=COLORS[w]||0xffd28a;
 if(w==='arc'){lightning(a,b,c);lightning(a,b,0xffffff);glow(b,c,1.2,.2)}
 else if(w==='sniper'){along(a,b,2.5,30,(p,i)=>glow(p,c,.14,.25+i*.012,spread(.3),0,3));glow(b,0xffffff,1.3,.18)}
 else if(w==='crossbow')along(a,b,.9,36,p=>glow(p,c,.11,.4,spread(.8),-.5));
 else if(w==='shotgun')along(a,b,1.4,4,(p,i)=>glow(p,i<3?0xffb347:0xff4a1c,.12*i,.14,spread(1.5),0,2));
 else if(w==='burst'||w==='carbine')along(a,b,3,8,p=>glow(p,c,.13,.18));
 else if(w==='revolver')glow(b,0xffc247,1,.16,null,0,2);
};

/* A team-coloured light pillar marks each flag, wherever it is carried. */
const pillars={};
for(const[k,c]of[['red',0xff4d5e],['blue',0x3aa0ff]]){
 const m=new THREE.Mesh(new THREE.CylinderGeometry(.35,.6,30,16,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(c)}},
  vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 c;varying float h;void main(){gl_FragColor=vec4(c,(1.-h)*(1.-h)*.45);}'}));
 m.visible=false;scene.add(m);pillars[k]=m;
}

/* Big effects: rings, star flares, light flashes, slashes. */
const paint=draw=>{const c=document.createElement('canvas');c.width=c.height=128;draw(c.getContext('2d'));return new THREE.CanvasTexture(c)};
const ringTex=paint(g=>{g.strokeStyle='#fff';g.shadowColor='#fff';g.shadowBlur=14;g.lineWidth=6;g.beginPath();g.arc(64,64,46,0,7);g.stroke()});
const starTex=paint(g=>{g.translate(64,64);g.fillStyle='#fff';for(let i=0;i<6;i++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,-4);g.lineTo(62,0);g.lineTo(0,4);g.fill()}});
const flash=new THREE.PointLight(0xffffff,0,14);scene.add(flash);
const burst=(p,color,size)=>{glow(p,color,size,.09,null,0,.6,starTex);glow(p,color,size*.5,.25,null,0,4,ringTex);flash.color.set(color);flash.position.copy(p);flash.intensity=3};
const m2=muzzleVFX;
muzzleVFX=function(origin,direction,weapon){
 m2.apply(this,arguments);
 if(low())return;
 burst(origin.clone().addScaledVector(direction,.9),COLORS[weapon]||0xffd28a,/shotgun|sniper|revolver/.test(weapon)?.9:.45);
};
const i2=addImpactVFX;
addImpactVFX=function(pos,color=0x8feaff,head=false){
 i2.apply(this,arguments);
 if(low())return;
 burst(pos,head?0xffd23f:color,head?2.2:.9);
 for(let i=0;i<(head?14:6);i++){const v=spread(5);v.y=Math.abs(v.y)+2;glow(pos,color,.11,.5,v,9)}
};
const t2=tracer;
tracer=function(sh,a,b){
 t2.apply(this,arguments);
 if(low()||!sh)return;
 addEnergyTrail(a.clone(),b.clone(),COLORS[sh.w]||0xffd28a,sh.w==='sniper'?.09:.03,.3);
};
const SLASH={knife:0xbfe8ff,katana:0xff3d81,longsword:0xffc247,dualblades:0x55edff,scythe:0xa35cff,drake:0xff6a1f};
const slash=melee=>{
 const c=SLASH[melee]||0xffffff,side=Math.random()<.5?-1:1;
 for(let i=0;i<26;i++){const t=i/25,a=(t-.5)*2.4*side,p=new THREE.Vector3(Math.sin(a)*1.5,(t-.5)*side*.7-.15,-Math.cos(a)*1.9).applyQuaternion(cam.quaternion).add(cam.position);
  glow(p,i%4?c:0xffffff,.08+.2*Math.sin(t*Math.PI),.12+t*.14,spread(.8),0,1)}
 flash.color.set(c);flash.position.copy(cam.position);flash.intensity=2;
};
const oldMelee=meleeWeaponVFX;
meleeWeaponVFX=function(id){oldMelee.apply(this,arguments);if(!low())slash(id)};

/* Cars: body kit, neon, headlight beams, boost, drift trails. */
const NEON=[0xff3d5e,0x3aa0ff,0xffc247,0x55edff,0xa35cff];
const add3=(g,geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};
const light=(color,opacity)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
function dressCar(c,i){
 const col=NEON[i%NEON.length],dark=new THREE.MeshStandardMaterial({color:0x10151f,metalness:.8,roughness:.25}),neon=light(col,.95);
 add3(c.g,new THREE.BoxGeometry(2.3,.07,.45),dark,0,1.3,1.95);
 add3(c.g,new THREE.BoxGeometry(2.3,.02,.05),neon,0,1.35,2.18);
 for(const x of[-.75,.75])add3(c.g,new THREE.BoxGeometry(.08,.4,.2),dark,x,1.1,1.95);
 add3(c.g,new THREE.BoxGeometry(2.25,.08,.35),dark,0,.3,-2.2);
 for(const x of[-1.13,1.13])add3(c.g,new THREE.BoxGeometry(.04,.06,3.2),neon,x,.42,0);
 add3(c.g,new THREE.PlaneGeometry(4,6),new THREE.MeshBasicMaterial({map:tex,color:col,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false}),0,.06,0).rotation.x=-Math.PI/2;
 const beams=[-.7,.7].map(x=>{const b=add3(c.g,new THREE.ConeGeometry(.7,6,16,1,true),light(0xfff0c0,.07),x,.65,-5.2);b.rotation.x=Math.PI/2;return b});
 c.ffx={col,beams,t:0,roll:0};
}
function updateCars(dt){
 (cars||[]).forEach((c,i)=>{
  if(!c.ffx)dressCar(c,i);
  c.ffx.beams.forEach(b=>b.visible=!!c.drv&&!potatoMode);
 });
}
const rush=document.createElement('div');
rush.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .2s;z-index:5;background:repeating-conic-gradient(from 0deg,#bfe4ff55 0 .4deg,transparent .4deg 7deg);-webkit-mask:radial-gradient(transparent 45%,#000 85%);mask:radial-gradient(transparent 45%,#000 85%)';
document.body.appendChild(rush);
/* Eliminations burst into a column of light and embers. */
const oldElim=eliminationVFX;
eliminationVFX=function(p,color){
 oldElim.apply(this,arguments);
 if(low()||!p)return;
 const c=color||0xffc247,at=new THREE.Vector3(p.x,p.y+1,p.z);
 burst(at,c,3);addShockwave(at.clone(),c,3,.45);
 for(let i=0;i<30;i++){const v=spread(5);v.y=3+Math.random()*8;glow(at,i%3?c:0xffffff,.13,.5+Math.random()*.4,v,11)}
};
const oldDrive=drive;
drive=function(dt){
 oldDrive.apply(this,arguments);
 const c=P.drv;if(!c||!c.ffx)return;
 const fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw),rx=Math.cos(c.yaw),rz=-Math.sin(c.yaw),sp=c.sp||0,slide=Math.abs(c.vx*rx+c.vz*rz);
 const boost=(keys.ShiftLeft||keys.ShiftRight)&&keys.KeyW&&sp>2;
 if(boost){c.vx+=fx*30*dt;c.vz+=fz*30*dt;shake=Math.max(shake,.08)}
 /* normal top speed 20, boosted 32 (was 34 without boost) */
 const fw=c.vx*fx+c.vz*fz,cap=boost?32:20;
 if(fw>cap){const cut=(fw-cap)*(boost?1:Math.min(1,dt*4));c.vx-=fx*cut;c.vz-=fz*cut;c.sp=fw-cut}
 if(boost&&!c.ffx.on&&!low())burst(new THREE.Vector3(c.pos.x-fx*2.3,.7,c.pos.z-fz*2.3),0x66ccff,2.6);
 c.ffx.on=boost;rush.style.opacity=boost&&!potatoMode?1:0;
 /* body leans into turns and shivers with speed */
 c.ffx.t+=dt*(8+Math.abs(sp));c.ffx.roll+=((-c.steer*sp*.006)-c.ffx.roll)*Math.min(1,dt*3);
 c.g.rotation.z+=c.ffx.roll;c.g.position.y+=Math.sin(c.ffx.t)*Math.min(.025,Math.abs(sp)*.001);
 if(potatoMode)return;
 for(const x of[-.85,.85]){
  const p=new THREE.Vector3(c.pos.x-fx*2.1+rx*x,.45,c.pos.z-fz*2.1+rz*x);
  if(boost){const v=new THREE.Vector3(-fx*9,0,-fz*9).add(spread(1.5));glow(p,0x66ccff,.5,.14,v);glow(p,0xff7a1c,.35,.24,v.clone().multiplyScalar(.7))}
  else if(Math.abs(sp)>8)glow(p,0xff2a3d,.22,.25);
  if(slide>3){const q=p.clone();q.y=.12;glow(q,c.ffx.col,.45,.9);if(!low())glow(q,0xffb347,.07,.3,spread(5),8)}
 }
};

/* Map scenery: neon footing around cover and a lit skyline past the arena. */
let scenery=null,decorated=null;
const windows=paint(g=>{g.fillStyle='#0b1324';g.fillRect(0,0,128,128);for(let y=6;y<128;y+=12)for(let x=6;x<128;x+=14)if(Math.random()<.4){g.fillStyle=Math.random()<.8?'#8fd0ff':'#ffc86b';g.fillRect(x,y,6,5)}});
function decorate(){
 if(scenery){scene.remove(scenery);disposeTree(scenery)}
 scenery=new THREE.Group();scene.add(scenery);
 const skip=new Set((cars||[]).map(c=>c.bx)),list=(boxes||[]).filter(b=>!skip.has(b));
 const pts={red:[],blue:[]};let ext=45;
 for(const b of list){
  ext=Math.max(ext,Math.abs(b.a),Math.abs(b.b),Math.abs(b.c),Math.abs(b.d));
  const out=pts[b.a+b.b>0?'blue':'red'],q=[[b.a,b.c],[b.b,b.c],[b.b,b.d],[b.a,b.d]];
  q.forEach((v,i)=>{const n=q[(i+1)%4];out.push(v[0],.09,v[1],n[0],.09,n[1])});
 }
 for(const[k,c]of[['red',0xff4d5e],['blue',0x3aa0ff]]){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts[k],3));
  scenery.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:c,transparent:true,opacity:.8})));
 }
 for(let i=0;i<48;i++){
  const a=i/48*Math.PI*2,r=ext*1.45+18+Math.random()*25,h=12+Math.random()*38,w=6+Math.random()*7;
  add3(scenery,new THREE.BoxGeometry(w,h,w),new THREE.MeshBasicMaterial({map:windows,color:0x8899bb}),Math.cos(a)*r,h/2,Math.sin(a)*r);
 }
}

let tuned=null,last=performance.now();
(function step(now){
 requestAnimationFrame(step);
 const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
 if(comp&&comp!==tuned){const b=comp.passes[1];b.strength=.6;b.radius=.55;b.threshold=.82;tuned=comp}
 dome.visible=motes.visible=!potatoMode;
 dome.position.copy(cam.position);
 motes.position.set(cam.position.x,0,cam.position.z);
 for(let i=0;i<N;i++){arr[i*3+1]+=dt*.25;if(arr[i*3+1]>14)arr[i*3+1]=0}
 geo.attributes.position.needsUpdate=true;
 flash.intensity=Math.max(0,flash.intensity-dt*25);
 if(world&&world!==decorated){decorated=world;decorate()}
 if(scenery)scenery.visible=!potatoMode;
 updateCars(dt);
 if(!P||!P.drv||state!=='play')rush.style.opacity=0;
 for(const k in pillars){const f=flags&&flags[k];pillars[k].visible=!!f&&state==='play';if(f)pillars[k].position.set(f.pos.x,f.pos.y+15,f.pos.z)}
 for(let i=bolts.length-1;i>=0;i--){const x=bolts[i];x.life-=dt;x.l.material.opacity=x.life/.18;if(x.life<=0){scene.remove(x.l);x.l.geometry.dispose();x.l.material.dispose();bolts.splice(i,1)}}
 for(let i=live.length-1;i>=0;i--){const q=live[i];q.life-=dt;
  if(q.life<=0){scene.remove(q.s);q.s.material.dispose();live.splice(i,1);continue}
  q.v.y-=q.gravity*dt;q.s.position.addScaledVector(q.v,dt);
  const k=q.life/q.max;q.s.material.opacity=k;q.s.scale.setScalar(q.size*(1+q.grow*(1-k)))}
})(last);
})();
