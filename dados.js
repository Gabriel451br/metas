/* Dados e sessao. So fala com as funcoes metas_* do Supabase.
   A chave abaixo e publica; quem protege os dados e o token da sessao. */
import{norm}from'./modelo.js?v=6';
const API='https://aaeznbaskwjpkrdisyxr.supabase.co/rest/v1/rpc/metas_',CHAVE='sb_publishable_iNqEoAj5kCZye0HGzdMykQ_Vf43ctDz';
/* A tela se inscreve aqui. mudou(ja): ja=true quando veio de um toque da pessoa. */
export const ao={mudou(){},falhou(){},saiu(){}};
export const eu={usuario:'',pronto:false,erro:false};

/* base = o que esta salvo; fila/indo = mudancas ainda a caminho */
const loja=nome=>({nome,base:{},fila:{},indo:{},tm:{}});
export const M=loja('metas'),C=loja('categorias');
export const ver=(L,id)=>{const o={...L.base[id],...L.indo[id],...L.fila[id]};return o._x||!Object.keys(o).length?null:L===M?norm(o):o};
export const todos=L=>[...new Set([L.base,L.indo,L.fila].flatMap(Object.keys))].map(id=>{const o=ver(L,id);return o&&{...o,id}}).filter(Boolean).sort((a,b)=>(a.ordem||0)-(b.ordem||0));

const guarda=t=>{try{if(t===undefined)return localStorage.getItem('metas_token');t?localStorage.setItem('metas_token',t):localStorage.removeItem('metas_token')}catch(e){return null}};
let token=guarda(),mexeu=0,escrevendo=0,lendo=false;
export const logado=()=>!!token;
function limpa(){token=null;guarda(null);eu.pronto=false;eu.usuario='';for(const L of[M,C]){L.base={};L.fila={}}}

async function rpc(f,corpo){
  const r=await fetch(API+f,{method:'POST',headers:{apikey:CHAVE,'Content-Type':'application/json'},body:JSON.stringify(corpo),keepalive:f==='gravar'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  const j=await r.json();
  if(j.erro==='sessao'&&token){limpa();ao.saiu('Sua sessão terminou. Entre de novo.');throw new Error('sessao')}
  return j;
}
async function grava(modo,tipo,id,dados){
  escrevendo++;mexeu++;
  try{const j=await rpc('gravar',{p_token:token,p_modo:modo,p_tipo:tipo,p_id:id,p_dados:dados||{}});if(j.erro)throw new Error(j.erro)}finally{escrevendo--;mexeu++}
}
async function manda(L,id){
  clearTimeout(L.tm[id]);if(L.indo[id]||!L.fila[id]||!token)return;
  const p=L.indo[id]=L.fila[id];delete L.fila[id];
  try{
    if(p._x){await grava('apagar',L.nome,id);delete L.base[id]}
    else if(L.base[id]){await grava('mudar',L.nome,id,p);L.base[id]={...L.base[id],...p}}
    else{await grava('criar',L.nome,id,p);L.base[id]={...p}}
  }catch(e){if(token){console.error(e);ao.falhou()}}
  delete L.indo[id];if(L.fila[id])manda(L,id);ao.mudou(false);
}
/* ja=true envia na hora; sem isso junta toques seguidos */
export function salva(L,id,p,ja){
  L.fila[id]=p._x?{_x:1}:L.fila[id]?._x?{...p}:{...L.fila[id],...p};
  clearTimeout(L.tm[id]);if(ja)manda(L,id);else L.tm[id]=setTimeout(()=>manda(L,id),400);ao.mudou(true);
}
const despacha=()=>{for(const L of[M,C])for(const id in L.fila)manda(L,id)};
export async function ler(){
  if(!token||lendo||escrevendo)return;lendo=true;const m=mexeu;
  try{const j=await rpc('ler',{p_token:token});if(m!==mexeu)return;M.base=j.metas;C.base=j.categorias;eu.usuario=j.usuario;eu.pronto=true;eu.erro=false;ao.mudou(false)}
  catch(e){if(token&&!eu.pronto){eu.erro=true;ao.mudou(false)}}
  finally{lendo=false}
}
export async function entra(usuario,senha,novo,convite){
  const j=await rpc(novo?'cadastrar':'entrar',novo?{p_usuario:usuario,p_senha:senha,p_convite:convite||null}:{p_usuario:usuario,p_senha:senha});
  if(!j.erro){token=j.token;guarda(token);eu.usuario=j.usuario}return j;
}
export const trocaSenha=(atual,nova)=>rpc('trocar_senha',{p_token:token,p_atual:atual,p_nova:nova});
export async function sai(){
  despacha();for(let i=0;i<20&&escrevendo;i++)await new Promise(r=>setTimeout(r,100));
  const t=token;limpa();try{await rpc('sair',{p_token:t})}catch(e){}
}
addEventListener('pagehide',despacha);addEventListener('online',ler);addEventListener('focus',ler);
document.addEventListener('visibilitychange',()=>document.hidden?despacha():ler());
setInterval(()=>{if(!document.hidden)ler()},60000);
