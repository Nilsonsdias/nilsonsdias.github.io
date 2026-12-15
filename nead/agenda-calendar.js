import {escapeHtml as esc,formatDate} from './model.js';
import {displayTurma} from './turma.js?v=20261103-turma-1';
import {ordemOf} from './ordem.js?v=20261103-multiplas-1';
import {emailStatus,agendaState} from './nead-logic.js?v=20261103-multiplas-1';
import {renderCalendar} from './calendar-render.js?v=20261117-calendarios-1';
import {validDate,addDays,period,today,titleFor} from './calendar-model.js?v=20261117-calendarios-1';

const typeLabel=r=>r.tipo==='revisao'?'Revisão':'Alinhamento';
const statusLabel=r=>({agendada:'Agendada',realizada:'Realizada',cancelada:'Cancelada'}[r.status]||r.status||'Não informada');
export function meetingAgendaStatus(r){
 if(r.legado_preservado)return 'Agendamento anterior preservado';
 if(r.status_integracao==='sincronizada')return r.status==='cancelada'?'Cancelamento confirmado':'Sincronizada';
 if(agendaState(r).processing)return 'Em processamento';
 return String(r.status_integracao||'Não confirmada').replaceAll('_',' ');
}
export function meetingEvents(rows){
 const seen=new Set(),events=[];
 for(const r of rows){
  const time=String(r.hora_local||'').slice(0,5);
  if(!r.id||seen.has(r.id)||!validDate(r.data_local)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))continue;
  seen.add(r.id);
  const hour=Number(time.slice(0,2))+1;
  const end=hour===24?addDays(r.data_local,1)+'T00:'+time.slice(3):r.data_local+'T'+String(hour).padStart(2,'0')+':'+time.slice(3);
  events.push({id:r.id,start:r.data_local+'T'+time,end,allDay:false,
   title:(r.status==='cancelada'?'Cancelada · ':'')+typeLabel(r)+' · '+r.disciplina,
   color:r.status==='cancelada'?'#a54343':r.tipo==='revisao'?'#277c58':'#246ab0',record:r});
 }
 return events.sort((a,b)=>a.start.localeCompare(b.start)||a.title.localeCompare(b.title,'pt-BR'));
}
export function agendaAnchor(rows,current=today(),mode='month'){
 const dates=meetingEvents(rows).map(e=>e.start.slice(0,10)),p=period(current,mode);
 if(!dates.length||dates.some(d=>d>=p.start&&d<p.end))return current;
 return dates.find(d=>d>=today())||dates.at(-1);
}
export function renderMeetingCalendar(rows,{anchor=today(),mode='month'}={}){
 const events=meetingEvents(rows),p=period(anchor,mode),count=events.filter(e=>e.start.slice(0,10)>=p.start&&e.start.slice(0,10)<p.end).length;
 const buttons=Object.entries({month:'Mês',week:'Semana'}).map(([value,label])=>`<button type="button" class="button ${mode===value?'primary':'secondary'}" data-nead="agenda-calendar-mode" data-mode="${value}" aria-pressed="${mode===value}">${label}</button>`).join('');
 return `<section class="panel agenda-calendar-panel" aria-label="Calendário de reuniões"><div class="panel-head"><div><h2>Calendário de reuniões</h2><p>${count} reunião(ões) no período · ${events.length} com data e hora entre ${rows.length} registros filtrados</p></div><div class="actions" role="group" aria-label="Visualização do calendário">${buttons}</div></div><div class="agenda-calendar-body"><div class="calendar-toolbar"><div class="actions"><button type="button" class="button secondary" data-nead="agenda-calendar-move" data-step="-1" aria-label="Período anterior">‹</button><button type="button" class="button secondary" data-nead="agenda-calendar-today">Hoje</button><button type="button" class="button secondary" data-nead="agenda-calendar-move" data-step="1" aria-label="Próximo período">›</button></div><h3 aria-live="polite">${esc(titleFor(anchor,mode))}</h3><span class="section-note">Horários de Brasília</span></div>${renderCalendar(anchor,mode,events,'Central de agendamentos').replaceAll('data-cal-event=','data-nead="agenda-calendar-detail" data-id=').replaceAll('data-cal-day=','data-nead="agenda-calendar-day" data-day=')}<div class="calendar-legend"><span><i style="background:#246ab0"></i>Alinhamento</span><span><i style="background:#277c58"></i>Revisão</span><span><i style="background:#a54343"></i>Cancelada</span></div>${!count?'<p class="section-note" role="status">Nenhuma reunião neste período. Navegue no calendário ou ajuste os filtros.</p>':''}${events.length<rows.length?'<p class="section-note">Registros sem data ou horário válidos permanecem disponíveis na lista.</p>':''}</div></section>`;
}
export function renderMeetingDetails(rows,title='Detalhes da reunião',{renderActions=()=>''}={}){
 return `<div class="agenda-dialog-heading"><div><span class="eyebrow">CENTRAL DE AGENDAMENTOS</span><h2 id="agenda-meeting-title">${esc(title)}</h2></div><button type="button" class="button secondary" data-agenda-close aria-label="Fechar detalhes">✕</button></div>${rows.map(r=>{
  const offers=(r.contexto?.ofertas||[]).map(o=>`${esc(o.curso)} · Turma ${esc(displayTurma(o.turma))} · Ordem ${esc(ordemOf(o))}`).join('<br>')||'Não informadas';
  const people=(r.contexto?.participantes||[]).map(p=>`${esc(p.nome_completo)} (${p.papel==='mediador'?'Mediador Pedagógico':p.papel==='docente'?'Docente':'Participante'})`).join('<br>')||'Não informados';
  const link=String(r.link_efetivo||r.link_externo||''),safeLink=/^https?:\/\//i.test(link);
  return `<article class="calendar-detail"><h3>${esc(r.disciplina)}</h3><dl class="agenda-meeting-fields"><div><dt>Tipo · data e hora</dt><dd>${typeLabel(r)} · ${formatDate(r.data_local)} às ${esc(String(r.hora_local||'').slice(0,5))} (Brasília)</dd></div><div><dt>Ofertas compartilhadas</dt><dd>${offers}</dd></div><div><dt>Participantes</dt><dd>${people}</dd></div>${r.convidados?.length?`<div><dt>Convidados adicionais</dt><dd>${r.convidados.map(esc).join('<br>')}</dd></div>`:''}<div><dt>Situação</dt><dd>${esc(statusLabel(r))}<br>Agenda: ${esc(meetingAgendaStatus(r))}<br>E-mail: ${esc(emailStatus(r))}</dd></div><div><dt>Link de participação</dt><dd>${safeLink?`<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Acessar reunião ↗</a>`:'Não confirmado'}</dd></div></dl></article>`;
 }).map((article,i)=>{
  const actions=renderActions(rows[i]);
  return actions?article.replace('</article>','<p class="notice agenda-actions-notice">As ações se aplicam a todas as ofertas desta reunião. Confirme a operação antes de executar.</p><div class="agenda-detail-controls" aria-label="Ações da reunião '+esc(rows[i].disciplina)+'">'+actions+'</div></article>'):article;
 }).join('')}<div class="actions agenda-dialog-footer"><button type="button" class="button secondary" data-agenda-close>Fechar</button></div>`;
}
