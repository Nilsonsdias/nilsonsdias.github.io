// Compartilhado por cópia verificada com o serviço; não contém credenciais.
export const FILTER_KEYS=['mediadores','cursos','disciplinas','periodos','faixas'];
export const SORT_KEYS=['nome_aluno','nome_instrutor','curso','disciplina','data_envio','dias_espera','data_encerramento'];
export const BAND_LABELS=['0–3 dias úteis','4–5 dias úteis','6–7 dias úteis','Mais de 7 dias úteis'];
export const BAND_COLORS=['#26a69a','#ffb300','#fb8c00','#bf360c'];
export function normalizeFilters(value={}){
 if(!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).some(k=>![...FILTER_KEYS,'inicio','fim','busca'].includes(k)))throw Error('Filtros inválidos.');
 const result={};
 for(const key of FILTER_KEYS){
  const values=value[key]??[];if(!Array.isArray(values)||values.length>200)throw Error('Seleção de filtro inválida.');
  if(key==='faixas'){if(values.some(x=>!Number.isInteger(x)||x<1||x>4))throw Error('Faixa de espera inválida.');result[key]=[...new Set(values)].sort((a,b)=>a-b);}
  else{if(values.some(x=>typeof x!=='string'||!x.trim()||x.length>500))throw Error('Opção de filtro inválida.');result[key]=[...new Set(values)].sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true}));}
 }
 for(const key of ['inicio','fim','busca']){const x=value[key]??'';if(typeof x!=='string'||x.length>160)throw Error('Filtro inválido.');result[key]=x.trim();}
 for(const key of ['inicio','fim'])if(result[key]&&(!/^\d{4}-\d{2}-\d{2}$/.test(result[key])||Number.isNaN(Date.parse(result[key]+'T12:00:00Z'))||new Date(result[key]+'T12:00:00Z').toISOString().slice(0,10)!==result[key]))throw Error('Data inválida.');
 if(result.inicio&&result.fim&&result.inicio>result.fim)throw Error('A data inicial deve ser anterior à final.');
 return result;
}
export function normalizeRequest(body={}){
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['acao','filtros','pagina','ordem','sentido'].includes(k)))throw Error('Consulta inválida.');
 const acao=body.acao??'consultar',pagina=body.pagina??0,ordem=body.ordem??'dias_espera',sentido=body.sentido??'desc';
 if(!['consultar','exportar'].includes(acao)||!Number.isInteger(pagina)||pagina<0||pagina>2000000||!SORT_KEYS.includes(ordem)||!['asc','desc'].includes(sentido))throw Error('Consulta inválida.');
 return {acao,filtros:normalizeFilters(body.filtros),pagina,ordem,sentido};
}
const URL_KEYS={mediadores:'gd_mediador',cursos:'gd_curso',disciplinas:'gd_disciplina',periodos:'gd_periodo',faixas:'gd_faixa',inicio:'gd_de',fim:'gd_ate',busca:'gd_busca'};
export function readDashboardUrl(url){
 const u=new URL(url),f={};for(const key of FILTER_KEYS)f[key]=u.searchParams.getAll(URL_KEYS[key]).map(v=>key==='faixas'?Number(v):v);
 for(const key of ['inicio','fim','busca'])f[key]=u.searchParams.get(URL_KEYS[key])||'';
 return normalizeRequest({filtros:f,pagina:Number(u.searchParams.get('gd_pagina')||0),ordem:u.searchParams.get('gd_ordem')||'dias_espera',sentido:u.searchParams.get('gd_sentido')||'desc'});
}
export function dashboardUrl(url,request){
 const u=new URL(url),r=normalizeRequest(request);for(const key of [...Object.values(URL_KEYS),'gd_pagina','gd_ordem','gd_sentido'])u.searchParams.delete(key);
 for(const key of FILTER_KEYS)for(const value of r.filtros[key])u.searchParams.append(URL_KEYS[key],String(value));
 for(const key of ['inicio','fim','busca'])if(r.filtros[key])u.searchParams.set(URL_KEYS[key],r.filtros[key]);
 if(r.pagina)u.searchParams.set('gd_pagina',String(r.pagina));if(r.ordem!=='dias_espera')u.searchParams.set('gd_ordem',r.ordem);if(r.sentido!=='desc')u.searchParams.set('gd_sentido',r.sentido);
 return u.href;
}
export function csvText(rows){
 const cell=v=>'"'+String(typeof v==='number'?v:/^[\s]*[=+\-@\t\r]/.test(String(v??''))?"'"+v:v??'').replace(/"/g,'""')+'"';
 const keys=['nome_aluno','nome_instrutor','curso','periodo','disciplina','topico_pai','topico_filho','data_envio','dias_espera','faixa_rotulo','data_encerramento','link_sala'];
 return '\uFEFF'+[['Aluno','Mediador pedagógico','Curso','Período','Disciplina','Tópico pai','Tópico filho','Enviado em','Dias úteis','Faixa','Prazo da atividade','Sala'],...rows.map(r=>keys.map(k=>r[k]))].map(r=>r.map(cell).join(';')).join('\r\n');
}
