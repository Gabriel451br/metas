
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
const ver=(L,id)=>{const o={...L.base[id],...L.indo[id],...L.fila[id]};return o._x?null:o};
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

/* Contas. Tipos: contar (soma a cada toque), nivel (medição com checkpoints), etapas (situação e próximos passos) */
const regs=g=>[...(g.registros||[{d:g.criado||iso(hj()),v:g.atual}])].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
const passos=g=>g.passos||[];
const prog=g=>{
  if(g.tipo==='etapas')return g.fim?1:passos(g).length?passos(g).filter(p=>p.f).length/passos(g).length:0;
  const i=g.tipo==='nivel'?+g.ini||0:0,d=g.alvo-i;return d?Math.max(0,Math.min(1,(g.atual-i)/d)):0};
const feita=g=>g.tipo==='etapas'?!!g.fim:prog(g)>=1;
const val=(g,v)=>{const u=g.un||'';return u==='R$'?'R$ '+(+v).toLocaleString('pt-BR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2}):fmt(v)+(u?(u==='%'?'':' ')+u:'')};
const plural=(n,a,b)=>n+' '+(n===1?a:b);
function checkpoint(g){
  if(!g.cada)return null;const l=regs(g),u=dia(l[l.length-1].d);u.setDate(u.getDate()+ +g.cada);const n=dif(hj(),u);
  return{n,t:n<=0?'Hora do checkpoint':n===1?'Checkpoint amanhã':'Checkpoint em '+n+' dias'};
}
function ritmo(g){
  const dias=dif(hj(),dia(g.prazo)),ate='até '+curta(g.prazo);
  if(feita(g))return['Meta concluída'];
  if(g.pausada)return['Pausada'];
  if(dias<0)return['O prazo venceu em '+curta(g.prazo),1];
  if(g.tipo==='etapas'){const n=passos(g).length,f=passos(g).filter(p=>p.f).length;return[(n?f+' de '+plural(n,'passo','passos')+', ':'')+ate]}
  const falta=Math.round(Math.abs(g.alvo-g.atual)*100)/100;
  if(g.tipo==='nivel')return[(falta===1?'Falta ':'Faltam ')+(g.un==='%'?plural(fmt(falta),'ponto','pontos').replace(/^1 pontos/,'1 ponto'):val(g,falta))+' '+ate];
  const fa=falta===1?'Falta ':'Faltam ';
  if(dias<14)return[fa+fmt(falta)+(dias?' em '+plural(dias,'dia','dias'):' hoje')];
  const sem=falta/(dias/7),cada=dias/falta;
  const r=sem>=1?fmt(Math.ceil(sem-1e-9))+' por semana':cada>=61?'1 a cada '+Math.floor(cada/30.4)+' meses':cada>=14?'1 a cada '+Math.floor(cada/7)+' semanas':'1 por semana';
  const tot=dif(dia(g.criado||iso(hj())),dia(g.prazo)),esp=tot>0?1-dias/tot:0;
  return prog(g)<esp-.1?['Atrás do ritmo: agora '+r+' '+ate,1]:[r[0].toUpperCase()+r.slice(1)+' '+ate];
}

/* Tela */
const faz=h=>{const t=document.createElement('template');t.innerHTML=h;return t.content.firstElementChild};
const txt=(e,t)=>{if(e.textContent!==t)e.textContent=t};
function sinc(pai,itens,cria,muda){
  const tem=new Map([...pai.children].map(e=>[e.dataset.id,e]));
  itens.forEach((o,i)=>{let e=tem.get(o.id);if(!e){e=cria();e.dataset.id=o.id}tem.delete(o.id);if(pai.children[i]!==e)pai.insertBefore(e,pai.children[i]||null);muda(e,o)});
  tem.forEach(e=>e.remove());
}
const D={contar:'M12 7v10M7 12h10',nivel:'M6 14l4-4 3 3 5-6',etapas:'M8 12.500l3 3 5.500-6',feita:'M7 12.500l3.500 3.500 7-7.500',volta:'M10 8l6 4-6 4z'};
const media=a=>a.length?a.reduce((s,g)=>s+prog(g),0)/a.length:0;
const quando=s=>{const d=dia(s);return d.getDate()+' '+d.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')+(d.getFullYear()===hj().getFullYear()?'':' '+d.getFullYear())};
function resumoLinha(g,mal){
  const fim=feita(g)||g.pausada,venceu=dif(hj(),dia(g.prazo))<0,prazo=venceu?'prazo vencido':'até '+quando(g.prazo);
  if(g.tipo==='nivel'){const k=!fim&&checkpoint(g);return[val(g,g.atual)+' → '+val(g,g.alvo)+(fim?'':' · '+(venceu?prazo:k?k.t[0].toLowerCase()+k.t.slice(1):prazo)),!!k&&k.n<=0]}
  if(g.tipo==='etapas'){const n=passos(g).length,p=passos(g).find(p=>!p.f);return[fim?(n?plural(n,'passo','passos'):prazo):venceu?prazo:p?'Próximo: '+p.t:n?'Passos feitos. Qual é o próximo?':'Adicione o próximo passo']}
  return[fmt(g.atual)+' de '+fmt(g.alvo)+(g.ind?' '+g.ind:'')+(fim?'':' · '+(mal&&!venceu?'atrás do ritmo':prazo))];
}
function item(e,g){
  const ok=feita(g),[,mal]=ritmo(g),a=e.querySelector('.anel'),p=prog(g)*100,[sub,forte]=resumoLinha(g,mal);
  e.className='item'+(ok?' feita':'')+(ok||g.pausada?' apagada':'')+(forte?' vez':'');
  txt(e.querySelector('b'),g.t);txt(e.querySelector('.abre span'),sub);
  const v=e.querySelector('.v');v.setAttribute('stroke-dasharray',p+' 100');v.style.opacity=p?1:0;
  e.querySelector('.ic path').setAttribute('d',ok?D.feita:g.pausada?D.volta:D[g.tipo]||D.contar);
  const px=g.tipo==='etapas'&&passos(g).find(p=>!p.f);
  a.setAttribute('aria-label',(ok?'Concluída, ver ':g.pausada?'Retomar ':g.tipo==='nivel'?'Registrar checkpoint em ':g.tipo==='etapas'?(px?'Marcar como feito: '+px.t+', em ':'Ver passos de '):'Somar '+fmt(g.passo||1)+' em ')+g.t);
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
    sinc(e.lastChild,x.l,()=>faz('<div class="item"><button type="button" class="abre"><b></b><span></span></button><button type="button" class="anel"><svg class="r" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><circle class="v" cx="24" cy="24" r="22" pathLength="100"/></svg><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="position:relative"><path/></svg></button></div>'),item)});
  $('vazio').hidden=!!l.length;
  if($('dVer').open)pintaVer();if($('dCats').open)pintaCats();
}
$('filtro').onclick=e=>{const b=e.target.closest('button');if(b){cat=b.dataset.id||null;pinta()}};
$('vazio').querySelector('button').onclick=()=>abre(null);
const muda=(id,v)=>{const g=ver(M,id),antes=g.atual,ja=feita(g);v=Math.max(0,Math.round(v*100)/100);if(v===antes)return;salva(M,id,{atual:v});
  const ok=!ja&&feita(ver(M,id));avisa(ok?'Meta concluída':fmt(v)+' de '+fmt(g.alvo),()=>salva(M,id,{atual:antes}))};
$('lista').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const id=b.closest('.item').dataset.id,g=ver(M,id);if(!g)return;
  if(b.className==='abre'||feita(g)&&!g.pausada)return mostraVer(id);
  if(g.pausada)return salva(M,id,{pausada:false});
  if(g.tipo==='nivel')return abreChk(id);
  if(g.tipo==='etapas'){const p=passos(g).find(p=>!p.f);return p?marca(id,p.id,true):mostraVer(id)}
  muda(id,g.atual+(g.passo||1));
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
function grafico(g){
  const l=regs(g),W=340,H=150,a=18,b=W-18,c=30,e=H-30,t0=dia(g.criado&&g.criado<l[0].d?g.criado:l[0].d),t1=new Date(Math.max(dia(g.prazo),dia(l[l.length-1].d),+t0+864e5));
  const vs=[...l.map(x=>x.v),g.ini,g.alvo],mi=Math.min(...vs),ma=Math.max(...vs),x=d=>a+(b-a)*(dia(d)-t0)/(t1-t0),y=v=>ma===mi?(c+e)/2:e-(e-c)*(v-mi)/(ma-mi);
  const sobe=g.alvo>=g.ini,ult=l[l.length-1],ya=y(g.alvo),yi=y(g.ini);
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Evolução dos checkpoints até o objetivo"><path class="plano" d="M'+a+' '+yi+'L'+b+' '+ya+'"/><path class="real" d="'+l.map((p,k)=>(k?'L':'M')+x(p.d)+' '+y(p.v)).join('')+'"/>'+l.map((p,k)=>'<circle cx="'+x(p.d)+'" cy="'+y(p.v)+'" r="'+(k===l.length-1?5:3)+'"/>').join('')+'<circle class="alvo" cx="'+b+'" cy="'+ya+'" r="5"/><text x="'+(b+6)+'" y="'+(ya+(sobe?-12:22))+'" text-anchor="end">'+esc(val(g,g.alvo))+'</text><text x="'+(a-6)+'" y="'+(yi+(sobe?22:-12))+'">'+esc(val(g,g.ini))+'</text></svg>';
}
function pintaVer(){
  const g=vendo&&ver(M,vendo);if(!g)return $('dVer').close();const tp=g.tipo||'contar',fim=feita(g);
  txt($('d_c'),ver(C,g.cat)?.nome||'');txt($('d_t'),g.t);
  $('v_contar').hidden=tp!=='contar';$('v_nivel').hidden=$('v_hist').hidden=tp!=='nivel';$('v_etapas').hidden=tp!=='etapas';
  $('d_b').style.setProperty('--p',prog(g)*100);txt($('d_r'),ritmo(g)[0]);
  if(tp==='contar'){
    if(document.activeElement!==$('d_v'))$('d_v').value=fmt(g.atual);txt($('d_de'),'de '+fmt(g.alvo)+(g.ind?' '+g.ind:''));
    const s=fmt(g.passo||1);$('d_menos').setAttribute('aria-label','Tirar '+s);$('d_mais').setAttribute('aria-label','Somar '+s);
  }else if(tp==='nivel'){
    txt($('n_ini'),val(g,g.ini));txt($('n_atual'),val(g,g.atual));txt($('n_alvo'),val(g,g.alvo));$('graf').innerHTML=grafico(g);
    const k=!fim&&!g.pausada&&checkpoint(g);$('n_prox').hidden=!k;txt($('n_prox'),k?k.t:'');
    const l=regs(g).map((p,i,a)=>({...p,id:String(i),dif:i?Math.round((p.v-a[i-1].v)*100)/100:null})).reverse();
    sinc($('hist'),l,()=>faz('<button type="button" class="reg"><span></span><b></b><em></em><small></small></button>'),(e,p)=>{
      txt(e.children[0],quando(p.d));txt(e.children[1],val(g,p.v));txt(e.children[2],p.dif===null?'início':p.dif===0?'igual':(p.dif>0?'+':'−')+fmt(Math.abs(p.dif)));txt(e.children[3],p.n||'');e.children[3].hidden=!p.n});
  }else{
    if(document.activeElement!==$('e_sit'))$('e_sit').value=g.sit||'';
    sinc($('e_lista'),passos(g),()=>faz('<div class="et"><label><input type="checkbox"><span></span></label><button type="button" aria-label="Apagar passo">✕</button></div>'),(e,p)=>{e.querySelector('input').checked=!!p.f;txt(e.querySelector('span'),p.t)});
  }
  for(const k of['como','porque']){txt($('d_'+k),g[k]||'');$('d_'+k).parentNode.hidden=!g[k]}
  txt($('pausar'),g.pausada?'Retomar meta':'Pausar meta');$('pausar').hidden=fim;$('concluir').hidden=tp!=='etapas';txt($('concluir'),g.fim?'Reabrir meta':'Concluir meta');
}
function mostraVer(id){vendo=id;document.activeElement?.blur();pintaVer();mostra($('dVer'))}
$('d_mais').onclick=()=>{const g=ver(M,vendo);muda(vendo,g.atual+(g.passo||1))};
$('d_menos').onclick=()=>{const g=ver(M,vendo);muda(vendo,g.atual-(g.passo||1))};
$('d_v').onchange=e=>{const v=num(e.target.value);if(vendo&&Number.isFinite(v))muda(vendo,v);const g=vendo&&ver(M,vendo);if(g)e.target.value=fmt(g.atual)};
$('d_v').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('d_edita').onclick=()=>{const id=vendo;$('dVer').close();abre(id)};
$('pausar').onclick=()=>{const id=vendo,g=ver(M,id);$('dVer').close();salva(M,id,{pausada:!g.pausada},1)};
$('concluir').onclick=()=>{const id=vendo,g=ver(M,id);$('dVer').close();salva(M,id,{fim:!g.fim,pausada:false},1);if(!g.fim)avisa('Meta concluída',()=>salva(M,id,{fim:false},1))};

/* Passos */
function marca(id,pid,f){const antes=passos(ver(M,id)),l=antes.map(p=>p.id===pid?{...p,f}:p);salva(M,id,{passos:l},1);if(f)avisa(l.every(p=>p.f)?'Todos os passos feitos':'Feito: '+l.find(p=>p.id===pid).t,()=>salva(M,id,{passos:antes},1))}
$('e_lista').addEventListener('change',e=>marca(vendo,e.target.closest('.et').dataset.id,e.target.checked));
$('e_lista').onclick=e=>{const b=e.target.closest('button');if(!b)return;const id=vendo,antes=passos(ver(M,id)),p=b.closest('.et').dataset.id;salva(M,id,{passos:antes.filter(x=>x.id!==p)},1);avisa('Passo apagado',()=>salva(M,id,{passos:antes},1))};
$('fPasso').onsubmit=e=>{e.preventDefault();const t=$('e_novo').value.trim();if(!t)return;salva(M,vendo,{passos:[...passos(ver(M,vendo)),{id:novoId(),t,f:false}]},1);$('e_novo').value='';$('e_novo').focus()};
$('e_sit').onchange=e=>{if(vendo)salva(M,vendo,{sit:e.target.value.trim()},1)};

/* Checkpoints: i é a posição na lista em ordem de data, ou null para um novo */
let chk=null;
function abreChk(id,i=null,r){
  const g=ver(M,id),p=i===null?null:regs(g)[i];chk={id,i};
  txt($('ktit'),p?'Editar checkpoint':'Checkpoint');txt($('k_meta'),g.t+(p?'':'. Último: '+val(g,g.atual)));$('k_rot').firstChild.textContent='Como está agora?'+(g.un?' ('+g.un+')':'');
  $('k_v').value=r?.v??(p?fmt(p.v):'');$('k_d').value=r?.d??(p?p.d:iso(hj()));$('k_d').max=iso(hj());$('k_n').value=r?.n??(p?.n||'');$('kerro').hidden=true;$('k_apaga').hidden=!p||regs(g).length<2;mostra($('dChk'));$('k_v').focus();
}
function gravaRegs(id,l,t){
  const g=ver(M,id),antes={registros:regs(g),atual:g.atual},ja=feita(g);l=regs({registros:l});salva(M,id,{registros:l,atual:l[l.length-1].v},1);
  avisa(!ja&&feita(ver(M,id))?'Meta concluída':t,()=>salva(M,id,antes,1));
}
$('fChk').onsubmit=e=>{
  e.preventDefault();const v=num($('k_v').value),d=$('k_d').value,er=(m,f)=>{$('kerro').textContent=m;$('kerro').hidden=false;$(f).focus()};
  if(!Number.isFinite(v))return er('Digite um número, como 81,5.','k_v');
  if(!d||d>iso(hj()))return er('Escolha uma data até hoje.','k_d');
  const{id,i}=chk,l=regs(ver(M,id)),n=$('k_n').value.trim(),p={d,v,...(n?{n}:{})};
  if(i===null)l.push(p);else l[i]=p;$('dChk').close();gravaRegs(id,l,'Checkpoint salvo');
};
$('k_apaga').onclick=()=>{const{id,i}=chk,l=regs(ver(M,id));l.splice(i,1);$('dChk').close();gravaRegs(id,l,'Checkpoint apagado')};
$('n_novo').onclick=()=>abreChk(vendo);
$('hist').onclick=e=>{const b=e.target.closest('.reg');if(b)abreChk(vendo,+b.dataset.id)};

/* Criar e editar */
const TIPOS={nivel:['Para peso, gordura ou salário. Você registra como está de tempos em tempos.','Pesar 83 kg'],etapas:['Para cursos e projetos. Você anota a situação e marca os próximos passos.','Concluir o curso de Python'],contar:['Para treinos, livros ou questões. Cada toque soma.','Ler 12 livros']};
const tipoAgora=()=>document.querySelector('[name=tipo]:checked').value;
function ajusta(){
  const t=tipoAgora();document.querySelectorAll('[data-tipo]').forEach(e=>e.hidden=e.dataset.tipo!==t);
  txt($('dica'),TIPOS[t][0]);$('f_t').placeholder=TIPOS[t][1];
  const g=editando&&editando!=='nova'&&ver(M,editando);txt($('l_mi').firstChild,g&&g.tipo==='nivel'?'Comecei em':'Situação atual');
}
function linhaPasso(p){const e=faz('<div class="linha"><input aria-label="Passo" maxlength="200" autocomplete="off"><button type="button" aria-label="Tirar passo">✕</button></div>');e.dataset.id=p.id;e.dataset.f=p.f?1:'';e.firstChild.value=p.t;$('f_passos').append(e);return e.firstChild}
const passosForm=()=>[...$('f_passos').children].map(e=>({id:e.dataset.id,t:e.firstChild.value.trim(),f:!!e.dataset.f})).filter(p=>p.t);
$('f_mais').onclick=()=>linhaPasso({id:novoId(),t:'',f:false}).focus();
$('f_passos').onclick=e=>{if(e.target.closest('button'))e.target.closest('.linha').remove()};
$('f_passos').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(e.target.value.trim())$('f_mais').click()}};
$('uns').onclick=e=>{if(e.target.tagName==='BUTTON')$('f_un').value=e.target.textContent};
function abre(id){
  const cats=todos(C),g=id&&ver(M,id);if(id&&!g)return;
  if(!cats.length){abreCats();return avisa('Crie uma categoria antes.')}
  editando=id||'nova';$('dtit').textContent=id?'Editar meta':'Nova meta';$('apagar').hidden=!id;$('erro').hidden=true;
  $('f_cat').replaceChildren(...cats.map(c=>new Option(c.nome,c.id)));
  const tp=g?g.tipo||'contar':'nivel',s=n=>n==null?'':fmt(n),p=(k,v)=>$('f_'+k).value=v??'';$('t_'+tp).checked=true;
  p('t',g?.t);p('cat',g?.cat||cat||cats[0].id);p('prazo',g?.prazo||'2027-12-31');p('como',g?.como);p('porque',g?.porque);$('mais').open=!!(g?.como||g?.porque);
  p('mini',!g?'':tp==='nivel'?s(g.ini):s(g.atual));p('malvo',s(g?.alvo));p('un',g?.un);p('cada',String(g?.cada??30));if(!$('f_cada').value)p('cada','30');
  p('alvo',s(g?.alvo));p('ind',g?.ind);p('atual',s(g?.atual||0));p('passo',s(g?.passo||1));
  p('sit',g?.sit);$('f_passos').replaceChildren();(g&&passos(g).length?passos(g):[{id:novoId(),t:'',f:false}]).forEach(linhaPasso);
  ajusta();mostra($('dMeta'));
}
$('fMeta').addEventListener('change',e=>{if(e.target.name==='tipo')ajusta()});
$('fMeta').onsubmit=e=>{
  e.preventDefault();const tipo=tipoAgora(),x=k=>$('f_'+k).value.trim(),velha=editando==='nova'?null:ver(M,editando);
  const er=(k,m)=>{$('erro').textContent=m;$('erro').hidden=false;$('dMeta').scrollTop=0;$('f_'+k).focus()};
  const g={tipo,t:x('t'),cat:x('cat'),prazo:x('prazo'),como:x('como'),porque:x('porque')};
  if(!g.t)return er('t','Escreva a meta.');
  if(tipo==='nivel'){
    const i=num(x('mini')),a=num(x('malvo')),ja=velha?.tipo==='nivel';
    if(!Number.isFinite(i))return er('mini',ja?'O ponto de partida precisa ser um número.':'Coloque como está hoje, em número.');
    if(!Number.isFinite(a))return er('malvo','O objetivo precisa ser um número.');
    if(i===a)return er('malvo','O objetivo precisa ser diferente da situação atual.');
    Object.assign(g,{alvo:a,ini:i,un:x('un'),cada:+x('cada')});
    if(!ja)Object.assign(g,{atual:i,registros:[{d:iso(hj()),v:i}]});
  }else if(tipo==='contar'){
    const a=num(x('alvo')),v=num(x('atual')||'0'),p=num(x('passo')||'1');
    if(!(a>0))return er('alvo','O alvo precisa ser um número maior que zero.');
    if(!(v>=0))return er('atual','O quanto você já fez precisa ser um número.');
    if(!(p>0))return er('passo','Cada toque precisa somar mais que zero.');
    Object.assign(g,{alvo:a,ind:x('ind'),atual:v,passo:p,ini:0});
  }else Object.assign(g,{sit:x('sit'),passos:passosForm(),fim:velha?.tipo==='etapas'&&!!velha.fim});
  if(!g.prazo)return er('prazo','Escolha um prazo.');
  if(!velha)salva(M,novoId(),{...g,pausada:false,criado:iso(hj()),ordem:Date.now()},1);else salva(M,editando,g,1);
  $('dMeta').close();
};
$('apagar').onclick=()=>{const id=editando,g=ver(M,id);$('dMeta').close();salva(M,id,{_x:1},1);avisa('Meta apagada',()=>salva(M,id,g,1))};
$('nova').onclick=()=>abre(null);

/* Categorias */
function pintaCats(){
  const usa=todos(M);
  sinc($('cats'),todos(C),()=>faz('<div class="linha"><input aria-label="Nome da categoria" maxlength="30" autocomplete="off"><button type="button">Apagar</button></div>'),(e,c)=>{
    const[a,x]=e.children,n=usa.filter(g=>g.cat===c.id).length;a.id='nome_'+c.id;if(document.activeElement!==a)a.value=c.nome;x.disabled=!!n;txt(x,n?n+(n===1?' meta':' metas'):'Apagar')});
}
function abreCats(){pintaCats();mostra($('dCats'))}
$('abreCats').onclick=abreCats;
$('cats').addEventListener('change',e=>{const id=e.target.closest('.linha').dataset.id,c=ver(C,id),n=e.target.value.trim();if(!c)return;if(n)salva(C,id,{nome:n});else e.target.value=c.nome});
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
