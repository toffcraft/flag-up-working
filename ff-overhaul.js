/* Flagfall rendering and effects. All visual assets are generated locally. */
(()=>{
'use strict';
const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
// Side profiles use forward (negative Z) and height in view-model space.
const designs={
 pistol:{c:0xffad55,f:-.49,p:[[.23,.06],[.15,.13],[-.31,.13],[-.49,.06],[-.46,-.035],[-.08,-.06],[.04,-.25],[.18,-.22],[.16,-.04],[.25,-.02]]},
 rifle:{c:0xff9a45,f:-1.06,p:[[.38,.02],[.31,.12],[.08,.12],[-.02,.17],[-.71,.17],[-1.06,.08],[-1.04,-.01],[-.72,-.055],[-.34,-.07],[-.28,-.24],[-.12,-.23],[-.07,-.06],[.08,-.065],[.17,-.13],[.38,-.11]]},
 smg:{c:0xff55b8,f:-.78,p:[[.29,.04],[.18,.13],[-.45,.15],[-.78,.06],[-.77,-.03],[-.38,-.075],[-.25,-.26],[-.10,-.27],[-.12,-.07],[.10,-.06],[.22,-.13],[.30,-.08]]},
 shotgun:{c:0xff6942,f:-1.02,p:[[.37,.02],[.26,.12],[-.12,.13],[-.35,.18],[-.87,.18],[-1.02,.10],[-1.02,-.10],[-.72,-.14],[-.37,-.16],[-.16,-.09],[-.04,-.25],[.11,-.25],[.16,-.08],[.36,-.12]]},
 sniper:{c:0x73e6ff,f:-1.34,p:[[.40,.015],[.29,.12],[.09,.12],[-.02,.17],[-.52,.15],[-.68,.075],[-1.34,.055],[-1.34,-.025],[-.62,-.035],[-.42,-.09],[-.23,-.09],[-.12,-.25],[.03,-.24],[.06,-.07],[.22,-.14],[.39,-.11]]},
 lmg:{c:0xffcc54,f:-1.04,p:[[.37,.02],[.30,.15],[-.04,.18],[-.28,.20],[-.79,.16],[-1.04,.07],[-1.04,-.05],[-.74,-.13],[-.48,-.19],[-.38,-.32],[-.11,-.32],[.01,-.13],[.19,-.09],[.36,-.14]]},
 carbine:{c:0x59e9bd,f:-.83,p:[[.36,.07],[.25,.16],[.05,.17],[-.05,.13],[-.50,.14],[-.83,.035],[-.78,-.07],[-.34,-.08],[-.22,-.17],[-.10,-.17],[-.05,-.07],[.10,-.24],[.24,-.21],[.21,-.06],[.35,-.04]]},
 burst:{c:0xb582ff,f:-.94,p:[[.34,.04],[.21,.14],[-.06,.15],[-.18,.21],[-.53,.18],[-.94,.09],[-.94,-.035],[-.53,-.10],[-.30,-.10],[-.25,-.23],[-.10,-.23],[-.07,-.08],[.12,-.06],[.29,-.14]]},
 revolver:{c:0xffb62e,f:-.57,p:[[.22,.02],[.14,.15],[-.10,.16],[-.25,.105],[-.57,.09],[-.57,-.025],[-.27,-.045],[-.12,-.09],[.02,-.24],[.18,-.23],[.16,-.08],[.25,-.04]]},
 arc:{c:0x4bdfff,f:-.95,p:[[.35,.02],[.23,.13],[.02,.14],[-.12,.20],[-.55,.19],[-.76,.12],[-.95,.08],[-.95,-.08],[-.71,-.12],[-.46,-.17],[-.14,-.13],[-.04,-.24],[.10,-.23],[.14,-.07],[.33,-.11]]},
 crossbow:{c:0xa779ff,f:-.89,p:[[.32,.02],[.19,.12],[-.08,.12],[-.22,.16],[-.62,.11],[-.89,.025],[-.61,-.065],[-.26,-.08],[-.12,-.23],[.03,-.22],[.08,-.06],[.29,-.09]]},
 drake:{c:0x36baff,f:-1.22,p:[[.39,.01],[.24,.14],[.02,.16],[-.12,.24],[-.34,.17],[-.63,.20],[-.91,.10],[-1.22,.055],[-1.18,-.055],[-.77,-.10],[-.47,-.12],[-.24,-.08],[-.10,-.25],[.06,-.23],[.13,-.07],[.36,-.13]]},
 knife:{c:0xa5d9ff,f:-.74,p:[[.34,.035],[.26,.075],[.02,.065],[-.10,.12],[-.19,.075],[-.29,.08],[-.74,.015],[-.45,-.06],[-.20,-.085],[-.11,-.12],[-.01,-.055],[.28,-.06]]},
 katana:{c:0xc77aff,f:-1.48,p:[[.38,.025],[.31,.07],[-.04,.07],[-.13,.15],[-.20,.13],[-.21,.065],[-.58,.075],[-1.03,.13],[-1.48,.25],[-1.22,.08],[-.78,-.015],[-.23,-.06],[-.17,-.14],[-.09,-.10],[-.04,-.045],[.34,-.045]]},
 longsword:{c:0xffcf68,f:-1.40,p:[[.41,.02],[.30,.07],[-.04,.07],[-.17,.19],[-.25,.14],[-.20,.06],[-.67,.11],[-1.18,.085],[-1.40,.02],[-1.12,-.095],[-.60,-.12],[-.21,-.055],[-.25,-.17],[-.14,-.20],[-.04,-.055],[.33,-.05]]},
 dualblades:{c:0x63ecff,f:-1.00,p:[[.32,.02],[.21,.07],[-.10,.06],[-.20,.14],[-.31,.10],[-.72,.17],[-1.00,.21],[-.80,.025],[-.47,-.07],[-.22,-.075],[-.17,-.15],[-.07,-.08],[.25,-.055]]},
 scythe:{c:0xb867ff,f:-1.19,p:[[.43,.035],[.29,.075],[-.63,.075],[-.77,.17],[-.99,.20],[-1.19,.11],[-1.16,-.10],[-1.02,-.33],[-.77,-.53],[-.55,-.60],[-.74,-.35],[-.81,-.10],[-.66,-.055],[.28,-.05]]}
};
const spec=id=>designs[id]||designs.rifle;
const templates=new Map(),handsCache=new Map();
function materialSet(id){
 const d=spec(id),skin=SK[save.skin]||SK.default,c=save.skin==='default'?d.c:skin.a;
 return {
  shell:new THREE.MeshStandardMaterial({color:save.skin==='default'?new THREE.Color(0x26394d).lerp(new THREE.Color(c),.13):skin.c,metalness:.38,roughness:.38}),
  dark:new THREE.MeshStandardMaterial({color:0x111c29,metalness:.55,roughness:.42}),
  metal:new THREE.MeshStandardMaterial({color:0x91a5b7,metalness:.8,roughness:.24}),
  glow:new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:1.45,metalness:.3,roughness:.22}),
  core:new THREE.MeshBasicMaterial({color:new THREE.Color(c).lerp(new THREE.Color(0xffffff),.55)})
 };
}
function makeModel(id){
 const key=id+':'+save.skin;if(templates.has(key))return templates.get(key);
 const d=spec(id),m=materialSet(id),root=new THREE.Group();root.name='flagfall-visual-model';
 const add=(geo,mat,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);root.add(o);return o};
 const box=(x,y,z,w,h,l,mat,rx=0,ry=0,rz=0)=>{const o=add(new THREE.BoxGeometry(w,h,l),mat,x,y,z);o.rotation.set(rx,ry,rz);return o};
 const disc=(x,y,z,r,len,mat,axis='z')=>{const o=add(new THREE.CylinderGeometry(r,r,len,12),mat,x,y,z);if(axis==='z')o.rotation.x=Math.PI/2;else if(axis==='x')o.rotation.z=Math.PI/2;return o};
 const ring=(x,y,z,r,t,mat,axis='z')=>{const o=add(new THREE.TorusGeometry(r,t,5,20),mat,x,y,z);if(axis==='x')o.rotation.y=Math.PI/2;else if(axis==='y')o.rotation.x=Math.PI/2;return o};
 const plate=(points,width,mat,x=0,bevel=.008)=>{
  const shape=new THREE.Shape();points.forEach(([z,y],i)=>i?shape.lineTo(z,y):shape.moveTo(z,y));shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel*.7,bevelSegments:1,curveSegments:3,steps:1});
  g.translate(0,0,-width/2);g.rotateY(-Math.PI/2);return add(g,mat,x,0,0);
 };
 const melee=!!W[id]?.x, width=melee?.045:id==='pistol'||id==='revolver'?.13:.18;
 plate(d.p,width,m.shell,0,melee?.008:.012);
 // Inset panels, edge highlights and paired luminous details.
 const zc=d.p.reduce((a,p)=>a+p[0],0)/d.p.length,yc=d.p.reduce((a,p)=>a+p[1],0)/d.p.length;
 const inset=d.p.map(([z,y])=>[zc+(z-zc)*.82,yc+(y-yc)*.70]);
 for(const side of [-1,1]){
  const x=side*(width/2+.009);
  plate(inset,.008,m.dark,x,.003);
  const strip=melee?[[d.f*.87,.02],[d.f*.42,.035],[-.12,.015],[-.20,-.005],[d.f*.60,.005]]:
   [[Math.max(d.f*.66,-.73),.065],[-.12,.093],[.09,.055],[.03,.032],[Math.max(d.f*.60,-.68),.035]];
  plate(strip,.006,m.glow,x+side*.009,.001);
  if(!melee){
   for(let i=0;i<3;i++){
    const z=-.16-i*.105;
    box(x+side*.012,-.018,z,.012,.035,.035,m.metal,.22);
   }
  }
 }
 // Follow the upper edge of each silhouette with layered, angled panels.
 const topAt=z=>{
  let y=-1;
  for(let i=0;i<d.p.length;i++){
   const [z1,y1]=d.p[i],[z2,y2]=d.p[(i+1)%d.p.length];
   if(z>=Math.min(z1,z2)&&z<=Math.max(z1,z2)&&Math.abs(z2-z1)>.0001)
    y=Math.max(y,y1+(y2-y1)*(z-z1)/(z2-z1));
  }
  return y===-1?.08:y;
 };
 if(!melee){
  const end=Math.max(d.f+.10,-.82),start=.22,steps=id==='pistol'||id==='revolver'?4:7;
  for(let i=0;i<steps;i++){
   const z=start+(end-start)*(i+.5)/steps,span=Math.abs(end-start)/steps;
   const y=topAt(z),slope=(topAt(z+.018)-topAt(z-.018))/.036,rx=-Math.atan(slope);
   box(0,y+.008,z,width*.88,.023,span*.84,m.dark,rx);
   box(0,y+.023,z,width*.48,.014,span*.72,m.metal,rx);
   if(i%2===0)for(const side of [-1,1])
    box(side*width*.34,y+.024,z,.012,.012,span*.48,m.glow,rx);
  }
  // Layer the rear housing where it is closest to the camera.
  const rearY=topAt(.29);
  box(0,rearY+.011,.29,width*.86,.024,.15,m.dark,-.12);
  box(0,rearY+.026,.29,width*.55,.015,.105,m.metal,-.12);
  for(let i=0;i<3;i++)box(0,rearY+.039,.255+i*.034,width*.49,.009,.012,m.dark);
  for(const side of [-1,1])box(side*width*.35,rearY+.028,.30,.013,.012,.10,m.glow);
  // A distinct rear sight and grip texture remain visible from the player's view.
  const sy=topAt(.17);
  box(0,sy+.025,.17,width*.83,.045,.07,m.dark);
  for(const side of [-1,1]){
   box(side*width*.28,sy+.063,.17,.021,.063,.047,m.metal);
   box(side*width*.28,sy+.078,.195,.016,.018,.009,m.glow);
   for(let i=0;i<4;i++)
    box(side*(width/2+.009),-.105-i*.032,.065-i*.013,.015,.012,.081,m.metal,-.18);
  }
 }
 if(melee){
  if(id==='katana'||id==='longsword'||id==='knife'){
   const f=d.f;
   plate([[f,.02+(id==='katana'?.19:0)],[f*.81,.07+(id==='katana'?.05:0)],[f*.47,.04],[-.22,.015],[f*.62,-.02]],.012,m.metal,0,.003);
  }
  if(id==='dualblades'){
   const copy=plate(d.p,.03,m.shell,-.17,.006);copy.rotation.z=.32;copy.position.y=.08;
  }
  for(let i=0;i<4;i++)box(0,.015,.05+i*.065,width+.018,.055,.012,m.metal);
  if(id==='scythe')ring(0,.01,-.76,.09,.012,m.glow,'x');
 }else{
  switch(id){
   case 'pistol':
    box(0,.15,-.14,.085,.035,.23,m.metal);disc(0,.04,-.47,.052,.07,m.dark);ring(0,.04,-.51,.041,.009,m.glow);break;
   case 'rifle':
    box(0,.17,-.34,.11,.028,.53,m.dark);
    for(let i=0;i<5;i++)box(0,.194,-.13-i*.105,.115,.017,.028,m.metal);
    disc(0,.07,-.91,.055,.28,m.dark);ring(0,.07,-1.04,.049,.009,m.glow);break;
   case 'smg':
    disc(0,.075,-.45,.084,.45,m.dark);
    for(let i=0;i<4;i++)ring(0,.075,-.28-i*.12,.081,.009,i%2?m.glow:m.metal);
    box(0,-.18,-.20,.10,.12,.14,m.dark,.2);break;
   case 'shotgun':
    for(const x of [-.07,.07]){
     disc(x,.05,-.85,.066,.34,m.dark);ring(x,.05,-1.02,.053,.014,m.metal);
     disc(x,.05,-1.025,.034,.008,m.glow);
    }
    box(0,-.13,-.55,.22,.09,.32,m.metal);break;
   case 'sniper':
    disc(0,.06,-.91,.032,.83,m.metal);
    disc(0,.06,-1.27,.055,.15,m.dark);ring(0,.06,-1.34,.048,.008,m.glow);
    box(0,.17,-.25,.09,.09,.10,m.dark);
    disc(0,.23,-.25,.06,.35,m.dark);ring(0,.23,-.43,.063,.012,m.metal);disc(0,.23,-.432,.046,.01,m.glow);break;
   case 'lmg':
    for(const side of [-1,1]){
     disc(side*.13,-.08,-.27,.15,.11,m.dark,'x');
     ring(side*.19,-.08,-.27,.12,.013,m.glow,'x');
    }
    box(0,.22,-.28,.16,.055,.39,m.metal);break;
   case 'carbine':
    plate([[-.74,.13],[-.52,.23],[-.12,.21],[.02,.13],[-.38,.15]],.09,m.metal);
    box(0,.22,-.40,.085,.027,.20,m.glow);ring(0,.035,-.81,.058,.011,m.glow);break;
   case 'burst':
    for(let i=-1;i<=1;i++){
     box(i*.072,.13+(.025*(1-Math.abs(i))),-.60,.043,.045,.63,m.dark);
     box(i*.072,.157+(.025*(1-Math.abs(i))),-.61,.017,.009,.48,m.glow);
    }break;
   case 'revolver':
    disc(0,.012,-.10,.103,.22,m.metal,'x');
    for(const side of [-1,1]){
     ring(side*.116,.012,-.10,.075,.012,m.dark,'x');
     disc(side*.12,.012,-.10,.032,.012,m.glow,'x');
    }
    box(0,.10,-.40,.12,.028,.29,m.metal);break;
   case 'arc':
    disc(0,.025,-.51,.078,.66,m.dark);
    for(let i=0;i<5;i++)ring(0,.025,-.22-i*.15,.083,.012,i%2?m.glow:m.metal);
    disc(0,.025,-.93,.06,.04,m.core);break;
   case 'crossbow':
    for(const side of [-1,1]){
     const wing=box(side*.27,.055,-.40,.56,.048,.105,m.metal,0,side*.32,0);
     box(side*.28,.083,-.40,.49,.016,.04,m.glow,0,side*.32,0);
     disc(side*.50,.055,-.48,.04,.06,m.dark,'x');
    }break;
   case 'drake':
    disc(0,.055,-.92,.055,.59,m.dark);
    for(let i=0;i<4;i++){
     const z=-.16-i*.20;
     for(const side of [-1,1]){
      const o=add(new THREE.ConeGeometry(.038,.18,5),i%2?m.metal:m.glow,side*.11,.16,z);
      o.rotation.z=-side*.65;o.rotation.x=-.55;
     }
    }
    ring(0,.055,-1.21,.06,.012,m.glow);break;
  }
 }
 mergeStaticMeshes(root);
 // One small moving element per design keeps the model readable at a distance.
 const rotor=new THREE.Group();rotor.name='ff-rotor';
 const rr=melee?.035:.048,rz=melee?-.12:Math.max(d.f*.48,-.50);
 const hoop=new THREE.Mesh(new THREE.TorusGeometry(rr,.006,5,20),m.glow);
 hoop.rotation.y=Math.PI/2;rotor.add(hoop);
 const shard=new THREE.Mesh(new THREE.OctahedronGeometry(.015,0),m.core);
 shard.position.set(0,rr,0);rotor.add(shard);
 rotor.position.set(width/2+.026,.025,rz);root.add(rotor);
 templates.set(key,root);return root;
}
// Blender kit shares geometry across skins. Keep procedural models available offline.
let kit=null;
function forgeModel(id){
 const key='forge:'+id+':'+save.skin;
 if(templates.has(key))return templates.get(key);
 const root=new THREE.Group(),m=materialSet(id),f=spec(id).f;
 root.name='forge-'+id;
 const {shell,dark,metal,glow,core}=m;
 // Give the recessed surfaces some light even in the night arenas.
 shell.emissive.copy(shell.color).multiplyScalar(.23);
 metal.metalness=.56;metal.emissive.setHex(0x192431);
 const brass=new THREE.MeshStandardMaterial({color:0xe3a15e,metalness:.52,roughness:.31,emissive:0x301408});
 const mesh=(g,mat,x,y,z)=>{
  const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);root.add(o);return o;
 };
 const part=(name,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{
  const o=mesh(kit[name].clone(),mat,x,y,z);o.scale.set(sx,sy,sz);return o;
 };
 const box=(mat,x,y,z,w,h,l,angle=0)=>{
  const o=mesh(new THREE.BoxGeometry(w,h,l),mat,x,y,z);o.rotation.x=angle;return o;
 };
 const tube=(mat,x,y,z,r,l,axis='z',r2=r)=>{
  const o=mesh(new THREE.CylinderGeometry(r2,r,l,20),mat,x,y,z);
  if(axis==='z')o.rotation.x=Math.PI/2;
  if(axis==='x')o.rotation.z=Math.PI/2;
  return o;
 };
 const rim=(mat,x,y,z,r,t,side=false)=>{
  const o=mesh(new THREE.TorusGeometry(r,t,6,28),mat,x,y,z);
  if(side)o.rotation.y=Math.PI/2;return o;
 };
 const wire=(mat,pts,r)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>v(...p))),16,r,6,false),mat,0,0,0);
 const sides=[-1,1],scoped=id==='sniper'||id==='drake',short=id==='pistol'||id==='revolver';
 if(W[id].x){
  const kat=id==='katana',hook=id==='scythe',twin=id==='dualblades';
  const cosmic=new THREE.MeshBasicMaterial({map:getGalaxyKatanaTexture(),side:THREE.DoubleSide});
  const magenta=new THREE.MeshBasicMaterial({color:0xff48c6});
  for(const x of twin?[-.43,.065]:[0]){
   tube(dark,x,0,.144,.036,.44);
   for(let i=0;i<12;i++){
    const band=rim(i%4===0?brass:shell,x,0,-.035+.033*i,.036,.006);
    band.rotation.x=i%2?.32:-.32;
   }
   tube(brass,x,0,.373,.042,.037);
   tube(glow,x,0,.396,.027,.01);
   tube(metal,x,0,-.071,.048,.085);
   if(kat){
    tube(dark,x,0,-.087,.115,.024);
    rim(brass,x,0,-.087,.114,.008);rim(glow,x,0,-.072,.085,.004);
    for(let i=0;i<8;i++)tube(brass,x+.065*Math.cos(i*.7854),.065*Math.sin(i*.7854),-.071,.008,.01);
    part('Blade',cosmic,x,0,-.105,1,1,-f-.105);
    part('Edge',core,x,0,-.105,1,1,-f-.105);
    for(const s of sides){
     wire(magenta,[[s*.017,.032,-.109],[s*.017,.042,-.63],[s*.017,.087,-1.106],[0,.219,f]],.005);
     wire(glow,[[s*.018,-.016,-.109],[s*.018,.011,-.65],[s*.018,.05,-1.12],[0,.213,f]],.003);
    }
   }else if(hook){
    tube(shell,0,0,-.61,.036,1.15);
    for(let i=0;i<6;i++)rim(i%2?glow:metal,0,0,-.19-.139*i,.036,.006);
    const blade=part('Hook',cosmic,0,0,-.95,1,1,1.12);blade.rotation.x=1.31;
    for(const s of sides){
     const edge=wire(glow,[[s*.03,.002,0],[s*.03,.069,-.42],[s*.03,.143,-.69],[s*.03,.17,-1.12]],.009);
     edge.position.z=-.95;edge.rotation.x=1.31;
    }
    tube(brass,0,.094,-1.025,.083,.088,'x');tube(glow,0,.094,-1.025,.06,.1,'x');
   }else{
    part('Fang',metal,x,0,-.1,1,id==='longsword'?1.5:1,-f-.1);
    for(const s of sides){
     part('Fang',shell,x+s*.021,0,-.1,.24,.68,(-f-.1)*.86);
     part('Fang',glow,x+s*.027,0,-.1,.09,.17,(-f-.1)*.8);
     if(id==='longsword')part('Wing',brass,x,0,-.08,1,.84,.63).rotation.z=s*1.37;
    }
    box(brass,x,0,-.086,.125,.154,.027);
   }
  }
  // Rotate around the grip so the edge reads across the screen.
  const grip={
   katana:[.558,-.093,-.48],scythe:[.655,-.265,1.31],longsword:[.51,.535,.52],
   knife:[.198,.467,-.59],dualblades:[.477,0,0]
  }[id];
  root.rotation.set(...grip);
  const pivot=v(0,0,.16);root.position.copy(pivot).sub(pivot.clone().applyQuaternion(root.quaternion));
  root.userData.cosmic=kat||hook;
 }else{
  part('Grip',dark);
  for(let i=0;i<6;i++)box(shell,0,-.087-i*.026,.076+i*.006,.085,.012,.097,.19);
  wire(metal,[[0,-.052,.04],[0,-.13,.006],[0,-.131,-.083],[0,-.044,-.11]],.009);
  wire(brass,[[0,-.042,-.038],[0,-.084,-.026],[0,-.105,-.045]],.009);
  if(short){
   part('Slide',shell);
   box(dark,0,-.045,-.17,.09,.067,.322);
   for(const s of sides){
    for(let i=0;i<6;i++)box(metal,s*.061,.039,.108-i*.021,.006,.075,.01,-.31);
    box(glow,s*.061,.055,-.325,.005,.009,.171);
   }
   if(id==='revolver'){
    tube(metal,0,.012,-.127,.103,.18);
    for(let i=0;i<8;i++)tube(dark,.093*Math.cos(i*Math.PI/4),.012+.093*Math.sin(i*Math.PI/4),-.127,.016,.146);
    rim(brass,0,.012,-.046,.101,.006);
   }
  }else{
   part('Receiver',shell);part('Stock',dark);
   const pad=({lmg:brass,carbine:metal,drake:brass,smg:dark,shotgun:dark,arc:dark})[id]||shell;
   box(pad,0,.047,.251,.115,.038,.145);
   for(const s of sides){
    box(glow,s*.048,.066,.267,.006,.005,.105);
    tube(metal,s*.055,.008,.292,.015,.008,'x');
    tube(dark,s*.06,.008,.292,.008,.004,'x');
    if(id==='drake')part('Wing',brass,s*.047,.072,.084,.64,.77,.52).rotation.z=s*.58;
    if(id==='shotgun'&&s<0)for(let j=0;j<4;j++){
     tube(brass,-.095,.081,.097-j*.051,.024,.029,'y');
     tube(shell,-.095,.012,.097-j*.051,.023,.111,'y');
    }
    if(id==='arc')wire(glow,[[s*.04,.068,.31],[s*.076,.111,.12],[s*.097,.099,-.12],[s*.067,.054,-.35]],.007);
   }
   for(let i=0;i<5;i++)box(dark,0,.066,.218+i*.02,.079,.006,.006);
   if(id==='lmg'){
    tube(dark,0,-.16,-.233,.146,.31,'x');
    for(const s of sides){rim(brass,s*.156,-.16,-.233,.116,.01,true);tube(glow,s*.157,-.16,-.233,.046,.01,'x')}
   }else if(id!=='crossbow'&&id!=='shotgun')part('Magazine',dark,0,0,0,1,id==='smg'?1.19:.93,1);
   const length=-f-.51;
   if(id!=='arc')part('Shroud',id==='carbine'?metal:shell,0,.029,-.313,1,1,length);
   for(const s of sides){
    part('Cheek',dark,s*.074);
    for(let i=0;i<3;i++)tube(metal,s*.082,.053,.106-i*.155,.009,.008,'x');
    box(glow,s*.082,.023,.006,.004,.008,.158);
    for(let i=0;i<6;i++){
     const z=-.35-length*.123*i;
     box(dark,s*.059,.045,z,.008,.053,length*.076,-.27);
     box(glow,s*.064,.045,z,.003,.032,length*.034,-.27);
    }
   }
   const rail=id==='burst'?metal:dark;
   for(let i=0;i<15;i++)box(rail,0,.111,.113-i*.034,.091,.018,.023);
   if(id==='arc'||id==='smg'){
    tube(dark,0,.045,-.33-length/2,.08,length);
    for(let i=0;i<8;i++)rim(i%2?glow:metal,0,.045,-.347-i*length*.122,.081,.009);
   }
   if(id==='shotgun'){
    box(dark,0,-.067,-.56,.169,.083,.311);
    for(let i=0;i<8;i++)box(metal,0,-.063,-.451-.032*i,.177,.081,.01);
   }
   if(id==='crossbow')for(const s of sides){
    const points=[[0,.067,-.59],[s*.26,.077,-.68],[s*.47,.083,-.51],[s*.56,.09,-.33]];
    wire(shell,points,.036);wire(glow,points.map(([x,y,z])=>[x,y+.034,z]),.006);
    tube(metal,s*.56,.09,-.33,.053,.048,'y');
    wire(core,[points[3],[s*.25,.126,-.14],[0,.134,.02]],.004);
   }
  }
  const barrels=id==='shotgun'?[-.059,.059]:id==='burst'?[-.064,0,.064]:[0];
  for(const x of barrels){
   const r=id==='burst'?.03:short?.035:.048;
   tube(metal,x,.045,f+.147,r*.74,.29);
   tube(dark,x,.045,f+.058,r,.116);rim(glow,x,.045,f+.029,r,.004);
   rim(metal,x,.045,f+.004,r*.84,.005);
  }
  if(scoped){
   for(const z of [-.269,-.034])box(dark,0,.153,z,.079,.078,.061);
   tube(dark,0,.209,-.155,.05,.495);
   tube(shell,0,.209,-.357,.083,.142,'z',.055);
   tube(shell,0,.209,.061,.071,.133);
   for(const z of [-.401,-.375,.023,.052,.097])rim(z===.052?glow:metal,0,.209,z,z<0?.079:.071,.005);
   tube(dark,0,.209,.13,.061,.015);
   tube(new THREE.MeshBasicMaterial({map:getGalaxyKatanaTexture()}),0,.209,.139,.052,.003);
   rim(brass,0,.209,.141,.055,.003);
   tube(metal,0,.267,-.16,.043,.069,'y');tube(dark,0,.302,-.16,.047,.024,'y');
   if(id==='drake')for(const s of sides)for(let i=0;i<4;i++)part('Wing',i===0?brass:shell,s*.043,.077,-.39-i*.13,.8,.77-i*.088,.59).rotation.z=s*.61;
  }else if(short){
   for(const s of sides)box(glow,s*.036,.111,.115,.016,.031,.029);
   box(core,0,.114,-.387,.012,.033,.022);
  }else{
   box(dark,0,.132,-.059,.129,.033,.105);
   rim(id==='burst'?brass:metal,0,.189,-.059,.059,.011);rim(dark,0,.189,-.04,.059,.01);
   for(const s of sides)box(glow,s*.051,.152,-.029,.012,.019,.008);
   tube(core,0,.189,-.06,.004,.003);
  }
 }
 mergeStaticMeshes(root);
 if(id==='katana'||id==='scythe'){
  // Feathered light along the cutting edge, batched into one ribbon.
  const hook=id==='scythe',verts=[],uv=[],indices=[];
  const path=hook?[[0,0],[-.42,.069],[-.69,.143],[-1.12,.17]]:[[-.105,-.035],[-.627,-.018],[-1.12,.023],[-1.35,.105],[-1.48,.22]];
  for(let i=0;i<path.length;i++){
   const [z,y]=path[i],width=i===path.length-1?.025:.135;
   for(const s of [-1,1]){verts.push(-.021,y+s*width,z);uv.push(i/(path.length-1),s)}
   const j=i*2;if(i)indices.push(j-2,j-1,j,j,j-1,j+1);
  }
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geom.setIndex(indices);
  const ribbon=mesh(geom,new THREE.ShaderMaterial({
   uniforms:{time:{value:0}},transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,
   vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 coord;uniform float time;
    void main(){
     float u=coord.x, d=abs(coord.y);
     float wave=sin(22.*u-time*3.);
     float halo=pow(max(0.,1.-d),3.)*(.68+.22*wave);
     float filament=exp(-80.*abs(coord.y+.29+.12*wave));
     vec3 tint=mix(vec3(.27,.05,1.),vec3(1.,.06,.57),.5+.5*sin(time+u*8.));
     gl_FragColor=vec4(tint*(halo+filament)+vec3(.75,.69,1.)*exp(-19.*d),smoothstep(0.,.12,u));
    }`
  }),0,0,hook?-.95:0);
  if(hook)ribbon.rotation.x=1.31;
  ribbon.name='edge-light';
 }

 templates.set(key,root);return root;
}
if(THREE.GLTFLoader)new THREE.GLTFLoader().load('forge.glb?v=1',({scene})=>{
 const parts={};
 scene.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry,p=g.attributes.position,uv=[];
  for(let i=0;i<p.count;i++)uv.push(-p.getZ(i),p.getY(i)*3+.24);
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  parts[o.name]=g;
 });
 if(!'Blade Edge Fang Hook Wing Grip Magazine Slide Shroud Receiver Stock Cheek'.split(' ').every(n=>parts[n]))return;
 kit=parts;
 if(gun&&P&&P.w&&gun.userData.ffModel){
  const model=forgeModel(P.w).clone(true);
  if(W[P.w].x){const gloves=gun.children.find(o=>o!==gun.userData.ffModel);if(gloves){gloves.position.copy(model.position);gloves.rotation.copy(model.rotation);gloves.rotation.z=0}}
  gun.remove(gun.userData.ffModel);gun.add(model);
  gun.userData.ffModel=model;gun.userData.ffRotor=null;
 }
},undefined,()=>console.warn('Using procedural Flagfall models'));

function hands(id){
 const team=P?.team||'blue',key=id+':'+team;
 if(!handsCache.has(key)){
  const root=new THREE.Group();addWeaponHands(root,id);
  const hand=root.children[0];if(hand)mergeStaticMeshes(hand);
  handsCache.set(key,root);
 }
 return handsCache.get(key).clone(true);
}
// Shared templates are retained when swapping weapons.
mkGun=function(id){
 if(gun)cam.remove(gun);
 gun=new THREE.Group();gun.userData.visualIndex=Object.keys(W).indexOf(id);
 gun.userData.muzzlePoint=v(0,.045,spec(id).f);
 const model=(kit?forgeModel(id):makeModel(id)).clone(true);const gloves=hands(id);
 if(kit&&W[id].x){gloves.position.copy(model.position);gloves.rotation.copy(model.rotation);gloves.rotation.z=0}
 gun.add(model,gloves);
 gun.userData.ffModel=model;gun.userData.ffRotor=model.getObjectByName('ff-rotor');
 gun.position.set(.31,-.35,-.78);cam.add(gun);weaponEquipT=.34;
};
refreshCosmeticSurfaces=function(){};
animateVisualDecorations=function(now){
 if(gun?.userData.ffModel?.userData.cosmic){
  const light=gun.userData.ffModel.getObjectByName('edge-light');
  light.visible=!potatoMode;
  light.material.uniforms.time.value=now*.001;
  if(potatoMode)return;
  const map=getGalaxyKatanaTexture();
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.offset.set((now*.00007)%1,Math.sin(now*.00063)*.07);
 }
 if(!gun?.userData.ffRotor)return;
 const rotor=gun.userData.ffRotor;
 if(potatoMode){rotor.visible=false;return}
 rotor.visible=true;
 if(state==='play'){const t=now*.001;rotor.rotation.x=t*1.65;rotor.rotation.z=Math.sin(t*1.3)*.12}
};
// Build the armory illustration from the same silhouette used in play.
ffWeaponPreviewSvg=function(id,accent){
 const d=spec(id),X=z=>390-(z+1.50)*180,Y=y=>81-y*190;
 const path=pts=>pts.map(([z,y],i)=>(i?'L':'M')+X(z).toFixed(1)+' '+Y(y).toFixed(1)).join(' ')+' Z';
 const zc=d.p.reduce((a,p)=>a+p[0],0)/d.p.length,yc=d.p.reduce((a,p)=>a+p[1],0)/d.p.length;
 const inner=d.p.map(([z,y])=>[zc+(z-zc)*.82,yc+(y-yc)*.66]);
 const c='#'+d.c.toString(16).padStart(6,'0');
 const idSafe='ffv'+id;
 let detail='';
 if(!W[id]?.x){
  for(let i=0;i<3;i++){const x=145+i*22;detail+='<path d="M'+x+' 81l9 -9" stroke="#a8bbcf" stroke-width="3"/>'}
  detail+='<path d="M112 65 L250 58" stroke="#a8bbcf" stroke-width="2" opacity=".65"/>';
  for(let i=0;i<6;i++){const x=135+i*14;detail+='<path d="M'+x+' 66l-5 9" stroke="#75899d" stroke-width="2"/>'}
  if(id==='sniper')detail+='<rect x="155" y="43" width="70" height="14" rx="5" fill="#162d42" stroke="'+c+'" stroke-width="3"/>';
  if(id==='arc'||id==='smg')for(let i=0;i<4;i++)detail+='<path d="M'+(210+i*12)+' 61v28" stroke="'+c+'" stroke-width="3"/>';
  if(id==='lmg'||id==='revolver')detail+='<circle cx="192" cy="88" r="13" fill="#182735" stroke="'+c+'" stroke-width="4"/>';
 }
 return '<svg viewBox="0 0 420 170" role="img" aria-label="'+ffDisplayName(id)+' design"><defs><linearGradient id="'+idSafe+'m" x2=".2" y2="1"><stop stop-color="#7890a8"/><stop offset=".23" stop-color="#304459"/><stop offset=".68" stop-color="#101c2c"/><stop offset="1" stop-color="#253548"/></linearGradient></defs><g transform="translate(12 8)"><path d="'+path(d.p)+'" fill="url(#'+idSafe+'m)" stroke="#9eb3c8" stroke-width="2" stroke-linejoin="round"/><path d="'+path(inner)+'" fill="#101b29" stroke="'+c+'" stroke-width="2"/>'+detail+'</g></svg>';
};
// Reuse GPU buffers for short-lived effects instead of allocating meshes per shot.
const capacity=220,xyz=new Float32Array(capacity*3),rgb=new Float32Array(capacity*3);
const velocity=new Float32Array(capacity*3),life=new Float32Array(capacity),ageMax=new Float32Array(capacity);
const particlesGeo=new THREE.BufferGeometry();
particlesGeo.setAttribute('position',new THREE.BufferAttribute(xyz,3));
particlesGeo.setAttribute('color',new THREE.BufferAttribute(rgb,3));
particlesGeo.setDrawRange(0,0);
const particles=new THREE.Points(particlesGeo,new THREE.PointsMaterial({
 map:ffGlowMap(),size:.16,vertexColors:true,transparent:true,opacity:.92,
 blending:THREE.AdditiveBlending,depthWrite:false
}));
particles.frustumCulled=false;scene.add(particles);
let count=0;
const colors=new Map();
function tint(c){
 if(!colors.has(c))colors.set(c,new THREE.Color(c));
 return colors.get(c);
}
sparks=function(p,c,n){
 if(potatoMode)return;
 const col=tint(c),limit=Q?capacity:100;
 for(let j=0;j<n&&count<limit;j++){
  const i=count++,k=i*3,t=.17+Math.random()*.29;
  xyz[k]=p.x;xyz[k+1]=p.y;xyz[k+2]=p.z;
  velocity[k]=(Math.random()-.5)*10;velocity[k+1]=1.4+Math.random()*5.8;velocity[k+2]=(Math.random()-.5)*10;
  rgb[k]=col.r;rgb[k+1]=col.g;rgb[k+2]=col.b;particleColors[i]=col;life[i]=ageMax[i]=t;
 }
};
function batch(geometry,n){
 const mat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.88,
  side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false});
 const obj=new THREE.InstancedMesh(geometry,mat,n);obj.count=0;obj.frustumCulled=false;scene.add(obj);
 return obj;
}
const beams=batch(new THREE.CylinderGeometry(1,1,1,6,1,true),64);
const rings=batch(new THREE.RingGeometry(.80,1,32),24);
const flashes=batch(new THREE.OctahedronGeometry(1,0),20);
const slashes=batch(new THREE.RingGeometry(.87,1,48,1,-.18,Math.PI*1.22),18);
const beamList=[],ringList=[],flashList=[],slashList=[];
const matrix=new THREE.Matrix4(),quat=new THREE.Quaternion(),scale=new THREE.Vector3(),pos=new THREE.Vector3();
const axisY=v(0,1,0),axisZ=v(0,0,1),delta=v(),colTmp=new THREE.Color();
function push(list,max,item){if(potatoMode&&list.length>=3)return;if(list.length>=max)list.shift();list.push(item)}
function ringAt(p,c,size,life=.25,floor=false){
 push(ringList,24,{p:p.clone(),c,size,t:life,max:life,floor});
}
function beamAt(a,b,c,width=.028,life=.12){
 if(a.distanceToSquared(b)<.001)return;
 push(beamList,64,{a:a.clone(),b:b.clone(),c,width,t:life,max:life});
}
// Trail radius, lifetime, flash radius, flare length, rays, residual sparks.
const shots={
 pistol:[.022,.135,.16,.34,4,4],revolver:[.046,.205,.33,.64,6,14],
 rifle:[.026,.115,.18,.43,3,5],smg:[.019,.095,.105,.24,2,3],
 shotgun:[.022,.148,.36,.58,8,14],sniper:[.041,.284,.275,.81,4,9],
 lmg:[.031,.14,.24,.51,5,7],carbine:[.019,.16,.145,.31,3,4],
 burst:[.022,.164,.196,.39,3,5],arc:[.026,.186,.24,.32,6,8],
 crossbow:[.036,.245,.127,.145,0,3],drake:[.053,.269,.305,.69,7,12]
};
const spectrum=[0x39e5ff,0xff56ac,0xffcb51];
const rightAxis=v(1,0,0),upAxis=v(0,1,0);
function shotAxes(d){
 rightAxis.crossVectors(d,axisY);
 if(rightAxis.lengthSq()<.0001)rightAxis.set(1,0,0);else rightAxis.normalize();
 upAxis.crossVectors(rightAxis,d).normalize();
}
function attackHue(id){
 if(id==='burst')return spectrum[(P.ammo?.burst||0)%3];
 return signatures[id]?.[1]||spec(id).c;
}
tracer=function(sh,a,b){
 const id=sh?.w||'rifle',profile=shots[id]||shots.rifle;
 const [width,life]=profile,c=sh?.isP?attackHue(id):spec(id).c;
 beamAt(a,b,c,width,life);
 if(potatoMode||!sh?.isP)return;
 const d=delta.copy(b).sub(a),len=d.length();if(len<.05)return;d.normalize();shotAxes(d);
 if(id==='arc'){
  let prev=a;
  for(let i=1;i<=9;i++){
   const next=a.clone().lerp(b,i/9);
   if(i<9)next.addScaledVector(rightAxis,Math.sin(13.5*i+len)*.19).addScaledVector(upAxis,Math.cos(i*2.5)*.18);
   beamAt(prev,next,i%2?0xf2ffff:0x8396ff,.024,.151);prev=next;
  }
 }else if(id==='drake'||id==='carbine'||id==='crossbow'){
  const wing=id==='drake'?.145:.078;
  for(const sign of [-1,1]){
   const tip=a.clone().lerp(b,.31).addScaledVector(rightAxis,sign*wing);
   beamAt(a,tip,sign<0?0xe6ffff:signatures[id][2],.014,life);
   beamAt(tip,b,c,.013,life*.85);
  }
 }else if(id==='sniper'||id==='revolver'){
  for(let i=1;i<5;i++)ringAt(a.clone().addScaledVector(d,Math.min(len,27)*i/5),c,i*.145,.11+i*.047);
 }else if(id==='rifle'||id==='lmg'){
  beamAt(a,a.clone().lerp(b,.28),0xfff4cf,width*1.42,.062);
 }
 beamAt(a,b,0xe4faff,width*.45,.081);
};
muzzleVFX=function(origin,direction,id){
 const profile=shots[id];if(!profile)return;
 const [,life,size,length,n,sparkCount]=profile,c=attackHue(id),p=origin.clone().addScaledVector(direction,.065);
 // A bow launches a bolt from the rail without a firearm flash.
 if(id!=='crossbow')push(flashList,20,{p,d:direction.clone(),c,t:life*.55,max:life*.55,size,length});
 ringAt(p,c,size,life);
 if(potatoMode)return;
 shotAxes(direction);
 for(let i=0;i<n;i++){
  const a=6.283185*i/n+(id==='burst'?P.ammo.burst*.635:.32);
  const tip=p.clone().addScaledVector(direction,length*(i%2?.39:.72))
   .addScaledVector(rightAxis,size*.63*Math.cos(a)).addScaledVector(upAxis,size*.63*Math.sin(a));
  beamAt(p,tip,id==='burst'?spectrum[i%3]:i%2?c:0xfff2ca,.018,life*.57);
 }
 if(id==='shotgun')for(const side of [-1,1])ringAt(p.clone().addScaledVector(rightAxis,side*.073),0xffcf84,.235,.12);
 if(id==='smg')ringAt(p.clone().addScaledVector(direction,.22),0xff99ff,.145,.126);
 sparks(p,c,sparkCount);
};
addImpactVFX=function(p,c=0x8feaff,head=false){
 ringAt(p,head?0xffdf8e:c,head?1.05:.53,head?.28:.18);
 if(!potatoMode){
  ringAt(p,0xfff5e2,.26,.095);
  for(let i=0;i<(head?4:2);i++){
   const theta=i*2.4+p.z;
   beamAt(p,p.clone().add(v(Math.cos(theta)*.38,.19+i*.13,Math.sin(theta)*.38)),0xffb960,.015,.108);
  }
 }
 sparks(p,head?0xffdf8e:c,head?7:3);
};
eliminationVFX=function(p,c){
 ringAt(p.clone().add(v(0,.07,0)),c,3.8,.46,true);
 if(!potatoMode){ringAt(p.clone().add(v(0,1.1,0)),c,1.1,.32);sparks(p.clone().add(v(0,1,0)),c,16)}
};
function updateList(list,mesh,dt,kind){
 let j=0;
 for(let i=0;i<list.length;i++){
  const item=list[i];item.t-=dt;if(item.t<=0)continue;list[j]=item;
  const f=Math.max(0,item.t/item.max);
  if(kind==='beam'){
   delta.copy(item.b).sub(item.a);const len=delta.length();quat.setFromUnitVectors(axisY,delta.normalize());
   pos.copy(item.a).add(item.b).multiplyScalar(.5);scale.set(item.width*f,len,item.width*f);
  }else if(kind==='ring'){
   pos.copy(item.p);
   if(item.floor)quat.setFromAxisAngle(v(1,0,0),-Math.PI/2);else quat.copy(cam.quaternion);
   const s=Math.max(.015,item.size*(1-f));scale.set(s,s,s);
  }else if(kind==='slash'){
   pos.copy(item.p).addScaledVector(item.d,(1-f)*.55);
   quat.copy(item.q);const k=.72+(1-f)*.52;scale.set(item.w*k,item.h*k,1);
  }else{
   pos.copy(item.p);quat.setFromUnitVectors(axisZ,item.d);
   const s=item.size*f*.69;scale.set(s,s,item.length*f);
  }
  matrix.compose(pos,quat,scale);mesh.setMatrixAt(j,matrix);
  colTmp.copy(tint(item.c)).multiplyScalar(Math.max(.05,f));mesh.setColorAt(j,colTmp);j++;
 }
 list.length=j;mesh.count=j;
 if(j){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
}
function updateBatches(dt){
 if(state!=='play'){
  count=0;beamList.length=ringList.length=flashList.length=slashList.length=0;
  particlesGeo.setDrawRange(0,0);beams.count=rings.count=flashes.count=slashes.count=0;return;
 }
 if(potatoMode&&count)count=0;
 let j=0;
 for(let i=0;i<count;i++){
  life[i]-=dt;if(life[i]<=0)continue;
  const k=i*3,m=j*3;velocity[k+1]-=10*dt;
  xyz[m]=xyz[k]+velocity[k]*dt;xyz[m+1]=xyz[k+1]+velocity[k+1]*dt;xyz[m+2]=xyz[k+2]+velocity[k+2]*dt;
  if(i!==j){velocity[m]=velocity[k];velocity[m+1]=velocity[k+1];velocity[m+2]=velocity[k+2];life[j]=life[i];ageMax[j]=ageMax[i]}
  const brightness=life[j]/ageMax[j];
  // Preserve each particle's original hue when compacting the buffer.
  const c=particleColors[i];if(c){particleColors[j]=c;rgb[m]=c.r*brightness;rgb[m+1]=c.g*brightness;rgb[m+2]=c.b*brightness}
  j++;
 }
 count=j;particlesGeo.setDrawRange(0,count);
 if(count){particlesGeo.attributes.position.needsUpdate=true;particlesGeo.attributes.color.needsUpdate=true}
 updateList(beamList,beams,dt,'beam');updateList(ringList,rings,dt,'ring');updateList(flashList,flashes,dt,'flash');updateList(slashList,slashes,dt,'slash');
}
const particleColors=new Array(capacity);
// Roll, width, height and lifetime for each part of a melee swing.
const sweeps={
 knife:[[-.94,1.34,.41,.188]],
 katana:[[-.43,3.65,1.05,.46],[-.48,3.43,.88,.38]],
 scythe:[[.14,4.17,1.46,.59],[.26,3.94,1.06,.43]],
 longsword:[[-1.31,2.81,1.38,.51],[-1.37,2.52,.97,.37]],
 dualblades:[[-.86,2.3,.84,.28],[.86,2.3,.84,.36]]
};
meleeWeaponVFX=function(id){
 if(!P||!sweeps[id])return;
 const d=dir().normalize(),p=eye(P).addScaledVector(d,W[id].x*.82);
 const [,c,accent]=signatures[id];
 let index=0;
 for(const [angle,w,h,life] of sweeps[id]){
  const q=cam.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(axisZ,angle));
  const pushArc=(color,s,t)=>push(slashList,18,{p:p.clone(),d:d.clone(),q,w:w*s,h:h*s,c:color,t,max:t});
  pushArc(index++?accent:c,1,life);
  if(potatoMode)break;
  pushArc(0xfff6ff,.948,life*.55);
 }
 sparks(p,c,id==='knife'?7:17);
 if(id==='katana'||id==='scythe'||id==='longsword'){
  ringAt(p.clone().setY(P.pos.y+.12),accent,id==='scythe'?3.6:2.6,.51,true);
  if(!sever.active&&!potatoMode)triggerAbilityWorld(c,.46,'blade');
 }
};
// Cartridge effects are pooled and omitted in Potato Mode.
const shellMesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(.017,.017,.085,7),
 new THREE.MeshStandardMaterial({color:0xd2a85f,metalness:.72,roughness:.3}),24);
shellMesh.count=0;shellMesh.frustumCulled=false;scene.add(shellMesh);
const shellList=[];
ejectShell=function(weapon){
 if(potatoMode||!gun||shellList.length>=24)return;
 const p=gun.localToWorld(v(.14,-.015,-.2));
 const right=v(1,0,0).applyQuaternion(cam.quaternion),up=v(0,1,0).applyQuaternion(cam.quaternion);
 shellList.push({p,vel:right.multiplyScalar(1.8+Math.random()).addScaledVector(up,.7+Math.random()),
  spin:Math.random()*8,t:.65});
};
updateShells=function(dt){
 if(state!=='play'||potatoMode){shellList.length=0;shellMesh.count=0;return}
 let j=0;
 for(let i=0;i<shellList.length;i++){
  const s=shellList[i];s.t-=dt;if(s.t<=0)continue;shellList[j]=s;
  s.vel.y-=9.8*dt;s.p.addScaledVector(s.vel,dt);
  if(s.p.y<.025){s.p.y=.025;s.vel.y=Math.abs(s.vel.y)*.18;s.vel.x*=.7;s.vel.z*=.7}
  s.spin+=dt*12;quat.setFromAxisAngle(axisZ,s.spin);scale.setScalar(1);
  matrix.compose(s.p,quat,scale);shellMesh.setMatrixAt(j++,matrix);
 }
 shellList.length=j;shellMesh.count=j;if(j)shellMesh.instanceMatrix.needsUpdate=true;
};
// Keep the original ability animations and make their screen overlay lighter.
showCosmeticParticles=function(label,color){
 if(potatoMode)return;
 const now=performance.now(),seed=cosmeticHash(label);
 if(now-cosmeticLast<100&&label==='world')return;
 cosmeticLast=now;
 const c=typeof color==='number'?color:finishPalette[seed%finishPalette.length];
 spawnWorldBurst(c,seed,now);
};
const originalAdapt=adaptPerformance;
let shadowTick=0,qualityWindow=0,qualityFrames=0,qualityCeiling=1.35,qualityGood=0,qualityMode='';
R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;
adaptPerformance=function(dt,realDt=dt){
 originalAdapt(dt,realDt);updateBatches(dt);tickUniverse(dt);
 // Adjust the rendering budget gradually during sustained slow frames.
 const mode=potatoMode?'potato':Q?'high':'smooth';
 if(mode!==qualityMode){qualityMode=mode;qualityCeiling=potatoMode?.72:Q?1.35:1.3;qualityWindow=qualityFrames=qualityGood=0}
 if(Q&&!potatoMode&&state==='play'&&!document.hidden&&realDt<.5){
  qualityWindow+=realDt;qualityFrames++;
  if(qualityWindow>=2.5){
   const fps=qualityFrames/qualityWindow,minimum=.54,maximum=1.35;
   if(fps<43){qualityCeiling=Math.max(minimum,qualityCeiling-.10);qualityGood=0}
   else if(fps>57){if(++qualityGood>=3){qualityCeiling=Math.min(maximum,qualityCeiling+.04);qualityGood=0}}
   else qualityGood=0;
   qualityWindow=qualityFrames=0;
  }
 }
 const desired=Math.min(devicePixelRatio||1,qualityCeiling);
 if(Q&&!potatoMode&&Math.abs(R.getPixelRatio()-desired)>.015){
  R.setPixelRatio(desired);if(comp&&comp.setPixelRatio)comp.setPixelRatio(desired);
 }
 shadowTick-=dt;
 if(shadowTick<=0&&!potatoMode){R.shadowMap.needsUpdate=true;shadowTick=state==='play'?.065:.24}
};
const originalGraphics=setGraphicsMode;
setGraphicsMode=function(high){
 originalGraphics(high);
 if(high&&!potatoMode){
  const ratio=Math.min(devicePixelRatio||1,1.35);
  R.setPixelRatio(ratio);R.setSize(innerWidth,innerHeight);
  if(comp){if(comp.setPixelRatio)comp.setPixelRatio(ratio);comp.setSize(innerWidth,innerHeight)}
 }
 R.shadowMap.needsUpdate=true;
};
// Refresh the armory after installing the new previews.
if(typeof ffUpdateWeaponShowcase==='function')ffUpdateWeaponShowcase();


const oldDrive=drive;
let exhaustTick=0;
drive=function(dt){
 oldDrive.apply(this,arguments);
 const c=P?.drv;if(!c||c.vx===undefined)return;
 const fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw),fw=c.vx*fx+c.vz*fz;
 const boost=!!((keys.ShiftLeft||keys.ShiftRight)&&keys.KeyW&&fw>2);
 if(boost){c.vx+=fx*30*dt;c.vz+=fz*30*dt}
 const cap=boost?32:20;
 if(fw>cap){const cut=(fw-cap)*(boost?1:Math.min(1,dt*4));c.vx-=fx*cut;c.vz-=fz*cut;c.sp=fw-cut}
 if(boost&&!potatoMode&&(exhaustTick-=dt)<=0){
  exhaustTick=.085;
  for(const side of [-.685,.685]){
   const p=v(c.pos.x-fx*2.46-fz*side,.448,c.pos.z-fz*2.46+fx*side);
   beamAt(p,p.clone().add(v(-fx*1.3,.02,-fz*1.3)),0x70daff,.041,.09);
   sparks(p,0x65bdff,2);
  }
 }
};
// Mirrored lane entrances and cover use the same wall registry as the rest of the arena.
// Batch the cosmetic pieces by shape and lighting to limit draw calls.
function buildDistricts(){
 const canyon=M.seed===21,neon=M.seed===99,rand=rng(M.seed*3109);
 const rows=new Map(),temp=new THREE.Object3D(),previous=curC;
 const steel=0x24344a,iron=0x526175,amber=0xffa42e,pink=0xff40ad,blue=0x2eeaff;
 function put(kind,c,x,y,z,w,h,d,lit=false,rz=0,ry=0,rx=0){
  const key=kind+(lit?'Light':'');
  if(!rows.has(key))rows.set(key,{kind,lit,pieces:[]});
  rows.get(key).pieces.push([c,x,y,z,w,h,d,rz,ry,rx]);
 }
 const box=(...a)=>put('beam',...a),pipe=(...a)=>put('pipe',...a);
 function solid(x,z,w,d,h,c){
  curC=c;const o=addBox(x,z,w,d,h,0,0);o.userData.district=M.n;curC=previous;
 }
 function stone(x,z,w,d,h){
  solid(x,z,w,d,h,0x995e42);
  // Stack uneven shelves around a solid core.
  for(let i=0;i<6;i++){
   const k=1.05-i*.012+rand()*.05;
   put('rock',[0x9b5538,0xc36e43,0xa85437,0xd0834f,0xb3623b,0xe49b5e][i],
    x,(i+.5)*h/6,z,w*.663*k,h*.18,d*.663*k,false,.018*Math.sin(i),.38+rand()*.07);
  }
 }
 function container(x,z,c,h=3.3){
  solid(x,z,7,3.1,h,c);
  for(const sign of [-1,1]){
   for(let i=-3;i<=3;i++)box(c,x+i,h/2,z+sign*1.57,.12,h,.09);
   for(const y of [.12,h-.12])box(steel,x,y,z,7.1,.22,3.22);
   for(const dx of [-3.4,3.4])box(iron,x+dx,h/2,z+sign*1.55,.18,h,.14);
   box(0xffcb64,x-2.5,h*.72,z+sign*1.632,1.12,.28,.04,true);
  }
 }
 for(const s of [-1,1]){
  const z=s*108,team=s>0?0xff4462:0x458aff;
  // Leave the centre street and both vehicle lanes open.
  for(const a of [-1,1]){
   if(canyon){
    stone(a*16,z,10,9,13);
    stone(a*23,z-4*s,6,7,7);
    stone(a*36,z+13*s,11,6,4);
    stone(a*50,z-14*s,6,12,6);
    stone(a*68,39*s,6,10,3);
    for(let i=0;i<12;i++){
     const x=a*(25+rand()*38),zz=z+rand()*38-19;
     for(let j=0;j<4;j++)box(0xbb9448,x,.27,zz,.08,.64,.09,false,j*.42-.64,rand()*3);
    }
   }else if(neon){
    for(let j=0;j<3;j++){
     const zz=z+s*(j-1)*8,x=a*(12+j*2),h=13+j*3;
     solid(x,zz,2.4,3,h,0x222245);
     for(const sign of [-1,1]){
      box(j%2?pink:blue,x+sign*.87,h/2,zz,.19,h,3.12,true);
      box(team,x,h-.9,zz+sign*1.53,2.5,.25,.09,true);
     }
     box(steel,x*.5,h,zz,Math.abs(x)+.08,1.2,2.9);
     box(j%2?pink:blue,x*.5,h-.65,zz,Math.abs(x),.14,2.8,true);
    }
    for(const [dx,dz,w,d] of [[31,12,10,2],[36,7,2,9],[51,-9,2,14],[65,4,9,2],[63,-65,8,2]]){
     const x=a*dx,zz=z+s*dz;
     solid(x,zz,w,d,2.6,0x272344);
     for(const y of [.3,2.38])box(dx%2?pink:blue,x,y,zz,w+.06,.12,d+.06,true);
    }
    // Signal towers beyond the boundary.
    for(let i=0;i<9;i++){
     const x=a*(140+rand()*12),zz=s*(8+i*20),h=28+rand()*42;
     box(0x202044,x,h/2,zz,11,h,13);
     for(let j=1;j<9;j++)box(i%2?blue:pink,x-a*5.55,h*j/9,zz,.14,.35,11,true);
     box(i%2?pink:blue,x,h+.2,zz,11,.5,13,true);
    }
   }else{
    const x=a*14;
    solid(x,z,3,5,16,steel);
    for(const dz of [-2.54,2.54]){
     box(amber,x,8,z+dz,1.9,16,.13);
     for(let i=0;i<6;i++)box(steel,x,1+i*2.5,z+dz*1.036,2.02,.56,.09,false,.52);
    }
    for(const [dx,dz,c,h] of [[28,10,0xab492c,3.3],[36,10,0x37576c,5.8],[46,-7,0x355262,3.3],[54,-14,0xa84627,3.3],[66,-68,0x996632,3.3]])container(a*dx,z+s*dz,c,h);
    for(let j=0;j<5;j++){
     const xx=a*(141+rand()*18),zz=s*(17+30*j),h=26+rand()*29;
     pipe(steel,xx,h/2,zz,3.7,h,3.7);
     for(let i=0;i<4;i++)pipe(i===3?amber:0xcb5730,xx,h-1-i*3.2,zz,3.83,1.6,3.83,i===3);
     for(let i=0;i<2;i++)pipe(iron,xx,8+6*i,zz,4.1,.48,4.1);
    }
   }
   // Low barricades break up long sightlines across both bases.
   const bx=a*22,bz=141*s;
   solid(bx,bz,9,2,1.48,canyon?0x9e6744:steel);
   box(team,bx,1.28,bz,9.03,.12,2.06,true);
   for(let i=0;i<4;i++)box(team,a*5.25,.081,s*(132+i*3),.24,.025,1.6,true);
  }
  if(canyon){
   // A sandstone arch, with a clear roadway below the keystone.
   for(let i=0;i<17;i++){
    const t=Math.PI*i/16;
    put('rock',i%3===0?0xd48c57:0xb96b43,14*Math.cos(t),9+8*Math.sin(t),z,2.8,5,4.8,false,t-Math.PI/2,.12);
   }
   for(let i=0;i<9;i++){
    const x=(i-4)*2.5;
    box(steel,x,11.88+.023*x*x,z+s*4.98,2.6,.082,.08,false,.046*x);
    box(i%2?0xffbd4d:team,x,11.21+.023*x*x,z+s*4.98,1.24,1.33,.08,true,.046*x);
   }
  }else if(neon){
   for(let j=0;j<3;j++)put('ring',j===1?pink:blue,0,25,z,j+3,j+3,j+3,true,0,j*.39);
   put('gem',team,0,25,z,1.52,3.4,1.52,true);
  }else{
   for(const dz of [-2.3,2.3]){
    for(const y of [15.5,19])box(0xd5791d,0,y,z+dz,48,.78,.6);
    for(let i=0;i<16;i++)box(amber,-22.5+i*3,17.25,z+dz,.36,4.58,.4,false,i%2?.72:-.72);
   }
   box(steel,-18*s,17,z,7,4,5);box(0xffcf71,-18*s,17,z,7.08,1.4,5.1,true);
   box(steel,5*s,15,z,5,1.5,5);
   for(const a of [-1,1])pipe(steel,5*s+a,12.7,z,.082,4.5,.082);
   box(0xd17520,5*s,10.5,z,3.7,1.1,2);
   box(team,5*s,10.5,z,3.75,.26,2.08,true);
  }
 }
 if(canyon)for(let i=0;i<56;i++){
  const t=i*Math.PI/28,x=Math.cos(t),z=Math.sin(t);
  const r=Math.min(158/Math.abs(x),215/Math.abs(z)),h=26+rand()*45;
  for(let j=0;j<3;j++)put('rock',[0x834739,0xb96542,0xcf8356][j],x*r,h*(j+.5)/3,z*r,19-2*j,h*.39,19-2*j,false,0,t);
 }
 const shapes={beam:()=>new THREE.BoxGeometry(),pipe:()=>new THREE.CylinderGeometry(1,1,1,14),rock:()=>new THREE.CylinderGeometry(.97,1,1,8),ring:()=>new THREE.TorusGeometry(1,.042,6,40),gem:()=>new THREE.OctahedronGeometry()};
 for(const {kind,lit,pieces} of rows.values()){
  const mat=lit?new THREE.MeshBasicMaterial():new THREE.MeshStandardMaterial({roughness:kind==='rock'?.97:.59,metalness:kind==='rock'?0:.32,flatShading:true});
  const batch=new THREE.InstancedMesh(shapes[kind](),mat,pieces.length);
  pieces.forEach(([color,x,y,z,w,h,d,rz,ry,rx],i)=>{
   temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz);temp.updateMatrix();
   batch.setMatrixAt(i,temp.matrix);batch.setColorAt(i,new THREE.Color(color));
  });
  batch.name=M.n+' '+kind;batch.receiveShadow=!lit;batch.frustumCulled=false;world.add(batch);
 }
 world.userData.district=M.n;
}

function skyline(){
 const random=rng((M?.seed||7)*7919),n=64;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#182637';ctx.fillRect(0,0,128,128);
 for(let y=5;y<124;y+=10)for(let x=5;x<124;x+=12)if(random()<.48){
  ctx.fillStyle=random()<.7?'#6b97b8':'#c59a62';ctx.fillRect(x,y,6,4);
 }
 const tex=new THREE.CanvasTexture(canvas);tex.encoding=THREE.sRGBEncoding;
 const mat=new THREE.MeshBasicMaterial({map:tex,color:M?.seed===99?0x9c9cdb:0x94a8bc,fog:true});
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,n),obj=new THREE.Object3D();
 for(let i=0;i<n;i++){
  const a=i/n*Math.PI*2,r=1+random()*.12,h=12+random()*35;
  obj.position.set(Math.cos(a)*176*r,h/2-2,Math.sin(a)*229*r);
  obj.scale.set(5+random()*8,h,5+random()*8);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
 }
 world.add(mesh);
}
// Texture and batch static arena details once per map, keeping them out of the frame loop.
function asphaltTexture(){
 const size=256,c=document.createElement('canvas');c.width=c.height=size;
 const ctx=c.getContext('2d'),img=ctx.createImageData(size,size),r=rng(8351);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,grain=(r()-.5)*23,patch=Math.sin(x*.098)*Math.cos(y*.147)*2;
  const b=43+grain+patch+(r()>.988?18:0);
  img.data[i]=b;img.data[i+1]=b+4;img.data[i+2]=b+9;img.data[i+3]=255;
 }
 ctx.putImageData(img,0,0);
 const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 tex.encoding=THREE.sRGBEncoding;tex.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());return tex;
}
function cloudTexture(){
 const n=128,data=new Uint8Array(n*n*4),random=rng(3917);
 const grids=[4,8,16,32].map(k=>({k,a:Float32Array.from({length:k*k},()=>random())}));
 function noise(g,x,y){
  const a=x*g.k/n,b=y*g.k/n,ix=Math.floor(a),iy=Math.floor(b);
  let u=a-ix,w=b-iy;u=u*u*(3-2*u);w=w*w*(3-2*w);
  const at=(i,j)=>g.a[(j%g.k)*g.k+(i%g.k)];
  return (at(ix,iy)*(1-u)+at(ix+1,iy)*u)*(1-w)+(at(ix,iy+1)*(1-u)+at(ix+1,iy+1)*u)*w;
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const f=noise(grids[0],x,y)*.52+noise(grids[1],x,y)*.27+noise(grids[2],x,y)*.14+noise(grids[3],x,y)*.07;
  const k=(y*n+x)*4,c=Math.round(f*255);data[k]=data[k+1]=data[k+2]=c;data[k+3]=255;
 }
 const tex=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;return tex;
}
const clouds=cloudTexture();
// The tear faces the cast direction and stays in world space when the player turns.
const sever={time:0,life:5.2,active:false,forward:v(),right:v()};
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function starAtlas(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const ctx=canvas.getContext('2d'),rand=rng(73109);
 ctx.fillStyle='#000';ctx.fillRect(0,0,1024,1024);ctx.globalCompositeOperation='lighter';
 const colors=['#99cbff','#ffcdfa','#c7c2ff','#ffdcaa','#ffffff'];
 for(let i=0;i<6700;i++){
  const x=rand()*1024,y=rand()*1024,r=.55+Math.pow(rand(),8)*1.75;
  const color=colors[i%5];ctx.fillStyle=color;ctx.globalAlpha=.18+rand()*.78;
  ctx.fillRect(x,y,r,r);
  if(i%73===0){
   ctx.globalAlpha=.85;
   const glow=ctx.createRadialGradient(x,y,0,x,y,9);
   glow.addColorStop(0,color);glow.addColorStop(.22,'#8578ff88');glow.addColorStop(1,'#3311ff00');
   ctx.fillStyle=glow;ctx.fillRect(x-9,y-9,18,18);
   ctx.fillStyle='#e5faff';ctx.fillRect(x-.37,y-4,.74,8);ctx.fillRect(x-4,y-.37,8,.74);
  }
 }
 const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;return tex;
}
const stars=starAtlas();
// ID selects the sky shader. Colours also drive local lighting and attack trails.
const signatures={
 starfall:[17,0x2388ff,0xffac54,5.4],
 katana:[0,0xa865ff,0xff3eb6,5.2],pistol:[1,0xffac25,0xff483b,3.45],
 rifle:[2,0x26beff,0x6146ff,3.2],smg:[3,0xc867ff,0xff2469,3.6],
 shotgun:[4,0xff6028,0xffb325,3.25],sniper:[5,0xaaffff,0x2574fd,4.2],
 lmg:[6,0xffb642,0xff3217,3.8],carbine:[7,0x38ffac,0x1e6bea,3.7],
 burst:[8,0x7185ff,0xd94dff,4],revolver:[9,0xffd252,0xfd3514,3.85],
 arc:[10,0x4ef6ff,0x8452ff,3.8],crossbow:[11,0xa059ff,0xff268a,4.1],
 knife:[12,0xb5e8ff,0x5455c4,3.4],longsword:[13,0xffc347,0xff4724,4.4],
 dualblades:[14,0x32ebff,0xff45ba,3.8],scythe:[15,0xa339ff,0xff45ac,5],
 drake:[16,0x28baff,0x3e3ef7,4.7]
};
const skyHue=new THREE.Color(),skyAccent=new THREE.Color();
// A single reusable point cloud follows the cast rather than the camera.
// Motion is evaluated by the GPU with no per-frame allocation.
const drift=(()=>{
 const geometry=new THREE.BufferGeometry(),seed=rng(7834);
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(Float32Array.from({length:384*3},()=>seed()),3));
 const mat=new THREE.ShaderMaterial({
  uniforms:{clock:{value:0},mode:{value:0},primary:{value:skyHue},secondary:{value:skyAccent}},
  transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
  vertexShader:`uniform float clock;uniform int mode;uniform vec3 primary,secondary;
   varying vec3 tint;
   void main(){
    float t=clock,life=fract(position.z+t*.45),a=position.x*6.283185;
    float radius=1.8+position.y*7.;
    float side=position.x>.5?1.:-1.;
    float z=3.+fract(position.z*17.39+position.x*5.21)*15.;
    vec3 pt=vec3(cos(a)*radius,.26+life*5.,-z);
    if(mode==15||mode==11||mode==3){
     float spin=a+t*2.6;
     radius=(mode==3?life:1.-life)*9.;
     pt=vec3(cos(spin)*radius,life*3.+.1,-7.+sin(spin)*radius);
    }else if(mode==17||mode==6||mode==10||mode==4){
     pt.y=(1.-life)*9.;
     pt.x+=life*(mode==6?4.:.4);
    }else if(mode==14||mode==16||mode==7||mode==0){
     pt=vec3(side*(1.4+sin(z*.34+t)*1.25+position.y*3.),life*4.,-z);
    }else if(mode==1||mode==2||mode==5||mode==8||mode==12){
     pt=vec3(cos(a)*radius,1.45+sin(a)*radius*.7,-2.-life*22.);
    }
    vec4 eye=modelViewMatrix*vec4(pt,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp((12.+position.y*27.)/max(1.,-eye.z),1.1,8.);
    tint=mix(primary,secondary,position.y)*sin(life*3.14159)*smoothstep(0.,.24,t)*(1.-smoothstep(1.5,2.5,t));
   }`,
  fragmentShader:`varying vec3 tint;void main(){
   vec2 p=gl_PointCoord-.5;
   float d=length(p);
   gl_FragColor=vec4(tint,1.-smoothstep(.05,.5,d));
  }`
 });
 const obj=new THREE.Points(geometry,mat);obj.frustumCulled=false;obj.visible=false;scene.add(obj);
 return obj;
})();

// Galaxy Sever uses two depth-tested surfaces. The disc travels out of the
// cut along the cast axis and then contracts around its own fixed centre.
const breach=(()=>{
 const plane=new THREE.PlaneGeometry(2,2),anchor=v();
 const time={value:0},motion={value:1},quality={value:1};
 function layer(order,body){
  const material=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,side:THREE.DoubleSide,
   uniforms:{time,motion,quality,gasMap:{value:clouds},starMap:{value:stars}},
   vertexShader:`varying vec2 p;
    void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;
    uniform float time,motion,quality;
    uniform sampler2D gasMap,starMap;
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float noiseAt(vec2 uv){return texture2D(gasMap,uv).r;}
    float glow(float x,float w){return exp(-abs(x)/w);}
    void emitLight(vec3 rgb,float opacity){
     float a=clamp(max(opacity,max(rgb.r,max(rgb.g,rgb.b))),0.,1.);
     gl_FragColor=vec4(rgb/max(a,.001),a);
    }
    void main(){${body}}`
  });
  const mesh=new THREE.Mesh(plane,material);
  mesh.renderOrder=order;mesh.visible=false;scene.add(mesh);return mesh;
 }
 const tear=layer(2,`
  float t=time,open=smoothstep(.08,.89,t)*(1.-smoothstep(1.33,2.58,t));
  vec2 q=rot(-.48)*p;
  float x=abs(q.x),tip=.94*smoothstep(0.,.43,t)*(1.-smoothstep(1.94,2.65,t));
  float taper=max(0.,1.-pow(x/max(tip,.001),1.6));
  float n=noiseAt(vec2(q.x*1.5,.03*t*motion))-.5;
  float j=noiseAt(vec2(q.x*6.4,.06*t*motion))-.5;
  float y=q.y-(n*.065+j*.024)*taper;
  float gap=abs(y)-taper*(.014+open*(.202+.084*n+.026*j));
  float rim=glow(gap,.006)+.49*glow(gap,.043);
  float inner=1.-smoothstep(-.007,.007,gap);
  vec2 s=vec2(q.x*.47,y/(.16+open))+.04*t*motion;
  vec3 stars=texture2D(starMap,s).rgb;
  vec3 inside=vec3(.006,.001,.03)+stars+vec3(.25,.035,.55)*pow(noiseAt(s*1.7),3.);
  vec3 hot=mix(vec3(.26,.23,1.),vec3(1.,.046,.55),smoothstep(-.13,.13,y+n*.13));
  vec3 rgb=inside*inner+hot*rim+vec3(.94,.83,1.)*glow(gap,.0037);
  float fade=(1.-smoothstep(tip,tip+.028,x))*smoothstep(0.,.09,t)*(1.-smoothstep(2.14,2.65,t));
  emitLight(rgb*fade,inner*fade);
 `);
 const galaxy=layer(3,`
  float t=time,birth=smoothstep(.49,1.68,t),fall=smoothstep(2.52,3.66,t);
  float radius=max(.013,birth*(1.-fall*fall));
  float spin=motion*(t*.61+fall*2.6);
  vec2 q=rot(.27)*p;
  q.y*=1.76-.28*birth;
  float d=length(p),r=length(q)/radius;
  vec3 rgb=vec3(0.);
  float alpha=0.;
  if(r<1. && t<3.67){
   vec2 z=q/radius;
   float twist=5.7*log(1.+r*1.8)-spin;
   vec2 spiral=rot(twist)*z;
   float n=noiseAt(spiral*.61+.53),grain=noiseAt(spiral*2.65+.21);
   if(quality>.5)grain=.68*grain+.32*noiseAt(spiral*9.);
   float a=atan(spiral.y,spiral.x+.00001);
   float arm=.5+.5*cos(a*3.+(n-.5)*3.2);
   float fog=smoothstep(.14,.79,n*.62+grain*.38);
   float dust=.24+1.28*pow(arm,2.4)+.36*pow(.5+.5*cos(6.*a+grain*4.),5.);
   float mass=(1.-smoothstep(.52,.98,r))*exp(-1.44*r)*fog*dust;
   vec3 hue=mix(vec3(.14,.18,1.),vec3(1.,.04,.48),smoothstep(.23,.8,n*.63+arm*.37));
   vec3 stars=texture2D(starMap,rot(-spin)*z*.54).rgb;
   if(quality>.5)stars+=texture2D(starMap,spiral*.7).rgb*.66;
   rgb=(hue*2.2+vec3(.35,.25,.66)*grain+stars*4.)*mass;
   rgb+=vec3(.95,.63,1.)*exp(-r*8.)*1.75;
   rgb+=vec3(1.,.5,.82)*glow(r-.13,.009)*.88;
   float eye=d/radius;
   rgb*=smoothstep(.042,.058,eye);
   rgb+=vec3(.99,.76,1.)*glow(eye-.053,.006)*1.45;
   alpha=(1.-smoothstep(.11,.84,r))*.91;
  }
  float appear=smoothstep(.48,.82,t);
  rgb*=appear;alpha*=appear;
  // Faint filaments follow the collapsing outer edge into the singularity.
  float pull=smoothstep(2.54,3.08,t)*(1.-smoothstep(3.49,3.69,t));
  float rays=pow(.5+.5*cos(atan(q.y,q.x+.00001)*32.+length(q)*8.+spin*2.),16.);
  rgb+=vec3(.45,.37,1.)*rays*pull*glow(length(q)-radius*.77,.097);
  float flash=glow(t-3.66,.115)*(.27+.73*motion);
  rgb+=vec3(1.,.77,.97)*flash*(3.*exp(-d*12.)+glow(p.y,.009)*exp(-abs(p.x)*4.));
  float echo=clamp((t-3.66)/.82,0.,1.);
  float ring=glow(length(q)-.93*sqrt(echo),.009+echo*.02)*step(3.66,t);
  rgb+=vec3(.65,.29,1.)*ring*(1.-echo)*motion;
  emitLight(rgb,alpha);
 `);
 function hide(){tear.visible=galaxy.visible=false}
 function start(center,rotation){
  anchor.copy(center);
  tear.position.copy(anchor);tear.rotation.y=galaxy.rotation.y=rotation;
  tear.scale.setScalar(28);galaxy.scale.setScalar(21);
  tick(0);
 }
 function tick(t){
  time.value=t;motion.value=reducedMotion.matches?0:1;quality.value=potatoMode?0:1;
  tear.visible=t<2.65;galaxy.visible=t>.48&&t<4.48;
  const f=THREE.MathUtils.smoothstep(t,.48,1.68);
  galaxy.position.copy(anchor).addScaledVector(sever.forward,-(1+10*f));
  galaxy.position.y-=3.6*f;
 }
 return {start,tick,hide};
})();

function castSky(id,rotation){
 const theme=signatures[id],u=skyDome?.material?.uniforms;
 if(!theme||!u?.signature)return;
 if(id!=='katana')breach.hide();
 const [mode,primary,secondary,life]=theme;
 sever.forward.set(-Math.sin(rotation),0,-Math.cos(rotation));
 sever.right.set(Math.cos(rotation),0,-Math.sin(rotation));
 sever.active=true;sever.time=0;sever.life=life;
 drift.position.copy(P.pos);drift.rotation.y=rotation;
 drift.material.uniforms.mode.value=mode;
 drift.geometry.setDrawRange(0,Q?384:158);
 u.signature.value=mode;skyHue.setHex(primary);skyAccent.setHex(secondary);
 violetHaze.copy(skyHue).lerp(skyAccent,.52).multiplyScalar(.34);
 orbitLight.copy(skyHue).lerp(skyAccent,.23);
 rimLight.copy(skyAccent).lerp(skyHue,.23);
}
const castAbility=abilityCutscene;
abilityCutscene=function(title,subtitle,color,style,id=P?.w){
 castAbility.apply(this,arguments);
 if(!signatures[id])return;
 castSky(id,yaw);
 $('ultimateFlash').classList.add('ffSignature');
};
const castBanner=abilityBanner;
abilityBanner=function(title){
 const el=$('ultimateFlash'),star=title==='STARFALL';
 const result=castBanner.apply(this,arguments);
 el.classList.toggle('ffSignature',star);
 if(star){
  el.dataset.weapon='starfall';el.classList.remove('reaper');
  el.style.setProperty('--ability-color','#78dcff');
  castSky('starfall',yaw);
 }
 return result;
};
const dragonFlight=ffDragonShotFX;
ffDragonShotFX=function(start,end){
 castSky('drake',yaw);return dragonFlight(start,end);
};

spawnGalaxyRift=function(center,rotation){
 castSky('katana',rotation);
 breach.start(center,rotation);
 // World-space strands race outward with the hit. Reuse the combat batches.
 const base=P.pos.clone();base.y+=1.15;
 for(let i=-2;i<=2;i++){
  const p=base.clone().addScaledVector(sever.forward,3).addScaledVector(sever.right,i*.45);
  const end=base.clone().addScaledVector(sever.forward,49).addScaledVector(sever.right,i*3.5);
  end.y=3.2+i*1.24;beamAt(p,end,i===0?0xfff8ff:i%2?0xff45bc:0x683aff,i===0?.068:.038,.52);
 }
};
function tickUniverse(dt){
 if(!sever.active)return;
 const u=skyDome?.material?.uniforms;
 if(!u?.riftClock||state==='menu'||state==='end'){breach.hide();drift.visible=false;sever.active=false;return}
 if(state==='play')sever.time+=dt;
 const t=sever.time;
 if(u.signature.value===0)breach.tick(t);
 drift.visible=t<2.5&&!potatoMode&&!reducedMotion.matches;
 drift.material.uniforms.clock.value=t;
 const weight=Math.min(1,t/.55,Math.max(0,(sever.life-t)/1.1));
 u.riftClock.value.set(t,weight,reducedMotion.matches?0:1,potatoMode?0:1);
 if(t>=sever.life){skyStars.visible=true;breach.hide();drift.visible=false;sever.active=false;updateWorldLighting(true);return}
 // Recompute from the map's actual day/night and weather settings, avoiding cumulative tints.
 updateWorldLighting(true);
 scene.fog.color.lerp(violetHaze,weight*.83);
 hemiLight.color.lerp(orbitLight,weight*.85);
 sunLight.color.lerp(rimLight,weight*.83);
 sunLight.intensity*=1-.55*weight;
 if(weight>.38){skyStars.visible=sunOrb.visible=sunHalo.visible=moonOrb.visible=false}

}
const violetHaze=new THREE.Color(0x432061),orbitLight=new THREE.Color(0x9785ff),rimLight=new THREE.Color(0xfd69ca);
const universeGLSL=`
 uniform sampler2D starMap;
 uniform vec3 castForward,castRight;
 uniform vec4 riftClock;
 float dust(vec2 uv){return texture2D(cloudMap,uv).r;}
 mat2 turn(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
 uniform int signature;
 uniform vec3 hue,contrastHue;
 float filament(float x,float width){
  float d=abs(x)/width;
  return exp(-d)*.94+exp(-d*.17)*.29;
 }
 float raySegment(vec2 p,vec2 a,vec2 b){
  vec2 ab=b-a;
  return length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.));
 }
 vec3 signatureSky(vec3 dir,vec3 sky){
  float phase=riftClock.x*riftClock.z,depth=dot(dir,castForward);
  vec2 coord=vec2(atan(dot(dir,castRight),depth),asin(clamp(dir.y,-1.,1.)));
  vec2 q=coord-vec2(signature==15?-.399:0.,.389);
  float r=length(q),angle=atan(q.y,q.x);
  float noiseA=dust(coord*.73+vec2(.0,phase*.027));
  float noiseB=dust(coord*2.35+noiseA*.42-phase*.024);
  float cloud=noiseA*.58+noiseB*.31+.11*dust(coord*8.1);
  vec3 tone=mix(hue,contrastHue,smoothstep(.25,.75,noiseB));
  vec3 stars=texture2D(starMap,coord*.59).rgb;
  vec3 bg=vec3(.004,.009,.036)+tone*(.022+.47*smoothstep(.31,.82,cloud));
  bg+=stars*(.49+.21*sin(phase*3.+cloud*32.));
  float k=0.,hot=0.;
  if(signature==1){
   // Three golden sights close in on a row of miniature suns.
   for(int i=-1;i<=1;i++){
    vec2 u=q-vec2(float(i)*.407,.055*cos(float(i)*3.));
    float l=length(u),a=atan(u.y,u.x);
    float ring=.116+.12*exp(-phase*4.);
    k+=filament(l-ring,.0025)+filament(l-ring*.81,.001)*step(.1,cos(12.*a-phase*2.));
    hot+=exp(-l*40.)*2.+filament(min(abs(u.x),abs(u.y)),.001)*smoothstep(.07,.095,l)*(1.-smoothstep(.11,.21,l));
   }
  }else if(signature==2){
   // Accelerator lanes recede toward a blue-white event horizon.
   float spokes=sin(angle*12.);
   float tube=fract(-log(r+.001)*1.57+phase*1.65);
   k=(filament(spokes*r,.002)+filament((tube-.42)*r,.004))*(.28+.8*noiseB);
   k+=filament(r-.105,.007);
   hot=exp(-r*13.)+pow(max(0.,cos(angle*12.)),18.)*tube*.64;
  }else if(signature==3){
   float vortex=angle+5.2*r-phase*1.37+cloud*.83;
   k=pow(.5+.5*cos(vortex*5.),6.)*exp(-r*1.94)*1.75;
   hot=filament(r-.067,.007)+filament(sin(vortex*5.)*r,.003)*.55;
   bg+=texture2D(starMap,turn(vortex-angle)*q).rgb*k;
  }else if(signature==4){
   // A shattered ember front with branching faults.
   vec2 u=q+vec2(0.,.23);float d=length(u);
   float a=atan(u.y,u.x),wave=d+.045*(noiseB-.5);
   k=filament(wave-.33-.085*sin(phase*2.),.013)+exp(-3.*d)*cloud*2.;
   hot=filament(d*sin(a*11.+noiseB*1.8+sin(d*25.)*.17),.005)*exp(-d*1.5);
   bg+=contrastHue*.36*pow(max(0.,1.-dir.y),4.);
  }else if(signature==5){
   // Chrono Mark, two counter-rotating clock hands and sixty ticks.
   float tick=pow(max(0.,cos(angle*60.)),8.);
   k=filament(r-.262,.003)+filament(r-.299,.0015)+tick*smoothstep(.231,.235,r)*(1.-smoothstep(.274,.28,r));
   k+=pow(max(0.,cos(angle*12.)),28.)*smoothstep(.19,.2,r)*(1.-smoothstep(.27,.28,r));
   hot=filament(raySegment(q,vec2(0.),turn(phase*1.5)*vec2(0.,.221)),.004)+filament(raySegment(q,vec2(0.),turn(-phase*.4)*vec2(.155,0.)),.005);
   bg+=hue*exp(-abs(q.y)*34.)*.6;
  }else if(signature==6){
   // A diagonal meteor shower.
   vec2 u=turn(-.52)*coord;
   float lane=floor(u.x*14.),seed=fract(sin(lane*47.6)*114.76);
   float dx=fract(u.x*14.)-.5,dy=fract(u.y+phase*(.46+seed*.37)+seed*4.);
   k=filament(dx,.057)*exp(-dy*6.);
   hot=exp(-length(vec2(dx,dy*13.))*5.)*3.;
   bg+=hue*(1.-smoothstep(0.,.43,dir.y))*(.27+cloud);
  }else if(signature==7){
   // Three staggered aurora curtains.
   for(int i=0;i<3;i++){
    float j=float(i),y=q.y+.11*sin(q.x*5.+phase+j*.67)+.07*(j-1.)+noiseB*.16;
    float strand=dust(vec2(9.*q.x-phase*.13,.33*j));
    k+=filament(y,.006)*.53+smoothstep(-.01,.02,y)*exp(-abs(y)*7.)*strand*.78;
    hot+=filament(y,.002)*.34;
   }
  }else if(signature==8){
   // Each corner projects a different spectral colour.
   vec2 u=turn(phase*.27)*q;
   for(int i=0;i<3;i++){
    vec3 c=i==0?vec3(.08,.81,1.):i==1?vec3(1.,.09,.63):vec3(1.,.68,.07);
    bg+=c*(filament(raySegment(u,vec2(0.,.267),vec2(.2312,-.1335)),.004)+exp(-length(u-vec2(0.,.267))*21.)*1.8);
    bg+=c*filament(raySegment(u,vec2(0.),vec2(0.,.267)),.0018);
    u=turn(2.0943951)*u;
   }
   hot=filament(r-.061,.003);
  }else if(signature==9){
   float d=length(q+vec2(0.,.111));
   bg=mix(bg,vec3(.89,.174,.032),exp(-abs(dir.y)*3.1));
   k=exp(-d*3.)*(1.+.45*noiseB)+filament(d-.184,.005);
   hot=(1.-smoothstep(.175,.18,d))*(.67+.32*smoothstep(.08,.15,fract(q.y*28.+phase*.27)));
   bg+=vec3(.95,.31,.08)*exp(-abs(q.y+.111)*52.);
  }else if(signature==10){
   // Forks meet at the same cloud base and fan out toward the horizon.
   float y=q.y+.06;
   for(int i=-2;i<=2;i++){
    float j=float(i),wind=.107*(dust(vec2(y*5.+j,phase*.6))-.5)+.038*(dust(vec2(y*21.,j+phase))-.5);
    float x=q.x-j*(.25-y*.28)-wind;
    k+=filament(x,.0032)*(.73+.26*sin(phase*6.+j));
    hot+=filament(x,.0013)+.52*filament(abs(x)-.149*abs(y-.04*j),.0014)*(1.-smoothstep(.08,.31,abs(y)));
   }
   bg+=vec3(.12,.09,.25)*noiseB;
  }else if(signature==11){
   vec2 u=vec2(q.x*1.65,q.y);
   float d=length(u),a=atan(u.y,u.x);
   float warp=d+.022*sin(a*5.+phase*2.+noiseB);
   bg*=smoothstep(.166,.209,warp);
   k=filament(warp-.205,.008)+filament(warp-.24,.002)+filament(abs(q.x)-.026,.0017)*smoothstep(.11,.21,d);
   hot=pow(.5+.5*sin(a*17.+d*16.-phase*4.),6.)*exp(-abs(warp-.21)*13.);
   bg+=texture2D(starMap,turn(phase*.16)*u*1.4).rgb*.65*exp(-d*6.);
  }else if(signature==12){
   float d=length(q);
   float crescent=(1.-smoothstep(.163,.168,d))*smoothstep(.155,.161,length(q-vec2(.067,.034)));
   bg*=.44;hot=crescent*.97;
   for(int i=-1;i<=1;i++){
    vec2 u=turn(.75)*q;
    float seam=u.y-float(i)*.096+.009*(noiseB-.5);
    k+=filament(seam,.0025)*exp(-abs(u.x)*2.3);
   }
  }else if(signature==13){
   float rays=pow(max(0.,cos(16.*angle+phase*.42)),9.)+.42*pow(max(0.,sin(angle*37.-phase*.61)),12.);
   k=(rays+.58)*exp(-abs(r-.149)*5.)+filament(r-.171,.006);
   hot=exp(-r*11.)*1.66+filament(abs(q.x)-.013,.003)+filament(q.y-.076,.003)*(1.-smoothstep(.08,.15,abs(q.x)));
   bg+=hue*pow(max(0.,1.-r),4.)*noiseB;
  }else if(signature==14){
   for(int i=-1;i<=1;i+=2){
    float j=float(i);vec2 u=q-vec2(j*.316,.081*sin(phase+j));
    float d=length(u);
    vec3 light=j<0.?hue:contrastHue;
    bg+=light*(filament(d-.102,.005)+exp(-d*9.));
    bg+=light*filament(q.y+j*.134*sin(5.1*q.x+phase),.004);
    hot+=exp(-d*40.);
   }
  }else if(signature==15){
   // An eclipsed sun, serrated corona and lavender plasma streamers.
   float corona=.186+.041*(noiseB-.48)+.013*sin(angle*9.+phase*2.);
   float rays=pow(.5+.5*cos(angle*39.+phase+noiseB*5.),4.);
   bg*=smoothstep(.182,.19,r);
   k=exp(-abs(r-corona)*9.)*(.53+noiseB+rays)*smoothstep(.179,.19,r);
   hot=filament(r-.187,.0045)+filament(r-.227,.0015)*rays;
   bg+=vec3(.76,.11,.72)*exp(-abs(q.y)*55.)*smoothstep(.18,.21,r);
  }else if(signature==17){
   // A fractured moon separates along a molten fault above the arena.
   vec2 u=turn(.38)*(coord-vec2(-.145,.372));
   float open=smoothstep(.05,1.65,phase);
   float fault=u.x+.017*sin(32.*u.y)+.009*(noiseB-.5);
   float gap=.008+.035*open;
   vec2 crust=vec2(u.x-sign(fault)*gap,u.y-sign(fault)*open*.016);
   float d=length(crust),radius=.169;
   float inside=(1.-smoothstep(radius-.002,radius,d))*smoothstep(gap,gap+.003,abs(fault));
   float z=sqrt(max(0.,radius*radius-d*d));
   vec3 normal=vec3(crust,z)/radius;
   float lunar=dust(crust*3.2+noiseB*.21)+.29*dust(crust*17.1);
   float key=max(0.,dot(normal,vec3(-.62,.71,.29)));
   float branch=abs(sin(28.*crust.y+sign(crust.x)*13.*crust.x+noiseB*2.6+lunar*.94));
   vec3 rock=vec3(.016,.027,.086)+vec3(.32,.60,.94)*key*lunar;
   rock+=vec3(.37,.82,1.)*pow(min(d/radius,1.),12.)*(.23+key);
   rock+=vec3(1.,.4,.07)*filament(branch,.046)*exp(-abs(crust.x)*9.);
   float split=filament(abs(fault)-gap,.004)*(1.-smoothstep(.136,.18,d));
   bg=bg*.64+vec3(.054,.21,.64)*exp(-abs(length(u)-.187)*8.);
   bg=mix(bg,rock,inside)+split*vec3(1.,.64,.27);
   float flare=exp(-abs(fault)*93.)*exp(-abs(u.y)*4.);
   bg+=vec3(1.,.72,.35)*flare*(1.-inside);
   // Two depths of shooting stars. The tails taper toward their source.
   for(int i=0;i<2;i++){
    if(i==1&&riftClock.w<.5)break;
    float layer=float(i);
    vec2 uv=turn(-.63)*coord;
    float x=uv.x*(14.+layer*13.);
    float seed=fract(sin(floor(x)*37.41+layer)*1723.24);
    float dx=(fract(x)-.5)*.079;
    float t=fract(uv.y*.85+seed*7.+phase*(.43+.32*seed+layer*.16));
    float head=length(vec2(dx,t));
    float tail=filament(dx,.00085)*exp(-t*(8.+layer*7.));
    vec3 fire=mix(vec3(.13,.61,1.),vec3(1.,.54,.14),step(.66,seed));
    bg+=(fire*tail+vec3(.88,.97,1.)*exp(-head*145.)*2.)*(1.-inside)*(.48+seed*.6);
   }
   float nova=exp(-abs(phase-1.77)*4.);
   bg+=vec3(.21,.61,1.)*nova*filament(length(u)-.21-max(0.,phase-1.62)*.62,.013);
   bg+=vec3(.23,.56,1.)*nova*exp(-abs(coord.y)*5.);
  }else{
   // Paired blue fire wings and a slit pupil.
   vec2 u=vec2(abs(q.x),q.y);
   float feather=fract(9.*u.x+noiseB*.35);
   float y=u.y-.266*sin(u.x*3.9)+.166+.103*feather+.09*(noiseB-.5);
   k=(filament(y,.009)+exp(-abs(y)*11.)*noiseB)*smoothstep(.075,.153,u.x)*(1.-smoothstep(.57,.86,u.x));
   float eye=length(vec2(u.x,q.y*1.84));
   hot=filament(eye-.113,.004)+exp(-eye*11.)*smoothstep(.006,.018,u.x);
   bg+=hue*noiseB*exp(-abs(y)*4.);
  }
  vec3 result=bg+tone*k+mix(hue,vec3(1.),.68)*hot;
  return mix(sky,result,riftClock.y);
 }

 vec3 cosmos(vec3 dir,vec3 sky){
  float time=riftClock.x,flow=time*riftClock.z;
  float depth=dot(dir,castForward);
  vec2 q=vec2(dot(dir,castRight),dir.y)/max(.14,depth);
  vec2 uv=vec2(atan(dot(dir,castRight),depth),asin(clamp(dir.y,-1.,1.)));
  vec2 st=uv*.58;
  float f=dust(st+vec2(.09,.02*flow));
  float gas=f*.65+.25*dust(st*3.8+f*.42)+.1*dust(st*13.0);
  float band=exp(-abs(uv.y-.34+.22*sin(uv.x*2.1)+.6*(gas-.52))*3.8);
  vec3 neb=mix(vec3(.035,.09,.57),vec3(.97,.06,.48),smoothstep(.28,.72,f));
  vec3 space=vec3(.007,.004,.041)+neb*(.11+band*1.25)*smoothstep(.23,.81,gas);
  vec3 specks=texture2D(starMap,st).rgb;
  if(riftClock.w>.5)specks+=texture2D(starMap,st*1.72+flow*.002).rgb*.62;
  space+=specks*(.84+.28*sin(6.*flow+70.*f));
  if(depth>.20){
   // Ringed planet, lit from the galactic centre. The far arc is occluded by the planet.
   vec2 b=turn(-.31)*(q-vec2(-.641,.435));
   float planet=length(b)/.133;
   float ring=length(vec2(b.x,b.y*4.8));
   float ice=smoothstep(.164,.17,ring)*(1.-smoothstep(.245,.25,ring));
   ice*=.35+.32*sin(ring*525.)+.28*smoothstep(.209,.211,ring);
   space+=vec3(.28,.37,1.)*exp(-abs(planet-1.)*7.)*.7;
   if(planet<1.){
    vec3 n=vec3(b/.133,sqrt(max(0.,1.-planet*planet)));
    float k=max(0.,dot(n,normalize(vec3(.97,-.23,-.39))));
    float swirl=dust(vec2(n.x*.15+flow*.01,n.y*1.24));
    space=vec3(.017,.009,.062)+mix(vec3(.24,.09,.6),vec3(.68,.73,1.),swirl)*k;
    space+=vec3(.35,.63,1.)*pow(planet,15.)*(k+.08);
   }
   if(planet>1.||b.y<0.)space+=vec3(.66,.55,1.)*ice;
   vec2 moon=q-vec2(.635,.28);
   float m=length(moon);
   space=mix(vec3(.04,.018,.09)+vec3(.97,.32,.74)*smoothstep(.019,.058,-moon.x),space,smoothstep(.055,.058,m));
   space+=vec3(.85,.22,.73)*exp(-abs(m-.057)*101.)*.46;
  }
  float gap=abs(uv.y-.32-.23*uv.x+.034*(f-.5));
  float border=2.8*smoothstep(.38,1.85,time);
  float edge=exp(-abs(gap-border)*68.)+exp(-abs(gap-border)*11.)*.46;
  float mask=(1.-smoothstep(border,border+.056,gap))*min(1.,riftClock.y*1.85);
  return mix(sky,space,mask)+vec3(.74,.32,1.)*edge*riftClock.z*smoothstep(.38,.68,time)*.44;
 }`;

function decorateArena(){
 if(!world||world.userData.ffPolished)return;
 world.userData.ffPolished=true;
 if(M.seed===99)skyline();
 if(!world.userData.district)buildDistricts();
 const tex=asphaltTexture(),roadMat=new THREE.MeshStandardMaterial({
  map:tex,bumpMap:tex,bumpScale:.035,roughness:.92,metalness:.07
 });
 for(const o of [...world.children]){
  if(!o.isMesh||o===skyDome||o===arenaFloor)continue;
  const g=o.geometry,par=g?.parameters;
  if(g?.type==='SphereGeometry'&&par?.radius===.12&&o.material?.transparent){
   world.remove(o);g.dispose();o.material.dispose();continue;
  }
  if(g?.type==='PlaneGeometry'&&Math.abs(o.position.y-.03)<.002&&par.width>5&&par.height>5){
   const uv=g.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*par.width/8,uv.getY(i)*par.height/8);
   uv.needsUpdate=true;o.material.dispose();o.material=roadMat;
  }
 }
 // Road edge markings and crossing bars share a single draw call.
 const marks=[];
 const mark=(x,z,w,d,col)=>marks.push({x,z,w,d,col});
 const accent=M?.seed===99?0x4baec1:M?.seed===21?0xc19a67:0xb5a37c;
 for(const side of [-1,1]){
  for(let z=-169;z<171;z+=6){
   if(Math.abs(z)>9)mark(side*5.65,z,.095,4.8,accent);
   mark(side*89.55,z,.075,4.8,accent);mark(side*82.45,z,.075,4.8,accent);
  }
  for(let x=-121;x<123;x+=6)if(Math.abs(x)>9)mark(x,side*5.65,4.8,.095,accent);
  for(let x=-5;x<=5;x+=1.4)mark(x,side*9,.65,2.0,0xa7abb0);
  for(let z=-5;z<=5;z+=1.4)mark(side*9,z,2.0,.65,0xa7abb0);
 }
 const markMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),
  new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85,metalness:.05,polygonOffset:true,polygonOffsetFactor:-2}),marks.length);
 const dummy=new THREE.Object3D();
 marks.forEach((m,i)=>{
  dummy.position.set(m.x,.066,m.z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(m.w,m.d,1);
  dummy.updateMatrix();markMesh.setMatrixAt(i,dummy.matrix);markMesh.setColorAt(i,new THREE.Color(m.col));
 });
 markMesh.receiveShadow=true;world.add(markMesh);
 // Narrow bands on building walls help the player read distance and orientation.
 const trim=[];
 for(const o of walls||[]){
  const p=o.geometry?.parameters;if(!p||!o.userData.b||p.height<3)continue;
  const w=p.width,d=p.depth,h=p.height,x=o.position.x,z=o.position.z;
  if(w>40||d>40||w<.3||d<.3)continue;
  const y=h-.22;
  if(w>3&&d<3)for(const side of [-1,1])trim.push([x,y,z+side*(d/2+.024),w,.10,.045]);
  else if(d>3&&w<3)for(const side of [-1,1])trim.push([x+side*(w/2+.024),y,z,.045,.10,d]);
  else if(w>4&&d>4){
   for(const side of [-1,1]){
    trim.push([x,y,z+side*(d/2+.024),w,.12,.045]);
    trim.push([x+side*(w/2+.024),y,z,.045,.12,d]);
   }
  }
 }
 if(trim.length){
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
   new THREE.MeshStandardMaterial({color:accent,emissive:accent,emissiveIntensity:.16,roughness:.55,metalness:.28}),trim.length);
  trim.forEach(([x,y,z,w,h,d],i)=>{
   dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  });world.add(mesh);
 }
 // A softer horizon and restrained high cloud bands use the existing sky shader.
 if(skyDome?.material){
  skyDome.material.fragmentShader=`
   uniform vec3 t,h,s; uniform sampler2D cloudMap; varying vec3 p;
   ${universeGLSL}
   void main(){
    vec3 n=normalize(p);
    float k=pow(clamp(n.y,0.,1.),.52);
    vec3 c=mix(h*1.12,t*.88,k);
    float d=max(dot(n,s),0.);
    c+=vec3(1.,.84,.67)*(pow(d,520.)*2.2+pow(d,9.)*.16);
    vec2 uv=n.xz/max(n.y,.12)*.22;
    float field=texture2D(cloudMap,uv).r;
    float cloud=smoothstep(.51,.73,field)*smoothstep(.035,.20,n.y);
    c=mix(c,c+vec3(.27,.30,.34)*min(1.,length(h)*1.6),cloud*.32);
    if(riftClock.y>0.){vec3 dView=normalize(p*250.-cameraPosition);if(signature==0)c=cosmos(dView,c);else c=signatureSky(dView,c);}
    gl_FragColor=vec4(c,1.);
   }`;
  breach.hide();drift.visible=false;sever.active=false;
  Object.assign(skyDome.material.uniforms,{cloudMap:{value:clouds},starMap:{value:stars},signature:{value:0},hue:{value:skyHue},contrastHue:{value:skyAccent},castForward:{value:sever.forward},castRight:{value:sever.right},riftClock:{value:new THREE.Vector4(0,0,0,0)}});
  skyDome.material.needsUpdate=true;
 }
}
window.ffBuildDistricts=buildDistricts;
const originalBuild=build;
build=function(){const result=originalBuild.apply(this,arguments);decorateArena();return result};
decorateArena();
})();
