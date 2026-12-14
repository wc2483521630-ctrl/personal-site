const CONFIG={url:'https://eklurxkbkpmuvcahwain.supabase.co',key:'sb_publishable_8FDwG-QJbss9S8dQoQypVA_6ehPekGK'};
const docs={
 zh:{home:'王晨 · 主页',author:'作者登录',logout:'退出',eyebrow:'阅读 / 旅行 / 感悟',journal:'随记',intro:'读过的书、去过的地方，还有想留住的几句话。',all:'全部',travel:'旅行',reading:'读书',notes:'感悟',essay:'长文',newPost:'＋ 写一条',longAuth:'在 Supabase 管理长文 ↗',footer:'已发布的文章对所有访客可见。',close:'关闭',email:'邮箱',password:'密码',signin:'登录',category:'栏目',postLang:'文章语言',title:'标题',body:'正文',photos:'添加照片（每篇最多 8 张）',draftSave:'存为草稿',publish:'发布到网站',edit:'编辑',withdraw:'撤回到草稿',statusDraft:'草稿',statusPublished:'已发布',noPosts:'这一栏暂时没有公开文章。',loading:'正在加载随记…',fail:'暂时无法连接发文服务，请稍后重试。',loginFail:'无法登录，请检查邮箱和密码。',denied:'这个账号没有发文权限。',saving:'正在保存…',saved:'草稿已保存，访客看不到。',posted:'已发布，访客现在可以看到。',privacy:'撤回后文章从网站移除。已签发的图片链接最多还可用 2 分钟。',require:'请填写标题和正文。',tooMany:'每篇最多 8 张照片。',badImage:'有照片无法读取，请用 JPEG、PNG 或 WebP。',keep:'保留这张照片',share:'文章链接',archive:'在控制台编辑长文',network:'发布没完成，请稍后重试。可能有尚未关联的照片未公开。'},
 en:{home:'Chen Wang · Home',author:'Author sign-in',logout:'Sign out',eyebrow:'Reading / Travel / Reflections',journal:'Journal',intro:'Books, places, and a few thoughts worth keeping.',all:'All',travel:'Travel',reading:'Reading',notes:'Reflections',essay:'Essays',newPost:'+ Write a post',longAuth:'Manage essays in Supabase ↗',footer:'Published entries are visible to everyone.',close:'Close',email:'Email',password:'Password',signin:'Sign in',category:'Category',postLang:'Post language',title:'Title',body:'Body',photos:'Add photos (up to eight per post)',draftSave:'Save draft',publish:'Publish',edit:'Edit',withdraw:'Withdraw to drafts',statusDraft:'Draft',statusPublished:'Published',noPosts:'No public entries in this category yet.',loading:'Loading the journal…',fail:'Could not connect to the journal. Please try again later.',loginFail:'Could not sign in. Check the email and password.',denied:'This account does not have permission to publish.',saving:'Saving…',saved:'Draft saved. Visitors cannot see it.',posted:'Published. Visitors can now see it.',privacy:'The post is no longer listed. Already issued photo links may work for up to two minutes.',require:'Please enter a title and body.',tooMany:'Use at most eight photos per post.',badImage:'Could not read a photo. Use JPEG, PNG, or WebP.',keep:'Keep this photo',share:'Post link',archive:'Edit this essay in Supabase',network:'Saving did not finish. Any unlinked photos remain private.'}
};
const $=id=>document.getElementById(id), q=new URLSearchParams(location.search), categories=['all','travel','reading','notes','essay'];
let lang=q.get('lang')==='en'?'en':'zh', cat=categories.includes(q.get('category'))?q.get('category'):'all', db=null, canWrite=false, rows=[], editing=null, busy=false;
function t(s){return docs[lang][s];}
function n(tag,txt,cls){const x=document.createElement(tag);if(txt)x.textContent=txt;if(cls)x.className=cls;return x;}
function action(txt,fn){const b=n('button',txt,'action outline');b.type='button';b.addEventListener('click',fn);return b;}
function show(s){$('pageStatus').textContent=s||'';}
function lock(f,v){for(const x of f.querySelectorAll('input,textarea,select,button'))x.disabled=v;}
function address(one){const u=new URL(location.href);u.search='';u.searchParams.set('lang',lang);if(one)u.searchParams.set('post',one);else if(cat!=='all')u.searchParams.set('category',cat);return u.href;}
function renderChrome(){
 document.documentElement.lang=lang==='zh'?'zh-Hans':'en';document.title=t('journal')+' · '+(lang==='zh'?'王晨':'Chen Wang');
 for(const e of document.querySelectorAll('[data-t]'))e.textContent=t(e.dataset.t);
 $('lang').textContent=lang==='zh'?'English':'中文';$('home').href=lang==='zh'?'../zh/':'../';
 for(const b of $('filters').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.cat===cat));
 $('authorPanel').hidden=!canWrite;$('logout').hidden=!canWrite;$('loginLink').hidden=canWrite;$('longs').hidden=!canWrite;
 $('editTitle').textContent=editing?t('edit'):t('newPost');
}
async function signPhoto(path){
 if(!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path))return null;
 const {data,error}=await db.storage.from('journal-photos').createSignedUrl(path,120);if(error||!data?.signedUrl)return null;
 const u=new URL(data.signedUrl);return u.origin===CONFIG.url?u.href:null;
}
async function paintFeed(){
 const out=$('feed');out.replaceChildren();
 if(!rows.length){out.append(n('p',t('noPosts'),'smallnote'));return;}
 for(const p of rows){
  const a=n('article',null,'entry');a.id='post-'+p.id;a.lang=p.language==='zh'?'zh-Hans':'en';
  const h=n('h2',p.title);const date=p.published_at?new Intl.DateTimeFormat(lang==='zh'?'zh-CN':'en',{dateStyle:'medium'}).format(new Date(p.published_at)):'';
  const f=n('p',t(p.category)+' · '+date+' · '+(p.language==='zh'?'中文':'English'),'smallnote');
  const link=n('a',t('share'),'smallnote');link.href=address(p.id);
  a.append(f,h,n('p',p.body),link);out.append(a);
  if(p.media?.length){const tx=n('div',null,'pics');a.insertBefore(tx,link);
    const results=await Promise.allSettled(p.media.slice(0,8).map(signPhoto));if(!a.isConnected)continue;
    for(const r of results)if(r.status==='fulfilled'&&r.value){const im=n('img');im.src=r.value;im.alt='';im.referrerPolicy='no-referrer';tx.append(im);}
  }
 }
}
async function pull(){
 if(!db)return;show(t('loading'));
 const req=db.from('journal_posts').select('id,category,language,title,body,media,published_at').eq('status','published').order('published_at',{ascending:false}).limit(40);
 const post=q.get('post');if(post&&/^[0-9a-f-]{36}$/.test(post))req.eq('id',post);else if(cat!=='all')req.eq('category',cat);
 try{const {data,error}=await req;if(error)throw error;rows=data||[];show('');await paintFeed();}catch{show(t('fail'));}
}
async function ownerRows(){
 const out=$('ownerRows');out.replaceChildren();if(!canWrite)return;
 const {data,error}=await db.from('journal_posts').select('*').order('updated_at',{ascending:false}).limit(80);
 if(error){show(t('fail'));return;}
 for(const p of data||[]){
  const li=n('li',null,'rowtools');li.append(n('span',p.title+' · '+t(p.status==='draft'?'statusDraft':'statusPublished')));
  if(p.category==='essay'){const a=n('a',t('archive'));a.href=$('longs').href;li.append(a);}else{li.append(action(t('edit'),()=>openEditor(p)));}
  if(p.status==='published')li.append(action(t('withdraw'),async()=>{
   const {error}=await db.from('journal_posts').update({status:'draft',published_at:null,updated_at:new Date().toISOString()}).eq('id',p.id).select('id').single();
   if(error){show(t('network'));return;}await pull();await ownerRows();show(t('privacy'));
  }));out.append(li);
 }
}
async function authorState(){
 try{const {data}=await db.auth.getSession();if(!data?.session){canWrite=false;}
 else {const {data:allow}=await db.rpc('journal_is_author');canWrite=allow===true;}
 renderChrome();await ownerRows();}catch{canWrite=false;renderChrome();}
}
function openEditor(p=null){
 if(!canWrite||p?.category==='essay')return;editing=p;$('editTitle').textContent=t(p?'edit':'newPost');$('postCat').value=p?.category||(['reading','notes','travel'].includes(cat)?cat:'travel');$('postLang').value=p?.language||lang;$('postTitle').value=p?.title||'';$('postBody').value=p?.body||'';$('newPhotos').value='';$('editStatus').textContent='';const list=$('existingMedia');list.replaceChildren();
 for(const [i,x] of (p?.media||[]).entries()){const l=n('label');const choose=n('input');choose.type='checkbox';choose.checked=true;choose.value=x;l.append(choose,n('span',t('keep')+' '+(i+1)));list.append(l);} $('editor').showModal();
}
async function transcode(file){
 if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>30*1024*1024)throw Error('badImage');
 let b;try{b=await createImageBitmap(file);}catch{throw Error('badImage');}
 const cv=n('canvas'),k=Math.min(1,1400/Math.max(b.width,b.height));cv.width=Math.max(1,Math.round(b.width*k));cv.height=Math.max(1,Math.round(b.height*k));const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.drawImage(b,0,0,cv.width,cv.height);b.close();
 const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/jpeg',.8));if(!blob||blob.size>5*1024*1024)throw Error('badImage');return blob;
}
$('lang').onclick=()=>{lang=lang==='zh'?'en':'zh';history.replaceState(null,'',address(q.get('post')));renderChrome();paintFeed();ownerRows();};
$('filters').onclick=e=>{const b=e.target.closest('button[data-cat]');if(!b)return;cat=b.dataset.cat;q.delete('post');history.replaceState(null,'',address());renderChrome();pull();};
$('loginLink').onclick=()=>{$('loginStatus').textContent='';$('login').showModal();};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>{if(!busy)$(b.dataset.close).close();};
$('loginForm').onsubmit=async e=>{e.preventDefault();if(!db){$('loginStatus').textContent=t('fail');return;}lock(e.currentTarget,true);
 try{const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});$('password').value='';if(error){$('loginStatus').textContent=t('loginFail');return;}await authorState();if(!canWrite){await db.auth.signOut();$('loginStatus').textContent=t('denied');return;}$('login').close();if(q.get('write')==='1')openEditor();}catch{$('password').value='';$('loginStatus').textContent=t('fail');}finally{lock($('loginForm'),false);}};
$('logout').onclick=async()=>{if(!db)return;await db.auth.signOut();canWrite=false;renderChrome();$('ownerRows').replaceChildren();pull();};
$('newPost').onclick=()=>openEditor();
$('editorForm').onsubmit=async e=>{
 e.preventDefault();if(!db||!canWrite||busy)return;
 const f=e.currentTarget, target=e.submitter?.value==='published'?'published':'draft',title=$('postTitle').value.trim(),body=$('postBody').value.trim(),files=[...$('newPhotos').files],keep=[...$('existingMedia').querySelectorAll('input:checked')].map(x=>x.value);
 if(!title||!body){$('editStatus').textContent=t('require');return;}
 if(files.length+keep.length>8){$('editStatus').textContent=t('tooMany');return;}
 const id=editing?.id||crypto.randomUUID();busy=true;lock(f,true);$('editStatus').textContent=t('saving');
 let completed=false;const newPaths=[];
 try{
  for(const file of files){
   const blob=await transcode(file),path=id+'/'+crypto.randomUUID()+'.jpg';const {error}=await db.storage.from('journal-photos').upload(path,blob,{contentType:'image/jpeg',upsert:false});if(error)throw error;newPaths.push(path);
  }
  const live=target==='published',now=new Date().toISOString();
  const patch={category:$('postCat').value,language:$('postLang').value,title,body,media:[...keep,...newPaths],status:target,published_at:live?(editing?.published_at||now):null,updated_at:now};
  const save=editing?db.from('journal_posts').update(patch).eq('id',id):db.from('journal_posts').insert({...patch,id});
  const {error}=await save.select('id').single();if(error)throw error;completed=true;
  $('editor').close();await pull();await ownerRows();show(t(live?'posted':'saved'));
 }catch(err){if(!completed&&newPaths.length){/* An uncertain save may actually have succeeded. Keep files private unless a published row linked them; never delete on uncertain commit. */}$('editStatus').textContent=err?.message==='badImage'?t('badImage'):t('network');}
 finally{busy=false;lock(f,false);}
};
renderChrome();show(t('loading'));
try{const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2.89.0');db=createClient(CONFIG.url,CONFIG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});await pull();await authorState();if(q.get('write')==='1'){if(canWrite)openEditor();else $('login').showModal();}}catch{show(t('fail'));}
