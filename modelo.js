/* Regras das metas: tipos, sugestoes e contas. Nao toca na tela nem na rede. */

const fmt=n=>(+n||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const num=s=>{s=String(s).replace(/[^\d.,-]/g,'').replace(/[.,]$/,'');if(!s)return NaN;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return Number(s)};
const dia=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)},hj=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dif=(a,b)=>Math.round((b-a)/864e5),curta=s=>{const d=dia(s);return d.toLocaleDateString('pt-BR',d.getFullYear()===hj().getFullYear()?{day:'2-digit',month:'2-digit'}:{day:'2-digit',month:'2-digit',year:'numeric'})};
const novoId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const quando=s=>{const d=dia(s);return d.getDate()+' '+d.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')+(d.getFullYear()===hj().getFullYear()?'':' '+d.getFullYear())};
/* Uma meta tem metricas e/ou passos. Modos de metrica:
   "texto": situacao escrita, de onde para onde (ok = chegou la); "medir": numero conferido em checkpoints;
   "somar": contador que cresce a cada toque. O historico fica em registros: [{d:data,v:valor,n:observacao}]. */
const NOMEUN={kg:'Peso','%':'Percentual','R$':'Valor'};
function norm(g){
  const hoje=iso(hj());
  if(!g.metricas){const m={id:'m',nome:g.ind||(g.un==='%'&&/gordura/i.test(g.t)?'Gordura':NOMEUN[g.un])||g.un||'Progresso',un:NOMEUN[g.un]?g.un:'',ini:+g.ini||0,alvo:g.alvo,atual:g.atual};
    g={...g,metricas:g.tipo==='nivel'?[{...m,modo:'medir',registros:g.registros||[{d:g.criado||hoje,v:g.atual}]}]:g.tipo==='etapas'||g.alvo==null?[]:[{...m,modo:'somar',passo:g.passo||1}]}}
  if(g.sit&&!g.metricas.some(m=>m.id==='sit'))g={...g,metricas:[{id:'sit',nome:'Situação',modo:'texto',ini:g.sit,atual:g.sit,alvo:'',registros:[{d:g.criado||hoje,v:g.sit}]},...g.metricas]};
  return g;
}
/* Sugestoes por area. t: textos; m: numeros [nome, unidade, modo, passo]; num: numeros ja aparecem abertos; de/para: exemplos do primeiro texto */
const AREAS={
  saude:{nome:'Saúde',pista:/saud|trein|corpo|fitness|academi|esport/,ex:'Entrar em forma',num:1,t:['Situação','Faixa no jiu-jítsu','Hábito'],de:'Sedentário',para:'Treinando toda semana',m:[['Peso','kg'],['Gordura','%'],['Massa magra','kg'],['Cintura','cm'],['Braço','cm'],['Treinos','','somar'],['Jiu-jítsu','aulas','somar'],['Distância corrida','km','somar'],['Carga máxima','kg'],['Sono por noite','h']]},
  financas:{nome:'Finanças',pista:/financ|dinheir|invest|patrimon|econom|gasto/,ex:'Organizar minha vida financeira',num:1,t:['Situação'],de:'Gasto sem controlar',para:'Sei para onde vai cada real',m:[['Reserva','R$'],['Patrimônio','R$'],['Investido','R$'],['Aporte mensal','R$'],['Gasto mensal','R$'],['Dívida','R$'],['Meses com controle fechado','','somar']]},
  carreira:{nome:'Carreira',pista:/carreir|trabalh|profiss|empreg/,ex:'Subir de cargo',t:['Cargo','Situação','Empresa ou área','Nível de inglês'],de:'Analista júnior',para:'Analista pleno / sênior',m:[['Salário','R$'],['Renda extra mensal','R$'],['Certificações','','somar'],['Horas de curso','h','somar'],['Entrevistas','','somar'],['Projetos entregues','','somar']]},
  estudos:{nome:'Estudos',pista:/estud|curso|concurs|facul|idiom|leitur|livro/,ex:'Passar no concurso',num:1,t:['Situação','Nível'],de:'Comecei o edital',para:'Edital fechado e revisado',m:[['Taxa de acerto','%'],['Questões resolvidas','','somar',10],['Horas estudadas','h','somar'],['Edital estudado','%'],['Nota no simulado','pontos'],['Simulados','','somar'],['Aulas assistidas','','somar'],['Livros lidos','','somar']]},
  familia:{nome:'Família',pista:/famil|casa|relac|filh|lazer|viage/,ex:'Mais tempo em família',t:['Situação','Rotina'],de:'Pouco tempo juntos',para:'Uma noite por semana só nossa',m:[['Passeios','','somar'],['Viagens','','somar'],['Jantares juntos','','somar'],['Dias de folga juntos','','somar']]},
  projetos:{nome:'Projetos',pista:/projet|hobb|jogo|negoc|empres/,ex:'Lançar meu projeto',t:['Fase','Situação'],de:'Ideia no papel',para:'Primeira versão pronta',m:[['Conclusão','%'],['Horas dedicadas','h','somar'],['Versões lançadas','','somar'],['Vendas','','somar'],['Faturamento mensal','R$'],['Usuários','']]},
  geral:{nome:'Geral',pista:/$^/,ex:'Escreva sua meta',t:['Situação'],m:[['Conclusão','%'],['Vezes','','somar'],['Horas','h','somar']]},
  texto:{nome:'Só texto, sem números',pista:/$^/,ex:'Escreva sua meta',t:['Situação'],m:[]}
};
const areaDe=c=>{if(c?.area&&AREAS[c.area])return c.area;const n=(c?.nome||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return Object.keys(AREAS).find(k=>AREAS[k].pista.test(n))||'geral'};
const regs=m=>[...(m.registros||[])].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
const passos=g=>g.passos||[];
const medidas=g=>g.metricas.filter(m=>m.modo==='medir'),contas=g=>g.metricas.filter(m=>m.modo==='somar'),textos=g=>g.metricas.filter(m=>m.modo==='texto');
const pm=m=>{if(m.modo==='texto')return m.ok?1:0;const d=m.alvo-m.ini;return d?Math.max(0,Math.min(1,(m.atual-m.ini)/d)):m.atual===m.alvo?1:0};
/* Texto sem objetivo escrito e so anotacao: nao entra na media */
const valem=g=>g.metricas.filter(m=>m.modo!=='texto'||m.alvo||m.ok);
const prog=g=>{if(g.fim)return 1;const p=passos(g),t=valem(g).map(pm);if(p.length)t.push(p.filter(x=>x.f).length/p.length);return t.length?t.reduce((a,b)=>a+b,0)/t.length:0};
const feita=g=>!!g.fim||valem(g).length>0&&valem(g).every(m=>pm(m)>=1)&&passos(g).every(p=>p.f);
const val=(m,v)=>{const u=m.un||'';return u==='R$'?'R$ '+(+v).toLocaleString('pt-BR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2}):fmt(v)+(u?(u==='%'?'':' ')+u:'')};
const faixa=m=>m.modo==='texto'?(m.ok?m.alvo||m.atual:[m.atual,m.alvo].filter(Boolean).join(' → ')):(m.un==='R$'||m.un==='%'?val(m,m.atual):fmt(m.atual))+' → '+val(m,m.alvo);
const plural=(n,a,b)=>n+' '+(n===1?a:b);
/* Lembrete: conta a partir da ultima atualizacao (visto), do ultimo registro ou da criacao */
function lembrete(g){
  if(!+g.cada||feita(g)||g.pausada)return null;
  const ds=[g.criado,g.visto,...g.metricas.flatMap(m=>regs(m).map(p=>p.d)),...passos(g).map(p=>p.q)].filter(Boolean).sort(),u=dia(ds.at(-1)||iso(hj()));
  u.setDate(u.getDate()+ +g.cada);const n=dif(hj(),u);
  return{n,t:n<=0?'Hora de atualizar':n===1?'Atualizar amanhã':'Atualizar em '+n+' dias'};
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


/* Tudo que aconteceu numa meta, do mais novo para o mais antigo */
function eventos(g){
  const l=[];
  for(const m of g.metricas)regs(m).forEach((p,i,a)=>l.push({tipo:'registro',g,m,i,d:p.d,v:p.v,n:p.n,ant:i?a[i-1].v:null}));
  for(const p of passos(g))if(p.f&&p.q)l.push({tipo:'passo',g,d:p.q,v:p.t});
  (g.notas||[]).forEach((p,i)=>l.push({tipo:'nota',g,i,d:p.d,v:p.v}));
  return l.map((e,k)=>({...e,k})).sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:b.k-a.k);
}
const comRegs=(m,l)=>{l=regs({registros:l});return{...m,registros:l,atual:l.at(-1).v}};
/* Registra um valor novo. Contador guarda so um registro por dia. */
function registra(m,d,v,n){
  let l=regs(m);const p={d,v,...(n?{n}:{})};
  if(m.modo==='somar'){const i=l.findIndex(x=>x.d===d);if(i>=0){l[i]={...l[i],...p};return comRegs(m,l)}}
  return comRegs(m,[...l,p]);
}
const MODOS={texto:['Texto','Você escreve como está.'],medir:['Número','Um valor que sobe ou desce, como peso ou salário.'],somar:['Contador','Algo que você vai somando, como treinos ou aulas.']};
const LEMBRETES=[[7,'Toda semana'],[15,'A cada 15 dias'],[30,'Todo mês'],[90,'A cada 3 meses'],[0,'Sem lembrete']];

export{fmt,num,dia,hj,iso,dif,curta,quando,novoId,norm,AREAS,NOMEUN,areaDe,regs,passos,medidas,contas,textos,pm,valem,prog,feita,val,faixa,plural,lembrete,ritmo,falta,eventos,comRegs,registra,MODOS,LEMBRETES};
