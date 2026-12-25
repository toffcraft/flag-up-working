// Shared exploration rooms and public player standings.
// Match results remain local until a trusted match server is available.
let ffRoom=null,ffOnlineBusy=false,ffRoomChannel=null,ffRoomName='',ffRoomPeers=new Map(),ffRoomAvatars=new Map(),ffRoomSend=0,ffRoomConnected=false,ffLeaderboardRequest=0;
const ffOnlineEl=id=>document.getElementById(id);
function ffOnlineStatus(message){ffOnlineEl('ffOnlineStatus').textContent=message}
function ffOnlinePeerCount(){return Math.max(0,ffRoomPeers.size)}
function ffClearOnlineAvatars(){
 for(const a of ffRoomAvatars.values()){scene.remove(a);disposeTree(a)}
 ffRoomAvatars.clear();
}
function ffOnlineAvatar(name){
 const g=new THREE.Group(),bodyMat=new THREE.MeshStandardMaterial({color:0x2475a6,metalness:.4,roughness:.4,emissive:0x062e52}),
  trim=new THREE.MeshBasicMaterial({color:0x70dfff}),dark=new THREE.MeshStandardMaterial({color:0x12283a});
 const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};
 add(new THREE.CylinderGeometry(.31,.42,1,12),bodyMat,0,.94,0);
 add(new THREE.SphereGeometry(.28,14,10),bodyMat,0,1.62,0);
 add(new THREE.SphereGeometry(.19,12,8),dark,0,1.65,-.18).scale.set(1,.55,.55);
 for(const side of [-1,1]){
  add(new THREE.CylinderGeometry(.12,.14,.68,10),dark,side*.2,.35,0);
  add(new THREE.CylinderGeometry(.1,.12,.66,10),bodyMat,side*.44,.99,0);
 }
 const ring=add(new THREE.TorusGeometry(.34,.025,6,20),trim,0,1.25,0);ring.rotation.x=Math.PI/2;
 const c=document.createElement('canvas');c.width=256;c.height=56;const ctx=c.getContext('2d');
 ctx.font='bold 28px sans-serif';ctx.textAlign='center';ctx.fillStyle='#a8eaff';ctx.shadowColor='#000';ctx.shadowBlur=5;ctx.fillText(name.slice(0,20),128,36,244);
 const label=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));
 label.position.y=2.15;label.scale.set(2.5,.55,1);g.add(label);return g;
}
function ffRefreshRoomPeers(){
 const next=new Map();
 if(ffRoomChannel)for(const entries of Object.values(ffRoomChannel.presenceState()))for(const p of entries){
  if(typeof p.user_id==='string'&&p.user_id!==ffRoom?.userId&&typeof p.name==='string')
   {
    const old=ffRoomPeers.get(p.user_id);
    next.set(p.user_id,{name:p.name.slice(0,20),phase:p.phase==="In arena"?"In arena":"Lobby",pos:p.phase==="Lobby"?null:old?.pos||null,seen:old?.seen||0});
   }
 }
 ffRoomPeers=next;
 for(const [id,a] of ffRoomAvatars)if(!next.has(id)){scene.remove(a);disposeTree(a);ffRoomAvatars.delete(id)}
 ffRenderRoom();
}
// The server uses 40-bit hexadecimal codes. Fixed width retains leading zeroes
// and keeps all legacy 10-character invite codes unambiguous.
function ffRoomNumber(code){
 return parseInt(code,16).toString().padStart(13,'0');
}
function ffDecodeInvite(value){
 const raw=value.replace(/[\s-]/g,'').toUpperCase();
 if(/^[0-9A-F]{10}$/.test(raw))return raw;
 if(!/^\d{13}$/.test(raw)||Number(raw)>0xffffffffff)return null;
 return Number(raw).toString(16).toUpperCase().padStart(10,'0');
}
let ffRoomPhase='Lobby';
function ffSetRoomPhase(phase){
 ffRoomPhase=phase;
 if(!ffRoomConnected||!ffRoomChannel||!ffRoom)return;
 ffRoomChannel.track({user_id:ffRoom.userId,name:ffRoomName,phase}).catch(()=>{});
 ffRenderRoom();
}
function ffRenderRoom(){
 const signed=!!ffAccountUser,configured=!!ffAccountClient,el=ffOnlineEl;
 const live=ffRoom&&ffRoomConnected,players=ffRoomPeers.size+1;
 el('lobbyAuth').hidden=signed;
 el('ffOnlineControls').hidden=!signed||!!ffRoom;
 el('ffRoomInfo').hidden=!ffRoom;
 const digits=ffRoom?ffRoomNumber(ffRoom.code):'';
 const number=digits.replace(/(\d)(\d{4})(\d{4})(\d{4})/,'$1 $2 $3 $4');
 const arena=MAPS[ffRoom?.map]?.n||'';
 el('squadBar').classList.toggle('connected',!!live);
 el('squadTitle').textContent=ffRoom?arena+'  /  '+number:'Online lobby';
 el('squadNames').textContent=live?[ffRoomName+' (you)',...Array.from(ffRoomPeers.values(),p=>p.name)].join('  ·  '):
  ffRoom?'Waiting for connection…':'Create a room or join friends with a room number.';
 el('squadOpen').textContent=live?'Lobby ('+players+') ↗':'Open lobby ↗';
 el('ffRoomCode').textContent=number;
 el('roomMapLabel').textContent=arena+'  /  ROOM NUMBER';
 el('ffRoomCount').textContent=live?players+(players===1?' player':' players')+' connected':ffOnlineBusy?'Connecting…':'Disconnected';
 for(const key of ['ffOnlineCreate','ffOnlineJoin','ffPublicName','ffRoomMap','ffJoinCode','ffNameSave'])el(key).disabled=!signed||!configured||ffOnlineBusy||!!ffRoom;
 el('ffRoomEnter').disabled=!live||ffOnlineBusy;
 el('ffRoomLeave').disabled=ffOnlineBusy;
 el('ffRoomReconnect').hidden=!ffRoom||ffRoomConnected;
 el('ffRoomReconnect').disabled=ffOnlineBusy;
 const roster=el('ffRoomRoster');roster.replaceChildren();
 if(live){
  const people=[{name:ffRoomName,phase:ffRoomPhase},...ffRoomPeers.values()];
  people.forEach(({name,phase},i)=>{
   const row=document.createElement('li'),badge=document.createElement('b'),label=document.createElement('span'),status=document.createElement('small');
   badge.textContent=name.slice(0,2).toUpperCase();
   label.textContent=name+(i?'':' (you)');
   status.textContent=phase;
   row.append(badge,label,status);roster.append(row);
  });
 }
 if(!configured)ffOnlineStatus('Cloud setup is required to connect online. Local play remains available.');
}
async function ffLoadOnlineName(){
 if(!ffAccountClient||!ffAccountUser||ffRoom||ffOnlineBusy)return;
 const id=ffAccountUser.id,initial=ffOnlineEl('ffPublicName').value;
 try{const {data,error}=await ffAccountClient.rpc('ff_get_display_name');
  if(!error&&!ffRoom&&!ffOnlineBusy&&ffAccountUser?.id===id&&ffOnlineEl("ffPublicName").value===initial){ffRoomName=data||'';ffOnlineEl('ffPublicName').value=ffRoomName}
 }catch(e){}
}
function ffOpenOnline(){
 const d=ffOnlineEl('ffOnlineDialog');if(!d.open){if(!ffRoom)ffOnlineEl('ffRoomMap').value=String(sel.map);d.showModal()}
 ffRenderRoom();ffLoadOnlineName();
}
async function ffSaveOnlineName(){
 if(!ffAccountClient||!ffAccountUser)return false;
 const accountId=ffAccountUser.id,name=ffOnlineEl('ffPublicName').value.trim();
 if(!/^[A-Za-z0-9_ -]{3,20}$/.test(name)){ffOnlineStatus('Use 3–20 letters, numbers, spaces, hyphens or underscores.');return false}
 const {data,error}=await ffAccountClient.rpc('ff_set_display_name',{p_name:name});
 if(ffAccountUser?.id!==accountId)return false;
 if(error){ffOnlineStatus('Could not save your public name. Check the cloud setup.');return false}
 ffRoomName=data;
 if(ffRoomConnected&&ffRoomChannel)await ffRoomChannel.track({user_id:ffAccountUser.id,name:ffRoomName,phase:ffRoomPhase});
 ffRenderRoom();ffOnlineStatus('Public name saved. Your name can appear on the leaderboard.');
 ffLoadLeaderboard();return true;
}
async function ffOnlineLeave(){
 const channel=ffRoomChannel;ffRoomChannel=null;ffRoom=null;ffRoomPhase='Lobby';ffRoomConnected=false;ffRoomSend=0;ffRoomPeers.clear();ffClearOnlineAvatars();
 if(channel&&ffAccountClient)try{await ffAccountClient.removeChannel(channel)}catch(e){}
 ffRenderRoom();
}
async function ffConnectRoom(room){
 await ffOnlineLeave();
 if(!ffAccountUser||!ffAccountClient)throw Error('Sign in first');
 const id=ffAccountUser.id;
 if(!/^[a-f0-9]{10}$/i.test(room.room_code)||!MAPS[room.map_id])throw Error('Invalid room');
 ffRoom={code:room.room_code,map:Number(room.map_id),userId:id};
 const ch=ffAccountClient.channel('ff-room:'+room.room_code,{config:{private:true,presence:{key:id},broadcast:{self:false}}});
 ffRoomChannel=ch;
 ch.on('presence',{event:'sync'},()=>{if(ffRoomChannel===ch)ffRefreshRoomPeers()});
 ch.on('broadcast',{event:'position'},({payload:p})=>{
  if(ffRoomChannel!==ch||!p||typeof p.id!=='string'||!ffRoomPeers.has(p.id))return;
  if(![p.x,p.z,p.y,p.yaw].every(Number.isFinite)||Math.abs(p.x)>300||Math.abs(p.z)>400||Math.abs(p.y)>100)return;
  const peer=ffRoomPeers.get(p.id);peer.pos={x:p.x,y:p.y,z:p.z,yaw:p.yaw};peer.seen=Date.now();
 });
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Connection timed out')),15000);
  let settled=false;
  ch.subscribe(async status=>{
   if(ffRoomChannel!==ch)return;
   if(status==='SUBSCRIBED'){
    try{
     const result=await ch.track({user_id:id,name:ffRoomName,phase:ffRoomPhase});
     if(ffRoomChannel!==ch)return;
     clearTimeout(timer);
     if(result==='ok'){ffRoomConnected=true;settled=true;resolve();ffRenderRoom();ffOnlineStatus('Connected to the shared room.')}
     else if(!settled){settled=true;reject(Error('Presence could not be published'))}
    }catch(e){clearTimeout(timer);if(!settled){settled=true;reject(e)}}
   }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
    if(ffRoomChannel!==ch)return;
    ffRoomConnected=false;clearTimeout(timer);ffRoomPeers.clear();ffClearOnlineAvatars();ffRenderRoom();
    if(!settled){settled=true;reject(Error('Room connection failed'))}
    else{
     ffOnlineStatus('Connection lost. Reconnecting automatically, or use Reconnect.');
     if(state==='play'&&sel.mode==='online')ban('Online connection lost. Return to the menu to reconnect.');
    }
   }
  });
 });
 ffRefreshRoomPeers();
}
async function ffRoomAction(create){
 if(ffRoom||ffOnlineBusy||!ffAccountClient||!ffAccountUser)return;
 const accountId=ffAccountUser.id;
 ffOnlineBusy=true;ffRenderRoom();ffOnlineStatus('Connecting…');
 try{
  if((!ffRoomName||ffRoomName!==ffOnlineEl('ffPublicName').value.trim())&&!await ffSaveOnlineName())return;
  if(ffAccountUser?.id!==accountId)return;
  let result;
  if(create)result=await ffAccountClient.rpc('ff_create_room',{p_map:Number(ffOnlineEl('ffRoomMap').value)});
  else{
   const code=ffDecodeInvite(ffOnlineEl('ffJoinCode').value);
   if(!code){ffOnlineStatus('Enter the 13-digit room number or an older 10-character code.');return}
   result=await ffAccountClient.rpc('ff_lookup_room',{p_code:code});
  }
  if(ffAccountUser?.id!==accountId)return;
  if(result.error)throw result.error;
  const room=Array.isArray(result.data)?result.data[0]:result.data;if(!room){ffOnlineStatus('Room not found or expired.');return}
  await ffConnectRoom(room);ffOnlineStatus('Connected. Share the room number with a signed-in friend.');
 }catch(e){await ffOnlineLeave();ffOnlineStatus('Could not connect. Check the cloud setup and try again.')}
 finally{ffOnlineBusy=false;ffRenderRoom()}
}
function ffOnlineStart(){
 if(!ffRoom||!ffRoomChannel||!ffRoomConnected||!ffAccountUser)return;
 ffOnlineEl('ffOnlineDialog').close();sel.mode='online';sel.team='ffa0';sel.map=ffRoom.map;
 window.ffLoading.runMatch(()=>{try{if(!ffRoomConnected)throw Error();start();ffSetRoomPhase("In arena")}catch(e){toMenu();ffOpenOnline();ffOnlineStatus('The arena could not start.');console.error(e)}});
}
function ffOnlineTick(dt){
 if(!ffRoom||!ffRoomChannel||!ffRoomConnected||!P)return;
 if(ffAccountUser?.id!==ffRoom.userId){ffOnlineLeave();toMenu();return}
 ffRoomSend-=dt;
 if(ffRoomSend<=0){ffRoomSend=.2;
  ffRoomChannel.send({type:'broadcast',event:'position',payload:{id:ffRoom.userId,x:P.pos.x,y:P.pos.y,z:P.pos.z,yaw}}).catch(()=>{});
 }
 for(const [id,p] of ffRoomPeers){
  if(!p.pos||Date.now()-p.seen>10000){
   const old=ffRoomAvatars.get(id);if(old)old.visible=false;continue;
  }
  let a=ffRoomAvatars.get(id);
  if(!a){a=ffOnlineAvatar(p.name);a.position.set(p.pos.x,p.pos.y,p.pos.z);scene.add(a);ffRoomAvatars.set(id,a)}
  a.visible=true;a.position.lerp(V(p.pos.x,p.pos.y,p.pos.z),Math.min(1,dt*10));
  const diff=Math.atan2(Math.sin(p.pos.yaw-a.rotation.y),Math.cos(p.pos.yaw-a.rotation.y));a.rotation.y+=diff*Math.min(1,dt*10);
 }
}
async function ffLoadLeaderboard(){
 const root=ffOnlineEl('ffLeaderboardRows');if(!root)return;const request=++ffLeaderboardRequest;
 if(!ffAccountClient){root.textContent='Connect cloud accounts to enable the leaderboard.';return}
 try{
  const {data,error}=await ffAccountClient.rpc('ff_leaderboard_badges');if(request!==ffLeaderboardRequest)return;if(error)throw error;
  root.replaceChildren();
  for(const [key,title] of [['kills','Most kills'],['deaths','Most deaths'],['wins','Most wins']]){
   const col=document.createElement('section'),h=document.createElement('h4');h.textContent=title;col.append(h);
   const top=[...(data||[])].sort((a,b)=>b[key]-a[key]||a.display_name.localeCompare(b.display_name)).slice(0,5);
   if(!top.length){const p=document.createElement('p');p.textContent='No public players yet.';col.append(p)}
   top.forEach((r,i)=>{const row=document.createElement('div'),name=document.createElement('span'),value=document.createElement('b');
    name.textContent=(i+1)+'. '+r.display_name;if(r.is_owner)name.append(ffOwnerBadge());value.textContent=String(r[key]);row.append(name,value);col.append(row)});
   root.append(col);
  }
 }catch(e){if(request===ffLeaderboardRequest)root.textContent='Leaderboard unavailable. Check the cloud setup.'}
}
function ffOpenDiscord(){
 const value=window.FF_ACCOUNT_CONFIG?.discordInviteUrl||'';
 try{
  const u=new URL(value);
  if(u.protocol==='https:'&&((u.hostname==='discord.gg'&&/^\/[A-Za-z0-9-]+\/?$/.test(u.pathname))||(u.hostname==='discord.com'&&/^\/invite\/[A-Za-z0-9-]+\/?$/.test(u.pathname)))){
   window.open(u.href,'_blank','noopener,noreferrer');return;
  }
 }catch(e){}
 ffOnlineEl('ffDiscordDialog').showModal();
}
ffOnlineEl('squadOpen').onclick=ffOpenOnline;
ffOnlineEl('ffJoinCode').onkeydown=e=>{if(e.key==='Enter')ffRoomAction(false)};
ffOnlineEl('ffOnlineOpen').onclick=ffOpenOnline;
ffOnlineEl('ffOnlineClose').onclick=()=>ffOnlineEl('ffOnlineDialog').close();
ffOnlineEl('ffRoomReconnect').onclick=async()=>{
 if(!ffRoom||ffOnlineBusy)return;
 const room={room_code:ffRoom.code,map_id:ffRoom.map};ffOnlineBusy=true;ffRenderRoom();
 try{await ffConnectRoom(room)}catch(e){await ffOnlineLeave();ffOnlineStatus('Reconnect failed. Join the room again.')}
 finally{ffOnlineBusy=false;ffRenderRoom()}
};
ffOnlineEl('ffRoomCopy').onclick=async()=>{
 if(!ffRoom)return;
 try{await navigator.clipboard.writeText(ffRoomNumber(ffRoom.code));ffOnlineStatus('Room number copied.')}
 catch(e){const field=ffOnlineEl('ffRoomCode');field.focus();const range=document.createRange();range.selectNodeContents(field);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);ffOnlineStatus('Select and copy the room number.')}
};
ffOnlineEl('ffOnlineSignIn').onclick=()=>{ffOnlineEl('ffOnlineDialog').close();ffOpenAccount();ffSetAuthMode('signin')};
ffOnlineEl('ffOnlineAuth').onclick=()=>{ffOnlineEl('ffOnlineDialog').close();ffOpenAccount();ffSetAuthMode('signup')};
ffOnlineEl('ffNameSave').onclick=()=>ffSaveOnlineName().catch(()=>ffOnlineStatus('Could not save your name.'));
ffOnlineEl('ffOnlineCreate').onclick=()=>ffRoomAction(true);
ffOnlineEl('ffOnlineJoin').onclick=()=>ffRoomAction(false);
ffOnlineEl('ffRoomLeave').onclick=async()=>{await ffOnlineLeave();ffOnlineStatus('Left the room.')};
ffOnlineEl('ffRoomEnter').onclick=ffOnlineStart;
ffOnlineEl('ffDiscordOpen').onclick=ffOpenDiscord;
ffOnlineEl('ffDiscordClose').onclick=()=>ffOnlineEl('ffDiscordDialog').close();
ffOnlineEl('ffLeaderboardRefresh').onclick=ffLoadLeaderboard;
for(const d of document.querySelectorAll('.ff-social-dialog'))d.addEventListener('keydown',e=>e.stopPropagation());
// Owner status is supplied by Supabase for the authenticated account.
function ffOwnerBadge(){
 const badge=document.createElement('span');badge.className='ff-owner-badge';badge.textContent='OWNER';return badge;
}
let ffOwnerRequest=0;
async function ffRefreshOwnerBadge(){
 const request=++ffOwnerRequest,userId=ffAccountUser?.id;
 document.querySelectorAll('.ff-owner-account-badge').forEach(el=>el.remove());
 if(!userId||!ffAccountClient)return;
 try{
  const {data,error}=await ffAccountClient.rpc('ff_is_owner');
  if(error||!data||request!==ffOwnerRequest||ffAccountUser?.id!==userId)return;
  for(const id of ['accountOpen','accountUserEmail']){
   const target=document.getElementById(id);if(!target)continue;
   const badge=ffOwnerBadge();badge.classList.add('ff-owner-account-badge');target.insertAdjacentElement('afterend',badge);
  }
 }catch(e){}
}
const ffOwnerStyle=document.createElement('style');
ffOwnerStyle.textContent='.ff-owner-badge{display:inline-block;margin-left:7px;padding:2px 6px;border:1px solid #e8bf65;border-radius:4px;background:#332612;color:#ffe19a;font:700 9px/1.3 sans-serif;letter-spacing:.09em;vertical-align:middle;white-space:nowrap}';
document.head.append(ffOwnerStyle);
document.addEventListener('click',e=>{if(e.target.closest('#accountOpen'))setTimeout(ffRefreshOwnerBadge,0)},true);
window.ffOnlineAccountChanged=()=>{
 ffRefreshOwnerBadge();
 if(ffRoom&&ffAccountUser?.id!==ffRoom.userId){ffOnlineLeave();if(state==='play'&&sel.mode==='online')toMenu()}
 if(!ffRoom){
  ffRoomName='';ffOnlineEl('ffPublicName').value='';ffOnlineEl('ffJoinCode').value='';
  ffOnlineStatus('');
  if(ffAccountUser&&ffOnlineEl('ffOnlineDialog').open)ffLoadOnlineName();
 }
 ffRenderRoom();
};
ffRenderRoom();ffRefreshOwnerBadge();ffLoadLeaderboard();setInterval(()=>{if(state==='menu')ffLoadLeaderboard();if(ffRoom&&ffAccountUser?.id!==ffRoom.userId)ffOnlineLeave()},90000);

// Load the community pages after the online controls are initialized.
{
 const communityScript=document.createElement('script');
 communityScript.src=new URL('community.js?v=1',document.currentScript.src).href;
 document.head.append(communityScript);
}
