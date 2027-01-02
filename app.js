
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

/* Uma meta tem metricas e/ou passos. Modos de metrica:
   "texto": situacao escrita, de onde para onde (ok = chegou la); "medir": numero conferido em checkpoints;
   "somar": contador que cresce a cada toque. texto e medir guardam o historico em registros. */
const NOMEUN={kg:'Peso','%':'Percentual','R$':'Valor'};
function norm(g){
  const hoje=iso(hj());
  if(!g.metricas){const m={id:'m',nome:g.ind||NOMEUN[g.un]||g.un||'Progresso',un:NOMEUN[g.un]?g.un:'',ini:+g.ini||0,alvo:g.alvo,atual:g.atual};
    g={...g,metricas:g.tipo==='nivel'?[{...m,modo:'medir',registros:g.registros||[{d:g.criado||hoje,v:g.atual}]}]:g.tipo==='etapas'||g.alvo==null?[]:[{...m,modo:'somar',passo:g.passo||1}]}}
  if(g.sit&&!g.metricas.some(m=>m.id==='sit'))g={...g,metricas:[{id:'sit',nome:'Situação',modo:'texto',ini:g.sit,atual:g.sit,alvo:'',registros:[{d:g.criado||hoje,v:g.sit}]},...g.metricas]};
  return g;
}
/* Sugestoes por area. t: textos; m: numeros [nome, unidade, modo, passo]; num: numeros ja aparecem abertos; de/para: exemplos do primeiro texto */
const AREAS={
  saude:{nome:'Saúde',pista:/saud|trein|corpo|fitness|academi|esport/,ex:'Entrar em forma',num:1,t:['Faixa no jiu-jítsu','Hábito'],de:'Faixa branca',para:'Faixa azul',m:[['Peso','kg'],['Gordura','%'],['Massa magra','kg'],['Cintura','cm'],['Braço','cm'],['Treinos','','somar'],['Jiu-jítsu','aulas','somar'],['Distância corrida','km','somar'],['Carga máxima','kg'],['Sono por noite','h']]},
  financas:{nome:'Finanças',pista:/financ|dinheir|invest|patrimon|econom|gasto/,ex:'Organizar minha vida financeira',num:1,t:['Situação'],de:'Gasto sem controlar',para:'Sei para onde vai cada real',m:[['Reserva','R$'],['Patrimônio','R$'],['Investido','R$'],['Aporte mensal','R$'],['Gasto mensal','R$'],['Dívida','R$'],['Meses com controle fechado','','somar']]},
  carreira:{nome:'Carreira',pista:/carreir|trabalh|profiss|empreg/,ex:'Subir de cargo',t:['Cargo','Empresa ou área','Nível de inglês'],de:'Analista júnior',para:'Analista pleno / sênior',m:[['Salário','R$'],['Renda extra mensal','R$'],['Certificações','','somar'],['Horas de curso','h','somar'],['Entrevistas','','somar'],['Projetos entregues','','somar']]},
  estudos:{nome:'Estudos',pista:/estud|curso|concurs|facul|idiom|leitur|livro/,ex:'Passar no concurso',num:1,t:['Situação','Nível'],de:'Comecei o edital',para:'Edital fechado e revisado',m:[['Taxa de acerto','%'],['Questões resolvidas','','somar',10],['Horas estudadas','h','somar'],['Edital estudado','%'],['Nota no simulado','pontos'],['Simulados','','somar'],['Aulas assistidas','','somar'],['Livros lidos','','somar']]},
  familia:{nome:'Família',pista:/famil|casa|relac|filh|lazer|viage/,ex:'Mais tempo em família',t:['Situação','Rotina'],de:'Pouco tempo juntos',para:'Uma noite por semana só nossa',m:[['Passeios','','somar'],['Viagens','','somar'],['Jantares juntos','','somar'],['Dias de folga juntos','','somar']]},
  projetos:{nome:'Projetos',pista:/projet|hobb|jogo|negoc|empres/,ex:'Lançar meu projeto',t:['Fase','Situação'],de:'Ideia no papel',para:'Primeira versão pronta',m:[['Conclusão','%'],['Horas dedicadas','h','somar'],['Versões lançadas','','somar'],['Vendas','','somar'],['Faturamento mensal','R$'],['Usuários','']]},
  geral:{nome:'Geral',pista:/$^/,ex:'Escreva sua meta',t:['Situação'],m:[['Conclusão','%'],['Vezes','','somar'],['Horas','h','somar']]},
  texto:{nome:'Só texto, sem números',pista:/$^/,ex:'Escreva sua meta',t:['Situação'],m:[]}
};
const areaDe=c=>{if(c?.area&&AREAS[c.area])return c.area;const n=(c?.nome||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return Object.keys(AREAS).find(k=>AREAS[k].pista.test(n))||'geral'};
const regs=m=>[...(m.registros||[])].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
const passos=g=>g.passos||[];
const medidas=g=>g.metricas.filter(m=>m.modo==='medir'),contas=g=>g.metricas.filter(m=>m.modo==='somar'),textos=g=>g.metricas.filter(m=>m.modo==='texto'),conferir=g=>g.metricas.filter(m=>m.modo==='medir'||m.modo==='texto'&&!m.ok);
const pm=m=>{if(m.modo==='texto')return m.ok?1:0;const d=m.alvo-m.ini;return d?Math.max(0,Math.min(1,(m.atual-m.ini)/d)):m.atual===m.alvo?1:0};
/* Texto sem objetivo escrito e so anotacao: nao entra na media */
const valem=g=>g.metricas.filter(m=>m.modo!=='texto'||m.alvo||m.ok);
const prog=g=>{if(g.fim)return 1;const p=passos(g),t=valem(g).map(pm);if(p.length)t.push(p.filter(x=>x.f).length/p.length);return t.length?t.reduce((a,b)=>a+b,0)/t.length:0};
const feita=g=>!!g.fim||valem(g).length>0&&valem(g).every(m=>pm(m)>=1)&&passos(g).every(p=>p.f);
const val=(m,v)=>{const u=m.un||'';return u==='R$'?'R$ '+(+v).toLocaleString('pt-BR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2}):fmt(v)+(u?(u==='%'?'':' ')+u:'')};
const faixa=m=>m.modo==='texto'?(m.ok?m.alvo||m.atual:[m.atual,m.alvo].filter(Boolean).join(' → ')):(m.un==='R$'||m.un==='%'?val(m,m.atual):fmt(m.atual))+' → '+val(m,m.alvo);
const plural=(n,a,b)=>n+' '+(n===1?a:b);
function checkpoint(g){
  const l=conferir(g);if(!l.length||!+g.cada)return null;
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
const D={contar:'M12 7v10M7 12h10',nivel:'M6 14l4-4 3 3 5-6',etapas:'M8 12.500l3 3 5.500-6',feita:'M7 12.500l3.500 3.500 7-7.500',volta:'M10 8l6 4-6 4z',ver:'M10 7l5 5-5 5',escrever:'M7 17l.8-3.200 6.700-6.700 2.400 2.400-6.700 6.700z'};
const media=a=>a.length?a.reduce((s,g)=>s+prog(g),0)/a.length:0;
const quando=s=>{const d=dia(s);return d.getDate()+' '+d.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')+(d.getFullYear()===hj().getFullYear()?'':' '+d.getFullYear())};
function resumoLinha(g){
  const fim=feita(g)||g.pausada,varias=g.metricas.length>1,prox=passos(g).find(p=>!p.f),k=!fim&&checkpoint(g),venceu=dif(hj(),dia(g.prazo))<0;
  const l=[...textos(g),...g.metricas.filter(m=>m.modo!=='texto')].slice(0,3).map(m=>m.modo==='texto'?faixa(m):(varias||m.modo==='medir'&&!m.un?m.nome+' ':'')+(m.modo==='somar'?fmt(m.atual)+' de '+val(m,m.alvo)+(varias||m.un?'':' '+m.nome.toLowerCase()):faixa(m)));
  if(g.metricas.length>3)l.push('mais '+(g.metricas.length-3));
  if(!fim&&!l.length&&passos(g).length)l.push(prox?'Próximo: '+prox.t:'Passos feitos. Qual é o próximo?');
  return[l.join(' · '),fim?'':venceu?'Prazo vencido':k?k.t:'Até '+quando(g.prazo),!!k&&k.n<=0];
}
/* O que o botao ao lado da meta faz */
function acao(g){
  if(feita(g))return'feita';if(g.pausada)return'volta';if(medidas(g).length)return'nivel';
  if(contas(g).length===1)return'contar';if(contas(g).length)return'ver';if(passos(g).some(p=>!p.f))return'etapas';return textos(g).some(m=>!m.ok)?'escrever':'ver';
}
const ACAO={feita:()=>'Ver ',volta:()=>'Retomar ',nivel:()=>'Registrar checkpoint em ',contar:g=>'Somar '+fmt(contas(g)[0].passo||1)+' em ',etapas:g=>'Marcar como feito: '+passos(g).find(p=>!p.f).t+', em ',ver:()=>'Abrir ',escrever:()=>'Atualizar a situação de '};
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
const trocaMets=(id,metricas,ja)=>salva(M,id,{metricas,sit:''},ja);
function soma(id,mid,v){
  const g=ver(M,id),antes=g.metricas,m=antes.find(m=>m.id===mid),ja=feita(g);v=Math.max(0,Math.round(v*100)/100);if(v===m.atual)return;
  trocaMets(id,antes.map(x=>x.id===mid?{...x,atual:v}:x));
  avisa(!ja&&feita(ver(M,id))?'Meta concluída':m.nome+': '+fmt(v)+' de '+fmt(m.alvo),()=>trocaMets(id,antes));
}
$('lista').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const id=b.closest('.item').dataset.id,g=ver(M,id);if(!g)return;
  const a=b.className==='abre'?'ver':acao(g);
  if(a==='volta')salva(M,id,{pausada:false});
  else if(a==='nivel'||a==='escrever')abreChk(id);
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
const criaMet=()=>faz('<section class="met"><div class="mt"><h3></h3><span class="ob"></span></div><div class="mv"><button type="button" class="menos" data-a="menos">'+MENOS+'</button><button type="button" class="gr" data-a="abre"></button><input inputmode="decimal" autocomplete="off"><button type="button" class="mais" data-a="mais">'+MAIS+'</button></div><span class="trilho"><i></i></span><p class="fa"></p><div class="tx"><p class="th"></p><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg><p class="tv"></p><div class="tb"><button type="button" class="vago" data-a="chegou"></button><button type="button" class="texto" data-a="abre">Histórico</button></div></div><div class="det"><figure></figure><div class="hist"></div></div></section>');
function listaRegs(pai,m){
  const te=m.modo==='texto';
  sinc(pai,regs(m).map((p,i,a)=>({...p,id:String(i),dif:te?'':i?Math.round((p.v-a[i-1].v)*100)/100:null})).reverse(),()=>faz('<button type="button" class="reg" data-a="reg"><span></span><b></b><em></em><small></small></button>'),(x,p)=>{
    const k=x.children;x.classList.toggle('escrito',te);txt(k[0],quando(p.d));txt(k[1],te?p.v:val(m,p.v));txt(k[2],te?'':p.dif===null?'início':p.dif===0?'igual':(p.dif>0?'+':'−')+fmt(Math.abs(p.dif)));txt(k[3],p.n||'');k[3].hidden=!p.n});
}
function pintaMet(e,m,g){
  const so=m.modo==='somar',te=m.modo==='texto',q=x=>e.querySelector(x),inp=q('input'),ab=!so&&aberta===m.id;e.classList.toggle('so',so);
  for(const x of['.ob','.mv','.trilho','.fa','figure'])q(x).hidden=te;q('.tx').hidden=!te;
  if(te){
    txt(q('h3'),m.nome);txt(q('.th'),m.ok?m.alvo||m.atual:m.atual||'Ainda não escrito');q('.tx>.ic').style.display=q('.tv').style.display=m.alvo&&!m.ok?'':'none';txt(q('.tv'),m.alvo||'');q('.tx').classList.toggle('ok',!!m.ok);
    const b=q('[data-a=chegou]');txt(b,m.ok?'✓ Alcançado':'Cheguei lá');b.hidden=!m.alvo&&!m.ok;b.setAttribute('aria-pressed',!!m.ok);
    const l=regs(m),hb=q('.tb [data-a=abre]');hb.hidden=l.length<2;txt(hb,ab?'Ocultar histórico':'Histórico');q('.det').hidden=!ab||l.length<2;
    if(!q('.det').hidden)listaRegs(q('.hist'),m);return;
  }
  txt(q('h3'),m.nome);txt(q('.ob'),'Objetivo '+val(m,m.alvo));q('.trilho i').style.setProperty('--p',pm(m)*100);txt(q('.fa'),falta(g,m));
  q('.menos').hidden=q('.mais').hidden=inp.hidden=!so;q('.gr').hidden=so;q('.det').hidden=!ab;
  if(so){if(document.activeElement!==inp)inp.value=fmt(m.atual);inp.setAttribute('aria-label',m.nome+', valor atual');const p=fmt(m.passo||1);q('.menos').setAttribute('aria-label','Tirar '+p+' de '+m.nome);q('.mais').setAttribute('aria-label','Somar '+p+' em '+m.nome);return}
  txt(q('.gr'),val(m,m.atual));q('.gr').setAttribute('aria-expanded',ab);q('.gr').setAttribute('aria-label',m.nome+': '+val(m,m.atual)+'. Ver evolução');
  if(!ab)return;
  q('figure').innerHTML=grafico(g,m);
  listaRegs(q('.hist'),m);
}
function pintaVer(){
  const g=vendo&&ver(M,vendo);if(!g)return $('dVer').close();const fim=feita(g);
  txt($('d_c'),ver(C,g.cat)?.nome||'');txt($('d_t'),g.t);$('d_b').style.setProperty('--p',prog(g)*100);const so=g.metricas.some(m=>m.modo!=='texto')||passos(g).length;$('d_b').parentNode.hidden=!so;txt($('d_r'),(so&&!fim?Math.round(prog(g)*100)+'%. ':'')+ritmo(g));
  sinc($('d_mets'),g.metricas,criaMet,(e,m)=>pintaMet(e,m,g));
  const k=!fim&&!g.pausada&&checkpoint(g);$('v_chk').hidden=!conferir(g).length;txt($('n_novo'),medidas(g).length?'Registrar checkpoint':'Atualizar situação');$('n_prox').hidden=!k;txt($('n_prox'),k?k.t:'');
  sinc($('e_lista'),passos(g),()=>faz('<div class="et"><label><input type="checkbox"><span></span></label><button type="button" aria-label="Apagar passo">✕</button></div>'),(e,p)=>{e.querySelector('input').checked=!!p.f;txt(e.querySelector('span'),p.t)});
  for(const k of['como','porque']){txt($('d_'+k),g[k]||'');$('d_'+k).parentNode.hidden=!g[k]}
  txt($('pausar'),g.pausada?'Retomar meta':'Pausar meta');$('pausar').hidden=fim;$('concluir').hidden=fim&&!g.fim;txt($('concluir'),g.fim?'Reabrir meta':'Concluir meta');
}
function mostraVer(id){vendo=id;const l=medidas(ver(M,id));aberta=l.length===1?l[0].id:null;document.activeElement?.blur();pintaVer();mostra($('dVer'))}
$('d_mets').onclick=e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const mid=b.closest('.met').dataset.id,m=ver(M,vendo).metricas.find(m=>m.id===mid),a=b.dataset.a;
  if(a==='abre'){aberta=aberta===mid?null:mid;pintaVer()}else if(a==='chegou')chegou(vendo,mid);else if(a==='reg')abreChk(vendo,mid,+b.dataset.id);else soma(vendo,mid,m.atual+(a==='mais'?1:-1)*(m.passo||1));
};
$('d_mets').addEventListener('change',e=>{const mid=e.target.closest('.met').dataset.id,v=num(e.target.value);if(!vendo)return;if(Number.isFinite(v))soma(vendo,mid,v);const m=ver(M,vendo)?.metricas.find(m=>m.id===mid);if(m)e.target.value=fmt(m.atual)});
$('d_mets').onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.target.blur()};
$('d_edita').onclick=()=>{const id=vendo;$('dVer').close();abre(id)};
$('pausar').onclick=()=>{const id=vendo,g=ver(M,id);$('dVer').close();salva(M,id,{pausada:!g.pausada},1)};
$('concluir').onclick=()=>{const id=vendo,g=ver(M,id);$('dVer').close();salva(M,id,{fim:!g.fim,pausada:false},1);if(!g.fim)avisa('Meta concluída',()=>salva(M,id,{fim:false},1))};

function chegou(id,mid){
  const g=ver(M,id),antes=g.metricas,ja=feita(g);
  trocaMets(id,antes.map(m=>m.id!==mid?m:m.ok?{...m,ok:false}:{...comRegs(m,[...regs(m),{d:iso(hj()),v:m.alvo||m.atual}]),ok:true}),1);
  if(!antes.find(m=>m.id===mid).ok)avisa(!ja&&feita(ver(M,id))?'Meta concluída':'Alcançado',()=>trocaMets(id,antes,1));
}

/* Passos */
function marca(id,pid,f){const antes=passos(ver(M,id)),l=antes.map(p=>p.id===pid?{...p,f}:p);salva(M,id,{passos:l},1);if(f)avisa(l.every(p=>p.f)?'Todos os passos feitos':'Feito: '+l.find(p=>p.id===pid).t,()=>salva(M,id,{passos:antes},1))}
$('e_lista').addEventListener('change',e=>marca(vendo,e.target.closest('.et').dataset.id,e.target.checked));
$('e_lista').onclick=e=>{const b=e.target.closest('button');if(!b)return;const id=vendo,antes=passos(ver(M,id)),p=b.closest('.et').dataset.id;salva(M,id,{passos:antes.filter(x=>x.id!==p)},1);avisa('Passo apagado',()=>salva(M,id,{passos:antes},1))};
$('fPasso').onsubmit=e=>{e.preventDefault();const t=$('e_novo').value.trim();if(!t)return;salva(M,vendo,{passos:[...passos(ver(M,vendo)),{id:novoId(),t,f:false}]},1);$('e_novo').value='';$('e_novo').focus()};

/* Checkpoints: sem mid registra todas as medidas da meta; com mid e i corrige um registro */
let chk=null;
function abreChk(id,mid=null,i=null){
  const g=ver(M,id),l=mid?g.metricas.filter(m=>m.id===mid):conferir(g),p=mid?regs(l[0])[i]:null;chk={id,mid,i};
  txt($('ktit'),p?'Editar checkpoint':'Checkpoint');txt($('k_meta'),g.t);
  $('k_mets').replaceChildren(...l.map(m=>{
    const te=m.modo==='texto',e=faz('<label><span></span>'+(te?'<textarea rows="1" maxlength="300"></textarea>':'<input inputmode="decimal" autocomplete="off">')+'</label>'),x=e.lastChild;
    e.firstChild.textContent=te?m.nome+': como está hoje?':m.nome+(m.un?' ('+m.un+')':'');x.id='k_'+m.id;x.dataset.m=m.id;if(te){x.dataset.t=1;x.value=p?p.v:m.atual}else{x.placeholder='Último: '+fmt(m.atual);if(p)x.value=fmt(p.v)}return e}));
  $('k_d').value=p?p.d:iso(hj());$('k_d').max=iso(hj());$('k_n').value=p?.n||'';$('kerro').hidden=true;$('k_apaga').hidden=!p||regs(l[0]).length<2;mostra($('dChk'));$('k_mets').querySelector('input,textarea').focus();
}
const comRegs=(m,l)=>{l=regs({registros:l});return{...m,registros:l,atual:l.at(-1).v}};
function gravaChk(id,f,t){const g=ver(M,id),antes=g.metricas,ja=feita(g);trocaMets(id,antes.map(f),1);avisa(!ja&&feita(ver(M,id))?'Meta concluída':t,()=>trocaMets(id,antes,1))}
$('fChk').onsubmit=e=>{
  e.preventDefault();const er=(m,f)=>{$('kerro').textContent=m;$('kerro').hidden=false;f.focus()},cs=[...$('k_mets').querySelectorAll('input,textarea')],novos={};
  for(const c of cs){const te=c.dataset.t,t=c.value.trim();if(!t||te&&!chk.mid&&cs.length>1&&t===ver(M,chk.id).metricas.find(m=>m.id===c.dataset.m).atual)continue;if(te){novos[c.dataset.m]=t;continue}const v=num(t);if(!Number.isFinite(v))return er('Digite um número, como 81,5.',c);novos[c.dataset.m]=v}
  if(!Object.keys(novos).length)return er(cs.length>1?'Atualize pelo menos um item.':'Digite como está agora.',cs[0]);
  const d=$('k_d').value;if(!d||d>iso(hj()))return er('Escolha uma data até hoje.',$('k_d'));
  const{id,mid,i}=chk,n=$('k_n').value.trim();$('dChk').close();
  gravaChk(id,m=>{if(!(m.id in novos))return m;const l=regs(m),p={d,v:novos[m.id],...(n?{n}:{})};if(mid)l[i]=p;else l.push(p);return comRegs(m,l)},'Checkpoint salvo');
};
$('k_apaga').onclick=()=>{const{id,mid,i}=chk;$('dChk').close();gravaChk(id,m=>{if(m.id!==mid)return m;const l=regs(m);l.splice(i,1);return comRegs(m,l)},'Checkpoint apagado')};
$('n_novo').onclick=()=>abreChk(vendo);

/* Criar e editar */
const cartoes=()=>[...$('f_mets').children];
/* Cada cartao pode ser texto, numero ou contador, e a pessoa troca quando quiser */
function cartao(m){
  const e=faz('<div class="mcard"><div class="mh"><input data-k="nome" aria-label="Nome" maxlength="40" autocomplete="off"><button type="button" data-tira aria-label="Tirar">✕</button></div><div class="tp" role="group" aria-label="Como acompanhar"><button type="button" data-m="texto">Texto</button><button type="button" data-m="medir">Número</button><button type="button" data-m="somar">Contador</button></div><div class="fx"><label>Situação atual<textarea data-k="ta" rows="1" maxlength="300"></textarea></label><label>Objetivo<textarea data-k="tv" rows="1" maxlength="300"></textarea></label></div><div class="fn dois"><label><span class="ra"></span><input data-k="a" inputmode="decimal" autocomplete="off"></label><label>Objetivo<input data-k="alvo" inputmode="decimal" autocomplete="off"></label><label>Unidade<input data-k="un" maxlength="12" autocomplete="off" placeholder="opcional"></label><label class="pa">Cada toque soma<input data-k="passo" inputmode="decimal" autocomplete="off"></label></div></div>');
  const k=x=>e.querySelector('[data-k='+x+']'),te=m.modo==='texto',ar=areaForm(),ex=m.nova&&m.nome===ar.t[0];e._m=m;e.dataset.modo=m.modo;
  k('nome').value=m.nome||'';k('ta').placeholder=ex&&ar.de||'Como está hoje';k('tv').placeholder=ex&&ar.para||'Como quero que fique';
  if(te){k('ta').value=m.atual||'';k('tv').value=m.alvo||''}else if(!m.nova){k('a').value=fmt(m.modo==='somar'?m.atual:m.ini);k('alvo').value=fmt(m.alvo)}
  k('un').value=te?'':m.un||'';k('passo').value=fmt(m.passo||1);$('f_mets').append(e);ajCartao(e);return e;
}
function ajCartao(e){
  const m=e.dataset.modo,v=e._m,igual=!v.nova&&v.modo===m,k=x=>e.querySelector('[data-k='+x+']');
  e.querySelectorAll('.tp button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));
  e.querySelector('.fx').hidden=m!=='texto';e.querySelector('.fn').hidden=m==='texto';e.querySelector('.pa').hidden=m!=='somar';k('nome').placeholder=m==='texto'?'Situação':'Nome';
  txt(e.querySelector('.ra'),m==='somar'?'Já fiz':igual?'Comecei em':'Hoje');
  if(!v.nova&&v.modo!=='texto'&&m!=='texto')k('a').value=fmt(igual&&m==='medir'?v.ini:v.atual);else if(m==='somar'&&!k('a').value)k('a').value='0';else if(m==='medir'&&v.nova&&k('a').value==='0')k('a').value='';
}
const areaForm=()=>AREAS[areaDe(ver(C,$('f_cat').value))];
let verNum=false;
/* Nomes que a pessoa criou em outras metas da mesma categoria tambem viram sugestao */
function minhas(ar){
  const cid=$('f_cat').value,out=new Map(),tem=[...ar.t,...ar.m.map(x=>x[0])];
  for(const g of todos(M))if(g.cat===cid)for(const m of g.metricas)if(!tem.includes(m.nome)&&!NOMEUN[m.un]&&m.nome!=='Situação')out.set(m.nome,[m.nome,m.un||'',m.modo,m.passo]);
  return[...out.values()];
}
function sugere(){
  const ar=areaForm(),tem=cartoes().map(e=>e.querySelector('[data-k=nome]').value.trim()),fora=x=>!tem.includes(x[0]),meus=minhas(ar).filter(fora),abre=ar.num||verNum;$('f_t').placeholder=ar.ex;
  const l=[...ar.t.map(n=>[n,'','texto']).filter(fora),...meus,...(abre?ar.m.filter(fora):[])].map(x=>['+ '+x[0],x]);
  l.unshift(['+ Escrever',['','','texto']]);if(ar.m.length)l.push(abre?['+ Outro número',['','','medir']]:['Usar números',null]);
  $('f_sug').replaceChildren(...l.map(([t,x])=>{const b=faz('<button type="button"></button>');b.textContent=t;b._x=x;return b}));
  $('l_cada').hidden=!cartoes().some(e=>e.dataset.modo!=='somar');
}
$('f_sug').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;if(!b._x){verNum=true;return sugere()}
  const[nome,un,modo,passo]=b._x,c=cartao({id:novoId(),nova:1,nome,un,modo:modo||'medir',passo:passo||1});sugere();
  c.querySelector('[data-k='+(modo==='texto'?'ta':nome?'a':'nome')+']').focus();
};
$('f_mets').onclick=e=>{
  const c=e.target.closest('.mcard');if(e.target.closest('[data-tira]')){c.remove();return sugere()}
  const m=e.target.closest('[data-m]')?.dataset.m;if(m&&m!==c.dataset.modo){c.dataset.modo=m;ajCartao(c);sugere()}
};
$('f_mets').addEventListener('change',e=>{if(e.target.dataset.k==='nome')sugere()});
/* Em categorias de texto a meta ja abre com um cartao para escrever */
const vazio=e=>['ta','tv','alvo'].every(k=>!e.querySelector('[data-k='+k+']').value.trim());
function padrao(){const ar=areaForm();if(!ar.num&&!cartoes().length)cartao({id:novoId(),nova:1,nome:ar.t[0],modo:'texto'})}
$('f_cat').onchange=()=>{const ar=areaForm(),ns=[...ar.t,...ar.m.map(x=>x[0])];verNum=false;if(editando==='nova'){cartoes().forEach(e=>{if(e._m.nova&&vazio(e)&&(ar.num||!ns.includes(e._m.nome)||e.dataset.modo==='texto'))e.remove()});padrao()}sugere()};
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
  p('cat',g?.cat||cat||cats[0].id);if(!$('f_cat').value)p('cat',cats[0].id);p('t',g?.t);p('prazo',g?.prazo||'2027-12-31');p('como',g?.como);p('porque',g?.porque);verNum=false;$('mais').open=!!(g?.como||g?.porque);
  p('cada',String(g?.cada??30));if(!$('f_cada').value)p('cada','30');
  $('f_mets').replaceChildren();if(g)g.metricas.forEach(cartao);else padrao();$('f_passos').replaceChildren();(g?passos(g):[]).forEach(linhaPasso);
  sugere();mostra($('dMeta'));
}
$('fMeta').onsubmit=e=>{
  e.preventDefault();const x=k=>$('f_'+k).value.trim(),velha=editando==='nova'?null:ver(M,editando),hoje=iso(hj());
  const er=(el,m)=>{$('erro').textContent=m;$('erro').hidden=false;el.focus();$('erro').scrollIntoView({block:'center'})};
  if(!x('t'))return er($('f_t'),'Escreva a meta.');
  const metricas=[];
  for(const c of cartoes()){
    const k=n=>c.querySelector('[data-k='+n+']'),v=c._m,modo=c.dataset.modo,igual=!v.nova&&v.modo===modo;
    if(modo==='texto'){
      const at=k('ta').value.trim(),alvo=k('tv').value.trim(),m={id:v.id,nome:k('nome').value.trim()||'Situação',modo,alvo};if(!at&&!alvo)continue;
      let l=igual?regs(v):[];if(!l.length||l.at(-1).v!==at)l=at?[...l,{d:hoje,v:at}]:l;
      metricas.push({...m,ini:igual?v.ini:at,atual:at,registros:l,ok:igual&&!!v.ok&&v.alvo===alvo});continue;
    }
    const nome=k('nome').value.trim(),un=k('un').value.trim(),a=num(k('a').value),alvo=num(k('alvo').value),passo=num(k('passo').value||'1');
    if(!nome)return er(k('nome'),'Dê um nome para o número.');
    if(!Number.isFinite(a)||modo==='somar'&&a<0)return er(k('a'),nome+(modo==='somar'?': coloque quanto você já fez, em número.':': coloque o valor em número, ou troque para Texto.'));
    if(!Number.isFinite(alvo))return er(k('alvo'),nome+': coloque o objetivo em número, ou troque para Texto.');
    if(modo==='somar'&&alvo<=0)return er(k('alvo'),nome+': o objetivo precisa ser maior que zero.');
    if(modo==='medir'&&alvo===a)return er(k('alvo'),nome+': o objetivo precisa ser diferente do valor de partida.');
    if(modo==='somar'&&!(passo>0))return er(k('passo'),nome+': cada toque precisa somar mais que zero.');
    const m={id:v.id,nome,un,modo,alvo};
    if(modo==='somar')Object.assign(m,{ini:0,atual:a,passo});else Object.assign(m,{ini:a,atual:igual?v.atual:a,registros:igual?v.registros:[{d:hoje,v:a}]});
    metricas.push(m);
  }
  const ps=passosForm();
  if(!x('prazo'))return er($('f_prazo'),'Escolha um prazo.');
  const g={t:x('t'),cat:x('cat'),prazo:x('prazo'),como:x('como'),porque:x('porque'),sit:'',cada:+x('cada'),metricas,passos:ps};
  if(!velha)salva(M,novoId(),{...g,fim:false,pausada:false,criado:hoje,ordem:Date.now()},1);else salva(M,editando,g,1);
  $('dMeta').close();
};
$('apagar').onclick=()=>{const id=editando,g=ver(M,id);$('dMeta').close();salva(M,id,{_x:1},1);avisa('Meta apagada',()=>salva(M,id,g,1))};
$('nova').onclick=()=>abre(null);

/* Categorias */
function pintaCats(){
  const usa=todos(M);
  sinc($('cats'),todos(C),()=>faz('<div class="linha cat"><input aria-label="Nome da categoria" maxlength="30" autocomplete="off"><label>Sugestões<select></select></label><button type="button">Apagar</button></div>'),(e,c)=>{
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
