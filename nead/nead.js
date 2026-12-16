import {jointGroup,jointAvailability,validateJointOffers,jointPayload,jointParticipants,renderJointForm,renderJointConfirmation} from './joint-scheduling.js?v=20261216-conjunto-1';
import {meetingEvents,agendaAnchor,renderMeetingCalendar,renderMeetingDetails} from './agenda-calendar.js?v=20261215-acoes-1';
import {today as calendarToday,moveDate as calendarMove,formatDay as calendarFormatDay} from './calendar-model.js?v=20261117-calendarios-1';
import {ordensDados,ordensOf,ordemOf,compareOrdens} from './ordem.js?v=20261103-multiplas-1';
import {displayTurma,turmaForSave} from './turma.js?v=20261103-turma-1';
import {renderMultiFilter,readMultiFilter} from './multi-filter.js?v=20261103-filtros-1';
import {selectionValues} from './filter-selection.js';
import {readWorkbook} from './workbook.js';
import {filterRows,mediatorIds,emailStatus,nextAction,mapImport,agendaState} from './nead-logic.js?v=20261103-multiplas-1';
import {escapeHtml as esc,formatDate,normalize} from './model.js?v=20261027-filtros-2';
export const modules={painel:'Painel gerencial',ofertas:'Ofertas',pessoas:'Pessoas',alocacao:'Alocação',processos:'Gestão dos Processos',agenda:'Central de agendamentos',importacoes:'Importações',usuarios:'Usuários e acessos',auditoria:'Auditoria',calendario:'Gestão do Calendário NEAD'};
export const stages={producao:'Produção',conferencia:'Conferência',alinhamento:'Alinhamento',revisao:'Revisão',integracao:'Integração de notas'};
export const roles={administrador:'Administrador',operador:'Operador',consulta:'Consulta',mediador_pedagogico:'Mediador Pedagógico',producao:'Produção'};
const statuses={producao:['pendente','concluida'],conferencia:['pendente','em_conferencia','concluida'],alinhamento:['pendente','agendado','realizado','cancelado'],revisao:['nao_agendada','agendada','em_preparacao','realizada','concluida'],integracao:['pendente','em_andamento','concluida']};
const label=s=>({pendente:'Pendente',concluida:'Concluída',em_conferencia:'Em conferência',agendado:'Agendado',realizado:'Realizado',cancelado:'Cancelado',nao_agendada:'Não agendada',agendada:'Agendada',em_preparacao:'Em preparação',realizada:'Realizada',em_andamento:'Em andamento'}[s]||s);
const completed=p=>['concluida','realizado'].includes(p.status);
const field=(name,title,value='',type='text',extra='')=>`<label class="field">${esc(title)}<input name="${name}" type="${type}" value="${esc(value??'')}" ${extra}></label>`;
const options=(obj,selected)=>Object.entries(obj).map(([k,v])=>`<option value="${esc(k)}" ${k===String(selected??'')?'selected':''}>${esc(v)}</option>`).join('');
const select=(name,title,obj,value='',extra='')=>`<label class="field">${esc(title)}<select name="${name}" ${extra}>${options(obj,value)}</select></label>`;
const personFields=[['cpf','CPF (11 dígitos)','text','required inputmode="numeric" pattern="[0-9.\\-]{11,14}"'],['nome_completo','Nome completo','text','required'],['email','E-mail','email',''],['telefone','Telefone','tel','']];
const offerFields=[['curso','Curso','text','required'],['turma','Turma','text','required placeholder="Ex.: 2025.1 ou TURMA-A"'],['matriz','Matriz','text','required'],['disciplina','Disciplina','text','required'],['ordem_disciplina','Ordem da disciplina','text','required placeholder="Ex.: 1, 2 ou Módulo 1, Módulo 2"'],['inicio','Início','date',''],['inicio_semana_provas','Início da semana de provas','date',''],['termino_semana_provas','Término da semana de provas','date',''],['segunda_chamada','Segunda chamada','date',''],['sub_termino','Término substitutiva','date',''],['encerramento','Encerramento','date',''],['status_oferta','Status da oferta','text','']];

export function processFieldSpecs(p, people={}){
 const d=p.dados||{},specs=[{name:'status',title:'Status',options:Object.fromEntries(statuses[p.tipo].map(s=>[s,label(s)])),value:p.status}];
 const add=(name,title,type='text')=>specs.push({name,title,type,value:d[name]});
 if(p.tipo==='conferencia'){add('link_sala_ava','Link sala AVA','url');add('data_conferencia','Data','date');}
 if(['alinhamento','revisao'].includes(p.tipo)){
  if(p.tipo==='revisao')specs.push({name:'tutor_revisao_id',title:'Mediador da revisão',options:{...people,...(d.tutor_revisao_id&&!people[d.tutor_revisao_id]?{[d.tutor_revisao_id]:'Mediador já selecionado'}:{})},value:d.tutor_revisao_id});
  add('data','Data','date');add('hora','Hora','time');
  if(p.tipo==='revisao')add('usuario_ava','Usuário AVA');
  add('link_externo',p.tipo==='revisao'?'Link participação (obrigatório)':'Link participação (opcional)','url');
  if(p.tipo==='revisao')add('link_gravacao','Link gravação','url');
  add('convidados','Convidados adicionais');
 }
 if(p.tipo==='integracao')add('data_integracao','Data','date');
 return specs;
}
const processControl=(s,extra='')=>s.options?select(s.name,s.title,s.options,s.value,extra):field(s.name,s.title,s.value,s.type,extra);
export function renderProcessGrid(rows,{stage='',draft=p=>p,people={},canWrite=()=>false,selectionCell=null}={}){
 const selectedStages=selectionValues(stage),types=Object.keys(stages).filter(t=>!selectedStages.length||selectedStages.includes(t));
 const specs=t=>processFieldSpecs({tipo:t,status:statuses[t][0]},people);
 const headers=['Ordem','Disciplina / Oferta','Curso','Turma','Matriz','Docente','Mediador alocado'];
 return '<div class="table-scroll process-sheet" role="region" aria-label="Grade de edição dos processos" tabindex="0"><table><thead><tr>'+(selectionCell?'<th rowspan="2" scope="col">Selecionar</th>':'')+headers.map(h=>'<th rowspan="2" scope="col">'+h+'</th>').join('')+types.map(t=>'<th scope="colgroup" colspan="'+specs(t).length+'" class="stage-head stage-'+t+'">'+stages[t]+'</th>').join('')+'</tr><tr>'+types.flatMap(t=>specs(t).map(s=>'<th scope="col" class="stage-'+t+'">'+s.title+'</th>')).join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+(selectionCell?'<td>'+selectionCell(r)+'</td>':'')+'<td>'+esc(ordemOf(r))+'</td><td class="sheet-offer"><strong>'+esc(r.disciplina)+'</strong><div class="table-sub">'+esc(r.codigo_legado||'')+'</div><button class="text-button" data-nead="offer-processes" data-id="'+esc(r.id)+'">Abrir oferta</button></td><td>'+esc(r.curso)+'</td><td>'+esc(displayTurma(r.turma))+'</td><td>'+esc(r.matriz)+'</td>'+['docente','mediador'].map(role=>'<td>'+r.participantes.filter(p=>p.papel===role).map(p=>esc(p.nome_completo)).join(' / ')+'</td>').join('')+types.map(t=>{
 const original=r.processos.find(p=>p.tipo===t);if(!original)return '<td colspan="'+specs(t).length+'">Etapa indisponível</td>';
 const p=draft(original),formId='process-grid-'+p.id,disabled=!canWrite(t);
 return processFieldSpecs(p,people).map((s,i)=>'<td class="stage-'+t+'">'+(i===0?'<form id="'+formId+'" class="grade-row" data-process="'+p.id+'"></form>':'')+processControl(s,'form="'+formId+'" data-grade-input aria-label="'+esc(stages[t]+' — '+s.title+' — '+r.disciplina+' — '+r.curso)+'" '+(disabled?'disabled':''))+'</td>').join('');
 }).join('')+'</tr>').join('')+'</tbody></table></div>';
}

export function userAccessStatus(r){if(!r.usuario_id)return r.ativo?'Pré-cadastrado · aguardando primeiro login':'Pré-cadastro suspenso';if(!r.email_confirmed_at)return r.pre_cadastro_id?(r.ativo?'Pré-cadastrado · e-mail não confirmado':'Pré-cadastro suspenso'):'E-mail não confirmado';return r.ativo?'Ativo':'Sem acesso';}
export function installNead({state,rpc,renderView,notify,openRecord,createAta,invokeGoogle,refreshAccess,onPainel}){
 const ns={rows:[],people:[],view:null,page:0,search:'',filters:{},editing:null,importRows:[],preview:null,loading:0,drafts:new Map(),processMode:'resumo',resultsReady:false,allocationSelection:new Set(),calendarAnchor:calendarToday(),calendarMode:'month',jointSelection:new Set()};
 const permission=m=>state.permissions?.[m==='grade'?'processos':m]||'negado';
 const write=m=>permission(m)==='escrita';
 const allViews=['painel','ofertas','pessoas','processos','grade','alocacao','agenda'];
 const query=(m,p={})=>m==='usuarios'?rpc('nead_listar_acessos',{p_limite:500,p_pagina:p.pagina??ns.page}):rpc('nead_consultar',{p_modulo:m,p_filtros:{limite:500,pagina:ns.page,...p}});
 const mutate=(m,a,d)=>rpc('nead_executar',{p_modulo:m,p_acao:a,p_dados:d});
 async function syncProcesses(ids){const meetings=await rpc('nead_reunioes_processos',{p_processos:ids});for(const meeting of meetings)await invokeGoogle({reuniao_id:meeting.id,revisao:meeting.revisao,acao:meeting.acao||'sincronizar',confirmar:true});return meetings.length;}
 const peopleOptions=()=>Object.fromEntries([['','Selecione'],...ns.people.filter(p=>p.ativo).map(p=>[p.id,p.nome_completo])]);
 async function load(view,reset=false){
  ns.jointSelection.clear();if(reset){ns.calendarAnchor=calendarToday();ns.calendarMode='month';ns.page=0;ns.search='';ns.filters={};ns.resultsReady=false;ns.allocationSelection.clear();ns.drafts.clear();state.dirty=false;}ns.editing=null;ns.view=view;const seq=++ns.loading;
  const main=document.querySelector('#main');main.innerHTML='<div class="panel loading-panel">Carregando Gestão NEAD…</div>';
  try{const target=view==='grade'?'processos':view;let loadedRows=await query(target,{pagina:allViews.includes(view)?0:ns.page});if(allViews.includes(view)){let page=1,lastSize=loadedRows.length;while(lastSize===500){if(seq!==ns.loading||state.view!==view)return;const next=await query(target,{pagina:page++});lastSize=next.length;loadedRows.push(...next);}loadedRows=[...new Map(loadedRows.map(r=>[r.id,r])).values()];}if(seq!==ns.loading||state.view!==view)return;ns.rows=loadedRows;
   if(['alocacao','processos','grade'].includes(view)||view==='painel'&&permission('processos')!=='negado')ns.people=await query(view==='alocacao'?'alocacao':'processos',{catalogo_pessoas:true});
   else ns.people=[];
   render(main);
  }catch(e){if(seq!==ns.loading)return;main.innerHTML=`<div class="notice error">${esc(e.message||'Falha ao consultar módulo.')}</div><button class="button secondary" data-nead="refresh">Tentar novamente</button>`;}
 }
 function heading(title,description,actions=''){return `<div class="page-heading"><div><span class="eyebrow">GESTÃO NEAD · UNIVEL</span><h1>${title}</h1><p>${description}</p></div><div class="actions">${actions}<button class="button secondary" data-nead="refresh">Atualizar</button></div></div>`;}
 function table(head,body){return `<div class="table-scroll"><table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${body||`<tr><td colspan="${head.length}">Nenhum registro encontrado.</td></tr>`}</tbody></table></div>`;}
 const footer=()=>allViews.includes(ns.view)&&!ns.resultsReady?'<div class="table-footer"><span>Aguardando aplicação dos filtros.</span></div>':`<div class="table-footer"><span>Página ${ns.page+1} · ${allViews.includes(ns.view)?filtered().length:ns.rows.length} registros ${allViews.includes(ns.view)?'filtrados':'carregados'}</span><div class="actions"><button class="button secondary" data-nead="previous" ${ns.page?'':'disabled'}>Anterior</button><button class="button secondary" data-nead="next" ${(allViews.includes(ns.view)?(ns.page+1)*500<filtered().length:ns.rows.length===500)?'':'disabled'}>Próxima</button></div></div>`;
 function filtered(){return filterRows(ns.rows,ns.search,ns.filters);}
 function filterActions(){return '<div class="actions filter-actions"><button type="button" class="button primary" data-nead="apply-filters">Aplicar filtros</button><button type="button" class="button secondary" data-nead="clear-filters">Limpar filtros</button></div>';}
 function applyFilters(){captureDrafts();ns.resultsReady=true;ns.page=0;if(ns.view==='agenda')ns.calendarAnchor=agendaAnchor(filtered(),ns.calendarAnchor,ns.calendarMode);updateResults();}
 function invalidateResults(){ns.jointSelection.clear();ns.resultsReady=false;ns.page=0;updateResults();}
 function refreshFooter(){const current=document.querySelector('#main .table-footer');if(current)current.outerHTML=footer();}



 function rowChoices(key,display=value=>value){return Object.fromEntries([...new Set(ns.rows.flatMap(r=>key==='ordem_disciplina'?ordensOf(r):[key==='turma'?displayTurma(r[key]):r[key]]).filter(value=>value!=null&&value!=='').map(String))].sort((a,b)=>key==='ordem_disciplina'?compareOrdens(a,b):a.localeCompare(b,'pt-BR',{numeric:true})).map(value=>[value,display(value)]));}
 function multi(key,title,choices,allLabel='Todas as opções'){return renderMultiFilter(key,title,choices,ns.filters[key],allLabel);}
 function agendaFilters(){return '<div class="list-toolbar wrap"><input id="nead-search" class="filter-input" type="search" aria-label="Buscar reuniões" placeholder="Buscar reuniões" value="'+esc(ns.search)+'">'+[
  multi('tipo','Tipo',{alinhamento:'Alinhamento',revisao:'Revisão'},'Todos'),
  multi('ordem_disciplina','Ordem da disciplina',rowChoices('ordem_disciplina'),'Todas'),
  multi('disciplina','Disciplina',rowChoices('disciplina'),'Todas'),
  multi('status','Status',{agendada:'Agendada',realizada:'Realizada',cancelada:'Cancelada'},'Todos'),
  multi('email','E-mail',Object.fromEntries(['Enviado','Pendente','Erro','Histórico preservado','Sem destinatários'].map(s=>[s,s])),'Todos'),
  multi('data_local','Datas das reuniões',rowChoices('data_local',formatDate),'Todas as datas')
 ].join('')+filterActions()+'</div>';}
 const jointEnabled=()=>write('processos')&&write('agenda')&&['alinhamento','revisao'].some(write);
 const jointRows=()=>ns.rows.filter(o=>ns.jointSelection.has(o.id));
 const jointTypes=rows=>['alinhamento','revisao'].filter(t=>write(t)&&rows.every(o=>!jointAvailability(o,t)));
 function jointChoice(o){
  let reason=!jointTypes([o]).length?'Já agendada ou etapa indisponível':'';const first=jointRows()[0];
  if(first&&jointGroup(first)!==jointGroup(o))reason='Disciplina ou grupo de ordens diferente';
  if(!reason&&first&&!jointTypes([...jointRows().filter(x=>x.id!==o.id),o]).length)reason='As ofertas não possuem um tipo de reunião disponível em comum';
  return '<input type="checkbox" name="joint-offer" value="'+esc(o.id)+'" aria-label="Selecionar para agendamento '+esc(o.disciplina)+' — '+esc(o.curso)+' — '+esc(displayTurma(o.turma))+'" '+(ns.jointSelection.has(o.id)?'checked ':'')+(reason?'disabled title="'+esc(reason)+'"':'')+'>';
 }
 function openJoint(){
  captureDrafts();if(state.dirty)throw Error('Salve ou descarte as alterações dos processos antes de agendar em conjunto.');
  if(!jointEnabled())throw Error('Seu perfil não permite agendamento conjunto.');
  const rows=jointRows();validateJointOffers(rows);const types=jointTypes(rows);if(!types.length)throw Error('Não há tipo de reunião disponível para todas as ofertas.');
  const dialog=document.createElement('dialog');dialog.id='joint-dialog';dialog.className='calendar-dialog joint-dialog';dialog.setAttribute('aria-labelledby','joint-title');dialog.innerHTML=renderJointForm(rows,ns.people,types);document.querySelector('#main').append(dialog);
  const form=dialog.querySelector('#joint-form'),review=dialog.querySelector('#joint-confirm');let prepared=null,committed=false;
  const refresh=()=>{const values=Object.fromEntries(new FormData(form)),revision=values.tipo==='revisao';dialog.querySelector('#joint-review-fields').hidden=!revision;form.elements.tutor_revisao_id.required=revision;form.elements.link_externo.required=revision;dialog.querySelector('#joint-link-label').textContent='Link de participação ('+(revision?'obrigatório':'opcional')+')';dialog.querySelector('#joint-rules').textContent=revision?'Revisão usa o link informado e não gera Meet. O Usuário AVA é opcional.':'Sem link informado, o alinhamento usa Google Meet conforme a rotina atual.';dialog.querySelector('#joint-participants').innerHTML='<h3>Participantes</h3>'+jointParticipants(rows,values.tipo,values.tutor_revisao_id,ns.people).map(p=>esc(p.nome_completo)+' ('+(p.papel==='mediador'?'Mediador Pedagógico':'Docente')+')').join('<br>');};
  const canClose=()=>!state.busy&&(!state.dirty||confirm('Descartar o preenchimento deste agendamento conjunto?'));
  form.addEventListener('input',()=>{state.dirty=true;});form.addEventListener('change',()=>{state.dirty=true;refresh();});
  form.addEventListener('submit',e=>{e.preventDefault();try{const values=Object.fromEntries(new FormData(form));prepared=jointPayload(rows,values);review.innerHTML=renderJointConfirmation(rows,values,ns.people);form.hidden=true;review.hidden=false;}catch(error){dialog.querySelector('#joint-error').textContent=error.message;}});
  dialog.addEventListener('cancel',e=>{if(!canClose())e.preventDefault();});dialog.addEventListener('close',()=>{state.dirty=false;dialog.remove();},{once:true});
  dialog.addEventListener('click',async e=>{
   if(e.target.closest('[data-joint-close]')){if(canClose())dialog.close();return;}
   if(e.target.closest('[data-joint-edit]')){if(!state.busy){review.hidden=true;form.hidden=false;}return;}
   const button=e.target.closest('[data-joint-confirm]');if(!button||state.busy||committed)return;
   try{
    if(!jointEnabled()||!write(prepared?.tipo))throw Error('Seu acesso foi alterado. Atualize a tela.');
    if(!prepared)throw Error('Confira o agendamento antes de confirmar.');
    state.busy=true;dialog.querySelectorAll('button').forEach(b=>b.disabled=true);
    const result=await rpc('nead_agendar_conjunto',{p_dados:prepared});committed=true;state.dirty=false;ns.jointSelection.clear();
    try{await invokeGoogle({reuniao_id:result.id,revisao:result.revisao,acao:'sincronizar',confirmar:true});notify(result.ofertas+' ofertas agendadas; agenda e comunicação confirmadas.');}catch(error){notify('Agendamento conjunto salvo; integração pendente na Central: '+error.message,true);}
    dialog.close();await load(state.view);
   }catch(error){const box=dialog.querySelector('#joint-confirm-error');if(box)box.textContent=(error.message||'Operação não confirmada.')+' Se houver dúvida, atualize e confira a Central antes de repetir.';}
   finally{state.busy=false;if(!committed)dialog.querySelectorAll('button').forEach(b=>b.disabled=false);}
  });refresh();dialog.showModal();
 }
 function draftProcess(p){return {...p,...ns.drafts.get(p.id),dados:{...p.dados,...ns.drafts.get(p.id)?.dados}};}
 function captureDrafts(){
  for(const form of document.querySelectorAll('.grade-row,.process-form')){
   const p=(ns.editing?.record?.processos||ns.rows.flatMap(o=>o.processos||[])).find(p=>p.id===form.dataset.process);
   if(!p||!write('processos')||!write(p.tipo))continue;
   const d=formProcess(form,p);
   if(d.status!==p.status||JSON.stringify(d.dados)!==JSON.stringify(p.dados))ns.drafts.set(p.id,d);else ns.drafts.delete(p.id);
  }
  state.dirty=ns.drafts.size>0;const count=document.querySelector('#draft-count');if(count)count.textContent=ns.drafts.size+' processo(s) com alterações não salvas. As edições são preservadas ao filtrar.';
 }
 function confirmSave(changes){
  const external=changes.some(d=>ns.rows.flatMap(o=>o.processos||[]).find(p=>p.id===d.id&&['alinhamento','revisao'].includes(p.tipo)));
  return confirm('Salvar '+changes.length+' processo(s)?'+(external?(write('agenda')?' Alterações de reuniões também serão sincronizadas com a agenda e poderão enviar comunicação consolidada.':' As alterações de agenda ficarão pendentes para um operador autorizado.'):' As alterações serão registradas no histórico.'));
 }
 async function finishProcesses(changes){
  if(!write('agenda'))return notify('Processos salvos. Pendências de agenda aguardam operador autorizado.');
  try{const requests=await syncProcesses(changes.map(p=>p.id));if(!requests)return notify('Processos salvos. Não há novas solicitações de agenda ou e-mail para esta alteração.');notify('Processos salvos; solicitações de agenda e comunicação confirmadas.');}catch(error){notify('Processos salvos; integração pendente: '+error.message,true);}
 }
 function importPreview(preview,unknown=[]){
  return `<div class="notice ${preview.erros?'error':''}">${preview.linhas} linhas · ${preview.novos} novos · ${preview.atualizacoes} atualizações · ${preview.semAlteracao} sem alteração · ${preview.erros} erros. Nenhum dado foi gravado.</div>${table(['Linha','Registro','Ação','Detalhe'],(preview.registros||[]).map(r=>`<tr><td>${r.linha}</td><td>${esc(r.identificacao||r.cpf||'')}${r.ordens?'<div class="table-sub">Ordens: '+esc(r.ordens)+'</div>':''}</td><td>${esc(r.acao)}</td><td>${esc(r.mensagem)}</td></tr>`).join(''))}${unknown.length?`<label class="checkbox-field notice"><input type="checkbox" id="ack-unknown"> As colunas adicionais ${unknown.map(esc).join(', ')} serão ignoradas. Conferi o arquivo.</label>`:''}${preview.valido?'<button class="button primary" type="button" data-nead="confirm-import">Confirmar gravação deste lote</button>':'<p class="section-note">Corrija os erros no arquivo e pré-valide novamente.</p>'}`;
 }

 function selectedStatuses(){const selected=selectionValues(ns.filters.etapa);return [...new Set((selected.length?selected:Object.keys(statuses)).flatMap(stage=>statuses[stage]||[]))];}
 function situationFilter(){return multi('situacao','Situação',Object.fromEntries(selectedStatuses().map(s=>[s,label(s)])),'Todas');}
 function filters(){
  const academic=['painel','ofertas','processos','grade','alocacao'].includes(ns.view);
  const controls=academic?['curso','turma','matriz','ordem_disciplina','disciplina'].map(key=>multi(key,{curso:'Curso',turma:'Turma',matriz:'Matriz',ordem_disciplina:'Ordem',disciplina:'Disciplina'}[key],rowChoices(key),'Todos')).join('')+
   ['docente','mediador'].map(key=>multi(key,key==='docente'?'Docente':'Mediador Pedagógico',{
    ...(key==='mediador'?{__sem_mediador__:'Sem mediador alocado'}:{}),
    ...Object.fromEntries(ns.rows.flatMap(r=>[...(r.participantes||[]),...(key==='mediador'?(r.processos||[]).filter(p=>p.tipo==='revisao'&&p.dados?.tutor_revisao_id).map(p=>({id:p.dados.tutor_revisao_id,nome_completo:ns.people.find(x=>x.id===p.dados.tutor_revisao_id)?.nome_completo||'Mediador da revisão',papel:'mediador'})):[])]).filter(p=>p.papel===key).map(p=>[p.id,p.nome_completo]))
   },'Todos')).join('')+multi('etapa','Processo',stages,'Todos')+situationFilter()+multi('inicio','Datas de início',rowChoices('inicio',formatDate),'Todas as datas'):'';
  return '<div class="list-toolbar wrap"><input class="filter-input" id="nead-search" type="search" aria-label="Buscar nos registros" placeholder="Buscar nos registros carregados" value="'+esc(ns.search)+'">'+controls+filterActions()+'</div>';
 }

 function render(main=document.querySelector('#main')){
  if(!main||ns.view!==state.view)return;
  const view=ns.view;let body='';const allocationForm=document.querySelector('#allocation-form');const allocationValues=view==='alocacao'&&allocationForm?Object.fromEntries(new FormData(allocationForm)):null;
  if(view==='painel')body=heading('Painel gerencial','Acompanhe o fluxo acadêmico e as pendências da equipe.',`<button class="button secondary" data-nead="csv">Exportar ofertas</button><button class="button secondary" data-nead="csv-mediadores">Relatório por mediador</button>`)+filters()+'<div id="nead-results"></div>';
  if(view==='ofertas')body=heading('Ofertas acadêmicas','Cadastro, calendário acadêmico e acompanhamento das ofertas.',(write('ofertas')?'<button class="button primary" data-nead="new">Nova oferta</button>':'')+(write('ofertas')&&write('importacoes')?'<button class="button secondary" data-nead="open-import" data-type="ofertas">Importar ofertas</button>':''))+`<section class="panel">${filters()}<div id="nead-results"></div>${footer()}</section>`;
  if(view==='pessoas')body=heading('Pessoas','Cadastro mestre de docentes e mediadores pedagógicos, identificado pelo CPF.',(write('pessoas')?'<button class="button primary" data-nead="new">Nova pessoa</button>':'')+(write('pessoas')&&write('importacoes')?'<button class="button secondary" data-nead="open-import" data-type="pessoas">Importar pessoas</button>':''))+`<section class="panel">${filters()}<div id="nead-results"></div>${footer()}</section>`;
  if(['processos','grade'].includes(view))body=heading('Gestão dos Processos','Acompanhe as cinco etapas e edite várias ofertas em um único lote.',`<div class="segmented" aria-label="Visualização dos processos"><button class="button ${ns.processMode==='resumo'?'primary':'secondary'}" data-nead="process-mode" data-mode="resumo" aria-pressed="${ns.processMode==='resumo'}">Acompanhamento</button><button class="button ${ns.processMode==='edicao'?'primary':'secondary'}" data-nead="process-mode" data-mode="edicao" aria-pressed="${ns.processMode==='edicao'}">Edição em lote</button></div>${ns.processMode==='edicao'&&write('processos')?'<button class="button primary" data-nead="save-grade">Salvar alterações do lote</button>':''}`)+`<section class="panel">${filters()}<div id="joint-toolbar"></div><p class="section-note" id="draft-count">${ns.drafts.size} processo(s) com alterações não salvas. As edições são preservadas ao filtrar.</p><div id="nead-results"></div>${footer()}</section>`;
  if(view==='alocacao')body=heading('Alocação de pessoas','Uma pessoa pode atuar em diferentes papéis e ofertas.')+(write(view)?`<form id="allocation-form" class="panel panel-body form-grid">${select('pessoa_id','Pessoa ativa',peopleOptions(),'','required')}${select('papel','Papel na oferta',{docente:'Docente',mediador:'Mediador Pedagógico'},'mediador')}<label class="field">Modo<select name="substituir"><option value="false">Adicionar participante</option><option value="true">Substituir participantes deste papel</option></select></label><div class="field"><span>Ofertas selecionadas abaixo</span><button class="button primary" type="submit">Salvar alocação</button></div></form>`:'')+`<section class="panel">${filters()}<div id="nead-results"></div>${footer()}</section>`;
  if(view==='agenda')body=heading('Central de agendamentos','Alinhamentos e revisões compartilhados em uma única reunião.')+'<div class="notice">As ações usam nead@univel.br. Alterações pendentes só estão concluídas quando a agenda e a comunicação forem confirmadas.</div><section class="panel">'+agendaFilters()+'</section><div id="agenda-calendar"></div><section class="panel"><div class="panel-head"><h2>Reuniões relacionadas</h2></div><div id="nead-results"></div>'+footer()+'</section>';
  if(view==='usuarios')body=heading('Usuários e acessos','Cadastre o e-mail antes do primeiro login e defina perfil e permissões.',write('usuarios')?'<button class="button primary" data-nead="new-user">Pré-cadastrar usuário</button>':'')+'<section class="panel"><div id="nead-results"></div>'+footer()+'</section>';
  if(view==='auditoria')body=heading('Auditoria operacional','Alterações por campo, com identificação do operador autenticado.')+'<section class="panel"><div id="nead-results"></div>'+footer()+'</section>';
  if(view==='importacoes')body=heading('Importações','Pré-valide o arquivo antes de confirmar a gravação. Até 500 linhas por lote.')+`<section class="panel panel-body"><form id="import-form" class="form-grid">${select('tipo','Base a importar',{pessoas:'Pessoas',ofertas:'Ofertas'},'pessoas')}<label class="field">Arquivo CSV, TSV ou XLSX<input name="arquivo" type="file" accept=".csv,.tsv,.txt,.xlsx" required></label><label class="field" id="import-sheet-label" hidden>Aba do XLSX<select id="import-sheet"></select></label><button class="button secondary" type="submit">Pré-validar arquivo</button></form><p class="section-note">Pessoas: CPF, NOME_COMPLETO, TELEFONE, EMAIL, STATUS. Ofertas: ID_OFERTA (opcional), CURSO, TURMA, MATRIZ, ORDEM_DISCIPLINA, DISCIPLINA e datas acadêmicas. Selecione a aba ao usar XLSX ou exporte como CSV. Os cabeçalhos originais são reconhecidos.</p><div id="import-preview"></div></section>`;
  main.innerHTML=body;
  if(allocationValues)for(const [name,value] of Object.entries(allocationValues)){const input=document.querySelector('#allocation-form [name="'+name+'"]');if(input)input.value=value;}
  const results=document.querySelector('#nead-results');if(results&&allViews.includes(view)){results.setAttribute('role','region');results.setAttribute('aria-label','Resultados de '+modules[view==='grade'?'processos':view]);results.tabIndex=0;}
  updateResults();if(view==='painel')onPainel?.(main);
 }
 function updateResults(){
  const box=document.querySelector('#nead-results');if(!box)return;
  const jointBar=document.querySelector('#joint-toolbar');
  if(jointBar){const enabled=ns.resultsReady&&jointEnabled();jointBar.innerHTML=enabled?'<div class="joint-toolbar"><div><strong>'+ns.jointSelection.size+' oferta(s) selecionada(s)</strong><p>Selecione ofertas da mesma disciplina e do mesmo grupo de ordens.</p></div><div class="actions"><button type="button" class="button secondary" data-nead="joint-all" '+(!ns.jointSelection.size?'disabled':'')+'>Marcar/desmarcar compatíveis</button><button type="button" class="button primary" data-nead="joint-open" '+(!ns.jointSelection.size?'disabled':'')+'>Agendar reunião conjunta'+(ns.jointSelection.size?' ('+ns.jointSelection.size+')':'')+'</button></div></div>':'';if(!enabled)ns.jointSelection.clear();}
  const gated=allViews.includes(ns.view);box.classList.toggle('nead-results-scroll',gated&&ns.resultsReady);
  document.querySelectorAll('[data-nead="csv"],[data-nead="csv-mediadores"]').forEach(button=>button.disabled=gated&&!ns.resultsReady);
  const calendarBox=document.querySelector('#agenda-calendar');if(calendarBox)calendarBox.innerHTML=ns.resultsReady?renderMeetingCalendar(filtered(),{anchor:ns.calendarAnchor,mode:ns.calendarMode}):'';
  if(gated&&!ns.resultsReady){ns.groups=[];box.innerHTML='<div class="empty filter-results-empty" role="status"><h3>Aplique os filtros para visualizar os resultados</h3><p>Escolha os critérios e clique em Aplicar filtros. Para consultar todos os registros, aplique sem selecionar opções.</p></div>';refreshFooter();return;}
  const allRows=filtered(),view=ns.view,rows=view==='painel'?allRows:allViews.includes(view)?allRows.slice(ns.page*500,(ns.page+1)*500):allRows;
  if(view==='alocacao'){const visible=new Set(rows.map(r=>r.id));ns.allocationSelection=new Set([...ns.allocationSelection].filter(id=>visible.has(id)));}
  const offersRow=r=>`<td><strong>${esc(r.disciplina)}</strong><div class="table-sub">Ordem ${esc(ordemOf(r))} · ${esc(r.matriz)}</div></td><td>${esc(r.curso)}<div class="table-sub">Turma ${esc(displayTurma(r.turma))}</div></td><td>${formatDate(r.inicio)}</td>`;
  if(view==='pessoas')box.innerHTML=table(['Nome','Contato','Situação','Ação'],rows.map(r=>`<tr><td><strong>${esc(r.nome_completo)}</strong><div class="table-sub">CPF ${esc(r.cpf||'Não informado')}</div></td><td>${esc(r.email||'—')}<div class="table-sub">${esc(r.telefone)}</div></td><td>${r.ativo?'Ativo':'Inativo'}</td><td><button class="row-open" data-nead="edit" data-id="${r.id}">${write('pessoas')?'Editar':'Consultar'}</button></td></tr>`).join(''));
  if(view==='ofertas')box.innerHTML=table(['Disciplina','Curso e turma','Início','Situação','Ação'],rows.map(r=>`<tr>${offersRow(r)}<td>${esc(r.status_oferta)}</td><td><button class="row-open" data-nead="edit" data-id="${r.id}">${write('ofertas')?'Editar':'Consultar'}</button></td></tr>`).join(''));
  if(['processos','grade'].includes(view)&&ns.processMode==='resumo')box.innerHTML=table([...(jointEnabled()?['Selecionar']:[]),'Disciplina','Curso e turma','Início','Participantes',...Object.values(stages),'Próxima ação','Ação'],rows.map(r=>`<tr>${jointEnabled()?'<td>'+jointChoice(r)+'</td>':''}${offersRow(r)}<td>${r.participantes.map(p=>esc(p.nome_completo)).join('<br>')||'Não alocados'}</td>${Object.keys(stages).map(t=>`<td><span class="badge ${completed(r.processos.find(p=>p.tipo===t)||{})?'finalizada':'rascunho'}">${esc(label(r.processos.find(p=>p.tipo===t)?.status||'pendente'))}</span></td>`).join('')}<td>${esc(nextAction(r))}</td><td><button class="row-open" data-nead="offer-processes" data-id="${r.id}">Abrir oferta</button></td></tr>`).join(''));
  if(view==='alocacao')box.innerHTML=table(['Selecionar','Disciplina','Curso e turma','Início','Participantes'],rows.map(r=>`<tr><td><input type="checkbox" name="offerselection" value="${r.id}" aria-label="Selecionar ${esc(r.disciplina)} ${esc(r.curso)}" ${ns.allocationSelection.has(r.id)?'checked ':''}${write('alocacao')?'':'disabled'}></td>${offersRow(r)}<td>${r.participantes.map(p=>`${esc(p.nome_completo)} <span class="table-sub">(${p.papel==='mediador'?'Mediador Pedagógico':'Docente'})</span>`).join('<br>')||'Não alocada'}</td></tr>`).join(''));
  if(['processos','grade'].includes(view)&&ns.processMode==='edicao'){
   box.innerHTML=renderProcessGrid(rows,{stage:ns.filters.etapa,draft:draftProcess,people:peopleOptions(),canWrite:t=>write('processos')&&write(t),selectionCell:jointEnabled()?jointChoice:null});
  }
  if(view==='painel'){
   const total=rows.length,done=rows.flatMap(r=>r.processos).filter(completed).length,finished=rows.filter(r=>r.processos.every(completed)).length;
   const groups=new Map();for(const r of rows){const people=r.participantes.filter(p=>p.papel==='mediador');for(const person of people.length?people:[{id:'__sem_mediador__',nome_completo:'Sem mediador alocado'}]){const name=person.nome_completo,key=person.id;const g=groups.get(key)||{id:key,name,total:0,pendencias:0,...Object.fromEntries(Object.keys(stages).map(k=>[k,0]))};g.total++;g.pendencias+=r.processos.filter(p=>!completed(p)).length;for(const p of r.processos.filter(p=>!completed(p)))g[p.tipo]++;groups.set(key,g);}}
   ns.groups=[...groups.values()];box.innerHTML=`<div class="stats">${[['Ofertas filtradas',total],['Avanço geral',total?Math.round(done/(total*5)*100)+'%':'0%'],['Fluxos concluídos',finished],['Com pendências',total-finished],['Atenção gerencial',rows.filter(r=>r.processos.filter(p=>!completed(p)).length>=3).length]].map(([t,n])=>`<article class="stat"><div class="stat-top">${t}</div><div class="stat-value">${n}</div></article>`).join('')}</div><p class="section-note">Indicadores de todas as ${total} ofertas que atendem aos filtros.</p><section class="panel"><div class="panel-head"><h2>Avanço por processo</h2></div>${table(['Etapa','Concluídos','Pendentes','Avanço'],Object.entries(stages).map(([k,v])=>{const n=rows.filter(r=>completed(r.processos.find(p=>p.tipo===k)||{})).length;return `<tr><td>${v}</td><td>${n}</td><td>${total-n}</td><td><progress max="${total||1}" value="${n}"></progress></td></tr>`;}).join(''))}</section><section class="panel"><div class="panel-head"><h2>Acompanhamento por mediador pedagógico</h2></div>${table(['Mediador','Ofertas',...Object.values(stages),'Pendências','Avanço'],ns.groups.map(g=>`<tr><td><button class="text-button" data-nead="filter-mediator" data-id="${g.id}">${esc(g.name)}</button></td><td>${g.total}</td>${Object.keys(stages).map(k=>`<td>${g[k]}</td>`).join('')}<td>${g.pendencias}</td><td>${Math.round((1-g.pendencias/(g.total*5))*100)}%</td></tr>`).join(''))}${footer()}</section><section class="panel"><div class="panel-head"><h2>Ofertas, pendências e próxima ação</h2></div>${table(['Oferta','Curso e turma','Início','Participantes','Avanço','Pendências','Próxima ação','Ação'],rows.map(r=>{const done=r.processos.filter(completed).length;return `<tr><td>${esc(r.codigo_legado||r.id)}<br><strong>${esc(r.disciplina)}</strong></td><td>${esc(r.curso)} · ${esc(displayTurma(r.turma))}</td><td>${formatDate(r.inicio)}</td><td>${r.participantes.map(p=>esc(p.nome_completo)).join('<br>')}</td><td>${Math.round(done/5*100)}% (${done}/5)</td><td>${5-done}</td><td>${esc(nextAction(r))}</td><td><button class="row-open" data-nead="offer-processes" data-id="${r.id}">Abrir oferta</button></td></tr>`;}).join(''))}</section>`;
  }
  if(view==='agenda')box.innerHTML=table(['Reunião','Data e hora','Ofertas','Participantes e convidados','Situação / e-mail','Link','Ações'],rows.map(r=>`<tr><td><strong>${esc(r.disciplina)}</strong><div class="table-sub">${stages[r.tipo]}</div></td><td>${formatDate(r.data_local)}<br>${esc(r.hora_local.slice(0,5))}</td><td>${r.contexto.ofertas.map(o=>`${esc(o.curso)} · ${esc(displayTurma(o.turma))}`).join('<br>')}</td><td>${r.contexto.participantes.map(p=>`${esc(p.nome_completo)} <span class="table-sub">${p.papel==='mediador'?'Mediador Pedagógico':'Docente'}</span>`).join('<br>')}${r.convidados?.length?'<div class="table-sub">Convidados: '+r.convidados.map(esc).join(', ')+'</div>':''}</td><td>${esc(label(r.status))}<div class="table-sub">Agenda: ${r.legado_preservado?'Agendamento anterior preservado':(r.status_integracao==='sincronizada'?(r.status==='cancelada'?'Cancelamento confirmado':'Sincronizada'):agendaState(r).processing?'Em processamento':esc(r.status_integracao.replaceAll('_',' ')))}</div><div>E-mail: ${emailStatus(r)}</div>${agendaState(r).manual?'<span class="badge cancelada">Conferência manual necessária</span>':''}</td><td>${r.link_efetivo||r.link_externo?`<a href="${esc(r.link_efetivo||r.link_externo)}" target="_blank" rel="noopener noreferrer">Acessar reunião ↗</a>`:'Não confirmado'}</td><td><div class="actions wrap">${r.tipo==='alinhamento'&&r.status!=='cancelada'&&permission('atas')!=='negado'?`<button class="row-open" data-nead="meeting-ata" data-id="${r.id}" ${r.ata_excluida?'disabled':''}>${r.ata_excluida?'Ata regular excluída — solicite ao administrador a restauração do rascunho':r.ata_id?'Abrir ata':'Gerar ata'}</button>`:''}${renderAgendaActions(r,write('agenda'))}</div></td></tr>`).join(''));
  if(view==='usuarios')box.innerHTML=table(['Conta','Perfil','Situação','Ação'],rows.map(r=>`<tr><td>${esc(r.email)}</td><td>${esc(roles[r.perfil]||'Aguardando autorização')}</td><td>${esc(userAccessStatus(r))}</td><td><button class="row-open" data-nead="edit-user" data-id="${r.id}">Definir acesso</button></td></tr>`).join(''));
  if(view==='auditoria')box.innerHTML=table(['Data','Operador','Registro','Campo','Antes','Depois'],rows.map(r=>`<tr><td>${esc(new Date(r.criado_em).toLocaleString('pt-BR'))}</td><td>${esc(r.operador||'Sistema')}</td><td>${esc(r.entidade)}<div class="table-sub">${esc(r.registro)}</div></td><td>${esc(r.campo)}</td><td class="log-value">${esc(JSON.stringify(r.anterior))}</td><td class="log-value">${esc(JSON.stringify(r.novo))}</td></tr>`).join(''));
  if(view!=='painel'){const currentFooter=document.querySelector('#main .table-footer');if(currentFooter)currentFooter.outerHTML=footer();}
 }
 function meetingRescheduleFields(r){return field('data_local','Nova data',r.data_local,'date','required')+field('hora_local','Novo horário',r.hora_local.slice(0,5),'time','required')+field('link_externo','Link externo informado',r.link_externo,'url')+'<div class="form-actions notice">A alteração será aplicada a todas as ofertas desta reunião.</div>';}
 function showMeetingDetails(rows,title){
  document.querySelector('#agenda-meeting-dialog')?.close();
  const dialog=document.createElement('dialog');dialog.id='agenda-meeting-dialog';dialog.className='calendar-dialog agenda-meeting-dialog';dialog.setAttribute('aria-labelledby','agenda-meeting-title');
  const details=()=>{delete dialog.dataset.editing;dialog.innerHTML=renderMeetingDetails(rows,title,{renderActions:r=>renderAgendaActions(r,write('agenda'),{detail:true})});};
  const canClose=()=>!state.busy&&(!dialog.dataset.editing||!state.dirty||confirm('Descartar alterações não salvas do reagendamento?'));
  dialog.addEventListener('click',e=>{
   if(e.target.closest('[data-agenda-back]')){if(canClose()){state.dirty=false;ns.editing=null;details();}return;}
   if(e.target.closest('[data-agenda-close]')){if(canClose())dialog.close();return;}
   if(e.target===dialog){const rect=dialog.getBoundingClientRect();if((e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)&&canClose())dialog.close();}
  });
  dialog.addEventListener('cancel',e=>{if(!canClose())e.preventDefault();});
  dialog.addEventListener('close',()=>{if(dialog.dataset.editing){ns.editing=null;state.dirty=false;}dialog.remove();},{once:true});
  details();document.querySelector('#main').append(dialog);dialog.showModal();
 }
 function processFields(p,disabled=false){return processFieldSpecs(p,peopleOptions()).map(s=>processControl(s,disabled?'disabled':'')).join('');}
 function showForm(title,content,kind,record=null){
  ns.editing={kind,record};state.dirty=false;document.querySelector('#main').innerHTML=heading(title,'Confira os dados antes de salvar.','<button class="button secondary" data-nead="back">Voltar</button>')+`<section class="panel panel-body"><form id="nead-edit-form" class="form-grid">${content}<div class="form-actions"><div id="nead-form-error" role="alert"></div>${['readonly','importacao'].includes(kind)?'':'<button class="button primary" type="submit">Salvar</button>'}</div></form></section>`;
 }
 function editUser(r={}){showForm(r.id?'Acesso de '+esc(r.email):'Pré-cadastrar usuário',field('email','E-mail do usuário',r.email,'email','required autocomplete="email" '+(r.id?'readonly':''))+'<div class="form-actions notice">O usuário deve entrar com este mesmo e-mail confirmado. O pré-cadastro não cria senha e não envia e-mail.</div>'+select('perfil','Perfil',roles,r.perfil||'consulta')+select('ativo','Acesso ativo',{'true':'Sim','false':'Não'},String(r.ativo??true))+'<div class="form-actions"><h3>Permissões por módulo</h3><p>“Padrão do perfil” aplica as regras do nível selecionado. Consulta permanece somente leitura. A administração de usuários permanece disponível ao administrador. O último administrador ativo deve ser preservado.</p></div>'+Object.entries({...modules,...stages,atas:'Gestão de Atas'}).filter(([k])=>!['grade','usuarios'].includes(k)).map(([k,v])=>select('perm_'+k,v,{'':'Padrão do perfil',negado:'Sem acesso',leitura:'Consulta',escrita:'Operar'},r.permissoes?.[k]||'')).join(''),'usuarios',r);}
 function editRecord(record={}){const isPerson=ns.view==='pessoas',fields=isPerson?personFields:offerFields,w=write(ns.view);showForm((record.id?'Editar ':'Cadastrar ')+(isPerson?'pessoa':'oferta'),fields.map(([k,t,type,e])=>field(k,t,k==='turma'?displayTurma(record[k]):k==='ordem_disciplina'?ordemOf(record):record[k],type,(!w?'disabled ':isPerson&&k==='cpf'&&record.id?'readonly ':'')+e)).join('')+select(isPerson?'ativo':'ativa','Cadastro ativo',{'true':'Sim','false':'Não'},String((isPerson?record.ativo:record.ativa)??true),!w?'disabled':''),w?ns.view:'readonly',record);}
 function formProcess(form,p){const v=Object.fromEntries(new FormData(form)),dados={...p.dados};for(const [k,x]of Object.entries(v))if(!['status','confirmar_efeitos'].includes(k)&&x!==String(p.dados?.[k]??''))dados[k]=x;return {id:p.id,revisao:p.revisao,status:v.status||p.status,dados};}
 function editOfferProcesses(o){captureDrafts();ns.editing={kind:'offer',record:o};document.querySelector('#main').innerHTML=heading(esc(o.disciplina),esc(o.curso)+' · Turma '+esc(displayTurma(o.turma)),'<button class="button secondary" data-nead="back">Voltar</button>')+o.processos.map(p=>`<section class="panel panel-body"><h2>${stages[p.tipo]}</h2><form class="form-grid process-form" data-process="${p.id}">${processFields(draftProcess(p),!write('processos')||!write(p.tipo))}${write('processos')&&write(p.tipo)?`<div class="form-actions"><button class="button primary" type="submit">Salvar etapa</button></div>`:''}</form></section>`).join('');}
 function exportCsv(rows,name){const keys=Object.keys(rows[0]||{}).filter(k=>k!=='ordens_disciplina'),safe=v=>{let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};const blob=new Blob(['\uFEFF',keys.map(safe).join(';'),'\r\n',...rows.map(r=>keys.map(k=>safe(k==='turma'?displayTurma(r[k]):k==='ordem_disciplina'?ordemOf(r):r[k])).join(';')+'\r\n')],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
 const handleError=e=>{const el=document.querySelector('#nead-form-error');if(el)el.textContent=e.message;notify(e.message||'Não foi possível salvar.',true);};
 document.querySelector('#app').addEventListener('input',e=>{if(e.target.closest('.grade-row,.process-form')||e.target.matches('[data-grade-input]'))captureDrafts();else if(e.target.closest('#nead-edit-form'))state.dirty=true;if(e.target.id==='nead-search'){captureDrafts();ns.search=e.target.value;invalidateResults();}});
 document.querySelector('#app').addEventListener('keydown',e=>{if(e.target.id==='nead-search'&&e.key==='Enter'){e.preventDefault();applyFilters();}});
 document.querySelector('#app').addEventListener('change',async e=>{if(e.target.name==='joint-offer'){captureDrafts();if(e.target.checked)ns.jointSelection.add(e.target.value);else ns.jointSelection.delete(e.target.value);updateResults();return;}if(e.target.name==='offerselection'){if(e.target.checked)ns.allocationSelection.add(e.target.value);else ns.allocationSelection.delete(e.target.value);return;}if(e.target.matches('[data-grade-input]'))captureDrafts();if(e.target.matches('[data-multi-filter]')&&ns.view===state.view&&allViews.includes(ns.view)&&!['record-status','atas-status','batch-status'].includes(e.target.dataset.multiFilter)){
 captureDrafts();const change=readMultiFilter(e.target);ns.page=0;ns.filters[change.key]=change.values;
 if(change.key==='etapa'){const allowed=selectedStatuses();ns.filters.situacao=selectionValues(ns.filters.situacao).filter(value=>allowed.includes(value));document.querySelector('[data-filter-control="situacao"]').outerHTML=situationFilter();}
 invalidateResults();return;
 }if(e.target.name==='arquivo'){ns.preview=null;document.querySelector('#import-preview').textContent='';const f=e.target.files[0];document.querySelector('#import-sheet-label').hidden=true;if(f&&/\.xlsx$/i.test(f.name)){try{ns.workbook=await readWorkbook(f);ns.workbookFile=f.name+':'+f.size+':'+f.lastModified;document.querySelector('#import-sheet').innerHTML=ns.workbook.map((s,i)=>`<option value="${i}">${esc(s.name)}</option>`).join('');document.querySelector('#import-sheet-label').hidden=false;}catch(error){handleError(error);}}}if(e.target.id==='grade-stage'){if(state.dirty&&!confirm('Descartar alterações da grade?')){e.target.value=ns.stage||'producao';return;}state.dirty=false;ns.stage=e.target.value;updateResults();}});
 document.querySelector('#app').addEventListener('click',async e=>{
  const el=e.target.closest('[data-nead]');if(!el||el.disabled||state.busy)return;const action=el.dataset.nead,r=ns.rows.find(x=>x.id===el.dataset.id);let agendaBusy=false;const actionDialog=el.closest('#agenda-meeting-dialog');
  try{
   if(['refresh','back','previous','next'].includes(action)){if(state.dirty&&!confirm('Descartar alterações não salvas?'))return;state.dirty=false;ns.drafts.clear();if(action==='previous')ns.page=Math.max(0,ns.page-1);if(action==='next')ns.page++;if(['previous','next'].includes(action)&&allViews.includes(state.view))return render();return load(state.view);}
   if(action.startsWith('agenda-calendar-')){
    if(state.view!=='agenda'||!ns.resultsReady)return;
    const rows=filtered();
    if(action==='agenda-calendar-detail'){const meeting=rows.find(x=>x.id===el.dataset.id);if(meeting)return showMeetingDetails([meeting]);return;}
    if(action==='agenda-calendar-day'){const meetings=meetingEvents(rows).filter(x=>x.start.slice(0,10)===el.dataset.day).map(x=>x.record);if(meetings.length)return showMeetingDetails(meetings,'Reuniões de '+calendarFormatDay(el.dataset.day));return;}
    if(action==='agenda-calendar-mode'&&['month','week'].includes(el.dataset.mode))ns.calendarMode=el.dataset.mode;
    if(action==='agenda-calendar-move'&&['-1','1'].includes(el.dataset.step))ns.calendarAnchor=calendarMove(ns.calendarAnchor,ns.calendarMode,Number(el.dataset.step));
    if(action==='agenda-calendar-today')ns.calendarAnchor=calendarToday();
    return updateResults();
   }
   if(action==='joint-open')return openJoint();
   if(action==='joint-all'){
    if(!jointEnabled()||!ns.resultsReady||!jointRows().length)return;
    captureDrafts();const key=jointGroup(jointRows()[0]),compatible=filtered().filter(o=>jointGroup(o)===key&&jointTypes([...jointRows(),o]).length);
    const all=compatible.every(o=>ns.jointSelection.has(o.id));if(all)ns.jointSelection.clear();else compatible.slice(0,500).forEach(o=>ns.jointSelection.add(o.id));return updateResults();
   }
   if(action==='apply-filters')return applyFilters();
   if(action==='clear-filters'){captureDrafts();ns.jointSelection.clear();ns.search='';ns.filters={};ns.resultsReady=false;ns.allocationSelection.clear();ns.page=0;return render();}
   if(action==='process-mode'){captureDrafts();ns.processMode=el.dataset.mode;return render();}if(action==='filter-mediator'){captureDrafts();ns.filters.mediador=[el.dataset.id];ns.resultsReady=true;ns.page=0;return render();}if(action==='new')return editRecord();if(action==='edit')return editRecord(r);if(action==='offer-processes'){if(permission('processos')==='negado')return notify('Seu perfil não permite abrir os processos.',true);captureDrafts();ns.people=await query('processos',{catalogo_pessoas:true});return editOfferProcesses(r);}
   if(action==='open-import'){if(!write('importacoes')||!write(ns.view))throw Error('Seu perfil não permite importar esta base.');if(state.dirty&&!confirm('Descartar alterações não salvas?'))return;ns.importType=el.dataset.type;ns.preview=null;ns.importRows=[];return showForm('Importar '+(ns.importType==='pessoas'?'pessoas':'ofertas'),'<div class="form-actions"><a class="button secondary" href="./modelos/modelo-'+ns.importType+'.xlsx?v=20261103-multiplas-1" download>Baixar modelo de importação</a><p>Preencha a partir da segunda linha e mantenha os cabeçalhos. O modelo está vazio para evitar importações de exemplo.</p><p>'+ (ns.importType==='pessoas'?'CPF com 11 dígitos como texto; STATUS: Ativo ou Inativo.':'CURSO, TURMA, MATRIZ, ORDEM_DISCIPLINA e DISCIPLINA são obrigatórios. ID_OFERTA é opcional. Separe várias ordens por vírgula na mesma célula (ex.: 1, 2 ou Módulo 1, Módulo 2); cada linha continuará sendo uma oferta. Datas no formato dia/mês/ano. Preserve TURMA e MATRIZ como texto.') +'</p></div><input type="hidden" name="tipo" value="'+ns.importType+'"><label class="field">Arquivo CSV, TSV ou XLSX<input name="arquivo" type="file" accept=".csv,.tsv,.txt,.xlsx" required></label><label class="field" id="import-sheet-label" hidden>Aba do XLSX<select id="import-sheet"></select></label><div class="form-actions"><p>Pré-valide até 500 linhas antes de confirmar a gravação. Os cabeçalhos originais são reconhecidos.</p><button class="button secondary" type="submit">Pré-validar arquivo</button><div id="import-preview"></div></div>','importacao');}
   if(action==='new-user')return editUser();
   if(action==='edit-user')return editUser(r);
   if(['csv','csv-mediadores'].includes(action)&&!ns.resultsReady)return notify('Aplique os filtros antes de exportar.');
   if(action==='csv')return exportCsv(filtered().map(({processos,participantes,...o})=>({...o,proxima_acao:nextAction({processos}),docentes:participantes.filter(p=>p.papel==='docente').map(p=>p.nome_completo).join(' / '),mediadores:participantes.filter(p=>p.papel==='mediador').map(p=>p.nome_completo).join(' / '),...Object.fromEntries(processos.map(p=>[p.tipo,label(p.status)]))})),'ofertas-nead');
   if(action==='csv-mediadores')return exportCsv((ns.groups||[]).map(g=>({MEDIADOR_PEDAGOGICO:g.name,OFERTAS:g.total,...Object.fromEntries(Object.keys(stages).map(k=>[stages[k],g[k]])),PENDENCIAS:g.pendencias,AVANCO_PERCENTUAL:Math.round((1-g.pendencias/(g.total*5))*100)})),'relatorio-mediadores');
   if(action==='save-grade'){
    captureDrafts();const changes=[...ns.drafts.values()];if(!changes.length)return notify('Nenhuma alteração para salvar.');
    if(!confirmSave(changes))return;el.disabled=true;await mutate('processos','grade',changes);ns.drafts.clear();state.dirty=false;
    await finishProcesses(changes);return load(state.view);
   }
   if(action==='meeting-ata'){if(r.ata_id)return openRecord(r.ata_id);if(permission('atas')!=='escrita')return notify('Seu perfil permite consultar atas existentes.',true);return createAta(r.id);}
   if(action.startsWith('agenda-')&&(!r||!write('agenda')||!agendaState(r).actions.includes(action.slice(7))))throw Error('Seu acesso ou a situação atual da reunião não permite esta ação. Atualize a Central.');
   if(action==='agenda-reagendar'){
    if(actionDialog){ns.editing={kind:'agenda',record:r};state.dirty=false;actionDialog.dataset.editing='true';actionDialog.innerHTML='<div class="agenda-dialog-heading"><h2 id="agenda-meeting-title">Reagendar reunião compartilhada</h2><button type="button" class="button secondary" data-agenda-close aria-label="Fechar reagendamento">✕</button></div><p>'+esc(r.disciplina)+'</p><form id="nead-edit-form" class="form-grid">'+meetingRescheduleFields(r)+'<div class="form-actions"><div id="nead-form-error" role="alert"></div><button type="button" class="button secondary" data-agenda-back>Voltar aos detalhes</button><button type="submit" class="button primary">Confirmar reagendamento</button></div></form>';return;}
    return showForm('Reagendar reunião compartilhada',meetingRescheduleFields(r),'agenda',r);
   }
   if(action.startsWith('agenda-')){if(action==='agenda-sincronizar'||action==='agenda-cancelar'&&r.status==='cancelada'){const current=agendaState(r);if(!current.pending)return notify('Não há pendências para esta reunião.');if(current.processing||current.manual)return notify(current.processing?'Operação em processamento. Atualize para conferir o resultado.':'Confira a execução anterior antes de repetir o envio.',true);}if(!confirm('Confirmar esta operação para todas as ofertas da reunião? A ação poderá atualizar a agenda e enviar uma comunicação consolidada.'))return;state.busy=true;agendaBusy=true;actionDialog?.querySelectorAll('button').forEach(b=>b.disabled=true);el.disabled=true;const result=await mutate('agenda',action.slice(7),{id:r.id,revisao:r.revisao,confirmar_efeitos:true});if(result.sem_pendencias){notify('Nenhuma pendência de agenda para sincronizar.');return load(state.view);}try{await invokeGoogle({reuniao_id:result.id,revisao:result.revisao,acao:action.slice(7)==='cancelar'?'cancelar':action.slice(7)==='reenviar'?'reenviar':'sincronizar',confirmar:true});notify('Agenda e comunicação confirmadas.');}catch(error){notify('Solicitação pendente: '+error.message,true);}return load(state.view);}
   if(action==='confirm-import'){if(!ns.preview?.valido)throw Error('Corrija os erros e pré-valide novamente.');if(ns.importRows.unknownHeaders?.length&&!document.querySelector('#ack-unknown')?.checked)throw Error('Confirme as colunas adicionais que serão ignoradas.');el.disabled=true;const result=await mutate('importacoes','confirmar',{tipo:ns.importType,linhas:ns.importRows});ns.preview=null;document.querySelector('#import-preview').textContent=`Importação confirmada: ${result.linhas} linhas. ${result.novos} novos registros.`;notify('Importação concluída.');}
  }catch(error){handleError(error);}finally{if(agendaBusy){state.busy=false;actionDialog?.querySelectorAll('button').forEach(b=>b.disabled=false);}if(el.isConnected)el.disabled=false;}
 });
 document.querySelector('#app').addEventListener('submit',async e=>{
  const form=e.target;if(!form.matches('#nead-edit-form,.process-form,#allocation-form,#import-form'))return;e.preventDefault();if(state.busy)return;state.busy=true;const submit=form.querySelector('[type="submit"]');if(submit)submit.disabled=true;
  try{
   const v=Object.fromEntries(new FormData(form));
   if(form.id==='import-form'||ns.editing?.kind==='importacao'){
    const file=new FormData(form).get('arquivo');let rows;if(/\.xlsx$/i.test(file.name)){if(ns.workbookFile!==file.name+':'+file.size+':'+file.lastModified)throw Error('Aguarde a leitura do XLSX e selecione a aba.');rows=ns.workbook[Number(document.querySelector('#import-sheet').value)].rows;}else{if(file.size>2097152)throw Error('CSV deve ter até 2 MB.');rows=parseDelimited(await file.text());}ns.importRows=mapImport(rows,v.tipo);ns.importType=v.tipo;ns.preview=await mutate('importacoes','prevalidar',{tipo:v.tipo,linhas:ns.importRows});document.querySelector('#import-preview').innerHTML=importPreview(ns.preview,ns.importRows.unknownHeaders);return;
   }
   if(form.id==='allocation-form'){const ids=[...document.querySelectorAll('[name="offerselection"]:checked')].map(x=>x.value);if(!ids.length)throw Error('Selecione ao menos uma oferta.');await mutate('alocacao','alocar',{...v,ofertas:ns.rows.filter(o=>ids.includes(o.id)).map(o=>({id:o.id,revisao:o.revisao}))});}
   else if(form.matches('.process-form')){captureDrafts();const p=ns.editing.record.processos.find(p=>p.id===form.dataset.process),change=formProcess(form,p);if(!confirmSave([change]))return;const updated=await mutate('processos','salvar',change);ns.editing.record.processos=ns.editing.record.processos.map(x=>x.id===p.id?updated:x);const offer=ns.rows.find(o=>o.id===ns.editing.record.id);if(offer)offer.processos=ns.editing.record.processos;ns.drafts.delete(p.id);state.dirty=ns.drafts.size>0;await finishProcesses([change]);editOfferProcesses(ns.editing.record);return;}
   else if(ns.editing.kind==='usuarios'){const permissions=Object.fromEntries(Object.entries(v).filter(([k,x])=>k.startsWith('perm_')&&x).map(([k,x])=>[k.slice(5),x]));const r=ns.editing.record;await rpc('nead_salvar_acesso_previo',{p_dados:{id:r.usuario_id||null,pre_cadastro_id:r.pre_cadastro_id||null,revisao:r.revisao??null,email:v.email,perfil:v.perfil,ativo:v.ativo==='true',permissoes:permissions}});if(r.usuario_id===state.user.id){state.dirty=false;notify('Seu acesso foi atualizado.');await refreshAccess();return;}}
   else if(ns.editing.kind==='agenda'){if(!confirm('Reagendar todas as ofertas e atualizar a agenda e a comunicação institucional?'))return;const saved=await mutate('agenda','reagendar',{...v,id:ns.editing.record.id,revisao:ns.editing.record.revisao,confirmar_efeitos:true});state.dirty=false;try{await invokeGoogle({reuniao_id:saved.id,revisao:saved.revisao,acao:'sincronizar',confirmar:true});notify('Reagendamento, agenda e comunicação confirmados.');}catch(error){notify('Reagendamento salvo; integração pendente: '+error.message,true);}await load(state.view);return;}
   else if(ns.editing.kind!=='readonly'){if(ns.editing.kind==='ofertas'){v.turma=turmaForSave(ns.editing.record.turma,v.turma);Object.assign(v,ordensDados(v.ordem_disciplina));}await mutate(ns.editing.kind,'salvar',recordSavePayload(ns.editing.kind,v,ns.editing.record));}
   state.dirty=false;notify('Alterações salvas.');await load(state.view);
  }catch(error){handleError(error);}finally{state.busy=false;if(submit?.isConnected)submit.disabled=false;}
 });
 return {load,permission};
}

export function parseDelimited(text){
 text=text.replace(/^\uFEFF/,'');const first=text.split(/\r?\n/,1)[0];const sep=first.includes('\t')?'\t':first.split(';').length>first.split(',').length?';':',';const rows=[];let row=[],value='',quote=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(ch==='"'){if(quote&&text[i+1]==='"'){value+='"';i++;}else quote=!quote;}else if(ch===sep&&!quote){row.push(value);value='';}else if((ch==='\n'||ch==='\r')&&!quote){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(value);if(row.some(x=>x.trim()))rows.push(row);row=[];value='';}else value+=ch;}
 if(quote)throw Error('Arquivo contém aspas sem fechamento.');row.push(value);if(row.some(x=>x.trim()))rows.push(row);if(rows.length<2)throw Error('Inclua cabeçalhos e ao menos uma linha.');return rows;
}
export {mapImport};
/* importação com aliases e diagnóstico compartilhado */

export function renderAgendaActions(r,canWrite,{detail=false}={}){
 if(!canWrite)return '';
 const state=agendaState(r);
 return state.actions.filter(action=>!detail||['reagendar','reenviar','cancelar'].includes(action)&&r.status!=='cancelada').map(action=>{
  const retry=action==='sincronizar'||action==='cancelar'&&r.status==='cancelada';
  const blocked=retry&&(state.processing||state.manual);
  const reason=state.processing?'Operação em processamento. Atualize para conferir o resultado.':'Confira a execução anterior antes de repetir o envio.';
  const title={reagendar:'Reagendar',reenviar:'Reenviar comunicação',sincronizar:'Reprocessar envios pendentes',cancelar:r.status==='cancelada'?'Confirmar cancelamento externo':'Cancelar'}[action];
  return '<button type="button" class="'+(detail?'button '+(action==='reagendar'?'primary':action==='cancelar'?'danger':'secondary'):'text-button')+'" data-nead="agenda-'+action+'" data-id="'+esc(r.id)+'"'+(blocked?' disabled title="'+esc(reason)+'"':'')+'>'+title+'</button>';
 }).join('');
}

export function recordSavePayload(kind,values,record={}){
 const data={...values,id:record.id||null,revisao:record.revisao??null};
 if(kind==='pessoas'){
  if(![true,false,'true','false'].includes(data.ativo))throw Error('Selecione se o cadastro está ativo.');
  data.ativo=data.ativo===true||data.ativo==='true';
 }
 return data;
}
