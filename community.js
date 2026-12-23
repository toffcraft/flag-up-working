// Community pages and owner-only game moderation.
(()=>{
 const $=id=>document.getElementById(id), nav=$('nav'), oldBoard=document.querySelector('.ff-leaderboard');
 if(!nav||!oldBoard||typeof window.showTab!=='function')return;
 const style=document.createElement('style');
 style.textContent=`
 #menu .ff-command{max-width:1240px;margin:0 auto}
 #menu .command-header{height:auto;min-height:64px;align-items:center;gap:14px}
 #menu .command-header-right{display:flex;flex-direction:row;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px}
 #menu .command-hero{min-height:0;grid-template-columns:1.1fr .9fr}
 #menu .hero-copy{padding:clamp(18px,3vw,34px)}
 #menu .hero-copy h2{font-size:clamp(34px,5vw,62px);margin:13px 0 9px}
 #menu .hero-art{min-height:190px}
 #menu .hero-metrics{margin-bottom:12px;gap:12px}
 #menu .hero-metrics>div{padding-right:12px}
 #menu .console-heading{margin:18px 0 5px}
 #menu #nav{display:flex;align-items:center;gap:4px;flex-wrap:wrap;overflow:visible;min-height:42px;margin-bottom:14px}
 #menu #nav .tab{padding:10px 12px;white-space:nowrap;letter-spacing:1px}
 #menu .command-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:start}
 #menu .command-grid>.box{border-radius:8px;padding:16px;min-width:0}
 #menu .command-grid>.box[data-tab="loadout"],#menu .command-grid>.box[data-tab="options"],#menu .command-grid>.box[data-tab="codes"],#menu .command-grid>.box[data-tab="rewards"]{grid-column:1/-1}
 #menu #wps,#menu #skins,#menu #maps{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px}
 #menu #wps .opt,#menu #skins .opt,#menu #maps .opt{margin:0;width:100%;min-width:0;text-align:left}
 #menu[data-page]:not([data-page="play"]) .command-hero{display:none}
 #menu[data-page]:not([data-page="play"]) .console-heading{margin-top:14px}
 #menu[data-page]:not([data-page="play"]):not([data-page="loadout"]) .deploy-dock{display:none}
 .ff-community-page{padding:clamp(15px,3vw,28px);border:1px solid #91b7df35;border-radius:10px;background:linear-gradient(135deg,#111d2d,#0a111e);margin:0 0 16px;color:#e4eeff}
 .ff-community-page[hidden],#nav [hidden],#ffBanGate[hidden]{display:none!important}
 .ff-community-page h2{margin:0 0 5px;font-size:clamp(22px,3vw,32px)}
 .ff-community-page p{color:#a8bad1;line-height:1.5;margin:5px 0 14px}
 .ff-community-page .ff-leaderboard-rows{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:12px 0}
 .ff-community-page .ff-leaderboard-rows section{background:#091321;border:1px solid #8eb4d52b;border-radius:8px;padding:12px;min-width:0}
 .ff-community-page .ff-leaderboard-rows section>div{display:flex;justify-content:space-between;gap:5px;padding:8px 0;border-bottom:1px solid #8197b522;overflow-wrap:anywhere}
 .ff-community-page button,.ff-community-page input,.ff-ban-dialog button,.ff-ban-dialog textarea{font:inherit;border-radius:6px;padding:9px 12px;border:1px solid #7295bc66;background:#15243a;color:#e9f3ff}
 .ff-community-page button,.ff-ban-dialog button{cursor:pointer}
 .ff-community-page button:disabled{opacity:.5;cursor:default}
 .ff-mod-tools,.ff-mod-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
 .ff-mod-tools input{flex:1;min-width:120px}
 .ff-mod-row{justify-content:space-between;padding:12px 0;border-bottom:1px solid #839cba33}
 .ff-mod-row small{display:block;color:#9aafc9;overflow-wrap:anywhere}
 .ff-ban-dialog{max-width:min(440px,92vw);border:1px solid #6986aa;border-radius:12px;background:#101b2a;color:#e8f2ff;padding:22px}
 .ff-ban-dialog::backdrop{background:#030810c9}
 .ff-ban-dialog textarea{display:block;width:100%;margin:10px 0;box-sizing:border-box}
 .ff-ban-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}
 .ff-danger{border-color:#d66975!important;color:#ffb6bf!important}
 @media(max-width:850px){#menu .command-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
 @media(max-width:600px){#menu .command-header{align-items:flex-start;flex-wrap:wrap}
 #menu .command-header-right{justify-content:flex-start}#menu .command-header-right .network-pill{display:none}
 #menu .command-hero{grid-template-columns:1fr}#menu .hero-art{min-height:120px}
 #menu .command-grid,.ff-community-page .ff-leaderboard-rows{grid-template-columns:1fr}
 #menu #nav .tab{padding:8px 9px;font-size:10px}#menu .deploy-dock{flex-wrap:wrap}}
 `;
 document.head.append(style);
 const board=document.createElement('section');board.className='ff-community-page';board.hidden=true;
 board.innerHTML='<h2>Leaderboard</h2><p>Public standings from player-reported totals. Set your public name in Online play to appear.</p>';
 const rows=$('ffLeaderboardRows'),refresh=$('ffLeaderboardRefresh');
 board.append(rows,refresh);oldBoard.replaceWith(board);
 const mod=document.createElement('section');mod.className='ff-community-page';mod.hidden=true;
 mod.innerHTML='<h2>Account moderation</h2><p>Manage access to Flagfall cloud saves and online rooms. Only owners can change account bans.</p><form class="ff-mod-tools"><input aria-label="Search public name or account ID" placeholder="Search name or account ID" maxlength="80"><button>Search</button></form><p class="ff-mod-status" role="status"></p><div class="ff-mod-list"></div><div class="ff-mod-tools"><button type="button" class="ff-prev">Previous</button><button type="button" class="ff-next">Next</button></div>';
 board.after(mod);
 function tab(key,label){const b=document.createElement('button');b.className='tab';b.dataset.t=key;b.textContent=label;b.type='button';nav.insertBefore(b,$('accountOpen'));return b}
 const boardTab=tab('leaderboard','Leaderboard'),modTab=tab('moderation','Moderation');modTab.hidden=true;
 let page='play',owner=false,offset=0,query='',listRequest=0;
 const originalShow=window.showTab;
 window.showTab=k=>{
  if(k==='moderation'&&!owner)k='play';
  page=k;originalShow(k);$('menu').dataset.page=k;
  board.hidden=k!=='leaderboard';mod.hidden=k!=='moderation';
  if(k==='leaderboard')ffLoadLeaderboard();
  if(k==='moderation')loadList();
 };
 boardTab.onclick=()=>window.showTab('leaderboard');modTab.onclick=()=>window.showTab('moderation');
 window.showTab('play');
 const status=mod.querySelector('.ff-mod-status'),list=mod.querySelector('.ff-mod-list');
 const dialog=document.createElement('dialog');dialog.className='ff-ban-dialog';
 dialog.innerHTML='<h2 class="ff-ban-title"></h2><p class="ff-ban-copy"></p><label class="ff-reason-label">Reason (optional)<textarea maxlength="200" rows="3"></textarea></label><div class="ff-ban-actions"><button type="button" class="ff-cancel">Cancel</button><button type="button" class="ff-confirm">Confirm</button></div>';
 document.body.append(dialog);
 let pending=null;
 dialog.querySelector('.ff-cancel').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{pending=null});
 dialog.querySelector('.ff-confirm').onclick=async()=>{
  if(!pending||!owner||!ffAccountClient)return;
  const {id,banned}=pending,button=dialog.querySelector('.ff-confirm');button.disabled=true;
  try{
   const {error}=await ffAccountClient.rpc('ff_set_ban',{p_user:id,p_banned:banned,p_reason:dialog.querySelector('textarea').value.trim()});
   if(error)throw error;
   dialog.close();status.textContent=banned?'Account banned from Flagfall online services.':'Account access restored.';await loadList(false);ffLoadLeaderboard();
  }catch(e){status.textContent=e.message||'Could not update account.';dialog.close()}
  finally{button.disabled=false}
 };
 function ask(row){
  const banned=!row.banned;pending={id:row.user_id,banned};
  dialog.querySelector('.ff-ban-title').textContent=banned?'Ban account?':'Restore account access?';
  dialog.querySelector('.ff-ban-copy').textContent=(row.display_name||'Unnamed account')+' · '+row.user_id.slice(0,8)+(banned?' will lose Flagfall online and cloud access.':' will regain Flagfall online and cloud access.');
  dialog.querySelector('.ff-reason-label').hidden=!banned;dialog.querySelector('textarea').value='';
  const b=dialog.querySelector('.ff-confirm');b.textContent=banned?'Ban account':'Restore access';b.classList.toggle('ff-danger',banned);dialog.showModal();
 }
 async function loadList(clear=true){
  if(!owner||!ffAccountClient)return;
  const req=++listRequest;if(clear)status.textContent='Loading accounts…';
  try{
   const {data,error}=await ffAccountClient.rpc('ff_moderation_list',{p_query:query,p_offset:offset});
   if(req!==listRequest||!owner)return;if(error)throw error;
   list.replaceChildren();
   for(const r of data||[]){
    const row=document.createElement('div');row.className='ff-mod-row';
    const info=document.createElement('div'),name=document.createElement('b'),detail=document.createElement('small');
    name.textContent=r.display_name||'Unnamed account';detail.textContent=r.user_id.slice(0,8)+' · '+(r.is_owner?'Owner':r.banned?'Banned':'Active')+(r.banned&&r.reason?' · '+r.reason:'');
    info.append(name,detail);row.append(info);
    if(!r.is_owner){const b=document.createElement('button');b.type='button';b.textContent=r.banned?'Restore access':'Ban account';if(!r.banned)b.className='ff-danger';b.onclick=()=>ask(r);row.append(b)}
    list.append(row);
   }
   if(clear)status.textContent=data?.length?('Showing '+(offset+1)+'–'+(offset+data.length)):'No accounts found.';
   mod.querySelector('.ff-prev').disabled=offset===0;mod.querySelector('.ff-next').disabled=(data?.length||0)<50;
  }catch(e){if(req===listRequest)status.textContent=e.message||'Could not load accounts.'}
 }
 mod.querySelector('form').onsubmit=e=>{e.preventDefault();query=mod.querySelector('input').value.trim();offset=0;loadList()};
 mod.querySelector('.ff-prev').onclick=()=>{offset=Math.max(0,offset-50);loadList()};
 mod.querySelector('.ff-next').onclick=()=>{offset+=50;loadList()};
 const gate=document.createElement('dialog');gate.id='ffBanGate';gate.className='ff-ban-dialog';gate.hidden=true;
 gate.innerHTML='<h2>Account access suspended</h2><p class="ff-ban-reason"></p><button type="button">Sign out</button>';document.body.append(gate);
 gate.addEventListener('cancel',e=>e.preventDefault());
 gate.querySelector('button').onclick=async()=>{await ffSignOut();if(!ffAccountUser){gate.close();gate.hidden=true}};
 let check=0;
 async function checkAccount(){
  const req=++check,id=ffAccountUser?.id;
  if(!id||!ffAccountClient){owner=false;modTab.hidden=true;if(page==='moderation')window.showTab('play');if(gate.open)gate.close();gate.hidden=true;return}
  try{
   const [a,b]=await Promise.all([ffAccountClient.rpc('ff_is_owner'),ffAccountClient.rpc('ff_account_status')]);
   if(req!==check||ffAccountUser?.id!==id)return;
   owner=!a.error&&a.data===true;modTab.hidden=!owner;
   if(!owner&&page==='moderation')window.showTab('play');
   if(!b.error&&b.data?.banned){
    if(ffRoom)await ffOnlineLeave();
    if(state==='play')toMenu();
    document.querySelectorAll('dialog[open]').forEach(d=>{if(d!==gate)d.close()});
    if(typeof ffCloseAccount==='function')ffCloseAccount();
    gate.querySelector('.ff-ban-reason').textContent=b.data.reason||'Your account has been suspended from Flagfall online services.';
    gate.hidden=false;if(!gate.open)gate.showModal();
   }else if(!b.error&&gate.open){gate.close();gate.hidden=true}
  }catch(e){}
 }
 const oldChanged=window.ffOnlineAccountChanged;
 window.ffOnlineAccountChanged=()=>{if(oldChanged)oldChanged();checkAccount()};
 checkAccount();setInterval(checkAccount,20000);
})();
