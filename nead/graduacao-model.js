import {escapeHtml as esc} from './model.js';
export {BAND_LABELS,BAND_COLORS,normalizeFilters,normalizeRequest,readDashboardUrl,dashboardUrl} from './graduacao-filters.js?v=20261216-graduacao-1';
export const shortCourse=value=>String(value).replace(/CURSO SUPERIOR DE TECNOLOGIA EM\s*/ig,'Tec. ').replace(/TECNOLOGIA EM\s*/ig,'Tec. ');
export function displayName(value){const small=new Set(['de','da','do','das','dos','e']);return String(value).toLocaleLowerCase('pt-BR').split(/\s+/).map((s,i)=>!i||!small.has(s)?s.charAt(0).toLocaleUpperCase('pt-BR')+s.slice(1):s).join(' ');}
export const shortName=value=>{const words=displayName(value).split(' ');return words.length<=4?words.join(' '):[words[0],...words.slice(1,-1).map(w=>['de','da','do','das','dos','e'].includes(w)?w:w.charAt(0)+'.'),words.at(-1)].join(' ');};
export const percent=(n,total)=>total?Math.round(n/total*100):0;
export function displayDate(value){const s=String(value||'');return /^\d{4}-\d{2}-\d{2}/.test(s)?s.slice(0,10).split('-').reverse().join('/'):'Sem prazo';}
export function updatedAt(value){if(!value||Number.isNaN(Date.parse(value)))return 'Atualização não informada';return new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(value));}
export function roomLink(value){
 if(typeof value!=='string')return null;
 let address=value.trim();
 if(!address||/[\u0000-\u001f\u007f\\]/.test(address))return null;
 if(!/^https:\/\//i.test(address)){
  // Completar somente dominios validos; textos, caminhos relativos e outros protocolos continuam bloqueados.
  if(!/^(?:\/\/)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?::\d{1,5})?(?:[/?#]|$)/i.test(address))return null;
  address=address.startsWith('//')?'https:'+address:'https://'+address;
 }
 try{const url=new URL(address);return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;}catch{return null;}
}
export function assertReport(r){
 if(!r||!Number.isSafeInteger(r.total)||r.total<0||!Array.isArray(r.faixas)||r.faixas.length!==4||r.faixas.some(n=>!Number.isSafeInteger(n)||n<0)||r.faixas.reduce((a,b)=>a+b,0)!==r.total||r.vencidas!==r.faixas[3])throw Error('Os totais recebidos não conferem. Tente de novo.');
 for(const key of ['mediadores','cursos','meses']){
  if(!Array.isArray(r[key])||r[key].reduce((s,x)=>s+x.total,0)!==r.total)throw Error('Os totais recebidos não conferem. Tente de novo.');
  if(key!=='cursos'&&r[key].some(x=>!Array.isArray(x.faixas)||x.faixas.length!==4||x.faixas.reduce((s,n)=>s+n,0)!==x.total))throw Error('As faixas recebidas não conferem.');
 }
 if(!Number.isSafeInteger(r.espera_media)||r.espera_media<0||!Array.isArray(r.fila)||r.fila.length>20||!r.opcoes)throw Error('Fila recebida inválida.');
 for(const row of r.fila)if(!Number.isSafeInteger(row.dias_espera)||row.dias_espera<0||![1,2,3,4].includes(row.faixa_ordem))throw Error('Fila recebida inválida.');
 return r;
}
export function signedOutMarkup(){return '<p class="notice error">Entre com uma conta autorizada para consultar o dashboard.</p>';}
export function graduationHeader(){return '<div class="grad-hero"><div class="grad-title-row"><div><div class="grad-eyebrow">NEAD · EAD UNIVEL · PERÍODO <span id="grad-period">TODOS</span></div><h1>Correções pendentes</h1><p>Atividades enviadas pelos alunos que ainda aguardam correção do mediador pedagógico</p></div><div class="grad-updated" id="grad-updated">Consultando atualização…</div></div><div id="grad-filters" class="grad-filters"></div><p class="grad-filter-error" role="alert" id="grad-filter-error" hidden></p></div>';}
export const tooltip=value=>' title="'+esc(value)+'"';
