
const $=i=>document.getElementById(i),fmt=n=>(+n||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const num=s=>{s=String(s).trim().replace(/\s|%|R\$/g,'');if(!s)return NaN;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return Number(s)};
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

/* Contas */
const prog=g=>{const i=g.tipo==='nivel'?+g.ini||0:0,d=g.alvo-i;return d?Math.max(0,Math.min(1,(g.atual-i)/d)):0};
const feita=g=>prog(g)>=1;
function ritmo(g){
  const falta=Math.abs(g.alvo-g.atual),dias=dif(hj(),dia(g.prazo)),ate='até '+curta(g.prazo);
  if(feita(g))return['Meta concluída'];
  if(g.pausada)return['Pausada'];
  if(dias<0)return['O prazo venceu em '+curta(g.prazo),1];
  if(g.tipo==='nivel')return['De '+fmt(g.atual)+' para '+fmt(g.alvo)+' '+ate];
  const fa=falta===1?'Falta ':'Faltam ';
  if(dias<14)return[fa+fmt(falta)+(dias?' em '+dias+(dias===1?' dia':' dias'):' hoje')];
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
const D={mais:'M12 7v10M7 12h10',nivel:'M8 16l1-3 6-6 2 2-6 6z',feita:'M7 12.500l3.500 3.500 7-7.500',volta:'M10 8l6 4-6 4z'};
const media=a=>a.length?a.reduce((s,g)=>s+prog(g),0)/a.length:0;
const quando=s=>{const d=dia(s);return d.getDate()+' '+d.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')+(d.getFullYear()===hj().getFullYear()?'':' '+d.getFullYear())};
function item(e,g){
  const ok=feita(g),[r,mal]=ritmo(g),a=e.querySelector('.anel'),p=prog(g)*100;
  e.className='item'+(ok?' feita':'')+(ok||g.pausada?' apagada':'');
  txt(e.querySelector('b'),g.t);
  txt(e.querySelector('.abre span'),fmt(g.atual)+' de '+fmt(g.alvo)+(ok||g.pausada?'':mal?(dif(hj(),dia(g.prazo))<0?' · prazo vencido':' · atrás do ritmo'):' · até '+quando(g.prazo)));
  const v=e.querySelector('.v');v.setAttribute('stroke-dasharray',p+' 100');v.style.opacity=p?1:0;
  e.querySelector('.ic path').setAttribute('d',ok?D.feita:g.pausada?D.volta:g.tipo==='nivel'?D.nivel:D.mais);
  a.setAttribute('aria-label',(ok?'Concluída, ver ':g.pausada?'Retomar ':g.tipo==='nivel'?'Atualizar ':'Somar '+fmt(g.passo||1)+' em ')+g.t);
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
const muda=(id,v)=>{const g=ver(M,id),antes=g.atual,ja=feita(g);v=Math.round(v*100)/100;if(g.tipo!=='nivel')v=Math.max(0,v);if(v===antes)return;salva(M,id,{atual:v});
  const ok=!ja&&feita(ver(M,id));avisa(ok?'Meta concluída':fmt(v)+' de '+fmt(g.alvo),()=>salva(M,id,{atual:antes}))};
$('lista').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const id=b.closest('.item').dataset.id,g=ver(M,id);if(!g)return;
  if(b.className==='abre'||feita(g)&&!g.pausada)return mostraVer(id);
  if(g.pausada)return salva(M,id,{pausada:false});
  if(g.tipo==='nivel'){mostraVer(id);$('d_v').focus();return $('d_v').select()}
  muda(id,g.atual+(g.passo||1));
};

/* Avisos com desfazer */
let ta;function avisa(t,volta){const a=$('aviso'),b=a.querySelector('button');(document.querySelector('dialog[open]')||document.body).append(a);a.querySelector('span').textContent=t;b.hidden=!volta;b.onclick=()=>{a.hidden=true;volta()};a.hidden=false;clearTimeout(ta);ta=setTimeout(()=>a.hidden=true,4000)}

/* Janelas */
const mostra=d=>{if(!d.open)d.showModal();d.scrollTop=0;document.body.classList.add('lock')};
document.querySelectorAll('dialog').forEach(d=>{
  d.addEventListener('close',()=>{if(!document.querySelector('dialog[open]')){document.body.classList.remove('lock');document.body.append($('aviso'))}if(d.id==='dMeta')editando=null;if(d.id==='dVer')vendo=null});
  d.addEventListener('click',e=>{if(e.target.closest('[data-fecha]')||(e.target===d&&d.id!=='dMeta'))d.close()})});

/* Ver uma meta */
function pintaVer(){
  const g=vendo&&ver(M,vendo);if(!g)return $('dVer').close();
  txt($('d_c'),ver(C,g.cat)?.nome||'');txt($('d_t'),g.t);if(document.activeElement!==$('d_v'))$('d_v').value=fmt(g.atual);
  txt($('d_de'),'de '+fmt(g.alvo)+(g.ind?' '+g.ind:''));$('d_b').style.setProperty('--p',prog(g)*100);txt($('d_r'),ritmo(g)[0]);
  for(const k of['como','porque']){txt($('d_'+k),g[k]||'');$('d_'+k).parentNode.hidden=!g[k]}
  const s=fmt(g.passo||1);$('d_menos').setAttribute('aria-label','Tirar '+s);$('d_mais').setAttribute('aria-label','Somar '+s);txt($('pausar'),g.pausada?'Retomar meta':'Pausar meta');
}
function mostraVer(id){vendo=id;$('d_v').blur();pintaVer();mostra($('dVer'))}
$('d_mais').onclick=()=>{const g=ver(M,vendo);muda(vendo,g.atual+(g.passo||1))};
$('d_menos').onclick=()=>{const g=ver(M,vendo);muda(vendo,g.atual-(g.passo||1))};
$('d_v').onchange=e=>{const v=num(e.target.value);if(vendo&&Number.isFinite(v))muda(vendo,v);const g=vendo&&ver(M,vendo);if(g)e.target.value=fmt(g.atual)};
$('d_v').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('d_edita').onclick=()=>{const id=vendo;$('dVer').close();abre(id)};
$('pausar').onclick=()=>{const id=vendo,g=ver(M,id);$('dVer').close();salva(M,id,{pausada:!g.pausada},1)};

/* Criar e editar */
const CAMPOS=['t','ind','alvo','atual','passo','ini','como','porque','prazo','cat'];
const le=()=>({tipo:$('f_nivel').checked?'nivel':'contar',...Object.fromEntries(CAMPOS.map(k=>[k,$('f_'+k).value]))});
const ajusta=()=>{$('l_ini').hidden=!$('f_nivel').checked};
function abre(id,rasc){
  const cats=todos(C),g=id&&ver(M,id);if(id&&!g)return;
  if(!cats.length){abreCats();return avisa('Crie uma categoria antes.')}
  editando=id||'nova';$('dtit').textContent=id?'Editar meta':'Nova meta';$('apagar').hidden=!id;$('erro').hidden=true;$('mais').open=false;
  $('f_cat').replaceChildren(...cats.map(c=>new Option(c.nome,c.id)));
  const s=n=>fmt(n||0),o=rasc||(g?{...g,alvo:s(g.alvo),atual:s(g.atual),passo:s(g.passo||1),ini:s(g.ini)}:{tipo:'contar',cat:cat||cats[0].id,atual:'0',passo:'1',ini:'0',prazo:'2027-12-31'});
  $('f_nivel').checked=o.tipo==='nivel';$('f_contar').checked=o.tipo!=='nivel';CAMPOS.forEach(k=>$('f_'+k).value=o[k]??'');ajusta();mostra($('dMeta'));
}
$('fMeta').addEventListener('input',ajusta);
$('fMeta').onsubmit=e=>{
  e.preventDefault();const o=le(),nv=o.tipo==='nivel',g={...o,t:o.t.trim(),ind:o.ind.trim(),como:o.como.trim(),porque:o.porque.trim(),alvo:num(o.alvo),atual:num(o.atual||'0'),passo:num(o.passo||'1'),ini:num(o.ini||'0')};
  const er=(k,m)=>{$('erro').textContent=m;$('erro').hidden=false;if(['atual','passo','ini'].includes(k))$('mais').open=true;$('f_'+k).focus()};
  if(!g.t)return er('t','Escreva a meta.');
  if(!Number.isFinite(g.alvo)||!nv&&g.alvo<=0)return er('alvo','O alvo precisa ser um número maior que zero.');
  if(!g.prazo)return er('prazo','Escolha um prazo.');
  if(!Number.isFinite(g.atual))return er('atual','O valor atual precisa ser um número.');
  if(!(g.passo>0))return er('passo','Cada toque precisa somar mais que zero.');
  if(nv&&(!Number.isFinite(g.ini)||g.ini===g.alvo))return er('ini','O começo precisa ser um número diferente do alvo.');
  if(!Number.isFinite(g.ini))g.ini=0;
  if(editando==='nova')salva(M,novoId(),{...g,foco:false,pausada:false,criado:iso(hj()),ordem:Date.now()},1);else salva(M,editando,g,1);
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
