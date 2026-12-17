import {escapeHtml as esc} from './model.js';
import {renderMultiFilter,readMultiFilter} from './multi-filter.js';
import {graduationService} from './graduacao-service.js?v=20261216-graduacao-1';
import {BAND_LABELS as labels,BAND_COLORS as colors,normalizeRequest,readDashboardUrl,dashboardUrl,displayName,shortName,shortCourse,percent,displayDate,updatedAt,roomLink,signedOutMarkup,graduationHeader,tooltip} from './graduacao-model.js?v=20261217-links-salas-1';
const filterTitles={mediadores:'Mediador pedagógico',cursos:'Curso',disciplinas:'Disciplina',faixas:'Tempo de espera',periodos:'Período letivo'};
const sortTitles={nome_aluno:'Aluno',nome_instrutor:'Mediador pedagógico',curso:'Curso',disciplina:'Disciplina / tópico',data_envio:'Enviado em',dias_espera:'Espera',data_encerramento:'Prazo da atividade'};
export function installGraduacao({state,client,notify,load=graduationService(client),hostWindow=window}){
 let root=null,seq=0,timer,request=normalizeRequest(),report=null,exporting=false;
 const q=id=>root?.querySelector('#grad-'+id);
 function destroy(){seq++;clearTimeout(timer);if(root){root.onclick=null;root.onchange=null;root.oninput=null;}hostWindow.removeEventListener('popstate',popstate);root=null;report=null;exporting=false;}
 function filters(){
  const opts=report?.opcoes||{},old=q('filters'),focus=old?.ownerDocument.activeElement;
  const active=focus&&old?.contains(focus)?{key:focus.dataset.multiFilter,value:focus.value,id:focus.id}:null;
  const open=[...(old?.querySelectorAll('details[open]')||[])].map(x=>x.dataset.multiMenu);
  old.innerHTML=Object.entries(filterTitles).map(([key,title])=>{
   const options=key==='faixas'?Object.fromEntries(labels.map((l,i)=>[i+1,l])):Object.fromEntries([...(opts[key]||[]),...request.filtros[key]].map(x=>[x,key==='mediadores'?displayName(x):key==='cursos'?shortCourse(x):x]));
   return renderMultiFilter('grad_'+key,title,options,request.filtros[key].map(String),'Todos',key==='faixas'?{type:'number'}:{});
  }).join('')+`<div class="grad-range"><span>Enviado entre</span><div><label class="sr-only" for="grad-start">Data inicial do envio</label><input id="grad-start" type="date" value="${esc(request.filtros.inicio)}"><span>até</span><label class="sr-only" for="grad-end">Data final do envio</label><input id="grad-end" type="date" value="${esc(request.filtros.fim)}"></div></div><button type="button" class="grad-clear" data-grad="clear">Limpar filtros</button>`;
  for(const menu of old.querySelectorAll('details'))menu.open=open.includes(menu.dataset.multiMenu);
  if(active){const el=active.id?old.querySelector('#'+active.id):[...old.querySelectorAll('[data-multi-filter]')].find(e=>e.dataset.multiFilter===active.key&&e.value===active.value);el?.focus();}
 }
 function updateUrl(){hostWindow.history.replaceState(null,'',dashboardUrl(hostWindow.location.href,request));}
 function popstate(){try{request=readDashboardUrl(hostWindow.location.href);filters();refresh();}catch{q('filter-error').textContent='Os filtros do endereço são inválidos. Use Limpar filtros.';q('filter-error').hidden=false;}}
 async function mount(container){
  destroy();root=container;
  if(!state.user?.id||!state.profile?.autorizado){root.innerHTML=signedOutMarkup();return;}
  let invalidUrl=false;try{request=readDashboardUrl(hostWindow.location.href);}catch{request=normalizeRequest();invalidUrl=true;}
  root.innerHTML='<section class="graduacao-page">'+graduationHeader()+'<div class="grad-content"><div id="grad-output" aria-live="polite"></div></div></section>';
  root.onclick=click;root.onchange=change;root.oninput=input;hostWindow.addEventListener('popstate',popstate);filters();
  if(invalidUrl){q('filter-error').textContent='Os filtros do endereço eram inválidos e não foram aplicados.';q('filter-error').hidden=false;}
  await refresh();
 }
 function loading(){q('output').innerHTML='<div class="grad-skeleton" role="status" aria-label="Carregando correções pendentes"><div class="grad-stats">'+Array.from({length:5},()=>'<div></div>').join('')+'</div><div class="grad-skeleton-chart"></div></div>';q('output').setAttribute('aria-busy','true');}
 async function refresh(){
  const id=++seq,target=root;
  if(!report)loading();else{q('output').setAttribute('aria-busy','true');for(const button of q('output').querySelectorAll('[data-grad]'))button.disabled=true;}
  try{const result=await load({...request,acao:'consultar'});if(id!==seq||target!==root)return;report=result;
   const last=Math.max(0,Math.ceil(report.total/20)-1);if(request.pagina>last){request.pagina=last;updateUrl();return refresh();}
   const focused=q('search')===root.ownerDocument.activeElement?{value:q('search').value,start:q('search').selectionStart,end:q('search').selectionEnd}:null;
   filters();q('period').textContent=!request.filtros.periodos.length?'TODOS':request.filtros.periodos.join(', ');q('updated').textContent='Dados atualizados em '+updatedAt(report.atualizado_em)+' · Brasília';render();
   if(focused){q('search').value=focused.value;q('search').focus();q('search').setSelectionRange(focused.start,focused.end);}
  }catch(error){if(id!==seq||target!==root)return;q('output').innerHTML='<div class="grad-error" role="alert"><p>'+esc(error.message)+'</p><button class="button secondary" data-grad="retry">Tentar de novo</button></div>';}
  finally{if(id===seq&&root===target)q('output')?.removeAttribute('aria-busy');}
 }
 const legend=()=>labels.map((l,i)=>`<span><i style="background:${colors[i]}"></i>${l}</span>`).join('');
 function barRows(groups,key,stacked){const max=Math.max(1,...groups.map(x=>x.total));return groups.map(g=>{
  const shown=key==='mediadores'?shortName(g.nome):shortCourse(g.nome),tip=key==='mediadores'?displayName(g.nome)+' · '+g.faixas.map((n,i)=>labels[i]+': '+n).join(' · '):g.nome+': '+g.total;
  return `<button class="grad-bar" data-grad="filter-bar" data-key="${key}" data-value="${esc(g.nome)}" aria-label="Filtrar ${esc(key==='mediadores'?displayName(g.nome):g.nome)}: ${g.total} pendências"${tooltip(tip)}><span>${esc(shown)}</span><span><span class="grad-stack" style="width:${g.total/max*100}%">${stacked?g.faixas.map((n,i)=>`<i style="width:${n/g.total*100}%;background:${colors[i]}"></i>`).join(''):'<i style="width:100%;background:#1565c0"></i>'}</span></span><b>${g.total}</b></button>`;
 }).join('');}
 function render(){
  const r=report,total=r.total,med=r.mediadores[0],course=r.cursos[0];let cum=0;
  const gradient=r.faixas.map((n,i)=>{const start=cum;cum+=total?n/total*100:0;return `${colors[i]} ${start}% ${cum}%`;}).join(',');
  const cards=[['Pendentes de correção',total,'envios sem nota no período'],['Vencidas (+7 dias úteis)',r.vencidas+' <small>'+percent(r.vencidas,total)+'%</small>','priorizar cobrança'],['Espera média',r.espera_media+' <small>dias úteis</small>','desde o envio do aluno'],['Mediadores com pendência',r.mediadores.length,med?shortName(med.nome)+' concentra '+percent(med.total,total)+'%':'Nenhum mediador com pendência'],['Cursos afetados',r.cursos.length,course?shortCourse(course.nome)+' lidera ('+course.total+')':'Nenhum curso com pendência']];
  const empty='<p class="grad-empty">Nenhuma correção pendente para os filtros escolhidos</p>';
  const maxMonth=Math.max(1,...r.meses.map(m=>m.total));
  q('output').innerHTML=`<section class="grad-stats" aria-label="Indicadores">${cards.map(([label,value,note],i)=>`<article class="grad-stat ${i===1?'grad-priority':''}"><div>${label}</div><strong>${value}</strong><p>${esc(note)}</p></article>`).join('')}</section>${total?`<div class="grad-top-charts"><section class="grad-panel"><div class="grad-panel-head"><h2>Pendências por mediador pedagógico e tempo de espera</h2><div class="grad-legend">${legend()}</div></div><div class="grad-bar-scroll" role="region" aria-label="Todos os mediadores" tabindex="0">${barRows(r.mediadores,'mediadores',true)}</div></section><section class="grad-panel"><h2>Há quanto tempo esperam</h2><div class="grad-donut" role="img" aria-label="${esc(r.faixas.map((n,i)=>labels[i]+': '+n).join('; '))}" style="background:conic-gradient(${gradient})"><div><strong>${total}</strong><span>pendentes</span></div></div><div class="grad-donut-legend">${r.faixas.map((n,i)=>`<div><span><i style="background:${colors[i]}"></i>${labels[i]}</span><b>${n} · ${percent(n,total)}%</b></div>`).join('')}</div></section></div><div class="grad-bottom-charts"><section class="grad-panel"><div class="grad-panel-head"><h2>Pendências por curso</h2></div><div class="grad-bar-scroll" role="region" aria-label="Todos os cursos" tabindex="0">${barRows(r.cursos,'cursos',false)}</div></section><section class="grad-panel"><div class="grad-panel-head"><h2>Pendências por mês de envio</h2><small>quanto mais à esquerda, mais antiga</small></div><div class="grad-month-scroll" role="region" aria-label="Meses de envio" tabindex="0"><div class="grad-months">${r.meses.map(m=>{const date=String(m.mes).slice(0,7),label=new Intl.DateTimeFormat('pt-BR',{month:'short',year:'2-digit',timeZone:'UTC'}).format(new Date(date+'-01T12:00:00Z'));return `<div class="grad-month"><b>${m.total}</b><div style="height:${m.total/maxMonth*160}px">${m.faixas.map((n,i)=>`<i style="height:${n/m.total*100}%;background:${colors[i]}"${tooltip(date+' · '+labels[i]+': '+n)}></i>`).join('')}</div><span>${esc(label)}</span></div>`;}).join('')}</div></div></section></div>`:empty}<section class="grad-panel grad-queue"><div class="grad-panel-head"><h2>Fila de correção · mais antigas primeiro</h2><span>Mostrando ${r.fila.length} de ${total}</span></div><div class="grad-queue-tools"><label class="sr-only" for="grad-search">Buscar por nome do aluno</label><input id="grad-search" type="search" placeholder="Buscar por nome do aluno" value="${esc(request.filtros.busca)}" maxlength="160"><button class="button secondary" data-grad="export" ${!total||exporting?'disabled':''}>${exporting?'Exportando…':'Exportar CSV'}</button></div><div class="grad-table-scroll" role="region" aria-label="Fila de correção" tabindex="0"><table><thead><tr>${Object.entries(sortTitles).map(([k,v])=>`<th scope="col" aria-sort="${request.ordem===k?(request.sentido==='asc'?'ascending':'descending'):'none'}"><button data-grad="sort" data-key="${k}">${v} ${request.ordem===k?(request.sentido==='asc'?'↑':'↓'):'↕'}</button></th>`).join('')}<th scope="col">Sala</th></tr></thead><tbody>${r.fila.map(row=>{const link=roomLink(row.link_sala),band=row.faixa_ordem;return `<tr><td><strong>${esc(row.nome_aluno)}</strong></td><td>${esc(displayName(row.nome_instrutor))}</td><td${tooltip(row.curso)}>${esc(shortCourse(row.curso))}</td><td>${esc(row.disciplina)}<small>${esc(row.topico_filho||row.topico_pai||'Tópico não informado')}</small></td><td>${displayDate(row.data_envio)}</td><td><span class="grad-band grad-band-${band}">${row.dias_espera} dias úteis</span><small>${row.vencida?'Vencida':esc(labels[band-1])}</small></td><td>${displayDate(row.data_encerramento)}</td><td>${link?`<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Abrir sala ↗</a>`:'Link indisponível'}</td></tr>`;}).join('')||'<tr><td colspan="8">Nenhuma correção pendente para os filtros escolhidos</td></tr>'}</tbody></table></div><div class="grad-pagination"><span>Página ${request.pagina+1} de ${Math.max(1,Math.ceil(total/20))} · 20 registros por página</span><div><button class="button secondary" data-grad="prev" ${request.pagina?'':'disabled'}>Anterior</button><button class="button secondary" data-grad="next" ${(request.pagina+1)*20<total?'':'disabled'}>Próxima</button></div></div></section>`;
 }
 function apply(filtersUpdate){try{request=normalizeRequest({...request,pagina:0,filtros:{...request.filtros,...filtersUpdate}});q('filter-error').hidden=true;updateUrl();refresh();}catch(error){q('filter-error').textContent=error.message;q('filter-error').hidden=false;}}
 function change(event){const el=event.target,multi=readMultiFilter(el);if(multi&&multi.key.startsWith('grad_')){const key=multi.key.slice(5);return apply({[key]:key==='faixas'?multi.values.map(Number):multi.values});}if(el.id==='grad-start'||el.id==='grad-end'){apply({inicio:q('start').value,fim:q('end').value});}}
 function input(event){if(event.target.id!=='grad-search')return;clearTimeout(timer);const value=event.target.value;timer=setTimeout(()=>apply({busca:value}),350);}
 async function click(event){const b=event.target.closest('[data-grad]');if(!b||b.disabled)return;const action=b.dataset.grad;
  if(action==='clear'){request=normalizeRequest();updateUrl();filters();return refresh();}
  if(action==='retry')return refresh();
  if(action==='filter-bar'){filters();return apply({[b.dataset.key]:[b.dataset.value]});}
  if(action==='sort'){const key=b.dataset.key;request={...request,pagina:0,ordem:key,sentido:request.ordem===key&&request.sentido==='desc'?'asc':'desc'};updateUrl();return refresh();}
  if(action==='prev'||action==='next'){request={...request,pagina:request.pagina+(action==='next'?1:-1)};updateUrl();return refresh();}
  if(action==='export'){
   if(exporting)return;exporting=true;b.disabled=true;b.textContent='Exportando…';const target=root,id=seq;
   try{const blob=await load({...request,acao:'exportar'});if(root!==target||seq!==id)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='correcoes-pendentes.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
   catch(error){if(root===target)notify(error.message,true);}finally{exporting=false;if(b.isConnected){b.disabled=false;b.textContent='Exportar CSV';}}
  }
 }
 return {mount,destroy};
}
