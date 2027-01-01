
const $=i=>document.getElementById(i),fmt=n=>(+n||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const num=s=>{s=String(s).replace(/[^\d.,-]/g,'').replace(/[.,]$/,'');if(!s)return NaN;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return Number(s)};
const dia=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)},hj=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dif=(a,b)=>Math.round((b-a)/864e5),curta=s=>{const d=dia(s);return d.toLocaleDateString('pt-BR',d.getFullYear()===hj().getFullYear()?{day:'2-digit',month:'2-digit'}:{day:'2-digit',month:'2-digit',year:'numeric'})};
const novoId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let db=null,cat=null,editando=null,vendo=null,pronto=0;

/* Dados: base = o que está salvo; fila/indo = mudanças ainda a caminho */
const loja=nome=>({nome,base:{},fila:{},indo:{},tm:{},veio:false});
const M=loja('metas'),C=loja('categorias');
const ver=(L,id)=>{const o={...L.base[id],...L.indo[id],...L.fila[id]};return o._x||!Object.keys(o).length?null:L===M?norm(o):o};
const todos=L=>[...new Set([...Object.keys(L.base),...Object.keys(L.indo),...Object.keys(L.fila)])].map(id=>{const o=ver(L,id);return o&&{...o,id}}).filter(Boolean).sort((a,b)=>(a.ordem||0)-(b.ordem||0));
const falhou=()=>avisa('Não salvou. Confira a conexão e tente de novo.');
async function manda(L,id){
  clearTimeout(L.tm[id]);if(L.indo[id]||!L.fila[id])return;
  const p=L.indo[id]=L.fila[id];delete L.fila[id];const ref=db.doc(L.nome+'/'+id);
  try{
    if(p._x){await ref.delete();delete L.base[id]}
    else if(L.base[id]){await ref.update(p);L.base[id]={...L.base[id],...p}}
    else{await ref.set(p);L.base[id]={...p}}
  }catch(e){console.error(e);falhou()}
  delete L.indo[id];if(L.fila[id])manda(L,id);pinta();
}
function salva(L,id,p,ja){
  L.fila[id]=p._x?{_x:1}:L.fila[id]?._x?{...p}:{...L.fila[id],...p};
  clearTimeout(L.tm[id]);if(ja)manda(L,id);else L.tm[id]=setTimeout(()=>manda(L,id),400);pinta();
}
const despacha=()=>{for(const L of[M,C])for(const id in L.fila)manda(L,id)};
addEventListener('pagehide',despacha);document.addEventListener('visibilitychange',()=>{if(document.hidden)despacha()});

/* Um objetivo tem metricas e/ou passos.
   Metrica modo "medir": valor conferido em checkpoints (registros). Modo "somar": contador que cresce a cada toque. */
function norm(g){
  if(g.metricas)return g;const m={id:'m',nome:g.ind||'Progresso',un:g.un||'',ini:+g.ini||0,alvo:g.alvo,atual:g.atual};
  return{...g,metricas:g.tipo==='nivel'?[{...m,modo:'medir',registros:g.registros||[{d:g.criado||iso(hj()),v:g.atual}]}]:g.tipo==='etapas'||g.alvo==null?[]:[{...m,modo:'somar',passo:g.passo||1}]};
}
/* Catalogo por area: [nome, unidade, modo, passo] */
const AREAS={
  saude:{nome:'Saúde',pista:/saud|trein|corpo|fitness|academi|esport/,ex:'Entrar em forma',m:[['Peso','kg'],['Gordura','%'],['Massa magra','kg'],['Cintura','cm'],['Braço','cm'],['Treinos','','somar'],['Jiu-jítsu','aulas','somar'],['Distância corrida','km','somar'],['Carga máxima','kg'],['Sono por noite','h']]},
  financas:{nome:'Finanças',pista:/financ|dinheir|invest|patrimon|econom|gasto/,ex:'Organizar minha vida financeira',m:[['Reserva','R$'],['Patrimônio','R$'],['Investido','R$'],['Aporte mensal','R$'],['Gasto mensal','R$'],['Dívida','R$'],['Meses com controle fechado','','somar']]},
  carreira:{nome:'Carreira',pista:/carreir|trabalh|profiss|empreg/,ex:'Subir de cargo',m:[['Salário','R$'],['Renda extra mensal','R$'],['Certificações','','somar'],['Horas de curso','h','somar'],['Entrevistas','','somar'],['Projetos entregues','','somar']]},
  estudos:{nome:'Estudos',pista:/estud|curso|concurs|facul|idiom|leitur|livro/,ex:'Passar no concurso',m:[['Taxa de acerto','%'],['Questões resolvidas','','somar',10],['Horas estudadas','h','somar'],['Edital estudado','%'],['Nota no simulado','pontos'],['Simulados','','somar'],['Aulas assistidas','','somar'],['Livros lidos','','somar']]},
  familia:{nome:'Família',pista:/famil|casa|relac|filh|lazer|viage/,ex:'Mais tempo em família',m:[['Passeios','','somar'],['Viagens','','somar'],['Jantares juntos','','somar'],['Dias de folga juntos','','somar']]},
  projetos:{nome:'Projetos',pista:/projet|hobb|jogo|negoc|empres/,ex:'Lançar meu projeto',m:[['Conclusão','%'],['Horas dedicadas','h','somar'],['Versões lançadas','','somar'],['Vendas','','somar'],['Faturamento mensal','R$'],['Usuários','']]},
  geral:{nome:'Geral',pista:/$^/,ex:'Escreva seu objetivo',m:[['Conclusão','%'],['Vezes','','somar'],['Horas','h','somar']]}
};
const areaDe=c=>{if(c?.area&&AREAS[c.area])return c.area;const n=(c?.nome||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return Object.keys(AREAS).find(k=>AREAS[k].pista.test(n))||'geral'};
const regs=m=>[...(m.registros||[])].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
const passos=g=>g.passos||[];
const medidas=g=>g.metricas.filter(m=>m.modo==='medir'),contas=g=>g.metricas.filter(m=>m.modo==='somar');
const pm=m=>{const d=m.alvo-m.ini;return d?Math.max(0,Math.min(1,(m.atual-m.ini)/d)):m.atual===m.alvo?1:0};
const prog=g=>{if(g.fim)return 1;const p=passos(g),t=g.metricas.map(pm);if(p.length)t.push(p.filter(x=>x.f).length/p.length);return t.length?t.reduce((a,b)=>a+b,0)/t.length:0};
const feita=g=>!!g.fim||g.metricas.length>0&&prog(g)>=1;
const val=(m,v)=>{const u=m.un||'';return u==='R$'?'R$ '+(+v).toLocaleString('pt-BR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2}):fmt(v)+(u?(u==='%'?'':' ')+u:'')};
const faixa=m=>(m.un==='R$'||m.un==='%'?val(m,m.atual):fmt(m.atual))+' → '+val(m,m.alvo);
const plural=(n,a,b)=>n+' '+(n===1?a:b);
function checkpoint(g){
  const l=medidas(g);if(!l.length||!+g.cada)return null;
  const ds=l.map(m=>regs(m).at(-1)?.d||g.criado),u=dia(ds.sort().at(-1));u.setDate(u.getDate()+ +g.cada);const n=dif(hj(),u);
  return{n,t:n<=0?'Hora do checkpoint':n===1?'Checkpoint amanhã':'Checkpoint em '+n+' dias'};
}
function ritmo(g){
  const dias=dif(hj(),dia(g.prazo));
  if(feita(g))return'Meta concluída';if(g.pausada)return'Pausada';
  return dias<0?'O prazo venceu em '+curta(g.prazo):dias===0?'O prazo é hoje':'Até '+curta(g.prazo)+', '+(dias===1?'falta 1 dia':'faltam '+dias+' dias');
}
/* Frase curta de cada metrica: quanto falta e, nas de somar, o ritmo necessario */
function falta(g,m){
  if(pm(m)>=1)return'Objetivo atingido';
  const f=Math.round(Math.abs(m.alvo-m.atual)*100)/100,dias=dif(hj(),dia(g.prazo));
  const base=(f===1?'Falta ':'Faltam ')+(m.un==='%'?fmt(f)+(f===1?' ponto':' pontos'):val(m,f));
  if(m.modo==='medir'||dias<14)return base;
  const sem=f/(dias/7),cada=dias/f;
  return base+' · '+(sem>=1?fmt(Math.ceil(sem-1e-9))+' por semana':cada>=61?'1 a cada '+Math.floor(cada/30.4)+' meses':cada>=14?'1 a cada '+Math.floor(cada/7)+' semanas':'1 por semana');
}

/* Tela */
const faz=h=>{const t=document.createElement('template');t.innerHTML=h;return t.content.firstElementChild};
const txt=(e,t)=>{if(e.textContent!==t)e.textContent=t};
function sinc(pai,itens,cria,muda){
  const tem=new Map([...pai.children].map(e=>[e.dataset.id,e]));
  itens.forEach((o,i)=>{let e=tem.get(o.id);if(!e){e=cria();e.dataset.id=o.id}tem.delete(o.id);if(pai.children[i]!==e)pai.insertBefore(e,pai.children[i]||null);muda(e,o)});
  tem.forEach(e=>e.remove());
}
const D={contar:'M12 7v10M7 12h10',nivel:'M6 14l4-4 3 3 5-6',etapas:'M8 12.500l3 3 5.500-6',feita:'M7 12.500l3.500 3.500 7-7.500',volta:'M10 8l6 4-6 4z',ver:'M10 7l5 5-5 5'};
const media=a=>a.length?a.reduce((s,g)=>s+prog(g),0)/a.length:0;
const quando=s=>{const d=dia(s);return d.getDate()+' '+d.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')+(d.getFullYear()===hj().getFullYear()?'':' '+d.getFullYear())};
function resumoLinha(g){
  const fim=feita(g)||g.pausada,varias=g.metricas.length>1,prox=passos(g).find(p=>!p.f),k=!fim&&checkpoint(g),venceu=dif(hj(),dia(g.prazo))<0;
  const l=g.metricas.slice(0,3).map(m=>(varias||m.modo==='medir'&&!m.un?m.nome+' ':'')+(m.modo==='somar'?fmt(m.atual)+' de '+val(m,m.alvo)+(varias||m.un?'':' '+m.nome.toLowerCase()):faixa(m)));
  if(g.metricas.length>3)l.push('mais '+(g.metricas.length-3));
  if(!fim){if(!l.length)l.push(prox?'Próximo: '+prox.t:passos(g).length?'Passos feitos. Qual é o próximo?':'Adicione uma métrica ou um passo');
  }
  return[l.join(' · ')||'Até '+quando(g.prazo),fim?'':venceu?'Prazo vencido':k?k.t:'Até '+quando(g.prazo),!!k&&k.n<=0];
}
/* O que o botao ao lado da meta faz */
function acao(g){
  if(feita(g))return'feita';if(g.pausada)return'volta';if(medidas(g).length)return'nivel';
  if(contas(g).length===1)return'contar';if(contas(g).length)return'ver';return passos(g).some(p=>!p.f)?'etapas':'ver';
}
const ACAO={feita:()=>'Ver ',volta:()=>'Retomar ',nivel:()=>'Registrar checkpoint em ',contar:g=>'Somar '+fmt(contas(g)[0].passo||1)+' em ',etapas:g=>'Marcar como feito: '+passos(g).find(p=>!p.f).t+', em ',ver:()=>'Abrir '};
function item(e,g){
  const ok=feita(g),a=acao(g),p=prog(g)*100,[sub,qd,forte]=resumoLinha(g);
  e.className='item'+(ok?' feita':'')+(ok||g.pausada?' apagada':'')+(forte?' vez':'');
  txt(e.querySelector('b'),g.t);txt(e.querySelector('.abre span'),sub);txt(e.querySelector('.abre small'),qd);
  const v=e.querySelector('.v');v.setAttribute('stroke-dasharray',p+' 100');v.style.opacity=p?1:0;
  e.querySelector('.ic path').setAttribute('d',D[a]);e.querySelector('.anel').setAttribute('aria-label',ACAO[a](g)+g.t);
}
function pinta(){
  if(!pronto)return;
  const metas=todos(M),cats=todos(C),vivas=metas.filter(g=>!g.pausada);
  if(cat&&!cats.some(c=>c.id===cat))cat=null;
  const base=cat?vivas.filter(g=>g.cat===cat):vivas,p=Math.round(media(base)*100),n=base.filter(feita).length;
  txt($('geral'),p+'%');$('barra').style.setProperty('--p',p);
  txt($('resumo'),n+' de '+base.length+' concluídas\n'+Math.max(0,dif(hj(),new Date(2027,11,31)))+' dias restantes');
  const usadas=cats.filter(c=>metas.some(g=>g.cat===c.id));
  $('filtro').hidden=usadas.length<2;$('abreCats').hidden=false;
  sinc($('filtro'),[{id:'',nome:'Todas'},...usadas],()=>faz('<button type="button"></button>'),(e,c)=>{txt(e,c.nome);e.setAttribute('aria-pressed',(cat||'')===c.id)});
  const ativa=g=>!g.pausada&&!feita(g),l=metas.filter(g=>!cat||g.cat===cat),soltas=l.filter(g=>ativa(g)&&!cats.some(c=>c.id===g.cat));
  const grupos=[...cats.map(c=>({id:c.id,nome:cat?'':c.nome,l:l.filter(g=>g.cat===c.id&&ativa(g))})),{id:'_s',nome:'Sem categoria',l:soltas},{id:'_f',nome:'Concluídas',l:l.filter(g=>!g.pausada&&feita(g))},{id:'_p',nome:'Pausadas',l:l.filter(g=>g.pausada)}].filter(x=>x.l.length);
  sinc($('lista'),grupos,()=>faz('<section class="grupo"><h2></h2><div class="itens"></div></section>'),(e,x)=>{
    const h=e.firstChild;txt(h,x.nome);h.hidden=!x.nome;e.style.marginTop=x.nome?'':'16px';
    sinc(e.lastChild,x.l,()=>faz('<div class="item"><button type="button" class="abre"><b></b><span></span><small></small></button><button type="button" class="anel"><svg class="r" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><circle class="v" cx="24" cy="24" r="22" pathLength="100"/></svg><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="position:relative"><path/></svg></button></div>'),item)});
  $('vazio').hidden=!!l.length;
  if($('dVer').open)pintaVer();if($('dCats').open)pintaCats();
}
$('filtro').onclick=e=>{const b=e.target.closest('button');if(b){cat=b.dataset.id||null;pinta()}};
$('vazio').querySelector('button').onclick=()=>abre(null);
const trocaMets=(id,metricas,ja)=>salva(M,id,{metricas},ja);
function soma(id,mid,v){
  const g=ver(M,id),antes=g.metricas,m=antes.find(m=>m.id===mid),ja=feita(g);v=Math.max(0,Math.round(v*100)/100);if(v===m.atual)return;
  trocaMets(id,antes.map(x=>x.id===mid?{...x,atual:v}:x));
  avisa(!ja&&feita(ver(M,id))?'Meta concluída':m.nome+': '+fmt(v)+' de '+fmt(m.alvo),()=>trocaMets(id,antes));
}
$('lista').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const id=b.closest('.item').dataset.id,g=ver(M,id);if(!g)return;
  const a=b.className==='abre'?'ver':acao(g);
  if(a==='volta')salva(M,id,{pausada:false});
  else if(a==='nivel')abreChk(id);
  else if(a==='contar'){const m=contas(g)[0];soma(id,m.id,m.atual+(m.passo||1))}
  else if(a==='etapas')marca(id,passos(g).find(p=>!p.f).id,true);
  else mostraVer(id);
};

/* Avisos com desfazer */
let ta;function avisa(t,volta){const a=$('aviso'),b=a.querySelector('button');(document.querySelector('dialog[open]')||document.body).append(a);a.querySelector('span').textContent=t;b.hidden=!volta;b.onclick=()=>{a.hidden=true;volta()};a.hidden=false;clearTimeout(ta);ta=setTimeout(()=>a.hidden=true,4000)}

/* Janelas */
const mostra=d=>{if(!d.open)d.showModal();d.scrollTop=0;document.body.classList.add('lock')};
document.querySelectorAll('dialog').forEach(d=>{
  d.addEventListener('close',()=>{if(!document.querySelector('dialog[open]')){document.body.classList.remove('lock');document.body.append($('aviso'))}if(d.id==='dMeta')editando=null;if(d.id==='dVer')vendo=null;if(d.id==='dChk')chk=null});
  d.addEventListener('click',e=>{if(e.target.closest('[data-fecha]')||(e.target===d&&d.id!=='dMeta'))d.close()})});

/* Ver uma meta */
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let aberta=null;
function grafico(g,m){
  const l=regs(m),W=320,H=140,a=14,b=W-14,c=28,e=H-28,t0=dia(l[0].d),t1=new Date(Math.max(dia(g.prazo),dia(l.at(-1).d),+t0+864e5));
  const vs=[...l.map(x=>x.v),m.ini,m.alvo],mi=Math.min(...vs),ma=Math.max(...vs),x=d=>a+(b-a)*(dia(d)-t0)/(t1-t0),y=v=>ma===mi?(c+e)/2:e-(e-c)*(v-mi)/(ma-mi);
  const sobe=m.alvo>=m.ini,ya=y(m.alvo),yi=y(m.ini);
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Evolução até o objetivo"><path class="plano" d="M'+a+' '+yi+'L'+b+' '+ya+'"/><path class="real" d="'+l.map((p,k)=>(k?'L':'M')+x(p.d)+' '+y(p.v)).join('')+'"/>'+l.map((p,k)=>'<circle cx="'+x(p.d)+'" cy="'+y(p.v)+'" r="'+(k===l.length-1?5:3)+'"/>').join('')+'<circle class="alvo" cx="'+b+'" cy="'+ya+'" r="5"/><text x="'+(b+6)+'" y="'+(ya+(sobe?-12:22))+'" text-anchor="end">'+esc(val(m,m.alvo))+'</text><text x="'+(a-6)+'" y="'+(yi+(sobe?22:-12))+'">'+esc(val(m,m.ini))+'</text></svg>';
}
const MAIS='<svg class="ic" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',MENOS='<svg class="ic" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>';
const criaMet=()=>faz('<section class="met"><div class="mt"><h3></h3><span class="ob"></span></div><div class="mv"><button type="button" class="menos" data-a="menos">'+MENOS+'</button><button type="button" class="gr" data-a="abre"></button><input inputmode="decimal" autocomplete="off"><button type="button" class="mais" data-a="mais">'+MAIS+'</button></div><span class="trilho"><i></i></span><p class="fa"></p><div class="det"><figure></figure><div class="hist"></div></div></section>');
function pintaMet(e,m,g){
  const so=m.modo==='somar',q=x=>e.querySelector(x),inp=q('input'),ab=!so&&aberta===m.id;e.classList.toggle('so',so);
  txt(q('h3'),m.nome);txt(q('.ob'),'Objetivo '+val(m,m.alvo));q('.trilho i').style.setProperty('--p',pm(m)*100);txt(q('.fa'),falta(g,m));
  q('.menos').hidden=q('.mais').hidden=inp.hidden=!so;q('.gr').hidden=so;q('.det').hidden=!ab;
  if(so){if(document.activeElement!==inp)inp.value=fmt(m.atual);inp.setAttribute('aria-label',m.nome+', valor atual');const p=fmt(m.passo||1);q('.menos').setAttribute('aria-label','Tirar '+p+' de '+m.nome);q('.mais').setAttribute('aria-label','Somar '+p+' em '+m.nome);return}
  txt(q('.gr'),val(m,m.atual));q('.gr').setAttribute('aria-expanded',ab);q('.gr').setAttribute('aria-label',m.nome+': '+val(m,m.atual)+'. Ver evolução');
  if(!ab)return;
  q('figure').innerHTML=grafico(g,m);
  sinc(q('.hist'),regs(m).map((p,i,a)=>({...p,id:String(i),dif:i?Math.round((p.v-a[i-1].v)*100)/100:null})).reverse(),()=>faz('<button type="button" class="reg" data-a="reg"><span></span><b></b><em></em><small></small></button>'),(x,p)=>{
    const k=x.children;txt(k[0],quando(p.d));txt(k[1],val(m,p.v));txt(k[2],p.dif===null?'início':p.dif===0?'igual':(p.dif>0?'+':'−')+fmt(Math.abs(p.dif)));txt(k[3],p.n||'');k[3].hidden=!p.n});
}
function pintaVer(){
  const g=vendo&&ver(M,vendo);if(!g)return $('dVer').close();const fim=feita(g);
  txt($('d_c'),ver(C,g.cat)?.nome||'');txt($('d_t'),g.t);$('d_b').style.setProperty('--p',prog(g)*100);txt($('d_r'),Math.round(prog(g)*100)+'%. '+ritmo(g));
  sinc($('d_mets'),g.metricas,criaMet,(e,m)=>pintaMet(e,m,g));
  const k=!fim&&!g.pausada&&checkpoint(g);$('v_chk').hidden=!medidas(g).length;$('n_prox').hidden=!k;txt($('n_prox'),k?k.t:'');
  $('l_sit').hidden=!g.sit&&!!g.metricas.length;if(document.activeElement!==$('e_sit'))$('e_sit').value=g.sit||'';
  sinc($('e_lista'),passos(g),()=>faz('<div class="et"><label><input type="checkbox"><span></span></label><button type="button" aria-label="Apagar passo">✕</button></div>'),(e,p)=>{e.querySelector('input').checked=!!p.f;txt(e.querySelector('span'),p.t)});
  for(const k of['como','porque']){txt($('d_'+k),g[k]||'');$('d_'+k).parentNode.hidden=!g[k]}
  txt($('pausar'),g.pausada?'Retomar meta':'Pausar meta');$('pausar').hidden=fim;$('concluir').hidden=fim&&!g.fim;txt($('concluir'),g.fim?'Reabrir meta':'Concluir meta');
}
function mostraVer(id){vendo=id;const l=medidas(ver(M,id));aberta=l.length===1?l[0].id:null;document.activeElement?.blur();pintaVer();mostra($('dVer'))}
$('d_mets').onclick=e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const mid=b.closest('.met').dataset.id,m=ver(M,vendo).metricas.find(m=>m.id===mid),a=b.dataset.a;
  if(a==='abre'){aberta=aberta===mid?null:mid;pintaVer()}else if(a==='reg')abreChk(vendo,mid,+b.dataset.id);else soma(vendo,mid,m.atual+(a==='mais'?1:-1)*(m.passo||1));
};
$('d_mets').addEventListener('change',e=>{const mid=e.target.closest('.met').dataset.id,v=num(e.target.value);if(!vendo)return;if(Number.isFinite(v))soma(vendo,mid,v);const m=ver(M,vendo)?.metricas.find(m=>m.id===mid);if(m)e.target.value=fmt(m.atual)});
$('d_mets').onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.target.blur()};
$('d_edita').onclick=()=>{const id=vendo;$('dVer').close();abre(id)};
$('pausar').onclick=()=>{const id=vendo,g=ver(M,id);$('dVer').close();salva(M,id,{pausada:!g.pausada},1)};
$('concluir').onclick=()=>{const id=vendo,g=ver(M,id);$('dVer').close();salva(M,id,{fim:!g.fim,pausada:false},1);if(!g.fim)avisa('Meta concluída',()=>salva(M,id,{fim:false},1))};

/* Passos */
function marca(id,pid,f){const antes=passos(ver(M,id)),l=antes.map(p=>p.id===pid?{...p,f}:p);salva(M,id,{passos:l},1);if(f)avisa(l.every(p=>p.f)?'Todos os passos feitos':'Feito: '+l.find(p=>p.id===pid).t,()=>salva(M,id,{passos:antes},1))}
$('e_lista').addEventListener('change',e=>marca(vendo,e.target.closest('.et').dataset.id,e.target.checked));
$('e_lista').onclick=e=>{const b=e.target.closest('button');if(!b)return;const id=vendo,antes=passos(ver(M,id)),p=b.closest('.et').dataset.id;salva(M,id,{passos:antes.filter(x=>x.id!==p)},1);avisa('Passo apagado',()=>salva(M,id,{passos:antes},1))};
$('fPasso').onsubmit=e=>{e.preventDefault();const t=$('e_novo').value.trim();if(!t)return;salva(M,vendo,{passos:[...passos(ver(M,vendo)),{id:novoId(),t,f:false}]},1);$('e_novo').value='';$('e_novo').focus()};
$('e_sit').onchange=e=>{if(vendo)salva(M,vendo,{sit:e.target.value.trim()},1)};

/* Checkpoints: sem mid registra todas as medidas da meta; com mid e i corrige um registro */
let chk=null;
function abreChk(id,mid=null,i=null){
  const g=ver(M,id),l=mid?g.metricas.filter(m=>m.id===mid):medidas(g),p=mid?regs(l[0])[i]:null;chk={id,mid,i};
  txt($('ktit'),p?'Editar checkpoint':'Checkpoint');txt($('k_meta'),g.t);
  $('k_mets').replaceChildren(...l.map(m=>{const e=faz('<label><span></span><input inputmode="decimal" autocomplete="off"></label>'),x=e.lastChild;e.firstChild.textContent=m.nome+(m.un?' ('+m.un+')':'');x.id='k_'+m.id;x.dataset.m=m.id;x.placeholder='Último: '+fmt(m.atual);if(p)x.value=fmt(p.v);return e}));
  $('k_d').value=p?p.d:iso(hj());$('k_d').max=iso(hj());$('k_n').value=p?.n||'';$('kerro').hidden=true;$('k_apaga').hidden=!p||regs(l[0]).length<2;mostra($('dChk'));$('k_mets').querySelector('input').focus();
}
const comRegs=(m,l)=>{l=regs({registros:l});return{...m,registros:l,atual:l.at(-1).v}};
function gravaChk(id,f,t){const g=ver(M,id),antes=g.metricas,ja=feita(g);trocaMets(id,antes.map(f),1);avisa(!ja&&feita(ver(M,id))?'Meta concluída':t,()=>trocaMets(id,antes,1))}
$('fChk').onsubmit=e=>{
  e.preventDefault();const er=(m,f)=>{$('kerro').textContent=m;$('kerro').hidden=false;f.focus()},cs=[...$('k_mets').querySelectorAll('input')],novos={};
  for(const c of cs){if(!c.value.trim())continue;const v=num(c.value);if(!Number.isFinite(v))return er('Digite um número, como 81,5.',c);novos[c.dataset.m]=v}
  if(!Object.keys(novos).length)return er(cs.length>1?'Preencha pelo menos uma medida.':'Digite como está agora.',cs[0]);
  const d=$('k_d').value;if(!d||d>iso(hj()))return er('Escolha uma data até hoje.',$('k_d'));
  const{id,mid,i}=chk,n=$('k_n').value.trim();$('dChk').close();
  gravaChk(id,m=>{if(!(m.id in novos))return m;const l=regs(m),p={d,v:novos[m.id],...(n?{n}:{})};if(mid)l[i]=p;else l.push(p);return comRegs(m,l)},'Checkpoint salvo');
};
$('k_apaga').onclick=()=>{const{id,mid,i}=chk;$('dChk').close();gravaChk(id,m=>{if(m.id!==mid)return m;const l=regs(m);l.splice(i,1);return comRegs(m,l)},'Checkpoint apagado')};
$('n_novo').onclick=()=>abreChk(vendo);

/* Criar e editar */
const cartoes=()=>[...$('f_mets').children];
/* m vem do catalogo ({nova:1}), de "Outra metrica" ({nova:1,livre:1}) ou de uma meta salva */
function cartao(m){
  const e=faz('<div class="mcard"><div class="mh"><b></b><button type="button" aria-label="Tirar métrica">✕</button></div><div class="livre dois"><label>Nome<input data-k="nome" maxlength="40" autocomplete="off"></label><label>Unidade<input data-k="un" maxlength="12" autocomplete="off" placeholder="opcional"></label><label class="todo">Como atualiza<select data-k="modo"><option value="medir">Confiro de tempos em tempos</option><option value="somar">Somo a cada toque</option></select></label></div><div class="dois"><label><span class="ra"></span><input data-k="a" inputmode="decimal" autocomplete="off"></label><label>Objetivo<input data-k="alvo" inputmode="decimal" autocomplete="off"></label><label class="pa">Cada toque soma<input data-k="passo" inputmode="decimal" autocomplete="off"></label></div></div>');
  e._m=m;const k=x=>e.querySelector('[data-k='+x+']');
  txt(e.querySelector('b'),m.livre?'Outra métrica':m.nome+(m.un?' ('+m.un+')':''));e.querySelector('.livre').hidden=!m.livre;k('nome').value=m.livre?m.nome||'':m.nome;k('un').value=m.un||'';k('modo').value=m.modo;
  k('a').value=m.nova?(m.modo==='somar'?'0':''):fmt(m.modo==='somar'?m.atual:m.ini);k('alvo').value=m.alvo==null?'':fmt(m.alvo);k('passo').value=fmt(m.passo||1);
  $('f_mets').append(e);ajCartao(e);return e;
}
function ajCartao(e){const so=e.querySelector('[data-k=modo]').value==='somar';e.querySelector('.pa').hidden=!so;txt(e.querySelector('.ra'),so?'Já fiz':e._m.nova?'Hoje':'Comecei em')}
function sugere(){
  const area=AREAS[areaDe(ver(C,$('f_cat').value))],tem=cartoes().map(e=>e._m.nome),l=area.m.filter(x=>!tem.includes(x[0]));
  $('f_t').placeholder=area.ex;txt($('f_dica'),cartoes().length?'Você pode juntar mais de uma.':'Toque nas que fazem sentido. Pode ser mais de uma.');
  $('f_sug').replaceChildren(...[...l.map(x=>x[0]),'Outra'].map(n=>{const b=faz('<button type="button"></button>');b.textContent='+ '+n;b.dataset.n=n;return b}));
  $('l_cada').hidden=!cartoes().some(e=>e.querySelector('[data-k=modo]').value==='medir');
}
$('f_sug').onclick=e=>{
  const n=e.target.closest('button')?.dataset.n;if(!n)return;const x=AREAS[areaDe(ver(C,$('f_cat').value))].m.find(x=>x[0]===n);
  const c=cartao(x?{id:novoId(),nova:1,nome:x[0],un:x[1],modo:x[2]||'medir',passo:x[3]||1}:{id:novoId(),nova:1,livre:1,nome:'',un:'',modo:'medir',passo:1});
  sugere();c.querySelector(x?'[data-k=a]':'[data-k=nome]').focus();
};
$('f_mets').onclick=e=>{if(e.target.closest('.mh button')){e.target.closest('.mcard').remove();sugere()}};
$('f_mets').addEventListener('change',e=>{if(e.target.dataset.k==='modo'){ajCartao(e.target.closest('.mcard'));sugere()}});
/* Ao trocar de categoria, saem as sugestoes ainda nao preenchidas que nao pertencem a ela */
$('f_cat').onchange=()=>{const ns=AREAS[areaDe(ver(C,$('f_cat').value))].m.map(x=>x[0]);cartoes().forEach(e=>{const m=e._m;if(m.nova&&!m.livre&&!ns.includes(m.nome)&&!e.querySelector('[data-k=alvo]').value.trim())e.remove()});sugere()};
function linhaPasso(p){const e=faz('<div class="linha"><input aria-label="Passo" maxlength="200" autocomplete="off"><button type="button" aria-label="Tirar passo">✕</button></div>');e.dataset.id=p.id;e.dataset.f=p.f?1:'';e.firstChild.value=p.t;$('f_passos').append(e);return e.firstChild}
const passosForm=()=>[...$('f_passos').children].map(e=>({id:e.dataset.id,t:e.firstChild.value.trim(),f:!!e.dataset.f})).filter(p=>p.t);
$('f_mais').onclick=()=>linhaPasso({id:novoId(),t:'',f:false}).focus();
$('f_passos').onclick=e=>{if(e.target.closest('button'))e.target.closest('.linha').remove()};
$('f_passos').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(e.target.value.trim())$('f_mais').click()}};
function abre(id){
  const cats=todos(C),g=id&&ver(M,id);if(id&&!g)return;
  if(!cats.length){abreCats();return avisa('Crie uma categoria antes.')}
  editando=id||'nova';$('dtit').textContent=id?'Editar meta':'Nova meta';$('apagar').hidden=!id;$('erro').hidden=true;
  $('f_cat').replaceChildren(...cats.map(c=>new Option(c.nome,c.id)));const p=(k,v)=>$('f_'+k).value=v??'';
  p('cat',g?.cat||cat||cats[0].id);if(!$('f_cat').value)p('cat',cats[0].id);p('t',g?.t);p('prazo',g?.prazo||'2027-12-31');p('como',g?.como);p('porque',g?.porque);p('sit',g?.sit);$('mais').open=!!(g?.como||g?.porque);
  p('cada',String(g?.cada??30));if(!$('f_cada').value)p('cada','30');
  $('f_mets').replaceChildren();(g?.metricas||[]).forEach(cartao);$('f_passos').replaceChildren();(g?passos(g):[]).forEach(linhaPasso);
  sugere();mostra($('dMeta'));
}
$('fMeta').onsubmit=e=>{
  e.preventDefault();const x=k=>$('f_'+k).value.trim(),velha=editando==='nova'?null:ver(M,editando),hoje=iso(hj());
  const er=(el,m)=>{$('erro').textContent=m;$('erro').hidden=false;el.focus();$('erro').scrollIntoView({block:'center'})};
  if(!x('t'))return er($('f_t'),'Escreva o objetivo.');
  const metricas=[];
  for(const c of cartoes()){
    const k=n=>c.querySelector('[data-k='+n+']'),v=c._m,nome=k('nome').value.trim(),un=k('un').value.trim(),modo=k('modo').value,a=num(k('a').value),alvo=num(k('alvo').value),passo=num(k('passo').value||'1');
    if(!nome)return er(k('nome'),'Dê um nome para a métrica.');
    if(!Number.isFinite(a)||modo==='somar'&&a<0)return er(k('a'),nome+(modo==='somar'?': coloque quanto você já fez, em número.':': coloque como está hoje, em número.'));
    if(!Number.isFinite(alvo))return er(k('alvo'),nome+': coloque o objetivo, em número.');
    if(modo==='somar'&&alvo<=0)return er(k('alvo'),nome+': o objetivo precisa ser maior que zero.');
    if(modo==='medir'&&alvo===a)return er(k('alvo'),nome+': o objetivo precisa ser diferente do valor de partida.');
    if(modo==='somar'&&!(passo>0))return er(k('passo'),nome+': cada toque precisa somar mais que zero.');
    const m={id:v.id,nome,un,modo,alvo};
    if(modo==='somar')Object.assign(m,{ini:0,atual:a,passo});else Object.assign(m,{ini:a,atual:v.nova?a:v.atual,registros:v.nova?[{d:hoje,v:a}]:v.registros});
    metricas.push(m);
  }
  const ps=passosForm();if(!metricas.length&&!ps.length)return er($('f_sug').firstChild,'Escolha pelo menos uma métrica ou escreva um próximo passo.');
  if(!x('prazo'))return er($('f_prazo'),'Escolha um prazo.');
  const g={t:x('t'),cat:x('cat'),prazo:x('prazo'),como:x('como'),porque:x('porque'),sit:x('sit'),cada:+x('cada'),metricas,passos:ps};
  if(!velha)salva(M,novoId(),{...g,fim:false,pausada:false,criado:hoje,ordem:Date.now()},1);else salva(M,editando,g,1);
  $('dMeta').close();
};
$('apagar').onclick=()=>{const id=editando,g=ver(M,id);$('dMeta').close();salva(M,id,{_x:1},1);avisa('Meta apagada',()=>salva(M,id,g,1))};
$('nova').onclick=()=>abre(null);

/* Categorias */
function pintaCats(){
  const usa=todos(M);
  sinc($('cats'),todos(C),()=>faz('<div class="linha cat"><input aria-label="Nome da categoria" maxlength="30" autocomplete="off"><label>Métricas de<select></select></label><button type="button">Apagar</button></div>'),(e,c)=>{
    const a=e.querySelector('input'),sel=e.querySelector('select'),x=e.querySelector('button'),n=usa.filter(g=>g.cat===c.id).length;a.id='nome_'+c.id;if(document.activeElement!==a)a.value=c.nome;
    if(!sel.options.length)sel.replaceChildren(...Object.entries(AREAS).map(([k,v])=>new Option(v.nome,k)));if(document.activeElement!==sel)sel.value=areaDe(c);
    x.disabled=!!n;txt(x,n?n+(n===1?' meta':' metas'):'Apagar')});
}
function abreCats(){pintaCats();mostra($('dCats'))}
$('abreCats').onclick=abreCats;
$('cats').addEventListener('change',e=>{const id=e.target.closest('.linha').dataset.id,c=ver(C,id),n=e.target.value.trim();if(!c)return;if(e.target.tagName==='SELECT')return salva(C,id,{area:n});if(n)salva(C,id,{nome:n});else e.target.value=c.nome});
$('cats').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const id=b.closest('.linha').dataset.id,c=ver(C,id);salva(C,id,{_x:1},1);avisa('Categoria apagada',()=>salva(C,id,c,1))};
$('novaCat').onclick=()=>{const id=novoId();salva(C,id,{nome:'Nova categoria',cor:'#111113',ordem:Date.now()},1);const i=$('nome_'+id);i?.focus();i?.select()};

/* Nuvem: funções metas_* no Supabase. A chave abaixo é pública; quem protege os dados é o token da sessão. */
const API='https://aaeznbaskwjpkrdisyxr.supabase.co/rest/v1/rpc/metas_',CHAVE='sb_publishable_iNqEoAj5kCZye0HGzdMykQ_Vf43ctDz';
const guarda={le(){try{return localStorage.getItem('metas_token')}catch(e){return null}},poe(t){try{t?localStorage.setItem('metas_token',t):localStorage.removeItem('metas_token')}catch(e){}}};
let token=guarda.le(),convite=(location.hash.match(/^#convite-([a-z0-9]{10,64})$/)||[])[1]||null,criando=!!convite,mexeu=0,escrevendo=0,lendo=false;
async function rpc(f,corpo){
  const r=await fetch(API+f,{method:'POST',headers:{apikey:CHAVE,'Content-Type':'application/json'},body:JSON.stringify(corpo),keepalive:f==='gravar'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  const j=await r.json();
  if(j.erro==='sessao'){token=null;guarda.poe(null);telaLogin('Sua sessão terminou. Entre de novo.');throw new Error('sessao')}
  return j;
}
async function grava(modo,cam,dados){
  const[tipo,id]=cam.split('/');escrevendo++;mexeu++;
  try{const j=await rpc('gravar',{p_token:token,p_modo:modo,p_tipo:tipo,p_id:id,p_dados:dados||{}});if(j.erro)throw new Error(j.erro)}finally{escrevendo--;mexeu++}
}
db={doc:c=>({set:d=>grava('criar',c,d),update:d=>grava('mudar',c,d),delete:()=>grava('apagar',c)})};
async function ler(){
  if(!token||lendo||escrevendo)return;lendo=true;const m=mexeu;
  try{
    const j=await rpc('ler',{p_token:token});if(m!==mexeu)return;
    M.base=j.metas;C.base=j.categorias;$('u_nome').textContent='Você entrou como '+j.usuario+'.';$('u_u').value=j.usuario;
    pronto=1;$('nova').disabled=false;pinta();
  }catch(e){if(!pronto&&token)$('resumo').textContent='Não consegui abrir.\nConfira a conexão.'}
  finally{lendo=false}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)ler()});addEventListener('online',ler);addEventListener('focus',ler);
setInterval(()=>{if(!document.hidden)ler()},60000);

/* Login */
const ERROS={login_invalido:'Usuário ou senha incorretos.',bloqueado:'Muitas tentativas. Espere 10 minutos.',usuario_invalido:'O usuário precisa ter de 3 a 30 letras, números, ponto, traço ou _, sem acento e sem espaço.',senha_invalida:'A senha precisa ter pelo menos 8 caracteres.',convite_invalido:'Este convite já foi usado ou venceu. Você pode criar a conta sem ele.',cadastro_cheio:'Muitos cadastros agora. Tente de novo mais tarde.',usuario_existe:'Esse usuário já existe. Escolha outro.',senha_errada:'A senha atual não confere.'};
const recusa=(id,c)=>{$(id).textContent=ERROS[c]||'Não consegui conectar. Tente de novo.';$(id).hidden=false};
function telaLogin(msg){
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());pronto=0;for(const L of[M,C]){L.base={};L.fila={}}
  $('app').hidden=true;$('login').hidden=false;
  $('ltit').textContent=criando?'Criar conta':'Metas';$('lsub').textContent=msg||(criando?'Escolha um usuário e uma senha de 8 caracteres ou mais.':'Entre para ver suas metas.');
  $('l_c').hidden=!criando;$('l_s2').value='';$('lerro').hidden=true;$('ltx').textContent=criando?'Já tem conta?':'Ainda não tem conta?';$('ltroca').textContent=criando?'Entrar':'Criar conta';
  $('lbt').textContent=criando?'Criar conta':'Entrar';$('l_s').autocomplete=criando?'new-password':'current-password';
}
function telaApp(){$('login').hidden=true;$('app').hidden=false;ler()}
$('ltroca').onclick=()=>{criando=!criando;telaLogin()};
$('olho').onclick=()=>{const v=$('l_s').type==='password';$('l_s').type=$('l_s2').type=v?'text':'password';$('olho').textContent=v?'Ocultar':'Mostrar';$('olho').setAttribute('aria-pressed',v)};
$('fLogin').onsubmit=async e=>{
  e.preventDefault();const u=$('l_u').value.trim().toLowerCase(),s=$('l_s').value;$('lerro').hidden=true;
  if(!u||!s){$('lerro').textContent='Preencha usuário e senha.';$('lerro').hidden=false;return $(u?'l_s':'l_u').focus()}
  if(criando){if(s.length<8)return recusa('lerro','senha_invalida');if(s!==$('l_s2').value){$('lerro').textContent='As senhas não são iguais.';$('lerro').hidden=false;return $('l_s2').focus()}}
  $('lbt').disabled=true;
  try{
    const j=await rpc(criando?'cadastrar':'entrar',criando?{p_usuario:u,p_senha:s,p_convite:convite}:{p_usuario:u,p_senha:s});
    if(j.erro){if(j.erro==='convite_invalido'){convite=null;history.replaceState(null,'',location.pathname);telaLogin()}return recusa('lerro',j.erro)}
    token=j.token;guarda.poe(token);convite=null;criando=false;history.replaceState(null,'',location.pathname);$('l_s').value=$('l_s2').value='';telaApp();
  }catch(x){recusa('lerro')}finally{$('lbt').disabled=false}
};
$('abreConta').onclick=()=>{$('fSenha').reset();$('uerro').hidden=true;mostra($('dConta'));ler()};
$('fSenha').onsubmit=async e=>{
  e.preventDefault();$('uerro').hidden=true;if($('u_n').value.length<8)return recusa('uerro','senha_invalida');
  try{const j=await rpc('trocar_senha',{p_token:token,p_atual:$('u_a').value,p_nova:$('u_n').value});if(j.erro)return recusa('uerro',j.erro);$('dConta').close();avisa('Senha trocada')}catch(x){if(token)recusa('uerro')}
};
$('sair').onclick=async()=>{
  despacha();for(let i=0;i<20&&escrevendo;i++)await new Promise(r=>setTimeout(r,100));
  const t=token;token=null;guarda.poe(null);try{await rpc('sair',{p_token:t})}catch(x){}
  convite=null;criando=false;$('l_u').value='';telaLogin();
};
token?telaApp():telaLogin();
