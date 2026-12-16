import {escapeHtml as esc,formatDate} from './model.js';
import {parseOrdens,ordemOf} from './ordem.js?v=20261103-multiplas-1';
import {displayTurma} from './turma.js?v=20261103-turma-1';
import {validDate} from './calendar-model.js?v=20261117-calendarios-1';
export const jointDiscipline=s=>String(s||'').trim().replace(/\s+/g,' ').toLowerCase();
export function jointGroup(o){const list=parseOrdens(o.ordens_disciplina||o.ordem_disciplina,o.ordem_tipo);return jointDiscipline(o.disciplina)+'|'+(list.some(x=>x.tipo==='modulo')?list.map(x=>x.tipo+':'+x.numero).join(','):'regular');}
export function jointAvailability(o,type){
 if(o.ativa===false)return 'Oferta inativa';
 const p=o.processos?.find(p=>p.tipo===type);
 if(!p)return 'Etapa indisponível';
 return (type==='alinhamento'?['pendente','cancelado']:['pendente','nao_agendada']).includes(p.status)?'':'Já agendada ou etapa avançada · confira na Central';
}
export function validateJointOffers(rows,type){
 if(!rows.length||rows.length>500)throw Error('Selecione entre 1 e 500 ofertas.');
 if(new Set(rows.map(o=>o.id)).size!==rows.length)throw Error('Seleção contém ofertas duplicadas.');
 if(rows.some(o=>jointGroup(o)!==jointGroup(rows[0])))throw Error('Selecione apenas ofertas da mesma disciplina e do mesmo grupo de ordens.');
 if(type&&!['alinhamento','revisao'].includes(type))throw Error('Tipo de reunião inválido.');
 if(type)for(const o of rows){const reason=jointAvailability(o,type);if(reason)throw Error(o.curso+' · '+displayTurma(o.turma)+': '+reason);}
 return rows;
}
export function jointPayload(rows,values){
 validateJointOffers(rows,values.tipo);
 if(!validDate(values.data)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(values.hora||''))throw Error('Informe data e horário válidos.');
 const link=String(values.link_externo||'');if(link&&!/^https?:\/\/[^\s]+$/i.test(link))throw Error('Informe um link HTTP ou HTTPS válido.');
 if(values.tipo==='revisao'&&(!link||!values.tutor_revisao_id))throw Error('A revisão exige link e Mediador Pedagógico ativo.');
 return {tipo:values.tipo,data:values.data,hora:values.hora,link_externo:link,...(values.tipo==='revisao'?{tutor_revisao_id:values.tutor_revisao_id,usuario_ava:values.usuario_ava||''}:{}),ofertas:rows.map(o=>{const p=o.processos.find(p=>p.tipo===values.tipo);return {id:o.id,revisao:o.revisao,processo_id:p.id,processo_revisao:p.revisao};}),confirmar_efeitos:true};
}
export function jointParticipants(rows,type,mediator,people){
 const ids=new Map();
 for(const o of rows)for(const p of o.participantes||[])if(p.ativo!==false&&(type!=='revisao'||p.papel==='docente'))ids.set(p.id+':'+p.papel,p);
 if(type==='revisao'){const p=people.find(p=>p.id===mediator&&p.ativo);if(p)ids.set(p.id+':mediador',{...p,papel:'mediador'});}
 return [...ids.values()].sort((a,b)=>a.nome_completo.localeCompare(b.nome_completo,'pt-BR'));
}
export function renderJointForm(rows,people,types){
 const selected=rows.map(o=>`<li>${esc(o.curso)} · Turma ${esc(displayTurma(o.turma))} · Ordem ${esc(ordemOf(o))}</li>`).join('');
 return `<div class="agenda-dialog-heading"><div><span class="eyebrow">AGENDAMENTO CONJUNTO</span><h2 id="joint-title">Agendar reunião conjunta</h2><p>${esc(rows[0].disciplina)}</p></div><button type="button" class="button secondary" data-joint-close aria-label="Fechar agendamento">✕</button></div><h3>Ofertas selecionadas</h3><ul class="joint-offers">${selected}</ul><form id="joint-form" class="form-grid"><label class="field form-actions">Tipo de reunião<select name="tipo">${types.map(t=>`<option value="${t}">${t==='revisao'?'Revisão':'Alinhamento'}</option>`).join('')}</select></label><label class="field">Data da reunião<input name="data" type="date" required></label><label class="field">Horário · Brasília<input name="hora" type="time" required></label><label class="field form-actions"><span id="joint-link-label">Link de participação (opcional)</span><input name="link_externo" type="url"></label><div id="joint-review-fields" class="form-actions form-grid" hidden><label class="field form-actions">Mediador Pedagógico da revisão<select name="tutor_revisao_id"><option value="">Selecione</option>${people.filter(p=>p.ativo).map(p=>`<option value="${esc(p.id)}">${esc(p.nome_completo)}</option>`).join('')}</select></label><label class="field form-actions">Usuário AVA para ofertas sem preenchimento (opcional)<input name="usuario_ava" type="text"><span class="section-note">Os usuários AVA já preenchidos serão mantidos em suas ofertas.</span></label></div><p class="notice form-actions" id="joint-rules"></p><div class="form-actions" id="joint-participants"></div><div class="form-actions"><div id="joint-error" role="alert"></div><button type="button" class="button secondary" data-joint-close>Voltar à seleção</button><button type="submit" class="button primary">Conferir agendamento</button></div></form><div id="joint-confirm" hidden></div>`;
}
export function renderJointConfirmation(rows,values,people){
 const offers=rows.map(o=>{const current=o.processos.find(p=>p.tipo==='revisao')?.dados?.usuario_ava;return `<tr><td>${esc(o.curso)} · ${esc(displayTurma(o.turma))}</td><td>${esc(ordemOf(o))}</td>${values.tipo==='revisao'?`<td>${esc(current?.trim()?current:values.usuario_ava||'Não preenchido')}${current?.trim()?'<div class="table-sub">Valor existente preservado</div>':''}</td>`:''}</tr>`;}).join('');
 const peopleText=jointParticipants(rows,values.tipo,values.tutor_revisao_id,people).map(p=>`${esc(p.nome_completo)} (${p.papel==='mediador'?'Mediador Pedagógico':'Docente'})`).join('<br>');
 return `<h3>Conferir antes de agendar</h3><p>${values.tipo==='revisao'?'Revisão':'Alinhamento'} · ${formatDate(values.data)} às ${esc(values.hora)} (Brasília)</p><p class="section-note">Link: ${esc(values.link_externo||(values.tipo==='alinhamento'?'Google Meet conforme a rotina institucional':'Não informado'))}</p><div class="table-scroll"><table><thead><tr><th>Oferta</th><th>Ordem</th>${values.tipo==='revisao'?'<th>Usuário AVA</th>':''}</tr></thead><tbody>${offers}</tbody></table></div><h3>Participantes</h3><p>${peopleText||'Não informados'}</p><p class="section-note">Os convidados adicionais já cadastrados em cada oferta também serão preservados.</p><div class="notice">A confirmação agendará todas as ofertas selecionadas em uma única reunião e poderá criar o evento e enviar a comunicação consolidada aos participantes.</div><div id="joint-confirm-error" role="alert"></div><div class="actions"><button type="button" class="button secondary" data-joint-edit>Voltar ao preenchimento</button><button type="button" class="button primary" data-joint-confirm>Confirmar agendamento</button></div>`;
}
