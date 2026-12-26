// Private combat rooms and public player standings.
// Match results remain local until a trusted match server is available.
let ffRoom=null,ffOnlineBusy=false,ffRoomChannel=null,ffRoomName='',ffRoomPeers=new Map(),ffRoomAvatars=new Map(),ffRoomSend=0,ffRoomConnected=false,ffLeaderboardRequest=0;
const ffOnlineEl=id=>document.getElementById(id);
function ffOnlineStatus(message){ffOnlineEl('ffOnlineStatus').textContent=message}
// Keep guest authentication separate from the account client and its save listeners.
const ffPlayUser=()=>ffGuest?.user||ffAccountUser;
const ffPlayClient=()=>ffGuest?.client||ffAccountClient;
async function ffStartGuest(){
 if(ffAccountUser||ffGuest||ffOnlineBusy||!ffAccountClient)return;
 ffOnlineBusy=true;ffRenderRoom();
 let client;
 const message=ffOnlineEl('guestMessage');
 message.textContent='Connecting as a guest…';
 try{
  const c=window.FF_ACCOUNT_CONFIG;
  client=window.supabase.createClient(c.supabaseUrl,c.supabasePublishableKey||c.supabaseAnonKey,{
   auth:{persistSession:false,detectSessionInUrl:false,autoRefreshToken:true,storageKey:'ff-guest-'+crypto.randomUUID()}
  });
  const {data,error}=await client.auth.signInAnonymously();
  if(error)throw error;
  if(!data?.session||!data.user?.is_anonymous||ffAccountUser)throw Error();
  ffGuest={client,user:data.user};
  ffRoomName='Guest-'+data.user.id.slice(0,6).toUpperCase();
  ffOnlineEl('ffPublicName').value=ffRoomName;
  ffOnlineStatus('');ffPollLobbies();
  client.auth.onAuthStateChange((event,session)=>{
   if(event==='SIGNED_OUT'&&ffGuest?.client===client)setTimeout(()=>ffEndGuest(client),0);
  });
 }catch(e){
  client?.auth.stopAutoRefresh();
  message.textContent=e?.code==='anonymous_provider_disabled'||/anonymous.*disabled/i.test(e?.message||'')?
   'Guest access needs Anonymous Sign-Ins enabled in Supabase.':
   e?.status===429?'Guest sign-in is busy. Wait a moment and retry.':'Could not connect as a guest. Check your connection and try again.';
 }finally{ffOnlineBusy=false;ffRenderRoom()}
}
async function ffEndGuest(client){
 if(!ffGuest||client!==ffGuest.client)return;
 ffOnlineBusy=true;
 if(sel.mode==='online')toMenu();
 await ffOnlineLeave();
 ffGuest=null;ffRoomName='';ffOnlineEl('ffPublicName').value='';ffOnlineEl('ffJoinCode').value='';
 ffOnlineEl('guestMessage').textContent='No email needed. Your scores, XP and rewards won’t be saved.';
 ffOnlineStatus('');ffOnlineBusy=false;ffRenderRoom();
 client.auth.stopAutoRefresh();
 client.auth.signOut({scope:'local'}).catch(()=>{});
 if(ffAccountUser)ffLoadOnlineName();
}
ffOnlineEl('guestPlay').onclick=ffStartGuest;
ffOnlineEl('guestExit').onclick=()=>ffEndGuest(ffGuest?.client);

// Public rooms reserve one expiring seat per account. Private rooms keep invite codes.
const ffRows=[...document.querySelectorAll('#ffPublicList .publicRow')];
let ffCounts=null,ffPolling=false,ffLobbyError='',ffRenewing=null;
function ffRenderPublic(){
 const signed=!!ffPlayUser();
 ffOnlineEl('ffPublicList').hidden=!!ffRoom;
 ffOnlineEl('publicNameLine').hidden=!!ffGuest||!signed||!!ffRoom;
 ffRows.forEach((row,i)=>{
  const n=ffCounts?.[i],full=n>=10;
  row.disabled=ffOnlineBusy||full||!signed||n==null||!!ffRoom;
  row.querySelector('span').textContent=(n??'—')+' / 10';
  row.querySelector('em').textContent=full?'Full':n==null?ffLobbyError?'Offline':'Checking':signed?'Join →':'Pick mode';
 });
 ffOnlineEl('ffPublicNote').textContent=ffLobbyError||(signed?'Choose a lobby or use a private room below.':'Play as a guest or sign in to join.');
}
async function ffPollLobbies(){
 if(ffPolling||ffRoom||!ffOnlineEl('ffOnlineDialog').open)return;
 ffPolling=true;
 try{
  if(!ffPlayClient())throw Error();
  const {data,error}=await ffPlayClient().rpc('ff_lobby_counts').abortSignal(AbortSignal.timeout(6500));
  if(error||!Array.isArray(data))throw error||Error();
  const counts=ffRows.map((_,i)=>data.find(x=>x.lobby_id===i)?.occupancy);
  if(counts.some(n=>!Number.isInteger(n)||n<0||n>10))throw Error();
  ffCounts=counts;ffLobbyError='';
 }catch(e){
  ffCounts=null;
  ffLobbyError=e?.code==='PGRST202'?'Public lobbies need the database update. Private rooms are still available.':'Lobby counts unavailable. Retrying automatically.';
 }finally{ffPolling=false;ffRenderPublic()}
}
async function ffSeat(room,action){
 const {data,error}=await ffPlayClient().rpc('ff_lobby_seat',{p_lobby:room.map,p_ticket:room.ticket,p_action:action}).abortSignal(AbortSignal.timeout(8000));
 if(error)throw error;
 return data;
}
async function ffMaintainSeat(){
 const r=ffRoom;
 if(!r?.ticket||ffOnlineBusy||ffRenewing===r)return;
 ffRenewing=r;
 try{
  const started=Date.now(),data=await ffSeat(r,'renew');
  if(r!==ffRoom)return;
  if(data?.status!=='ok'){r.expires=0;throw Error()}
  r.expires=started+60000;r.members=new Set(data.members);ffRefreshRoomPeers();
 }catch(e){
  if(r===ffRoom&&Date.now()>=r.expires){
   if(sel.mode==='online')toMenu();
   await ffOnlineLeave();ffOpenOnline();ffOnlineStatus('Your lobby seat expired. Join an available lobby to play again.');
  }
 }finally{if(ffRenewing===r)ffRenewing=null}
}
async function ffJoinPublic(i){
 if(ffRoom||ffOnlineBusy||!ffPlayClient()||!ffPlayUser())return;
 const id=ffPlayUser().id;
 ffOnlineBusy=true;ffRenderRoom();ffOnlineStatus('Reserving a seat…');
 let seat;
 try{
  const field=ffOnlineEl('ffPublicName');
  if(!field.value.trim()&&!ffRoomName){ffOnlineStatus('Enter a player name first.');field.focus();return}
  if(field.value.trim()!==ffRoomName&&!await ffSaveOnlineName())return;
  if(ffPlayUser()?.id!==id)return;
  seat={map:i,ticket:crypto.randomUUID(),expires:Date.now()+60000};
  const data=await ffSeat(seat,'join');
  if(data?.status==='full'){ffOnlineStatus('That lobby just filled up. Choose another one.');return}
  if(data?.status==='occupied'){ffOnlineStatus('Already in a lobby. Leave it first or wait up to a minute for the seat to clear.');return}
  if(data?.status!=='ok'||ffPlayUser()?.id!==id)throw Error();
  seat.members=new Set(data.members);
  await ffConnectRoom({map_id:i,seat});
  ffOnlineStatus('Connected. Enter the arena to play.');
 }catch(e){
  if(ffRoom)await ffOnlineLeave();
  else if(seat)await ffSeat(seat,'leave').catch(()=>{});
  ffOnlineStatus('Could not join that lobby. Check your connection and try again.');
 }finally{ffOnlineBusy=false;ffRenderRoom();ffPollLobbies()}
}
ffRows.forEach((row,i)=>row.onclick=()=>ffJoinPublic(i));
setInterval(()=>{if(!document.hidden)ffPollLobbies()},6000);
setInterval(ffMaintainSeat,15000);
function ffRefreshNetwork(){ffMaintainSeat();ffPollLobbies()}
addEventListener('online',ffRefreshNetwork);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)ffRefreshNetwork()});

function ffOnlinePeerCount(){return Math.max(0,ffRoomPeers.size)}
function ffClearOnlineAvatars(){
 for(const a of ffRoomAvatars.values()){scene.remove(a);disposeTree(a)}
 ffRoomAvatars.clear();
}
function ffOnlineAvatar(name){
 const g=createOperator('blue',Array.from(name).reduce((n,l)=>n+l.charCodeAt(0),0));
 const c=document.createElement('canvas');c.width=256;c.height=56;const ctx=c.getContext('2d');
 ctx.font='bold 28px sans-serif';ctx.textAlign='center';ctx.fillStyle='#a8eaff';ctx.shadowColor='#000';ctx.shadowBlur=5;ctx.fillText(name.slice(0,20),128,36,244);
 const label=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));
 label.position.y=2.42;label.scale.set(2.5,.55,1);g.add(label);return g;
}
function ffRefreshRoomPeers(){
 const next=new Map();
 if(ffRoomChannel)for(const entries of Object.values(ffRoomChannel.presenceState()))for(const p of entries){
  if((!ffRoom?.ticket||ffRoom.members.has(p.user_id))&&typeof p.user_id==='string'&&p.user_id!==ffRoom?.userId&&typeof p.name==='string')
   {
    const old=ffRoomPeers.get(p.user_id);
    next.set(p.user_id,{...old,ready:p.phase==='In arena'&&!!old?.ready,name:p.name.slice(0,20),phase:p.phase==="In arena"?"In arena":"Lobby",pos:p.phase==="Lobby"?null:old?.pos||null,seen:old?.seen||0});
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
 if(phase==='Lobby')ffClearRound();
 ffRoomPhase=phase;
 if(!ffRoomConnected||!ffRoomChannel||!ffRoom)return;
 ffRoomChannel.track({user_id:ffRoom.userId,name:ffRoomName,phase}).catch(()=>{});
 ffRenderRoom();
}
function ffRenderRoom(){
 ffRenderPublic();
 const signed=!!ffPlayUser(),configured=!!ffPlayClient(),el=ffOnlineEl;
 const live=ffRoom&&ffRoomConnected,players=ffRoomPeers.size+1;
 el('lobbyAuth').hidden=signed;
 el('guestPlay').disabled=ffOnlineBusy||!configured;
 el('guestBadge').hidden=!ffGuest;
 el('guestAlias').textContent=ffGuest?ffRoomName:'';
 el('guestExit').disabled=ffOnlineBusy;
 el('ffOnlineControls').hidden=!signed||!!ffRoom;
 el('ffRoomInfo').hidden=!ffRoom;
 const pub=!!ffRoom?.ticket;el('ffRoomCopy').hidden=pub;
 const digits=ffRoom&&!pub?ffRoomNumber(ffRoom.code):'';
 const number=pub?'Lobby 0'+(ffRoom.map+1):digits.replace(/(\d)(\d{4})(\d{4})(\d{4})/,'$1 $2 $3 $4');
 const arena=MAPS[ffRoom?.map]?.n||'';
 el('squadBar').classList.toggle('connected',!!live);
 el('squadTitle').textContent=ffRoom?arena+'  /  '+number:'Online lobby';
 el('squadNames').textContent=live?[ffRoomName+' (you)',...Array.from(ffRoomPeers.values(),p=>p.name)].join('  ·  '):
  ffRoom?'Waiting for connection…':'Create a room or join friends with a room number.';
 el('squadOpen').textContent=live?'Lobby ('+players+') ↗':'Open lobby ↗';
 el('ffRoomCode').textContent=number;
 el('roomMapLabel').textContent=arena+(pub?'  /  PUBLIC':'  /  ROOM NUMBER');
 el('ffRoomCount').textContent=live&&pub?players+' / 10 players connected':live?players+(players===1?' player':' players')+' connected':ffOnlineBusy?'Connecting…':'Disconnected';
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
 if(ffGuest)return;
 if(!ffPlayClient()||!ffPlayUser()||ffRoom||ffOnlineBusy)return;
 const id=ffPlayUser().id,initial=ffOnlineEl('ffPublicName').value;
 try{const {data,error}=await ffPlayClient().rpc('ff_get_display_name');
  if(!error&&!ffRoom&&!ffOnlineBusy&&ffPlayUser()?.id===id&&ffOnlineEl("ffPublicName").value===initial){ffRoomName=data||'';ffOnlineEl('ffPublicName').value=ffRoomName}
 }catch(e){}
}
function ffOpenOnline(){
 const d=ffOnlineEl('ffOnlineDialog');if(!d.open){if(!ffRoom)ffOnlineEl('ffRoomMap').value=String(sel.map);d.showModal()}
 ffRenderRoom();ffLoadOnlineName();ffPollLobbies();
}
async function ffSaveOnlineName(){
 if(ffGuest)return true;
 if(!ffPlayClient()||!ffPlayUser())return false;
 const accountId=ffPlayUser().id,name=ffOnlineEl('ffPublicName').value.trim();
 if(!/^[A-Za-z0-9_ -]{3,20}$/.test(name)){ffOnlineStatus('Use 3–20 letters, numbers, spaces, hyphens or underscores.');return false}
 const {data,error}=await ffPlayClient().rpc('ff_set_display_name',{p_name:name});
 if(ffPlayUser()?.id!==accountId)return false;
 if(error){ffOnlineStatus('Could not save your public name. Check the cloud setup.');return false}
 ffRoomName=data;
 if(ffRoomConnected&&ffRoomChannel)await ffRoomChannel.track({user_id:ffPlayUser().id,name:ffRoomName,phase:ffRoomPhase});
 ffRenderRoom();ffOnlineStatus('Public name saved. Your name can appear on the leaderboard.');
 ffLoadLeaderboard();return true;
}
async function ffOnlineLeave(){
 ffClearRound();const previous=ffRoom,channel=ffRoomChannel;ffRoomChannel=null;ffRoom=null;ffRoomPhase='Lobby';ffRoomConnected=false;ffRoomSend=0;ffRoomPeers.clear();ffClearOnlineAvatars();
 if(previous?.ticket&&ffPlayClient())await ffSeat(previous,'leave').catch(()=>{});
 if(channel&&ffPlayClient())try{await ffPlayClient().removeChannel(channel)}catch(e){}
 ffRenderRoom();ffPollLobbies();
}
async function ffConnectRoom(room){
 await ffOnlineLeave();
 if(!ffPlayUser()||!ffPlayClient())throw Error('Sign in first');
 const id=ffPlayUser().id;
 if((!room.seat&&!/^[a-f0-9]{10}$/i.test(room.room_code))||!MAPS[room.map_id])throw Error('Invalid room');
 ffRoom={...room.seat,code:room.room_code,map:Number(room.map_id),userId:id};
 const ch=ffPlayClient().channel(room.seat?'ff-lobby:'+room.map_id:'ff-room:'+room.room_code,{config:{private:true,presence:{key:id},broadcast:{self:false}}});
 ffRoomChannel=ch;
 ch.on('presence',{event:'sync'},()=>{if(ffRoomChannel===ch){
  ffRefreshRoomPeers();
  if(ffRoom?.ticket&&!ffOnlineBusy&&Object.values(ch.presenceState()).flat().some(p=>!ffRoom.members.has(p.user_id)))ffMaintainSeat();
 }});
 ch.on('broadcast',{event:'position'},({payload:p})=>{
  if(ffRoomChannel!==ch||!p||typeof p.id!=='string'||!ffRoomPeers.has(p.id))return;
  if(![p.x,p.z,p.y,p.yaw].every(Number.isFinite)||Math.abs(p.x)>300||Math.abs(p.z)>400||Math.abs(p.y)>100)return;
  const peer=ffRoomPeers.get(p.id);peer.pos={x:p.x,y:p.y,z:p.z,yaw:p.yaw};peer.seen=Date.now();
  peer.ready=p.ready===true;peer.car=!!p.car;peer.dash=!!p.dash;peer.life=p.life;peer.crouch=!!p.crouch;
  peer.active=p.active;
  if(p.round)ffReceiveRound(p.round,p.id);
  if(ffRound&&p.closed===ffRound.id&&ffRound.players.some(x=>x.id===p.id)&&ffRound.clock>0)ffClearRound('Round ended');
 });
 ch.on('broadcast',{event:'start'},({payload:p})=>{
  if(ffRoomChannel===ch&&ffRoomPeers.has(p?.id))ffBegin(p.id);
 });
 ch.on('broadcast',{event:'hits'},({payload:p})=>{
  if(ffRoomChannel!==ch||!ffRoomPeers.has(p?.id)||!Array.isArray(p.items))return;
  for(const h of p.items.slice(0,32))if(h?.id===p.id)ffAcceptHit(h);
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
    ffClearRound("Connection lost");ffRoomConnected=false;clearTimeout(timer);ffRoomPeers.clear();ffClearOnlineAvatars();ffRenderRoom();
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
 if(ffRoom||ffOnlineBusy||!ffPlayClient()||!ffPlayUser())return;
 const accountId=ffPlayUser().id;
 ffOnlineBusy=true;ffRenderRoom();ffOnlineStatus('Connecting…');
 try{
  if((!ffRoomName||ffRoomName!==ffOnlineEl('ffPublicName').value.trim())&&!await ffSaveOnlineName())return;
  if(ffPlayUser()?.id!==accountId)return;
  let result;
  if(create)result=await ffPlayClient().rpc('ff_create_room',{p_map:Number(ffOnlineEl('ffRoomMap').value)});
  else{
   const code=ffDecodeInvite(ffOnlineEl('ffJoinCode').value);
   if(!code){ffOnlineStatus('Enter the 13-digit room number or an older 10-character code.');return}
   result=await ffPlayClient().rpc('ff_lookup_room',{p_code:code});
  }
  if(ffPlayUser()?.id!==accountId)return;
  if(result.error)throw result.error;
  const room=Array.isArray(result.data)?result.data[0]:result.data;if(!room){ffOnlineStatus('Room not found or expired.');return}
  await ffConnectRoom(room);ffOnlineStatus('Connected. Share the room number with a signed-in friend.');
 }catch(e){await ffOnlineLeave();ffOnlineStatus('Could not connect. Check the cloud setup and try again.')}
 finally{ffOnlineBusy=false;ffRenderRoom()}
}
function ffOnlineStart(){
 if(ffOnlineBusy||!ffRoom||!ffRoomChannel||!ffRoomConnected||!ffPlayUser())return;
 ffOnlineEl('ffOnlineDialog').close();sel.mode='online';sel.team='ffa0';sel.map=ffRoom.map;
 window.ffLoading.runMatch(()=>{try{if(!ffRoomConnected)throw Error();start();ffSetRoomPhase("In arena")}catch(e){toMenu();ffOpenOnline();ffOnlineStatus('The arena could not start.');console.error(e)}});
}
// Casual room PvP. The elected peer owns the clock, health and points.
// Shot detection stays with the shooter. Never publish these scores as ranked stats.
let ffRound=null,ffOutcome='',ffSerial=0,ffLastFrame=0,ffPending=[],ffSeen=new Map(),ffClosed='',ffHostTick=0;
const ffPanel=$('matchGate'),ffStart=$('matchStart');
const ffSafeName=name=>String(name).replace(/[^a-z0-9 _-]/gi,'').slice(0,20)||'Player';
function ffReady(){
 return [ffRoom.userId,...Array.from(ffRoomPeers).filter(([,p])=>p.phase==='In arena'&&p.ready&&!p.active&&Date.now()-p.seen<8000).map(([id])=>id)].sort();
}
function ffSend(event,payload){
 if(ffRoomConnected&&ffRoomChannel)ffRoomChannel.send({type:'broadcast',event,payload}).catch(()=>{});
}
function ffClearRound(message=''){
 if(ffRound)ffClosed=ffRound.id;
 ffRound=null;ffOutcome=message;ffPending=[];ffSeen.clear();ffPanel.hidden=true;
 if(sel.mode!=='online'||!P)return;
 ents=[P];ffClearOnlineAvatars();clearHeldControls();ffUnscope();
 $('dead').style.display='none';$('cd').textContent='';$('sc').style.display='none';
 if(P.drv)exitCar();
 if(state==='play'||state==='paused'){
  cdT=1;P.alive=true;P.hp=100;P.rt=0;
  if(document.pointerLockElement===cv)document.exitPointerLock();
 }
}
function ffWaiting(){
 if(ffRound||state!=='play'||sel.mode!=='online')return;
 const ids=ffRoomConnected&&ffRoom?ffReady():[];
 const busy=[...ffRoomPeers.values()].some(p=>p.phase==='In arena'&&p.active&&Date.now()-p.seen<8000);
 ffPanel.hidden=false;ffStart.disabled=busy||ids.length<2||(ffRoom?.ticket&&Date.now()>=ffRoom.expires);
 $('matchTitle').textContent=ffOutcome||'Free for all';
 $('matchDetail').textContent=!ids.length?'Connection lost':busy?'Round in progress · Waiting for the next match':ids.length===1?'Waiting for another player to enter the arena':ids.length+' in arena · First to 10 kills';
 ffStart.textContent=ffOutcome?'Play again':'Start match';
 cdT=1;firing=false;
}
function ffBegin(id){
 if(!ffRoomConnected||sel.mode!=='online'||ffRound||ffRoomPhase!=='In arena'||[...ffRoomPeers.values()].some(p=>p.phase==='In arena'&&p.active&&Date.now()-p.seen<8000))return;
 const ids=ffReady();
 if(ids.length<2||ids[0]!==ffRoom.userId||!ids.includes(id))return;
 const players=ids.map(uid=>({id:uid,hp:100,k:0,life:0,rt:0,killer:''}));
 ffAdopt({id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),host:ids[0],players,seq:0,clock:423});
 ffRoomSend=0;
}
function ffAdopt(round){
 ffPanel.hidden=true;ffOutcome='';ffRound=round;ffLastFrame=ffHostTick=performance.now();
 ffPending=[];ffSeen.clear();clearHeldControls();ffUnscope();P.k=P.st=P.cd=P.rl=P.dashInvuln=P.weaponBuffT=0;
 abilityCD={q:0,v:0,x:0};weaponAbilityCD={};P.gr=P.fr=2;
 P.life=0;P.netId=ffRoom.userId;ents=[P];score={red:0,blue:0};cdT=3;
 $('feed').replaceChildren();$('dead').style.display='none';
 for(const g of gren){world.remove(g.m);disposeTree(g.m)}gren=[];
 for(const f of fires)if(f.g){world.remove(f.g);disposeTree(f.g)}fires=[];
 meteors.forEach(clearMeteor);meteors=[];
 ffDeploy(round.players.findIndex(x=>x.id===P.netId),0);
 ffOnlineEl('hint').style.opacity=0;feed('FREE FOR ALL · First to 10 kills');
}
function ffDeploy(index,life){
 spawn(P);P.life=life;P.rt=P.rl=P.cd=P.ads=0;
 const angle=2*Math.PI*index/ffRound.players.length+life*1.87;
 const radius=ffRound.players.length===2?21:32;
 // Offset the initial duel lane to clear the centre pillar and parked cars.
 const lane=life===0&&ffRound.players.length===2?5.5:0;
 P.pos.set(lane+Math.sin(angle)*radius,0,Math.cos(angle)*radius);collide(P.pos,.6);
 yaw=Math.atan2(P.pos.x-lane,P.pos.z);pitch=0;ffRoomSend=0;
}
ffPanel.addEventListener('mousedown',e=>e.stopPropagation());
ffStart.onclick=()=>{
 if(ffStart.disabled||!ffRoom||ffRound)return;
 const id=ffRoom.userId;
 if(ffReady()[0]===id)ffBegin(id);else ffSend('start',{id});
};
$('matchExit').onclick=()=>{toMenu();ffOpenOnline()};
function ffReportHit(target,dmg,by,head){
 if(!ffRound||cdT>0||!P.alive||by!==P||!target.alive||!Number.isFinite(dmg)||dmg<=0)return;
 const hit={id:P.netId,round:ffRound.id,seq:++ffSerial,life:P.life,target:target.netId,spawn:target.life,dmg:Math.min(500,dmg),head:!!head};
 if(ffRound.host===P.netId)ffAcceptHit(hit);else ffPending.push(hit);
 if(target!==P){
  $('cross').classList.add('hit');$('scope').classList.add('confirmed');
  clearTimeout(ffReportHit.timer);ffReportHit.timer=setTimeout(()=>{$('cross').classList.remove('hit');$('scope').classList.remove('confirmed')},125);
 }
}
function ffAcceptHit(h){
 const r=ffRound;
 if(!r||r.host!==P.netId||r.clock>420||r.clock<=0||!h||h.round!==r.id||!Number.isSafeInteger(h.seq)||h.seq<=(ffSeen.get(h.id)||0)||!Number.isFinite(h.dmg)||h.dmg<=0||h.dmg>500)return;
 const src=r.players.find(x=>x.id===h.id),dst=r.players.find(x=>x.id===h.target);
 if(!src||!dst||src.hp<=0||dst.hp<=0||src.life!==h.life||dst.life!==h.spawn)return;
 ffSeen.set(h.id,h.seq);
 const shield=dst.id===P.netId?P.dashInvuln>0:ffRoomPeers.get(dst.id)?.dash;
 const vehicle=dst.id===P.netId?P.drv:ffRoomPeers.get(dst.id)?.car;
 if(shield)return;
 dst.hp=Math.max(0,dst.hp-h.dmg*(vehicle?.4:1));
 if(!dst.hp){
  dst.rt=4;dst.killer=src.id;dst.head=!!h.head;
  if(src!==dst&&++src.k>=10)r.clock=0;
 }
}
function ffReceiveRound(r,from){
 if(!r||!ffRoom||sel.mode!=='online'||ffRoomPhase!=='In arena'||r.host!==from||typeof r.id!=='string'||r.id===ffClosed||!Number.isInteger(r.seq)||!Number.isFinite(r.clock)||r.clock>423||r.clock<0||!Array.isArray(r.players)||r.players.length<2||r.players.length>ffRoomPeers.size+1)return;
 const ids=new Set();
 for(const x of r.players){
  if(!x||ids.has(x.id)||(x.id!==ffRoom.userId&&!ffRoomPeers.has(x.id))||![x.k,x.life].every(Number.isSafeInteger)||x.k<0||x.k>10||!Number.isFinite(x.hp)||x.hp<0||x.hp>100||!Number.isFinite(x.rt))return;
  ids.add(x.id);
 }
 if(!ids.has(ffRoom.userId)||!ids.has(from))return;
 if(!ffRound){
  if(r.clock<=0||from!==[...ids].sort()[0])return;
  ffAdopt(r);
 }else if(r.id!==ffRound.id||from!==ffRound.host||r.seq<=ffRound.seq)return;
 ffRound=r;ffLastFrame=performance.now();
}
function ffApplyRound(){
 const r=ffRound,me=P.netId;
 const label=id=>id===me?'You':ffSafeName(ffRoomPeers.get(id)?.name||'Player');
 tleft=Math.min(420,r.clock);cdT=Math.max(0,r.clock-420);
 if(!cdT)$('cd').textContent='';
 for(const [i,x] of r.players.entries()){
  const e=ents.find(e=>e.netId===x.id);if(!e)continue;
  e.k=x.k;
  if(e.isP&&x.life!==e.life)ffDeploy(i,x.life);
  if(e.isP&&x.hp<e.hp){
   $('vig').style.opacity=.75;setTimeout(()=>$('vig').style.opacity=0,200);
   shake=Math.max(shake,.13);
  }
  if(!x.hp&&e.alive){
   feed(label(x.killer)+' eliminated '+label(x.id)+(x.head?' · Headshot':''));
   eliminationVFX(e.pos.clone(),0xff536b);
   if(e.isP){if(P.drv)exitCar();ffUnscope();firing=false;$('dead').style.display='flex'}
  }
  e.life=x.life;e.hp=x.hp;e.rt=x.rt;e.alive=x.hp>0;
  if(e.mesh)e.mesh.visible=e.alive&&e.fresh;
 }
 score.red=P.k;score.blue=Math.max(0,...r.players.filter(x=>x.id!==me).map(x=>x.k));
 if(r.clock<=0){
  const sorted=r.players.slice().sort((a,b)=>b.k-a.k),top=sorted[0];
  const title=top.k===sorted[1].k?'Draw':top.id===me?'Victory':label(top.id)+' wins';
  ffClearRound(title+' · '+P.k+' – '+score.blue);
 }
}
function ffOnlineTick(dt){
 if(!P)return;
 if(ffRoom?.ticket&&Date.now()>=ffRoom.expires){ffMaintainSeat();if(ffRound)ffClearRound('Reconnecting');ffWaiting();return}
 if(!ffRoom||!ffRoomChannel||!ffRoomConnected){ffWaiting();return}
 if(ffPlayUser()?.id!==ffRoom.userId){ffOnlineLeave();toMenu();return}
 const me=ffRoom.userId,now=performance.now();
 if(ffRound){
  const r=ffRound;
  if(r.players.some(x=>x.id!==me&&(!ffRoomPeers.has(x.id)||ffRoomPeers.get(x.id).phase!=='In arena'||Date.now()-ffRoomPeers.get(x.id).seen>15000))||
     (r.host!==me&&now-ffLastFrame>15000))ffClearRound('Player disconnected');
  else if(r.host===me){
   const elapsed=Math.min(1,(now-ffHostTick)/1000);ffHostTick=now;
   r.clock=Math.max(0,r.clock-elapsed);
   for(const x of r.players){
    if(x.hp>0)x.hp=Math.min(100,x.hp+elapsed*3);
    else if((x.rt-=elapsed)<=0){x.hp=100;x.rt=0;x.life++}
   }
  }
 }
 if(ffPending.length&&ffRound)ffSend('hits',{id:me,items:ffPending.splice(0,32)});
 ffRoomSend-=dt;
 if(ffRoomSend<=0||ffRound?.clock===0){
  ffRoomSend=.13;
  const r=ffRound?.host===me?ffRound:null;
  if(r)r.seq++;
  ffSend('position',{id:me,x:P.pos.x,y:P.pos.y,z:P.pos.z,yaw,ready:true,active:ffRound?.id||'',closed:ffClosed,life:P.life||0,round:r,dash:P.dashInvuln>0,car:!!P.drv,crouch:!!P.cr});
 }
 if(!ffRound){ffWaiting();return}
 for(const x of ffRound.players){
  const id=x.id,p=ffRoomPeers.get(id);if(id===me||!p?.pos)continue;
  let e=ents.find(o=>o.netId===id);
  if(!e){
   const mesh=ffOnlineAvatar(ffSafeName(p.name));scene.add(mesh);ffRoomAvatars.set(id,mesh);
   e={netId:id,team:'peer'+ents.length,isP:false,remote:true,mesh,pos:mesh.position,name:ffSafeName(p.name),k:0,life:x.life,hp:100,alive:true,st:0};
   ents.push(e);e.pos.set(p.pos.x,p.pos.y,p.pos.z);
  }
  const a=e.mesh,oldX=a.position.x,oldZ=a.position.z;
  e.fresh=p.active===ffRound.id&&p.life===x.life&&Date.now()-p.seen<1800;
  if(a.position.distanceToSquared(p.pos)>64)a.position.copy(p.pos);
  else a.position.lerp(p.pos,1-Math.exp(-19*dt));
  a.scale.y=p.crouch?.68:1;
  animateOperator(a,Math.hypot(a.position.x-oldX,a.position.z-oldZ)/Math.max(dt,.001),dt,now*.001);
  const diff=Math.atan2(Math.sin(p.pos.yaw-a.rotation.y),Math.cos(p.pos.yaw-a.rotation.y));a.rotation.y+=diff*Math.min(1,dt*12);
 }
 ffApplyRound();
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
 if(ffRoom.ticket){const i=ffRoom.map;await ffOnlineLeave();return ffJoinPublic(i)}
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
 if(ffGuest){if(ffAccountUser)ffEndGuest(ffGuest.client);return}
 if(ffRoom&&ffAccountUser?.id!==ffRoom.userId){ffOnlineLeave();if(state==='play'&&sel.mode==='online')toMenu()}
 if(!ffRoom){
  ffRoomName='';ffOnlineEl('ffPublicName').value='';ffOnlineEl('ffJoinCode').value='';
  ffOnlineStatus('');
  if(ffAccountUser&&ffOnlineEl('ffOnlineDialog').open)ffLoadOnlineName();
 }
 ffRenderRoom();
};
ffRenderRoom();ffRefreshOwnerBadge();ffLoadLeaderboard();setInterval(()=>{if(state==='menu')ffLoadLeaderboard();if(ffRoom&&ffPlayUser()?.id!==ffRoom.userId)ffOnlineLeave()},90000);

// Load the community pages after the online controls are initialized.
{
 const communityScript=document.createElement('script');
 communityScript.src=new URL('community.js?v=1',document.currentScript.src).href;
 document.head.append(communityScript);
}
