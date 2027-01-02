/* Telas e navegacao. Cada tela e uma funcao que devolve HTML; toda acao passa pelo mapa A. */
import{fmt,num,dia,hj,iso,dif,quando,novoId,AREAS,NOMEUN,areaDe,regs,passos,contas,pm,prog,feita,val,faixa,plural,lembrete,ritmo,falta,eventos,comRegs,registra,MODOS,LEMBRETES}from'./modelo.js?v=6';
import{M,C,ver,todos,salva,ler,entra,sai,trocaSenha,logado,ao,eu}from'./dados.js?v=6';

const $=i=>document.getElementById(i),ANO=2027;
/* html`...` escapa tudo que entra, menos outro html`...` */
const cru=s=>({cru:s}),esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const sai1=v=>v==null||v===false||v===true?'':Array.isArray(v)?v.map(sai1).join(''):v.cru!==undefined?v.cru:esc(v);
const html=(t,...v)=>cru(t.map((x,i)=>x+(i<v.length?sai1(v[i]):'')).join(''));
const I={mais:'M12 5v14M5 12h14',menos:'M5 12h14',volta:'M15 5l-7 7 7 7',vai:'M9 5l7 7-7 7',x:'M6 6l12 12M18 6L6 18',pontos:'M5 12h.01M12 12h.01M19 12h.01',ok:'M6 12.500l4 4 8-9',desce:'M12 5v14M6 13l6 6 6-6',sobe:'M12 19V5M6 11l6-6 6 6',lapis:'M5 19l1-4L16 5l3 3L9 18z',pausa:'M9 7v10M15 7v10'};
const ic=(n,c='')=>cru('<svg class="ic '+c+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+I[n]+'"/></svg>');
const min=t=>t&&t[0].toLowerCase()+t.slice(1);

/* ---------- Navegacao ---------- */
let filtro=null,tudo=null,pos={},apos=null;
const rota=()=>{const[n,a,b]=location.hash.slice(1).split('-');return{n:n||'metas',a,b}};
function ir(h,troca){erroGuia=null;pos[location.hash]=scrollY;const n=(history.state?.n||0)+(troca?0:1);history[troca?'replaceState':'pushState']({n},'',h);tudo=null;pinta(true);scrollTo(0,0)}
const volta=h=>(history.state?.n||0)>0?history.back():ir(h,true);
/* Sai do guia voltando para onde a pessoa estava antes dele */
function saiGuia(ini,f){const k=(history.state?.n||0)-ini;apos=f||null;if(k>0)history.go(-k);else{const g=apos;apos=null;ir('#metas',true);g?.()}}
history.scrollRestoration='manual';
addEventListener('popstate',()=>{
  if($('folha').open)$('folha').close();
  if(apos){const f=apos;apos=null;pinta(true);return f()}
  const r=rota();if(rasc&&r.n!=='criar'&&r.n!=='editar')largaRascunho();
  tudo=null;erroGuia=null;pinta(true);scrollTo(0,pos[location.hash]||0);
});

/* ---------- Desenho ---------- */
let ultimo='',pendente=false;
function pinta(ja){
  const r=logado()?rota():{n:'login'},T=TELAS[r.n]||TELAS.metas,tela=$('tela'),f=document.activeElement,dentro=tela.contains(f)&&/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName);
  if(!ja&&dentro){pendente=true;return}pendente=false;
  const h=T(r);if(!h)return;if(h.cru===ultimo&&tela.firstChild)return;ultimo=h.cru;
  const antes=new Map([...tela.querySelectorAll('[data-k]')].map(e=>[e.dataset.k,e.style.getPropertyValue('--p')])),fid=dentro&&f.id,fv=fid&&f.value,guia=r.n==='criar'||r.n==='editar';
  tela.innerHTML=h.cru;
  document.body.classList.toggle('emguia',guia);$('menu').hidden=guia||r.n==='login';
  const aba={historico:'#historico',ajustes:'#ajustes',categorias:'#ajustes',conta:'#ajustes'}[r.n]||'#metas';
  $('menu').querySelectorAll('a').forEach(a=>a.getAttribute('href')===aba?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  const sobe=[...tela.querySelectorAll('[data-k]')].filter(e=>antes.has(e.dataset.k)&&antes.get(e.dataset.k)!==e.style.getPropertyValue('--p')).map(e=>[e,e.style.getPropertyValue('--p')]);
  if(sobe.length){sobe.forEach(([e])=>e.style.setProperty('--p',antes.get(e.dataset.k)));tela.offsetWidth;sobe.forEach(([e,p])=>e.style.setProperty('--p',p))}
  if(fid&&$(fid)){const e=$(fid);if(e.dataset.livre)e.value=fv;e.focus({preventScroll:true})}
}
$('tela').addEventListener('focusout',()=>{if(pendente)setTimeout(()=>{if(pendente)pinta()},350)});

/* Pecas */
const topo=(t,extra)=>html`<header class="topo"><h1>${t}</h1>${extra}</header>`;
const barra=(t,para,extra)=>html`<header class="barra"><button type="button" class="redondo" data-a="volta" data-para="${para}" aria-label="Voltar">${ic('volta')}</button><h1>${t}</h1>${extra||html`<span></span>`}</header>`;
const secao=(t,c,extra)=>html`<section class="secao"><header><h2>${t}</h2>${extra}</header>${c}</section>`;
const trilho=(k,p)=>html`<span class="trilho"><i data-k="${k}" style="--p:${p}"></i></span>`;
const vazio=(t,p,b)=>html`<div class="vazio"><h2>${t}</h2><p>${p}</p>${b&&html`<button type="button" class="cheio" data-a="nova">${b}</button>`}</div>`;
const temNumero=g=>g.metricas.some(m=>m.modo!=='texto')||passos(g).length>0;
function anel(g){
  const ok=feita(g),p=Math.round(prog(g)*1000)/10,d=ok?ic('ok'):g.pausada?ic('pausa'):temNumero(g)?Math.round(p)+'%':ic('lapis');
  return html`<span class="anel ${ok?'ok':''}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><circle class="v ${p?'':'zero'}" cx="24" cy="24" r="22" pathLength="100" data-k="a${g.id}" style="--p:${p}"/></svg>${d}</span>`;
}
const filtros=l=>{const u=todos(C).filter(c=>l.some(g=>g.cat===c.id));return u.length>1&&html`<nav class="filtro" aria-label="Categorias">${[{id:'',nome:'Todas'},...u].map(c=>html`<button type="button" data-a="filtra" data-id="${c.id}" aria-pressed="${(filtro||'')===c.id?'true':'false'}">${c.nome}</button>`)}</nav>`};
const maisUm=(g,m)=>!g.pausada&&pm(m)<1&&html`<button type="button" class="ficha" data-a="soma" data-id="${g.id}" data-m="${m.id}" aria-label="Somar ${fmt(m.passo||1)} em ${m.nome}">+${fmt(m.passo||1)}</button>`;
function par(m){
  const v=m.modo==='somar'?fmt(m.atual)+' de '+val(m,m.alvo):faixa(m);
  return html`<div class="par ${(m.nome+v).length>36?'longo':''}"><span>${m.nome}</span><span>${v}</span></div>`;
}
function card(g){
  const ok=feita(g),l=lembrete(g),venceu=dif(hj(),dia(g.prazo))<0,px=passos(g).find(p=>!p.f),cs=contas(g).filter(m=>pm(m)<1);
  const quandoT=ok?'Concluída':g.pausada?'Pausada':venceu?'Prazo vencido':l?l.t:'Até '+quando(g.prazo);
  return html`<article class="card ${ok||g.pausada?'parada':''}" data-a="abre" data-id="${g.id}"><div class="ct"><button type="button" class="tt" data-a="abre" data-id="${g.id}">${g.t}</button>${anel(g)}</div>${g.desc&&html`<p class="desc">${g.desc}</p>`}
  ${(g.metricas.length||px)&&html`<div class="pares">${g.metricas.slice(0,4).map(par)}${px&&!ok&&html`<div class="par ${px.t.length>22?'longo':''}"><span>Próximo passo</span><span>${px.t}</span></div>`}</div>`}
  <footer><span class="peq ${!ok&&!g.pausada&&(venceu||l&&l.n<=0)?'forte':'mute'}">${quandoT}</span><div class="fichas">${!ok&&cs.length===1&&maisUm(g,cs[0])}${g.pausada?html`<button type="button" class="ficha" data-a="pausa" data-id="${g.id}">Retomar</button>`:!ok&&html`<button type="button" class="ficha" data-a="atualiza" data-id="${g.id}">Atualizar</button>`}</div></footer></article>`;
}
function linhaEvento(e,solta){
  const m=e.m,t=e.tipo==='registro'?m.nome:e.tipo==='passo'?'Passo feito':'Observação',txt=e.tipo!=='registro'||m.modo==='texto';
  const d=e.ant===null||txt?null:Math.round((e.v-e.ant)*100)/100,dt=e.tipo==='registro'&&e.ant===null?'início':d===null?'':d===0?'igual':(d>0?'+':'−')+fmt(Math.abs(d));
  const sub=[solta&&e.g.t,e.n].filter(Boolean).join(' · ');
  return html`<button type="button" class="reg" data-a="${e.tipo==='passo'?'abre':'evento'}" data-id="${e.g.id}" data-m="${m?.id||''}" data-i="${e.i??''}"><b>${t}</b><span class="vr">${!txt&&val(m,e.v)}${dt&&html`<em>${dt}</em>`}</span>${txt&&html`<span class="tx">${e.v}</span>`}${sub&&html`<small>${sub}</small>`}</button>`;
}
function porDia(l,solta){
  const ds=[...new Set(l.map(e=>e.d))],nome=d=>{const n=dif(dia(d),hj());return n===0?'Hoje':n===1?'Ontem':quando(d)};
  return ds.map(d=>html`<h3 class="grupo">${nome(d)}</h3><div class="caixa">${l.filter(e=>e.d===d).map(e=>linhaEvento(e,solta))}</div>`);
}
function grafico(g,m){
  const l=regs(m),W=320,H=140,a=14,b=W-14,c=28,e=H-28,t0=dia(l[0].d),t1=new Date(Math.max(dia(g.prazo),dia(l.at(-1).d),+t0+864e5));
  const vs=[...l.map(x=>x.v),m.ini,m.alvo],mi=Math.min(...vs),ma=Math.max(...vs),x=d=>(a+(b-a)*(dia(d)-t0)/(t1-t0)).toFixed(1),y=v=>(ma===mi?(c+e)/2:e-(e-c)*(v-mi)/(ma-mi)).toFixed(1),sobe=m.alvo>=m.ini,ya=+y(m.alvo),yi=+y(m.ini);
  return html`<figure><svg viewBox="0 0 320 140" role="img" aria-label="Evolução de ${m.nome}"><path class="plano" d="M${a} ${yi}L${b} ${ya}"/><path d="${l.map((p,k)=>(k?'L':'M')+x(p.d)+' '+y(p.v)).join('')}"/>${l.map((p,k)=>html`<circle cx="${x(p.d)}" cy="${y(p.v)}" r="${k===l.length-1?5:3}"/>`)}<circle class="alvo" cx="${b}" cy="${ya}" r="5"/><text x="${b+6}" y="${ya+(sobe?-12:22)}" text-anchor="end">${val(m,m.alvo)}</text><text x="${a-6}" y="${yi+(sobe?22:-12)}">${val(m,m.ini)}</text></svg></figure>`;
}
function bloco(g,m){
  if(m.modo==='texto')return html`<div class="bloco"><div class="bt"><h3>${m.nome}</h3>${m.ok&&html`<span class="peq forte">Alcançado</span>`}</div>${m.ok?html`<p class="para">${m.alvo||m.atual}</p>`:html`<p class="de">${m.atual||'Ainda não escrito'}</p>${m.alvo&&html`${ic('desce','seta')}<p class="para">${m.alvo}</p>`}`}</div>`;
  return html`<div class="bloco"><div class="bt"><h3>${m.nome}</h3><span class="peq mute">Objetivo ${val(m,m.alvo)}</span></div><div class="vl"><b>${val(m,m.atual)}</b>${m.modo==='somar'&&maisUm(g,m)}</div>${trilho('m'+g.id+m.id,pm(m)*100)}<p class="peq mute">${falta(g,m)}</p>${m.modo==='medir'&&regs(m).length>1&&grafico(g,m)}</div>`;
}

/* ---------- Telas ---------- */
const TELAS={
  metas(){
    const nova=html`<button type="button" class="redondo preto" data-a="nova" aria-label="Nova meta">${ic('mais')}</button>`;
    if(!eu.pronto)return html`${topo('Metas '+ANO)}<section class="hero"><div><strong>–</strong><p>${eu.erro?'Não consegui abrir. Confira a conexão.':'Abrindo…'}</p></div>${trilho('geral',0)}</section>`;
    const metas=todos(M),cats=todos(C);if(filtro&&!metas.some(g=>g.cat===filtro))filtro=null;
    const l=metas.filter(g=>!filtro||g.cat===filtro),vivas=l.filter(g=>!g.pausada),p=vivas.length?Math.round(vivas.reduce((s,g)=>s+prog(g),0)/vivas.length*100):0,hora=vivas.filter(g=>{const x=lembrete(g);return x&&x.n<=0}).length;
    const ativa=g=>!g.pausada&&!feita(g),ordem=(a,b)=>{const u=g=>{const x=lembrete(g);return x&&x.n<=0?0:1};return u(a)-u(b)};
    const gs=[...cats.map(c=>[filtro?'':c.nome,l.filter(g=>g.cat===c.id&&ativa(g)).sort(ordem)]),['Sem categoria',l.filter(g=>ativa(g)&&!cats.some(c=>c.id===g.cat))],['Concluídas',l.filter(g=>!g.pausada&&feita(g))],['Pausadas',l.filter(g=>g.pausada)]].filter(x=>x[1].length);
    return html`${topo('Metas '+ANO,nova)}<section class="hero"><div><strong>${p}%</strong><p>${vivas.filter(feita).length} de ${vivas.length} concluídas<br>${hora?plural(hora,'meta para atualizar','metas para atualizar'):Math.max(0,dif(hj(),new Date(ANO,11,31)))+' dias restantes'}</p></div>${trilho('geral',p)}</section>${filtros(metas)}
    ${metas.length?gs.map(([n,x])=>html`<h2 class="grupo" ${n?'':'hidden'}>${n}</h2>${!n&&html`<div style="height:14px"></div>`}${x.map(card)}`):vazio('Comece pela primeira meta','Eu te guio, uma pergunta por vez.','Criar meta')}`;
  },
  meta({a:id}){
    if(!eu.pronto)return TELAS.metas();const g=ver(M,id);if(!g){setTimeout(()=>ir('#metas',true));return html`<span></span>`}g.id=id;
    const ok=feita(g),l=lembrete(g),ev=eventos(g),n=tudo===id?ev.length:5,edita=(p,t)=>html`<button type="button" data-a="editaPasso" data-id="${id}" data-p="${p}">${t}</button>`,lem=LEMBRETES.find(x=>x[0]===+g.cada);
    return html`${barra(ver(C,g.cat)?.nome||'Meta','#metas',html`<button type="button" class="redondo" data-a="opcoes" data-id="${id}" aria-label="Mais opções">${ic('pontos')}</button>`)}
    <section class="cabeca"><h1>${g.t}</h1>${g.desc&&html`<p class="desc">${g.desc}</p>`}${temNumero(g)&&trilho('t'+id,prog(g)*100)}<p class="peq mute" ${temNumero(g)?'':cru('style="margin-top:10px"')}>${temNumero(g)&&!ok&&Math.round(prog(g)*100)+'% · '}${ritmo(g)}</p>${g.pausada?html`<button type="button" class="cheio largo" data-a="pausa" data-id="${id}">Retomar meta</button>`:!g.fim&&html`<button type="button" class="cheio largo" data-a="atualiza" data-id="${id}">Atualizar</button>`}${l&&html`<p class="peq ${l.n<=0?'forte':'mute'}" style="text-align:center;margin-top:8px">${l.t}</p>`}</section>
    ${secao('Situação e objetivo',g.metricas.length?html`<div class="caixa">${g.metricas.map(m=>bloco(g,m))}</div>`:html`<p class="mute" style="margin:0 4px">Nada definido ainda.</p>`,edita(3,g.metricas.length?'Editar':'Definir'))}
    ${secao('Próximos passos',html`<div class="caixa">${passos(g).map(p=>html`<div class="passo"><label><input type="checkbox" data-c="passo" data-id="${id}" data-p="${p.id}" ${p.f?'checked':''}><span>${p.t}</span></label><button type="button" class="tira" data-a="tiraPasso" data-id="${id}" data-p="${p.id}" aria-label="Apagar passo">${ic('x')}</button></div>`)}<form class="novo" data-f="novoPasso" data-id="${id}"><input id="novoPasso" data-livre="1" autocomplete="off" maxlength="200" placeholder="Adicionar passo" aria-label="Novo passo"><button class="tira" aria-label="Adicionar">${ic('mais')}</button></form></div>`)}
    ${secao('Plano',html`<div class="caixa"><dl>${[['Como vou fazer',g.como],['Por que importa',g.porque],['Prazo',quando(g.prazo)+(dia(g.prazo).getFullYear()===hj().getFullYear()?' '+hj().getFullYear():'')],['Lembrete',lem?.[1]||'Sem lembrete']].filter(x=>x[1]).map(([t,v])=>html`<div><dt>${t}</dt><dd>${v}</dd></div>`)}</dl></div>`,edita(7,'Editar'))}
    ${ev.length>0&&secao('Atualizações',html`<div class="tl">${porDia(ev.slice(0,n))}</div>`,ev.length>n&&html`<button type="button" data-a="verTudo" data-id="${id}">Ver todas (${ev.length})</button>`)}`;
  },
  historico(){
    const metas=todos(M);if(filtro&&!metas.some(g=>g.cat===filtro))filtro=null;
    const l=metas.filter(g=>!filtro||g.cat===filtro).flatMap(eventos).sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:b.g.ordem-a.g.ordem),n=tudo==='h'?l.length:60;
    return html`${topo('Histórico')}${filtros(metas)}${l.length?html`${porDia(l.slice(0,n),true)}${l.length>n&&html`<button type="button" class="vago largo" style="margin-top:16px" data-a="verTudo" data-id="h">Ver tudo</button>`}`:vazio('Nada por aqui ainda','Cada atualização das suas metas aparece nesta linha do tempo.')}`;
  },
  ajustes:()=>html`${topo('Ajustes')}<div class="caixa"><button type="button" class="fila" data-a="vai" data-para="#categorias"><span>Categorias<small>Nomes, ordem e sugestões</small></span>${ic('vai')}</button><button type="button" class="fila" data-a="vai" data-para="#conta"><span>Conta<small>${eu.usuario}</small></span>${ic('vai')}</button></div><div class="caixa" style="margin-top:14px"><button type="button" class="fila" data-a="sair"><span>Sair</span></button></div>`,
  categorias(){
    const ms=todos(M);
    return html`${barra('Categorias','#ajustes',html`<button type="button" class="redondo" data-a="categoria" aria-label="Nova categoria">${ic('mais')}</button>`)}<div class="caixa">${todos(C).map(c=>{const n=ms.filter(g=>g.cat===c.id).length;return html`<button type="button" class="fila" data-a="categoria" data-id="${c.id}"><span>${c.nome}<small>${n?plural(n,'meta','metas'):'Nenhuma meta'} · sugestões de ${min(AREAS[areaDe(c)].nome)}</small></span>${ic('vai')}</button>`})}</div>`;
  },
  conta:()=>html`${barra('Conta','#ajustes')}<p class="mute" style="margin:0 4px 20px">Você entrou como <span class="forte">${eu.usuario}</span>.</p><form data-f="senha" novalidate><h2 style="font-size:17px;margin:0 4px 12px">Trocar senha</h2><input name="username" autocomplete="username" value="${eu.usuario}" hidden><label>Senha atual<input id="s_a" data-livre="1" type="password" autocomplete="current-password" maxlength="72"></label><label>Nova senha<input id="s_n" data-livre="1" type="password" autocomplete="new-password" maxlength="72"></label><p class="erro" role="alert" hidden></p><button class="cheio largo">Trocar senha</button></form>`,
  login:()=>html`<div class="login"><form data-f="login" novalidate><h1>${criando?'Criar conta':'Metas'}</h1><p class="sub">${recado||(criando?'Escolha um usuário e uma senha de 8 caracteres ou mais.':'Entre para ver suas metas.')}</p><label>Usuário<input id="l_u" data-livre="1" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="30"></label><label>Senha<span class="senha"><input id="l_s" name="password" type="password" autocomplete="${criando?'new-password':'current-password'}" maxlength="72"><button type="button" data-a="olho" aria-pressed="false">Mostrar</button></span></label>${criando&&html`<label>Repita a senha<input id="l_s2" type="password" autocomplete="new-password" maxlength="72"></label>`}<p class="erro" role="alert" hidden></p><button class="cheio largo">${criando?'Criar conta':'Entrar'}</button><p class="troca">${criando?'Já tem conta?':'Ainda não tem conta?'} <button type="button" data-a="trocaLogin">${criando?'Entrar':'Criar conta'}</button></p></form></div>`,
  criar({a}){if(!eu.pronto)return TELAS.metas();if(!rasc||rasc.id){rasc=pegaRasc();if(!rasc){rasc=novoRasc();return guia(1)}}return guia(Math.min(Math.max(+a||1,1),REV))},
  editar({a,b}){if(!eu.pronto)return TELAS.metas();if(rasc?.id!==a){rasc=pegaRasc(a)||deMeta(a);if(!rasc){setTimeout(()=>ir('#metas',true));return html`<span></span>`}}return b?guiaEdita(+b):revisa()}
};

/* ---------- Guia: criar e editar usam os mesmos passos ---------- */
let rasc=null,erroGuia=null,verNum=false;
const guardaRasc=()=>{try{rasc?sessionStorage.setItem('metas_rasc',JSON.stringify(rasc)):sessionStorage.removeItem('metas_rasc')}catch(e){}};
function pegaRasc(id){try{const r=JSON.parse(sessionStorage.getItem('metas_rasc'));return r&&(r.id||undefined)===id?r:null}catch(e){return null}}
const novoRasc=()=>({cat:filtro||'',t:'',desc:'',itens:[],passos:[],como:'',porque:'',prazo:iso(hj())<ANO+'-12-31'?ANO+'-12-31':'',cada:30,ini:history.state?.n||0});
function deMeta(id){
  const g=ver(M,id);if(!g)return null;
  return{id,cat:g.cat,t:g.t,desc:g.desc||'',passos:passos(g),como:g.como||'',porque:g.porque||'',prazo:g.prazo,cada:g.cada??30,ini:(history.state?.n||1)-1,
    itens:g.metricas.map(m=>({id:m.id,orig:m,nome:m.nome,modo:m.modo,un:m.un||'',passo:m.passo||1,hoje:m.modo==='texto'?m.atual||'':fmt(m.modo==='medir'?m.ini:m.atual),alvo:m.modo==='texto'?m.alvo||'':fmt(m.alvo)}))};
}
const igual=x=>x.orig&&x.orig.modo===x.modo;
const areaR=()=>AREAS[areaDe(ver(C,rasc.cat))];
/* Transforma o item do guia na metrica que vai para o banco */
function metrica(x){
  const o=igual(x)?x.orig:null,hoje=iso(hj()),base={id:x.id,nome:x.nome,modo:x.modo};
  if(x.modo==='texto'){const at=x.hoje.trim(),alvo=x.alvo.trim(),l=o?regs(o):[];if(at&&(!l.length||o.atual!==at))l.push({d:hoje,v:at});return{...base,alvo,ini:o?o.ini:at,atual:at,registros:l,ok:!!o?.ok&&o.alvo===alvo}}
  const v=num(x.hoje),m={...base,un:x.un.trim(),alvo:num(x.alvo)};
  if(x.modo==='medir')return{...m,ini:v,atual:o?o.atual:v,registros:o?o.registros:[{d:hoje,v}]};
  const c={...m,ini:0,passo:x.passo||1,atual:o?o.atual:v,registros:o?.registros||[]};return o&&o.atual===v&&c.registros.length?c:registra(c,hoje,v);
}
const sugestoes=()=>{
  const ar=areaR(),tem=rasc.itens.map(x=>x.nome),cat0=[...ar.t,...ar.m.map(x=>x[0])],meus=new Map();
  for(const g of todos(M))if(g.cat===rasc.cat)for(const m of g.metricas)if(!cat0.includes(m.nome)&&m.nome!=='Situação'&&!Object.values(NOMEUN).includes(m.nome))meus.set(m.nome,[m.nome,m.un||'',m.modo,m.passo]);
  const fora=x=>!tem.includes(x[0]);return{t:ar.t.map(n=>[n,'','texto']).filter(fora),meus:[...meus.values()].filter(fora),n:ar.m.filter(fora),num:ar.num||verNum,tem:ar.m.length>0};
};
const campoItem=(x,k)=>{
  const ar=areaR(),ex=x.modo==='texto'&&x.nome===ar.t[0]&&(k==='hoje'?ar.de:ar.para),id='i_'+x.id;
  const dica=x.modo==='texto'?'':k==='alvo'?'':x.modo==='somar'?'Quanto você já fez':igual(x)?'Valor em que você começou':'Valor de hoje';
  return html`<div class="pergunta"><label style="margin:0"><span class="forte" style="font-size:16px">${x.nome}${x.un&&x.modo!=='texto'&&' ('+x.un+')'}</span>${dica&&html` <span>· ${min(dica)}</span>`}${x.modo==='texto'?html`<textarea id="${id}" data-i="${x.id}" data-r="${k}" rows="2" maxlength="300" placeholder="${ex||(k==='hoje'?'Escreva com suas palavras':'Como você quer que fique')}">${x[k]}</textarea>`:html`<input id="${id}" data-i="${x.id}" data-r="${k}" inputmode="decimal" autocomplete="off" placeholder="${k==='hoje'?'Hoje':'Objetivo'}" value="${x[k]}">`}</label></div>`;
};
const linhaR=(t,v,p)=>html`<button type="button" class="fila" data-a="editaPasso" data-p="${p}"><span><small>${t}</small>${v}</span>${ic('vai')}</button>`;
const ETAPAS=[null,
  {n:'Categoria',q:'Em qual área da vida?',d:'Assim eu sugiro o que faz sentido acompanhar.',corpo:()=>html`<div class="caixa">${todos(C).map(c=>html`<button type="button" class="fila" data-a="escolheCat" data-id="${c.id}" aria-pressed="${rasc.cat===c.id?'true':'false'}"><span>${c.nome}</span>${ic(rasc.cat===c.id?'ok':'vai')}</button>`)}<button type="button" class="fila" data-a="categoria" data-usa="1"><span class="mute">Nova categoria</span>${ic('mais')}</button></div>`,valida:()=>!ver(C,rasc.cat)&&['Escolha uma categoria.']},
  {n:'Meta e descrição',q:'Qual é a sua meta?',d:'Um título curto. Se quiser, explique melhor na descrição.',corpo:()=>html`<label>Meta<textarea id="r_t" data-r="t" rows="1" maxlength="200" placeholder="${areaR().ex}">${rasc.t}</textarea></label><label>Descrição (opcional)<textarea id="r_desc" data-r="desc" rows="3" maxlength="600">${rasc.desc}</textarea></label>`,valida:()=>!rasc.t.trim()&&['Escreva a meta para continuar.','r_t']},
  {n:'O que acompanhar',q:'O que você quer acompanhar?',d:'Escolha uma ou mais. Pode ser um texto seu ou um número.',corpo(){
    const s=sugestoes(),f=(x,c)=>html`<button type="button" class="ficha" data-a="poeItem" data-x="${JSON.stringify(x)}">+ ${x[0]}</button>`,ls=rasc.itens.filter(x=>!x.auto||x.hoje||x.alvo);
    return html`${ls.length>0&&html`<div class="caixa">${ls.map(x=>html`<div class="passo"><button type="button" class="fila" style="padding-left:0" data-a="item" data-id="${x.id}"><span>${x.nome}<small>${MODOS[x.modo][0]}${x.un&&x.modo!=='texto'&&' em '+x.un}</small></span></button><button type="button" class="tira" data-a="tiraItem" data-id="${x.id}" aria-label="Tirar ${x.nome}">${ic('x')}</button></div>`)}</div>`}<div class="fichas">${s.meus.map(f)}${s.t.map(f)}${s.num?s.n.map(f):s.tem&&html`<button type="button" class="ficha mute" data-a="verNum">Ver números</button>`}<button type="button" class="ficha mute" data-a="item">Criar do meu jeito</button></div>`},valida:()=>false},
  {n:'Situação atual',q:'Como está hoje?',d:'Este é o seu ponto de partida.',corpo:()=>rasc.itens.map(x=>campoItem(x,'hoje')),valida(){for(const x of rasc.itens)if(x.modo!=='texto'){const v=num(x.hoje);if(!Number.isFinite(v)||x.modo==='somar'&&v<0)return[x.nome+': coloque um número'+(x.modo==='somar'?', pode ser 0.':'.'),'i_'+x.id]}return false}},
  {n:'Objetivo',q:'Onde você quer chegar?',d:'O que precisa ser verdade para você dizer que conseguiu?',corpo:()=>rasc.itens.map(x=>campoItem(x,'alvo')),valida(){for(const x of rasc.itens)if(x.modo!=='texto'){const v=num(x.alvo),i='i_'+x.id;if(!Number.isFinite(v)||x.modo==='somar'&&v<=0)return[x.nome+': coloque o objetivo em número.',i];if(x.modo==='medir'&&v===num(x.hoje))return[x.nome+': o objetivo precisa ser diferente do ponto de partida.',i]}return false}},
  {n:'Próximos passos',q:'Quais são os próximos passos?',d:'O que dá para fazer primeiro. Opcional.',vazia:()=>!rasc.passos.length,corpo:()=>html`<div class="caixa">${rasc.passos.map(p=>html`<div class="passo"><label style="cursor:default"><span>${p.t}</span></label><button type="button" class="tira" data-a="tiraPassoR" data-id="${p.id}" aria-label="Tirar passo">${ic('x')}</button></div>`)}<form class="novo" data-f="passoR"><input id="r_passo" data-livre="1" autocomplete="off" maxlength="200" placeholder="Escreva um passo" aria-label="Novo passo"><button class="tira" aria-label="Adicionar">${ic('mais')}</button></form></div>`,valida:()=>false},
  {n:'Plano',q:'Qual é o seu plano?',d:'Ajuda a lembrar nos dias difíceis. Opcional.',vazia:()=>!rasc.como.trim()&&!rasc.porque.trim(),corpo:()=>html`<label>Como vou fazer<textarea id="r_como" data-r="como" rows="3" maxlength="600">${rasc.como}</textarea></label><label>Por que isso importa<textarea id="r_porque" data-r="porque" rows="3" maxlength="600">${rasc.porque}</textarea></label>`,valida:()=>false},
  {n:'Prazo e lembrete',q:'Até quando?',d:'E de quanto em quanto tempo quer atualizar.',corpo:()=>html`<div class="pergunta"><h3>Prazo</h3><div class="fichas">${[['03-31','Março'],['06-30','Junho'],['09-30','Setembro'],['12-31','Dezembro']].map(([d,n])=>[ANO+'-'+d,n]).filter(x=>x[0]>=iso(hj())).map(([d,n])=>html`<button type="button" class="ficha" data-a="poe" data-c="prazo" data-v="${d}" aria-pressed="${rasc.prazo===d?'true':'false'}">${n}</button>`)}</div><label style="margin-top:12px">Ou escolha a data<input type="date" id="r_prazo" data-r="prazo" value="${rasc.prazo}"></label></div><div class="pergunta"><h3>Lembrar de atualizar</h3><div class="fichas">${LEMBRETES.map(([v,n])=>html`<button type="button" class="ficha" data-a="poe" data-c="cada" data-v="${v}" aria-pressed="${+rasc.cada===v?'true':'false'}">${n}</button>`)}</div></div>`,valida:()=>!rasc.prazo&&['Escolha um prazo.','r_prazo']}
];
const REV=ETAPAS.length;
function antesEtapa(n){if(n===4||n===5){if(!rasc.itens.length)rasc.itens.push({id:novoId(),nome:'Situação',modo:'texto',un:'',passo:1,hoje:'',alvo:'',auto:1})}else if(n===3)rasc.itens=rasc.itens.filter(x=>!x.auto||x.hoje.trim()||x.alvo.trim())}
const moldura=(n,cima,corpo,pe)=>html`<div class="guia">${cima}<div class="meio"><h2>${n.q}</h2><p class="dica">${n.d}</p>${erroGuia&&html`<p class="erro" role="alert">${erroGuia}</p>`}${corpo}</div><footer class="pe">${pe}</footer></div>`;
const fecha=html`<button type="button" class="redondo" data-a="fechaGuia" aria-label="Fechar">${ic('x')}</button>`;
function guia(n){
  if(n===REV)return revisa();antesEtapa(n);const e=ETAPAS[n];
  return moldura(e,html`<header class="barra">${n>1?html`<button type="button" class="redondo" data-a="volta" data-para="#metas" aria-label="Voltar">${ic('volta')}</button>`:html`<span></span>`}<h1 class="mute" style="font-weight:500;font-size:15px">${n} de ${REV}</h1>${fecha}</header>${trilho('guia',n/REV*100)}`,e.corpo(),html`<button type="button" class="cheio" id="segue" data-a="segue" data-p="${n}">${e.vazia?.()?'Pular':'Continuar'}</button>`);
}
function guiaEdita(n){antesEtapa(n);const e=ETAPAS[n];return moldura(e,barra(e.n,'#metas'),e.corpo(),html`<button type="button" class="cheio" data-a="pronto" data-p="${n}">Pronto</button>`)}
const resumoItem=(x,k)=>{const v=x[k].trim(),n=x.modo==='texto'?NaN:num(v);return html`<span style="display:block">${rasc.itens.length>1||x.modo!=='texto'?x.nome+': ':''}${!v?'não preenchido':Number.isFinite(n)?val({un:x.un},n):v}</span>`};
function revisa(){
  antesEtapa(3);const r=rasc,ls=r.itens,lem=LEMBRETES.find(x=>x[0]===+r.cada)?.[1],ed=!!r.id;
  return moldura(ed?{q:'Editar meta',d:'Toque no que quer mudar.'}:{q:'Tudo certo?',d:'Confira antes de criar. Toque para mudar qualquer parte.'},html`<header class="barra">${ed?html`<span></span>`:html`<button type="button" class="redondo" data-a="volta" data-para="#metas" aria-label="Voltar">${ic('volta')}</button>`}<h1 class="mute" style="font-weight:500;font-size:15px">${!ed&&REV+' de '+REV}</h1>${fecha}</header>${!ed&&trilho('guia',100)}`,
  html`<div class="caixa">${linhaR('Categoria',ver(C,r.cat)?.nome||'Escolher',1)}${linhaR('Meta',html`${r.t||'Escrever'}${r.desc&&html`<small>${r.desc}</small>`}`,2)}${linhaR('O que acompanhar',ls.map(x=>x.nome).join(', ')||'Nada ainda',3)}${ls.length>0&&html`${linhaR('Situação atual',ls.map(x=>resumoItem(x,'hoje')),4)}${linhaR('Objetivo',ls.map(x=>resumoItem(x,'alvo')),5)}`}${linhaR('Próximos passos',r.passos.length?r.passos.map(p=>html`<span style="display:block">${p.t}</span>`):'Nenhum',6)}${linhaR('Plano',[r.como,r.porque].filter(x=>x.trim()).map(x=>html`<span style="display:block">${x}</span>`).concat(!r.como.trim()&&!r.porque.trim()?['Não escrito']:[]),7)}${linhaR('Prazo e lembrete',html`${r.prazo?quando(r.prazo):'Escolher'}, ${min(lem||'Sem lembrete')}`,8)}</div>`,
  html`<button type="button" class="cheio" data-a="conclui">${ed?'Salvar':'Criar meta'}</button>`);
}
function erra(e){erroGuia=e[0];ultimo='';pinta(true);const c=e[1]&&$(e[1]);if(c)c.focus();document.querySelector('.guia .erro')?.scrollIntoView({block:'center'})}
function confere(n){const e=ETAPAS[n].valida();if(e){erra(e);return false}erroGuia=null;return true}
function largaRascunho(){const r=rasc,mexido=r.mexeu;rasc=null;erroGuia=null;verNum=false;guardaRasc();if(mexido)avisa(r.id?'Mudanças descartadas':'Rascunho fechado',()=>{rasc=r;rasc.ini=history.state?.n||0;guardaRasc();ir(r.id?'#editar-'+r.id:'#criar-'+(r.em||1))},'Continuar')}
const mexe=()=>{if(rasc){rasc.mexeu=1;guardaRasc()}};

/* ---------- Folha: uma so janela para atualizar, corrigir e opcoes ---------- */
let envia=null;
function folha(t,corpo,{botao,f}={}){
  const d=$('folha');envia=f||null;
  d.innerHTML=html`<form data-f="folha" novalidate><div class="cab">${botao?html`<button type="button" data-a="fecha">Cancelar</button>`:html`<span></span>`}<h2 id="ftit">${t}</h2>${botao?html`<button>${botao}</button>`:html`<button type="button" data-a="fecha">Fechar</button>`}</div><div class="corpo"><p class="erro" role="alert" hidden></p>${corpo}</div></form>`.cru;
  if(!d.open)d.showModal();d.scrollTop=0;document.body.classList.add('lock');
}
const fechaFolha=()=>$('folha').close();
$('folha').addEventListener('close',()=>{document.body.classList.remove('lock');document.body.append($('aviso'))});
$('folha').addEventListener('click',e=>{if(e.target===$('folha'))fechaFolha()});
const erraF=(m,id)=>{const e=document.querySelector('#folha .erro');e.textContent=m;e.hidden=false;if(id&&$(id))$(id).focus();e.scrollIntoView({block:'center'})};
const quandoF=d=>html`<label>Data<input type="date" id="u_d" value="${d}" max="${iso(hj())}"></label>`;
const contador=(id,v,ps)=>html`<div class="conta"><button type="button" data-a="passo" data-alvo="${id}" data-v="${-ps}" aria-label="Tirar ${fmt(ps)}">${ic('menos')}</button><input id="${id}" inputmode="decimal" autocomplete="off" value="${fmt(v)}"><button type="button" data-a="passo" data-alvo="${id}" data-v="${ps}" aria-label="Somar ${fmt(ps)}">${ic('mais')}</button></div>`;

function atualiza(id){
  const g=ver(M,id);if(!g)return;const px=passos(g).filter(p=>!p.f);
  folha('Atualizar',html`<p class="mute" style="margin:-4px 0 18px;text-align:center">${g.t}</p>
  ${g.metricas.map(m=>m.modo==='texto'?html`<label style="margin-bottom:${m.alvo?'2px':'16px'}">${m.nome}: como está agora?<textarea id="u_${m.id}" rows="2" maxlength="300">${m.atual}</textarea></label>${m.alvo&&html`<label class="marca" style="margin-bottom:10px"><input type="checkbox" id="c_${m.id}" ${m.ok?'checked':''}><span>Cheguei lá: ${m.alvo}</span></label>`}`:html`<label>${m.nome}${m.un&&' ('+m.un+')'}${m.modo==='somar'?contador('u_'+m.id,m.atual,m.passo||1):html`<input id="u_${m.id}" inputmode="decimal" autocomplete="off" placeholder="Último: ${fmt(m.atual)}">`}</label>`)}
  ${px.length>0&&html`<p class="peq mute" style="margin-bottom:6px">O que você já fez?</p><div class="caixa">${px.map(p=>html`<div class="passo"><label><input type="checkbox" id="p_${p.id}"><span>${p.t}</span></label></div>`)}</div>`}
  <label>Observação (opcional)<textarea id="u_n" rows="2" maxlength="300" placeholder="O que mudou, o que ajudou, o que travou"></textarea></label>${quandoF(iso(hj()))}`,{botao:'Salvar',f(){
    const d=$('u_d').value;if(!d||d>iso(hj()))return erraF('Escolha uma data até hoje.','u_d');
    let n=$('u_n').value.trim(),mudou=false;const ms=[];
    for(const m of g.metricas){
      const c=$('u_'+m.id),t=c.value.trim(),nota=()=>{const x=n;n='';return x};
      if(m.modo==='texto'){
        const ok=!!$('c_'+m.id)?.checked,novo=t!==m.atual,chegou=ok&&!m.ok;
        if(!novo&&ok===!!m.ok){ms.push(m);continue}mudou=true;
        const v=chegou&&!novo?m.alvo:t;ms.push({...(v&&v!==m.atual?registra(m,d,v,nota()):{...m,atual:t}),ok});continue;
      }
      if(!t){ms.push(m);continue}const v=num(t);if(!Number.isFinite(v)||m.modo==='somar'&&v<0)return erraF(m.nome+': digite um número.','u_'+m.id);
      if(m.modo==='somar'&&v===m.atual){ms.push(m);continue}mudou=true;ms.push(registra(m,d,v,nota()));
    }
    const ps=passos(g).map(p=>$('p_'+p.id)?.checked?(mudou=true,{...p,f:true,q:d}):p),notas=[...(g.notas||[])];if(n){notas.push({d,v:n});mudou=true}
    aplica(id,{metricas:ms,passos:ps,notas,visto:!g.visto||d>g.visto?d:g.visto},mudou?'Atualizado':'Conferido, nada mudou');
  }});
}
/* Grava com desfazer e avisa se a meta foi concluida */
function aplica(id,p,t){
  const g=ver(M,id),antes=Object.fromEntries(Object.keys(p).map(k=>[k,g[k]??(k==='notas'||k==='passos'?[]:k==='visto'?'':null)])),ja=feita(g);
  fechaFolha();salva(M,id,{...p,sit:''},1);avisa(!ja&&feita(ver(M,id))?'Meta concluída':t,()=>salva(M,id,antes,1));
}
function corrige(id,mid,i){
  const g=ver(M,id);if(!g)return;
  if(!mid){const ns=g.notas||[],p=ns[i];if(!p)return;return folha('Observação',html`<label>Texto<textarea id="u_v" rows="3" maxlength="300">${p.v}</textarea></label>${quandoF(p.d)}<button type="button" class="vago largo" data-a="apagaEvento" data-id="${id}" data-i="${i}">Apagar</button>`,{botao:'Salvar',f(){const v=$('u_v').value.trim(),d=$('u_d').value;if(!v)return erraF('Escreva a observação.','u_v');if(!d||d>iso(hj()))return erraF('Escolha uma data até hoje.','u_d');aplica(id,{notas:ns.map((x,k)=>k===i?{d,v}:x)},'Corrigido')}})}
  const m=g.metricas.find(m=>m.id===mid),l=m&&regs(m),p=l?.[i];if(!p)return;const te=m.modo==='texto';
  folha('Corrigir registro',html`<label>${m.nome}${m.un&&' ('+m.un+')'}${te?html`<textarea id="u_v" rows="2" maxlength="300">${p.v}</textarea>`:html`<input id="u_v" inputmode="decimal" autocomplete="off" value="${fmt(p.v)}">`}</label><label>Observação (opcional)<textarea id="u_n" rows="2" maxlength="300">${p.n}</textarea></label>${quandoF(p.d)}${l.length>1&&html`<button type="button" class="vago largo" data-a="apagaEvento" data-id="${id}" data-m="${mid}" data-i="${i}">Apagar registro</button>`}`,{botao:'Salvar',f(){
    const t=$('u_v').value.trim(),v=te?t:num(t),d=$('u_d').value,n=$('u_n').value.trim();if(te?!t:!Number.isFinite(v))return erraF(te?'Escreva como estava.':'Digite um número.','u_v');if(!d||d>iso(hj()))return erraF('Escolha uma data até hoje.','u_d');
    aplica(id,{metricas:g.metricas.map(x=>x.id===mid?comRegs(x,l.map((y,k)=>k===i?{d,v,...(n?{n}:{})}:y)):x)},'Corrigido');
  }});
}
/* Item do guia: nome, tipo, unidade */
function folhaItem(id){
  const v=id?rasc.itens.find(x=>x.id===id):{nome:'',modo:'texto',un:'',passo:1},x={...v,ps:fmt(v.passo||1)};
  const corpo=()=>html`<label>Nome<input id="x_nome" maxlength="40" autocomplete="off" value="${x.nome}" placeholder="Ex.: Nível de inglês"></label><label style="margin-bottom:6px">Como acompanhar</label><div class="seg">${Object.entries(MODOS).map(([k,[n]])=>html`<button type="button" data-a="modoItem" data-v="${k}" aria-pressed="${x.modo===k?'true':'false'}">${n}</button>`)}</div><p class="peq mute" style="margin-bottom:18px">${MODOS[x.modo][1]}</p>${x.modo!=='texto'&&html`<div class="dois"><label>Unidade (opcional)<input id="x_un" maxlength="12" autocomplete="off" value="${x.un}" placeholder="kg, %, R$, h"></label>${x.modo==='somar'&&html`<label>Cada toque soma<input id="x_ps" inputmode="decimal" autocomplete="off" value="${x.ps}"></label>`}</div>`}`;
  const colhe=()=>{x.nome=$('x_nome').value;if($('x_un'))x.un=$('x_un').value;if($('x_ps'))x.ps=$('x_ps').value};
  const mostra=()=>folha(id?'Editar item':'Novo item',corpo(),{botao:id?'Salvar':'Adicionar',f(){
    colhe();const nome=x.nome.trim(),ps=num(x.ps);if(!nome)return erraF('Dê um nome.','x_nome');if(x.modo==='somar'&&!(ps>0))return erraF('Cada toque precisa somar mais que zero.','x_ps');
    const n={...v,id:v.id||novoId(),nome,modo:x.modo,un:x.un.trim(),passo:x.modo==='somar'?ps:1,hoje:v.hoje||'',alvo:v.alvo||'',auto:0};
    if(v.id&&v.modo!==x.modo){if(x.modo==='texto'||v.modo==='texto'){if(!(v.modo!=='texto'&&x.modo==='texto'))n.hoje=n.alvo=''}else if(v.orig&&v.orig.modo!=='texto')n.hoje=fmt(x.modo==='medir'&&v.orig.modo==='medir'?v.orig.ini:v.orig.atual)}
    if(x.modo==='somar'&&!n.hoje)n.hoje='0';
    rasc.itens=id?rasc.itens.map(y=>y.id===id?n:y):[...rasc.itens,n];mexe();fechaFolha();pinta(true);
  }});
  A.modoItem=e=>{colhe();x.modo=e.dataset.v;mostra()};mostra();
}
function folhaCategoria(id,usa){
  const c=id?ver(C,id):{nome:''},n=todos(M).filter(g=>g.cat===id).length,l=todos(C),i=l.findIndex(x=>x.id===id);
  folha(id?'Editar categoria':'Nova categoria',html`<label>Nome<input id="c_nome" maxlength="30" autocomplete="off" value="${c.nome}"></label><label>Sugestões do guia<select id="c_area"><option value="">Pelo nome</option>${Object.entries(AREAS).map(([k,v])=>html`<option value="${k}" ${c.area===k?'selected':''}>${v.nome}</option>`)}</select></label>${id&&html`<div class="dois" style="margin-bottom:10px"><button type="button" class="vago" data-a="moveCat" data-id="${id}" data-v="-1" ${i<1?'disabled':''}>Subir</button><button type="button" class="vago" data-a="moveCat" data-id="${id}" data-v="1" ${i>l.length-2?'disabled':''}>Descer</button></div>${n?html`<p class="peq mute" style="text-align:center">Para apagar, mude antes a categoria ${n===1?'da meta':'das '+n+' metas'} que está aqui.</p>`:html`<button type="button" class="vago largo" data-a="apagaCat" data-id="${id}">Apagar categoria</button>`}`}`,{botao:'Salvar',f(){
    const nome=$('c_nome').value.trim(),area=$('c_area').value;if(!nome)return erraF('Dê um nome.','c_nome');const k=id||novoId();
    if(usa){rasc.cat=k;mexe()}fechaFolha();salva(C,k,id?{nome,area}:{nome,area,ordem:Date.now()},1);
  }});
}
let ta;function avisa(t,volta,rotulo='Desfazer'){const a=$('aviso'),b=a.querySelector('button');($('folha').open?$('folha'):document.body).append(a);a.querySelector('span').textContent=t;b.textContent=rotulo;b.hidden=!volta;b.onclick=()=>{a.hidden=true;volta()};a.hidden=false;clearTimeout(ta);ta=setTimeout(()=>a.hidden=true,volta?5000:2200)}

/* ---------- Entrada ---------- */
let convite=(location.hash.match(/^#convite-([a-z0-9]{10,64})$/)||[])[1]||null,criando=!!convite,recado='';
const ERROS={login_invalido:'Usuário ou senha incorretos.',bloqueado:'Muitas tentativas. Espere 10 minutos.',usuario_invalido:'O usuário precisa ter de 3 a 30 letras, números, ponto, traço ou _, sem acento e sem espaço.',senha_invalida:'A senha precisa ter pelo menos 8 caracteres.',convite_invalido:'Este convite já foi usado ou venceu. Você pode criar a conta sem ele.',cadastro_cheio:'Muitos cadastros agora. Tente de novo mais tarde.',usuario_existe:'Esse usuário já existe. Escolha outro.',senha_errada:'A senha atual não confere.'};
const erraT=(f,m,id)=>{const e=f.querySelector('.erro');e.textContent=m;e.hidden=false;if(id)$(id).focus()};
const SEMREDE='Não consegui conectar. Tente de novo.';

/* ---------- Envio de formularios ---------- */
const F={
  folha:()=>envia?.(),
  novoPasso(f){const t=$('novoPasso').value.trim(),id=f.dataset.id;if(!t)return;$('novoPasso').value='';salva(M,id,{passos:[...passos(ver(M,id)),{id:novoId(),t,f:false}]},1);$('novoPasso')?.focus()},
  passoR(){const t=$('r_passo').value.trim();if(!t)return;$('r_passo').value='';rasc.passos=[...rasc.passos,{id:novoId(),t,f:false}];mexe();pinta(true);$('r_passo')?.focus()},
  async login(f){
    const u=$('l_u').value.trim().toLowerCase(),s=$('l_s').value,b=f.querySelector('.cheio');f.querySelector('.erro').hidden=true;
    if(!u||!s)return erraT(f,'Preencha usuário e senha.',u?'l_s':'l_u');
    if(criando){if(s.length<8)return erraT(f,ERROS.senha_invalida,'l_s');if(s!==$('l_s2').value)return erraT(f,'As senhas não são iguais.','l_s2')}
    b.disabled=true;
    try{const j=await entra(u,s,criando,convite);if(j.erro){if(j.erro==='convite_invalido')convite=null;return erraT(f,ERROS[j.erro]||SEMREDE)}convite=null;criando=false;recado='';document.activeElement?.blur();history.replaceState({n:0},'','#metas');pinta(true);ler()}
    catch(e){erraT(f,SEMREDE)}finally{b.disabled=false}
  },
  async senha(f){
    const n=$('s_n').value;f.querySelector('.erro').hidden=true;if(n.length<8)return erraT(f,ERROS.senha_invalida,'s_n');
    try{const j=await trocaSenha($('s_a').value,n);if(j.erro)return erraT(f,ERROS[j.erro]||SEMREDE);f.reset();document.activeElement?.blur();avisa('Senha trocada')}catch(e){if(logado())erraT(f,SEMREDE)}
  }
};

/* ---------- Acoes dos botoes ---------- */
const A={
  aba:e=>{const h=e.getAttribute('href');if(location.hash!==h&&!(h==='#metas'&&!location.hash))ir(h);else scrollTo({top:0,behavior:'smooth'})},
  vai:e=>ir(e.dataset.para),volta:e=>volta(e.dataset.para),fecha:fechaFolha,
  filtra:e=>{const el=document.querySelector('.filtro'),x=el.scrollLeft;filtro=e.dataset.id||null;pinta(true);const n=document.querySelector('.filtro');if(n)n.scrollLeft=x},
  verTudo:e=>{tudo=e.dataset.id;pinta(true)},
  abre:e=>{if(rota().n!=='meta')ir('#meta-'+e.dataset.id)},
  atualiza:e=>atualiza(e.dataset.id),
  evento:e=>corrige(e.dataset.id,e.dataset.m,+e.dataset.i),
  soma(e){const id=e.dataset.id,g=ver(M,id),m=g.metricas.find(m=>m.id===e.dataset.m),antes=g.metricas,ja=feita(g),v=Math.round((m.atual+(m.passo||1))*100)/100;salva(M,id,{metricas:antes.map(x=>x===m?registra(m,iso(hj()),v):x),sit:''});avisa(!ja&&feita(ver(M,id))?'Meta concluída':m.nome+': '+fmt(v)+' de '+fmt(m.alvo),()=>salva(M,id,{metricas:antes}))},
  passo(e){const c=$(e.dataset.alvo),v=num(c.value)||0;c.value=fmt(Math.max(0,Math.round((v+ +e.dataset.v)*100)/100))},
  pausa:e=>{const id=e.dataset.id,g=ver(M,id);if($('folha').open)fechaFolha();salva(M,id,{pausada:!g.pausada},1);avisa(g.pausada?'Meta retomada':'Meta pausada',()=>salva(M,id,{pausada:!!g.pausada},1))},
  tiraPasso(e){const id=e.dataset.id,l=passos(ver(M,id));salva(M,id,{passos:l.filter(p=>p.id!==e.dataset.p)},1);avisa('Passo apagado',()=>salva(M,id,{passos:l},1))},
  opcoes(e){const id=e.dataset.id,g=ver(M,id),x=(a,t)=>html`<button type="button" class="fila" data-a="${a}" data-id="${id}"><span>${t}</span></button>`;folha('Opções',html`<div class="caixa">${x('editar','Editar meta')}${!feita(g)&&x('pausa',g.pausada?'Retomar meta':'Pausar meta')}${(g.fim||!feita(g))&&x('fim',g.fim?'Reabrir meta':'Concluir meta')}</div><div class="caixa">${x('apagar','Apagar meta')}</div>`)},
  fim(e){const id=e.dataset.id,g=ver(M,id);fechaFolha();salva(M,id,{fim:!g.fim,pausada:false},1);avisa(g.fim?'Meta reaberta':'Meta concluída',()=>salva(M,id,{fim:!!g.fim,pausada:!!g.pausada},1))},
  apagar(e){const id=e.dataset.id,g=ver(M,id);fechaFolha();salva(M,id,{_x:1},1);ir('#metas',true);avisa('Meta apagada',()=>salva(M,id,g,1))},
  apagaEvento(e){const{id,m:mid}=e.dataset,i=+e.dataset.i,g=ver(M,id);aplica(id,mid?{metricas:g.metricas.map(m=>{if(m.id!==mid)return m;const l=regs(m);l.splice(i,1);return comRegs(m,l)})}:{notas:g.notas.filter((_,k)=>k!==i)},'Apagado')},
  /* guia */
  nova(){rasc=novoRasc();erroGuia=null;verNum=false;if(!ver(C,rasc.cat))rasc.cat='';guardaRasc();ir('#criar-1')},
  editar(e){fechaFolha();rasc=null;erroGuia=null;verNum=false;const id=e.dataset.id;rasc=deMeta(id);rasc.ini=history.state?.n||0;guardaRasc();ir('#editar-'+id)},
  editaPasso(e){const p=e.dataset.p;if(e.dataset.id){const id=e.dataset.id;rasc=deMeta(id);rasc.ini=history.state?.n||0;rasc.direto=1;erroGuia=null;verNum=false;guardaRasc();return ir('#editar-'+id+'-'+p)}rasc.direto=0;if(!rasc.id)rasc.rever=1;ir(rasc.id?'#editar-'+rasc.id+'-'+p:'#criar-'+p)},
  escolheCat(e){rasc.cat=e.dataset.id;verNum=false;mexe();const ns=[...areaR().t,...areaR().m.map(x=>x[0])];if(!rasc.id)rasc.itens=rasc.itens.filter(x=>ns.includes(x.nome)||x.hoje.trim()&&x.hoje!=='0'||x.alvo.trim());rasc.id||rasc.rever?A.pronto({dataset:{p:1}}):A.segue({dataset:{p:1}})},
  segue(e){const n=+e.dataset.p;if($('r_passo')?.value.trim())F.passoR();if(!confere(n))return;if(rasc.rever)return A.pronto(e);if(n===5)rasc.itens.forEach(x=>x.visto=1);rasc.em=Math.min(n+1,REV);guardaRasc();ir('#criar-'+(n+1))},
  /* Ao editar uma parte: se abriu espaco novo para preencher, vai ate la; senao volta */
  pronto(e){
    const n=+e.dataset.p;if($('r_passo')?.value.trim())F.passoR();if(!confere(n))return;
    if(n===3||n===4)for(const k of[4,5])if(k>n&&(ETAPAS[k].valida()||rasc.itens.some(x=>!x.orig&&!x.visto))){if(k===5)rasc.itens.forEach(x=>x.visto=1);guardaRasc();return ir((rasc.id?'#editar-'+rasc.id:'#criar')+'-'+k,true)}
    if(rasc.direto)return A.conclui();volta(rasc.id?'#editar-'+rasc.id:'#criar-'+REV);
  },
  conclui(){
    antesEtapa(3);for(let n=1;n<REV;n++){const er=ETAPAS[n].valida();if(er){ir((rasc.id?'#editar-'+rasc.id:'#criar')+'-'+n);if(!rasc.id)rasc.rever=1;return erra(er)}}
    const r=rasc,id=r.id||novoId(),velha=r.id&&ver(M,id),g={cat:r.cat,t:r.t.trim(),desc:r.desc.trim(),como:r.como.trim(),porque:r.porque.trim(),prazo:r.prazo,cada:+r.cada,passos:r.passos,sit:'',metricas:r.itens.filter(x=>x.modo!=='texto'||x.hoje.trim()||x.alvo.trim()).map(metrica)};
    rasc=null;erroGuia=null;guardaRasc();
    if(velha){salva(M,id,g,1);saiGuia(r.ini,()=>avisa('Meta salva'))}else{salva(M,id,{...g,fim:false,pausada:false,notas:[],criado:iso(hj()),ordem:Date.now()},1);filtro=null;saiGuia(r.ini,()=>{ir('#meta-'+id);avisa('Meta criada')})}
  },
  fechaGuia:()=>{const r=rasc;largaRascunho();saiGuia(r?r.ini:0)},
  poeItem(e){const[nome,un,modo='medir',ps=1]=JSON.parse(e.dataset.x);rasc.itens=[...rasc.itens,{id:novoId(),nome,un,modo,passo:ps,hoje:modo==='somar'?'0':'',alvo:''}];mexe();pinta(true)},
  tiraItem(e){const l=rasc.itens;rasc.itens=l.filter(x=>x.id!==e.dataset.id);mexe();pinta(true);avisa('Item tirado',()=>{if(rasc){rasc.itens=l;guardaRasc();pinta(true)}})},
  item:e=>folhaItem(e.dataset.id),verNum(){verNum=true;pinta(true)},
  tiraPassoR(e){rasc.passos=rasc.passos.filter(p=>p.id!==e.dataset.id);mexe();pinta(true)},
  poe(e){rasc[e.dataset.c]=e.dataset.c==='cada'?+e.dataset.v:e.dataset.v;mexe();pinta(true)},
  /* ajustes */
  categoria:e=>folhaCategoria(e.dataset.id,e.dataset.usa),
  moveCat(e){const l=todos(C),i=l.findIndex(c=>c.id===e.dataset.id),j=i+ +e.dataset.v;if(j<0||j>=l.length)return;const[x]=l.splice(i,1);l.splice(j,0,x);l.forEach((c,k)=>{if(c.ordem!==k+1)salva(C,c.id,{ordem:k+1},1)});folhaCategoria(x.id)},
  apagaCat(e){const id=e.dataset.id,c=ver(C,id);fechaFolha();salva(C,id,{_x:1},1);avisa('Categoria apagada',()=>salva(C,id,c,1))},
  async sair(){await sai();filtro=null;recado='';criando=false;history.replaceState({n:0},'','#metas');pinta(true)},
  trocaLogin(){criando=!criando;recado='';pinta(true)},
  olho(e){const v=$('l_s').type==='password';for(const i of['l_s','l_s2'])if($(i))$(i).type=v?'text':'password';e.textContent=v?'Ocultar':'Mostrar';e.setAttribute('aria-pressed',v)}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;if(b.tagName==='A'){if(e.metaKey||e.ctrlKey)return;e.preventDefault()}A[b.dataset.a]?.(b)});
document.addEventListener('submit',e=>{e.preventDefault();F[e.target.dataset.f]?.(e.target)});
document.addEventListener('input',e=>{
  const{r,i}=e.target.dataset;if(!r||!rasc)return;const v=e.target.value;if(i){const x=rasc.itens.find(x=>x.id===i);if(x)x[r]=v}else rasc[r]=v;mexe();
  const n=rota(),et=n.n==='criar'&&ETAPAS[+n.a];if(et?.vazia&&$('segue'))$('segue').textContent=et.vazia()?'Pular':'Continuar';
});
document.addEventListener('change',e=>{
  const{c,id,p}=e.target.dataset;if(c!=='passo')return;const l=passos(ver(M,id)),f=e.target.checked,x=l.find(y=>y.id===p);
  salva(M,id,{passos:l.map(y=>y.id===p?{...y,f,q:f?iso(hj()):''}:y)},1);if(f)avisa(feita(ver(M,id))?'Meta concluída':'Feito: '+x.t,()=>salva(M,id,{passos:l},1));
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&(e.target.id==='r_t'||e.target.tagName==='INPUT'&&e.target.dataset.r)&&$('segue')){e.preventDefault();$('segue').click()}});
/* Sem zoom: pinca e toque duplo nao ampliam a pagina */
for(const n of['gesturestart','gesturechange'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});

ao.mudou=ja=>pinta(ja);ao.falhou=()=>avisa('Não salvou. Confira a conexão e tente de novo.');
ao.saiu=m=>{recado=m;criando=false;rasc=null;if($('folha').open)fechaFolha();pinta(true)};
if(!history.state)history.replaceState({n:0},'',location.hash);
if(logado()&&convite)history.replaceState({n:0},'','#metas');
pinta(true);ler();
