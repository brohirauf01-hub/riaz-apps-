const $=id=>document.getElementById(id);
const CATS=['Tools','Games','Taleem','Social','Islamic','Entertainment','Deegar'];
let data,edit=null,busy=false;
$('category').innerHTML=CATS.map(c=>`<option>${c}</option>`).join('');
['owner','repo','branch'].forEach(k=>{try{$(k).value=localStorage[k]||$(k).value}catch{}});
const say=t=>$('msg').textContent=t;
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);

async function gh(path,opt={}){
  const r=await fetch(`https://api.github.com/repos/${$('owner').value.trim()}/${$('repo').value.trim()}/contents/${path}${opt.method?'':'?ref='+$('branch').value.trim()+'&t='+Date.now()}`,
    {...opt,cache:'no-store',headers:{Authorization:'Bearer '+$('token').value.trim(),Accept:opt.raw?'application/vnd.github.raw+json':'application/vnd.github+json'}});
  if(!r.ok){
    const why={401:'Token ghalat hai ya us ki muddat khatam ho gayi.',403:'Token ko Contents: Read and write ki ijazat dein, ya kuch dair baad koshish karein.',404:'Username, repository ya branch ghalat hai, ya apps.json mojood nahi.'}[r.status]||'Dobara koshish karein.';
    throw Object.assign(new Error(`GitHub error ${r.status}. ${why}`),{status:r.status});
  }
  return r.json();
}
const b64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(blob)});
const put=async(path,blob,sha)=>gh(path,{method:'PUT',body:JSON.stringify({message:'Update '+path,content:await b64(blob),sha,branch:$('branch').value.trim()})});
async function remove(path){
  try{const f=await gh(path);await gh(path,{method:'DELETE',body:JSON.stringify({message:'Delete '+path,sha:f.sha,branch:$('branch').value.trim()})});return true}catch(e){return e.status===404}
}
const load=async()=>data=await gh('apps.json',{raw:true});
// Hamesha taaza apps.json par tabdeeli karta hai
async function change(fn){
  for(let i=0;;i++){
    try{
      const meta=await gh('apps.json');
      await load();fn(data);
      return await put('apps.json',new Blob([JSON.stringify(data,null,1)]),meta.sha);
    }catch(e){
      if(e.status!==409||i===2)throw e;
      await new Promise(ok=>setTimeout(ok,1500));
    }
  }
}
// Screenshot ko chhota karta hai taake website tez chale
async function smallShot(file){
  const img=await createImageBitmap(file),c=document.createElement('canvas');
  const k=Math.min(1,1280/Math.max(img.width,img.height));
  c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return new Promise(ok=>c.toBlob(ok,'image/jpeg',.82));
}
async function cleanup(paths){
  let ok=true;
  for(const p of paths)ok=await remove(p)&&ok;
  if(!ok)throw new Error('App ka kaam ho gaya, lekin kuch purani files GitHub se delete nahi huin.');
}
async function smallIcon(file){
  const img=await createImageBitmap(file),c=document.createElement('canvas');
  c.width=c.height=128;
  const s=Math.min(img.width,img.height);
  c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,128,128);
  return c.toDataURL('image/webp',.85);
}
function show(){
  $('list').innerHTML=data.apps.map(a=>`<div class="card"><img src="${esc(a.icon)}" alt=""><span><b>${esc(a.name)}</b><small>Version ${esc(a.version)}</small><button class="btn alt" data-e="${esc(a.id)}">Badlein / Update</button> <button class="btn del" data-d="${esc(a.id)}">Delete</button></span></div>`).join('')||'<p>Abhi koi app nahi.</p>';
  $('email').value=data.site.email;$('whatsapp').value=data.site.whatsapp;
}
async function run(task,done){
  if(busy)return;busy=true;say('Kaam ho raha hai, page band na karein...');
  try{await task();say(done)}catch(e){say(e.message)}
  if(data)show();
  busy=false;
}
$('login').onsubmit=e=>{e.preventDefault();run(async()=>{
  await load();$('panel').hidden=false;
  try{['owner','repo','branch'].forEach(k=>localStorage[k]=$(k).value)}catch{}
},'Jur gaye.')};
$('appf').onreset=()=>{edit=null;$('ft').textContent='2. Nayi app shamil karein'};
$('appf').onsubmit=e=>{e.preventDefault();run(async()=>{
  const shots=[...$('shots').files],apk=$('apk').files[0],icon=$('icon').files[0],old=data.apps.find(a=>a.id===edit);
  if(!old&&(!apk||!icon))throw new Error('Nayi app ke liye icon aur APK dono chunein.');
  if(apk&&!/\.apk$/i.test(apk.name))throw new Error('Sirf .apk file chunein.');
  if(apk&&apk.size>50*1024*1024)throw new Error('APK 50 MB se chhoti honi chahiye.');
  if(apk&&old&&$('version').value.trim()===old.version)throw new Error('Nayi APK ke saath version bhi badlein.');
  if(shots.length>5)throw new Error('Zyada se zyada 5 screenshots chunein.');
  const now=new Date().toISOString();
  const app=old?{...old}:{id:'app-'+Date.now(),added:now,updated:now};
  for(const k of ['name','version','category','description'])app[k]=$(k).value.trim();
  if(icon)app.icon=await smallIcon(icon);
  const added=[],trash=[];
  try{
    if(shots.length||$('noshots').checked){
      trash.push(...old?.shots||[]);app.shots=[];
      for(const [i,file] of shots.entries()){
        const path=`screenshots/${app.id}-${Date.now()}-${i}.jpg`;
        await put(path,await smallShot(file));
        added.push(path);app.shots.push(path);
      }
    }
    if(apk){
      app.apk=`apks/${app.id}-${Date.now()}.apk`;
      app.size=(apk.size/1048576).toFixed(1)+' MB';
      await put(app.apk,apk);added.push(app.apk);
      if(old){app.updated=now;trash.push(old.apk)}
    }
    await change(d=>{const i=d.apps.findIndex(a=>a.id===app.id);i<0?d.apps.push(app):d.apps[i]=app});
  }catch(e){
    for(const p of added)await remove(p);
    await load().catch(()=>{});
    throw e;
  }
  $('appf').reset();
  await cleanup(trash);
},'Mehfooz ho gaya. Website par 1 se 3 minute mein nazar aayega.')};
$('list').onclick=e=>{
  const {e:id,d}=e.target.dataset;
  if(id){
    const a=data.apps.find(x=>x.id===id);$('appf').reset();edit=id;
    for(const k of ['name','version','category','description'])$(k).value=a[k];
    $('ft').textContent='Badlein: '+a.name;$('ft').scrollIntoView();
  }
  if(d&&confirm('Kya aap waqai ye app delete karna chahte hain?'))run(async()=>{
    const a=data.apps.find(x=>x.id===d);
    await change(x=>x.apps=x.apps.filter(y=>y.id!==d));
    $('appf').reset();await cleanup([a.apk,...a.shots||[]]);
  },'App delete ho gayi.');
};
$('sitef').onsubmit=e=>{e.preventDefault();const site={email:$('email').value.trim(),whatsapp:$('whatsapp').value.trim()};
  run(()=>change(d=>d.site=site),'Rabte ki tafseel mehfooz ho gayi.')};
$('out').onclick=()=>{$('token').value='';location.reload()};
