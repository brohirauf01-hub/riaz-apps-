const CATS=['Tools','Games','Taleem','Social','Islamic','Entertainment','Deegar'];
let data={site:{},apps:[]},q='',ready=false;
const view=document.getElementById('view');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const date=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
const card=a=>`<a class="card" href="#/app/${esc(a.id)}"><img src="${esc(a.icon)}" alt=""><span><b>${esc(a.name)}</b><small>Version ${esc(a.version)}, ${esc(a.category)}</small><small>Update: ${date(a.updated)}</small></span></a>`;
const grid=(list,msg)=>list.length?`<div class="grid">${list.map(card).join('')}</div>`:`<p class="empty">${msg||'Abhi koi app mojood nahi.'}</p>`;
const newest=()=>[...data.apps].sort((a,b)=>b.added.localeCompare(a.added));
const updated=()=>data.apps.filter(a=>a.updated!==a.added).sort((a,b)=>b.updated.localeCompare(a.updated));
// Likha hua har lafz app mein milna chahiye
const find=()=>{const words=q.toLowerCase().split(/\s+/).filter(Boolean);return data.apps.filter(a=>words.every(w=>(a.name+' '+a.description+' '+a.category).toLowerCase().includes(w)))};
const searchBox=()=>`<form class="search" id="sf"><input id="s" type="search" value="${esc(q)}" placeholder="App ka naam likhein" aria-label="App talaash karein"><button class="btn alt">Apps Talaash Karein</button></form>`;
const chips=sel=>`<div class="chips">${CATS.map(c=>`<a class="btn ${c===sel?'':'alt'}" href="#/qismein/${c}">${c}</a>`).join('')}</div>`;

function render(){
  if(!ready)return;
  const [page='',arg='']=location.hash.slice(2).split('/');
  let h='';
  if(page===''){
    h=`<section class="hero"><h1>Riaz Apps</h1><p>Android apps talaash karein aur seedha download karein.</p>${searchBox()}</section>
    <h2>Nayi Apps</h2>${grid(newest().slice(0,6))}
    <h2>Nayi Updates</h2>${grid(updated().slice(0,6),'Abhi koi nayi update nahi.')}
    <h2>Apps Ki Qismein</h2>${chips()}`;
  }else if(page==='talaash'){
    h=`<h2>Apps Talaash Karein</h2>${searchBox()}<h2>Nataij</h2><div id="res">${grid(find(),'Koi app nahi mili. Doosra naam likhein.')}</div>`;
  }else if(page==='qismein'){
    h=`<h2>Apps Ki Qismein</h2>${chips(arg)}<h2>${esc(arg||'Tamam Apps')}</h2>${grid(data.apps.filter(a=>!arg||a.category===arg),'Is qism mein abhi koi app nahi.')}`;
  }else if(page==='nayi'){h=`<h2>Nayi Apps</h2>${grid(newest())}`;
  }else if(page==='updates'){h=`<h2>Nayi Updates</h2>${grid(updated(),'Abhi koi nayi update nahi.')}`;
  }else if(page==='app'){
    const a=data.apps.find(x=>x.id===arg);
    h=a?`<div class="detail"><img class="big" src="${esc(a.icon)}" alt=""><div><h1>${esc(a.name)}</h1><p>Version ${esc(a.version)}<br>Update ki tareekh: ${date(a.updated)}<br>Size: ${esc(a.size)}<br>Qism: ${esc(a.category)}</p></div></div>
    <a class="btn" href="${esc(a.apk)}" download="${esc(a.id)}-${esc(a.version)}.apk">Download Karein</a>
    ${a.shots?.length?`<h2>Screenshots</h2><div class="shots">${a.shots.map((s,i)=>`<a href="${esc(s)}" target="_blank" rel="noopener"><img src="${esc(s)}" alt="Screenshot ${i+1}" loading="lazy"></a>`).join('')}</div>`:''}
    <h2>Tafseel</h2><p class="pre">${esc(a.description)}</p>`:'<p class="empty">Ye app nahi mili. <a href="#/">Shuruat</a> par jayein.</p>';
  }else if(page==='bare'){
    h=`<h2>Hamare Bare Mein</h2><p>Riaz Apps Android apps download karne ki website hai. Yahan har app ka version, size aur update ki tareekh saaf likhi hoti hai, taake aap soch samajh kar download karein.</p>`;
  }else if(page==='rabta'){
    const {email,whatsapp}=data.site;
    h=`<h2>Rabta Karein</h2>${email||whatsapp?`<form class="box" id="cf"><input id="cn" required placeholder="Aap ka naam"><textarea id="cm" required rows="5" placeholder="Aap ka paigham"></textarea>
    ${email?'<button class="btn" value="mail">Email Bhejein</button>':''}${whatsapp?'<button class="btn alt" value="wa">WhatsApp Par Bhejein</button>':''}</form>`:'<p class="empty">Rabte ki tafseel jald shamil ki jayegi.</p>'}`;
  }else h='<p class="empty">Page nahi mila. <a href="#/">Shuruat</a> par jayein.</p>';
  view.innerHTML=h;
  document.querySelectorAll('nav a').forEach(n=>n.classList.toggle('on',n.hash.split('/')[1]===page));
}
view.addEventListener('input',e=>{
  if(e.target.id!=='s')return;
  q=e.target.value;
  const r=document.getElementById('res');
  if(r)r.innerHTML=grid(find(),'Koi app nahi mili. Doosra naam likhein.');
});
view.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='sf'){location.hash==='#/talaash'?render():location.hash='#/talaash';return}
  const text=`Naam: ${document.getElementById('cn').value}\n${document.getElementById('cm').value}`;
  if(e.submitter.value==='wa')window.open(`https://wa.me/${data.site.whatsapp.replace(/\D/g,'')}?text=${encodeURIComponent(text)}`);
  else location.href=`mailto:${data.site.email}?subject=Riaz Apps&body=${encodeURIComponent(text)}`;
});
addEventListener('hashchange',()=>{render();scrollTo(0,0)});
fetch('apps.json?t='+Date.now()).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{data=d;ready=true;render()})
  .catch(()=>view.innerHTML='<p class="empty">Apps load nahi huin. Page dobara kholein.</p>');
