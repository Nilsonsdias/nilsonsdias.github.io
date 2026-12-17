import {installGraduacao} from './graduacao.js?v=20261217-links-salas-1';
import {installCalendars} from './calendars.js?v=20261216-menu-1';
import {completeAtaList} from './atas-list.js?v=20261110-consulta-2';
import {renderDashboards} from './dashboards.js?v=20261216-menu-1';
import {ordemOf} from './ordem.js?v=20261103-multiplas-1';
import {displayTurma} from './turma.js?v=20261103-turma-1';
import {installAtas} from './atas-ui.js?v=20261130-complementos-1';
import {renderMultiFilter,readMultiFilter,installMultiFilterDismiss} from './multi-filter.js?v=20261103-filtros-1';
import {initialView,navigationGroups} from './nead-logic.js?v=20261216-menu-1';
import {installNead,modules,roles} from './nead.js?v=20261216-conjunto-1';
import { createClient } from './vendor/supabase.js';
import { config } from './config.js';
import {applicationUrl,prepareGoogleLogin,oauthCallbackError,clearOAuthErrorUrl} from './auth.js';
const loginCallbackMessage=oauthCallbackError(window.location.href);
import { escapeHtml as esc,formatDate,numberLabel,filterRecords,editable,savePayload,errorMessage,statusLabel } from './model.js?v=20261027-atas-4';

const svg=(body,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const icons={file:svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),grid:svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),calendar:svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h2M14 15h2"/>'),archive:svg('<path d="M4 8h16v12H4zM3 3h18v5H3zM10 12h4"/>'),pen:svg('<path d="m16 3 5 5-12 12-6 1 1-6zM14 5l5 5M3 21h18"/>'),arrow:svg('<path d="M5 12h14m-5-5 5 5-5 5"/>',15),back:svg('<path d="M19 12H5m5-5-5 5 5 5"/>',15),check:svg('<path d="m5 12 4 4L19 6"/>',16),lock:svg('<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>'),refresh:svg('<path d="M20 7a8 8 0 1 0 1 7M20 3v5h-5"/>',15),user:svg('<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',15),logout:svg('<path d="M9 4H4v16h5M10 12h11m-4-4 4 4-4 4"/>',16),eye:svg('<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',18),plus:svg('<path d="M12 5v14M5 12h14"/>',16)};
const app=document.querySelector('#app'),toast=document.querySelector('#toast');
installMultiFilterDismiss(document);
const state={user:null,profile:null,view:initialView,records:[],alignments:[],summary:null,current:null,dirty:false,text:'',filter:'',status:'',hasMore:false,busy:false};
const client=createClient(config.url,config.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'},global:{fetch:(url,options={})=>fetch(url,{...options,signal:options.signal||AbortSignal.timeout(20000)})}});
let bootPromise=null,epoch=0,toastTimer;
const brand=()=>`<div class="brand"><div class="brand-icon">${icons.file}</div><div><div class="wordmark">UNIVEL</div><div class="brand-sub">GESTÃO NEAD</div></div></div>`;
const sidebarBrand=()=>`<div class="brand"><img class="brand-logo" src="./assets/logo-univel-ead.png?v=20261209-visual-1" width="1920" height="1080" alt="Univel EAD · Centro Universitário"><div class="brand-sub">GESTÃO NEAD</div></div>`;
const button=(label,action,style='secondary',icon='')=>`<button class="button ${style}" data-action="${action}">${icon}${label}</button>`;
const badge=s=>`<span class="badge ${esc(s)}">${esc(statusLabel(s))}</span>`;
function notify(message,error=false){clearTimeout(toastTimer);toast.textContent=message;toast.classList.toggle('error',error);toast.hidden=false;toastTimer=setTimeout(()=>toast.hidden=true,8000);}
function authMessage(text,error=false){const el=document.querySelector('#auth-message');if(el){el.textContent=text;el.className=`form-message${error?' error':''}`;el.hidden=false;}}
async function rpc(name,params){const {data,error}=await client.rpc(name,params);if(error)throw error;return data;}
function canLeave(){return !state.dirty||window.confirm('Há alterações não salvas. Deseja sair e descartá-las?');}

function renderAuth(mode='login'){
  graduacao.destroy();calendars.destroy();
  if(!config.emailPasswordEnabled)mode='login';
  state.view=initialView;state.user=null;state.profile=null;state.permissions=null;state.current=null;state.dirty=false;state.records=[];state.alignments=[];state.summary=null;
  app.innerHTML=`<div class="auth-layout"><aside class="auth-story">${brand()}<div class="auth-copy"><span class="eyebrow">NÚCLEO DE EDUCAÇÃO A DISTÂNCIA</span><h1>A gestão do NEAD,<br>em um só lugar.</h1><p>Ofertas, pessoas, produção, processos, reuniões e atas em uma única aplicação.</p><div class="story-points"><div>${icons.check} Uma ata para cada reunião compartilhada</div><div>${icons.check} Redação, revisão e acompanhamento</div><div>${icons.check} Histórico institucional preservado</div></div></div><div class="auth-foot"><span class="dot"></span> UNIVEL · Gestão acadêmica</div></aside><main class="auth-main" id="main"><section class="auth-card" aria-labelledby="auth-title"><span class="tag">Portal institucional</span><h2 id="auth-title" style="margin-top:24px">${mode==='signup'?'Crie seu acesso':'Bem-vindo de volta'}</h2><p class="subtitle">${mode==='signup'?'Confirme seu e-mail para solicitar acesso à Gestão NEAD.':'Entre com sua conta para acessar os módulos autorizados do NEAD.'}</p><button type="button" class="button secondary full google-login" data-action="auth-google"><span class="google-letter" aria-hidden="true">G</span> Entrar com Google</button><p class="google-note">Use o e-mail que já possui acesso autorizado pelo NEAD.</p>${config.emailPasswordEnabled?`<div class="auth-divider"><span>ou use e-mail e senha</span></div><div class="auth-tabs" aria-label="Tipo de acesso"><button data-action="auth-login" class="${mode==='login'?'active':''}" ${mode==='login'?'aria-current="page"':''}>Entrar</button><button data-action="auth-signup" class="${mode==='signup'?'active':''}" ${mode==='signup'?'aria-current="page"':''}>Criar acesso</button></div><form id="auth-form" data-mode="${mode}"><label class="field">E-mail institucional<input name="email" type="email" required autocomplete="email" placeholder="nome@univel.br" spellcheck="false"></label><label class="field">${mode==='signup'?'Crie uma senha':'Senha'}<div class="password-wrap"><input name="password" type="password" required ${mode==='signup'?'minlength="12"':''} autocomplete="${mode==='signup'?'new-password':'current-password'}" placeholder="${mode==='signup'?'Pelo menos 12 caracteres':'Digite sua senha'}"><button type="button" data-action="show-password" aria-label="Mostrar senha">${icons.eye}</button></div></label>${mode==='signup'?'<label class="field">Confirme a senha<input name="passwordConfirm" type="password" required minlength="12" autocomplete="new-password" placeholder="Repita a senha"></label>':''}<div id="auth-message" role="status" class="form-message" hidden></div><button class="button primary full" type="submit">${mode==='signup'?'Criar acesso e confirmar e-mail':'Entrar na Gestão NEAD'} ${icons.arrow}</button></form>`:'<div id="auth-message" role="status" class="form-message" hidden></div>'}<p class="auth-note">${icons.lock} Acesso restrito à equipe autorizada.<br>${!config.emailPasswordEnabled?'O acesso deve ser previamente autorizado pela administração do NEAD.':mode==='signup'?'O cadastro não libera o acervo automaticamente. A equipe NEAD precisa autorizar sua conta.':'Se este é seu primeiro acesso, escolha “Criar acesso” e confirme seu e-mail.'}</p></section></main></div>`;
}
function renderGate(message){
  app.innerHTML=`<main class="initial" id="main"><section class="panel access-card">${brand()}<span class="tag">Conta autenticada</span><h1 style="margin-top:20px">Seu acesso está em análise</h1><p>${esc(message)}</p><p><strong>${esc(state.user?.email||'')}</strong></p><div class="actions">${button('Sair','logout')}${button('Verificar acesso','check-access','primary',icons.refresh)}</div></section></main>`;
}
function shell(){
  const labels={...modules,overview:'Visão geral',alignments:'Alinhamentos',records:'Atas registradas',historical:'Atas históricas',signatures:'Assinaturas',editor:'Documento',calendarios:'Calendários',dashboards:'Painel Integrado',graduacao:'Graduação'};
  const groups=navigationGroups(nead.permission);
  state.navExpanded??={rotinas:true,atas:false,dashboards:false,administracao:false};
  if(state.navView!==state.view){const active=groups.find(g=>g.items.some(([v])=>v===state.view)||g.id==='atas'&&state.view==='editor');if(active)state.navExpanded[active.id]=true;state.navView=state.view;}
  const nav=groups.map(g=>`<section class="nav-group"><button class="nav-group-toggle" data-action="toggle-nav-group" data-group="${g.id}" aria-expanded="${!!state.navExpanded[g.id]}" aria-controls="nav-group-${g.id}"><span>${g.label}</span>${svg('<path d="m9 5 7 7-7 7"/>',14)}</button><div id="nav-group-${g.id}" class="nav-subitems" ${state.navExpanded[g.id]?'':'hidden'}>${g.items.map(([view,label])=>`<button data-action="nav" data-view="${view}" class="nav-item ${state.view===view?'active':''}" ${state.view===view?'aria-current="page"':''}>${icons[view==='agenda'||view==='alignments'||view==='calendarios'?'calendar':view==='pessoas'||view==='usuarios'?'user':view==='historical'?'archive':view==='records'?'file':view==='signatures'?'pen':'grid']}<span>${label}</span>${view==='records'?`<span class="count">${state.summary?.total??'—'}</span>`:''}</button>`).join('')}</div></section>`).join('');
  const initials=(state.profile.email||'NE').slice(0,2).toUpperCase();
  app.innerHTML=`<div class="shell"><aside class="sidebar">${sidebarBrand()}<nav class="navigation" aria-label="Navegação principal">${nav}</nav><div class="sidebar-bottom"><div class="environment"><b><span class="dot"></span> Portal institucional</b><p>Operação acadêmica e atas integradas.</p></div><div class="operator"><span class="avatar">${esc(initials)}</span><div><div class="operator-email" title="${esc(state.profile.email)}">${esc(state.profile.email)}</div><div class="operator-role">${esc(roles[state.profile.perfil]||state.profile.perfil)}</div></div><button class="logout" data-action="logout" aria-label="Sair da conta">${icons.logout}</button></div></div></aside><div class="workspace"><header class="topbar"><div class="breadcrumb"><span>NEAD</span><span>/</span><strong>${labels[state.view]}</strong></div><div class="topbar-right"><span class="topbar-date">${new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Sao_Paulo'}).format(new Date())}</span><span class="tag">Uso institucional</span><span class="mobile-brand"><button class="logout" data-action="logout" aria-label="Sair da conta">${icons.logout}</button></span></div></header><main class="main-content" id="main"></main></div></div>`;
}
const empty=(title,description,action='',label='')=>`<div class="empty"><div class="empty-icon">${icons.file}</div><h3>${title}</h3><p>${description}</p>${action?button(label,action,'secondary',icons.arrow):''}</div>`;
function recordsTable(records){return records.length?`<div class="table-scroll"><table><thead><tr><th>Número</th><th>Disciplina / cursos</th><th>Data</th><th>Situação</th><th><span class="sr-only">Ação</span></th></tr></thead><tbody>${records.map(a=>`<tr><td class="number">${numberLabel(a.numero)}</td><td><strong>${esc(a.disciplina)}</strong><div class="table-sub">${esc((a.contexto?.ofertas||[]).map(o=>o.curso).join(' · ')||'Acervo histórico')}</div></td><td>${formatDate(a.data_ata)}</td><td>${badge(a.status)}</td><td><button class="row-open" data-action="open" data-id="${esc(a.id)}">Abrir ${icons.arrow}</button></td></tr>`).join('')}</tbody></table></div>`:empty('Nenhuma ata registrada','As atas aparecerão aqui após a vinculação dos alinhamentos.','nav-alignments','Ver alinhamentos');}
function renderView(){
  if(state.view==='grade')state.view='processos';
  graduacao.destroy();calendars.destroy();shell();const main=document.querySelector('#main');
  if(state.view==='calendario'){calendars.mount(main,true);return;}
  if(state.view==='calendarios'){main.innerHTML='<div class="page-heading"><div><span class="eyebrow">GESTÃO NEAD · UNIVEL</span><h1>Calendários</h1><p>Agenda pessoal Google e atividades institucionais.</p></div></div><div id="panel-calendars"></div>';calendars.mount(main.querySelector('#panel-calendars'));return;}
  if(state.view==='painel'&&nead.permission('painel')==='negado'){main.innerHTML='<p class="notice">Seu perfil não tem acesso ao Painel gerencial.</p>';return;}
  if(state.view==='graduacao'){graduacao.mount(main);return;}
  if(state.view==='dashboards'){renderDashboards(main,state);return;}
  if(modules[state.view]){nead.load(state.view,state.view!==state.lastNeadView);state.lastNeadView=state.view;return;}

  if(atas.render(main))return;
  if(state.view==='overview'){
    const s=state.summary||{};
    main.innerHTML=`<div class="page-heading"><div><span class="eyebrow">REGISTROS INSTITUCIONAIS</span><h1>Gestão de atas</h1><p>Acompanhe os alinhamentos e os documentos do NEAD.</p></div><div class="actions">${button('Atualizar','reload','secondary',icons.refresh)}${button('Ver alinhamentos','nav-alignments','primary',icons.calendar)}</div></div><section class="stats" aria-label="Resumo do acervo">${[['Total de atas',s.total,'file','Digitais e históricas'],['Em elaboração',s.rascunhos,'pen','Rascunhos em revisão'],['Aguardando assinatura',s.aguardando_assinatura,'check','Conteúdo finalizado'],['Acervo histórico',s.historicas,'archive','PDFs originais catalogados']].map(([label,value,icon,note])=>`<article class="stat"><div class="stat-top"><span>${label}</span><span class="stat-symbol">${icons[icon]}</span></div><div class="stat-value">${value??'—'}</div><div class="stat-note">${note}</div></article>`).join('')}</section><div class="content-grid"><section class="panel"><div class="panel-head"><div><h2>Atas recentes</h2><p>Últimos registros do acervo institucional</p></div><button class="text-button" data-action="nav-records">Ver todas →</button></div>${recordsTable(state.records.slice(0,6))}</section><aside class="panel guide"><h3>Da reunião ao registro</h3>${[['1','Selecione o alinhamento','Ofertas da mesma reunião compartilham uma única ata.'],['2','Revise a redação','Confira a identificação, os participantes e o texto.'],['3','Finalize o documento','O conteúdo fica preservado para o fluxo de assinatura.']].map(([n,t,d])=>`<div class="guide-step"><span class="step-number">${n}</span><div><b>${t}</b><p>${d}</p></div></div>`).join('')}<div class="guide-note">Assinaturas digitais estão em implantação.</div></aside></div>`;
  }else if(state.view==='alignments')renderAlignments(main);
  else if(state.view==='editor')renderEditor(main);
  else renderRecords(main);
}
function renderRecords(main){
  const historical=state.view==='historical',signatures=state.view==='signatures';
  const title=historical?'Atas históricas':signatures?'Assinaturas':'Atas registradas';
  main.innerHTML=`<div class="page-heading"><div><span class="eyebrow">ACERVO NEAD</span><h1>${title}</h1><p>${historical?'Consulta dos documentos originais catalogados.':signatures?'Acompanhamento dos documentos com conteúdo finalizado.':'Consulte e acompanhe os registros dos alinhamentos.'}</p></div>${historical&&state.profile.pode_editar?button('Importar PDF original','import-historical','primary',icons.plus):''}${button('Atualizar','reload','secondary',icons.refresh)}</div>${signatures?'<div class="notice">A assinatura digital está em implantação. O status “Aguardando assinatura” indica que o texto foi finalizado; não representa assinatura GOV.BR.</div>':''}${historical?'<div class="notice">O PDF histórico é preservado integralmente em acervo privado, com verificação de integridade e numeração institucional única.</div>':''}<section class="panel"><div class="list-toolbar"><input id="record-search" class="filter-input" type="search" aria-label="Filtrar lista carregada" placeholder="Filtrar por número, disciplina ou curso" value="${esc(state.filter)}">${!historical&&!signatures?renderMultiFilter('record-status','Situação',{rascunho:'Rascunho',finalizada:'Finalizada',registrada:'Histórica'},state.status,'Todas as situações'):''}<button class="button secondary" data-action="clear-record-filters">Limpar filtros</button></div><div id="records-table"></div><div class="table-footer"><span id="records-count"></span>${state.hasMore?button('Carregar mais','load-more','secondary'):''}</div></section>`;
  updateRecordResults();
}
function updateRecordResults(){const records=filterRecords(state.records,state.filter,state.view==='signatures'?'finalizada':state.status,state.view==='historical'?'historica':'');document.querySelector('#records-table').innerHTML=recordsTable(records);document.querySelector('#records-count').textContent=`${records.length} resultado(s) · ${state.records.length} ata(s) carregada(s)`;}
function renderAlignments(main){
  main.innerHTML=`<div class="page-heading"><div><span class="eyebrow">REUNIÕES PEDAGÓGICAS</span><h1>Alinhamentos</h1><p>Abra a ata da reunião ou inicie um novo registro vinculado.</p></div>${button('Atualizar','reload','secondary',icons.refresh)}</div><section class="panel"><div class="panel-head"><div><h2>Reuniões de alinhamento</h2><p>Até 100 alinhamentos recentes com ofertas vinculadas</p></div></div>${state.alignments.length?`<div class="table-scroll"><table><thead><tr><th>Disciplina / ofertas</th><th>Data e horário</th><th>Alinhamento</th><th>Ata</th><th>Ação</th></tr></thead><tbody>${state.alignments.map(r=>`<tr><td><strong>${esc(r.disciplina)}</strong><div class="table-sub">${esc((r.contexto?.ofertas||[]).map(o=>`${o.curso} · ${displayTurma(o.turma)}`).join(' / '))}</div></td><td>${formatDate(r.data_local)}<div class="table-sub">${esc(r.hora_local?.slice(0,5))}</div></td><td>${badge(r.status)}</td><td>${r.ata_id?`<span class="number">${numberLabel(r.numero_ata)+'/'+r.ano_ata}</span><div class="table-sub">${esc(statusLabel(r.status_ata))}</div>`:'<span class="table-sub">Não iniciada</span>'}</td><td>${r.ata_excluida?'<span class="table-sub">Ata regular excluída — solicite ao administrador a restauração do rascunho</span>':r.ata_id?`<button class="row-open" data-action="open" data-id="${esc(r.ata_id)}">Abrir ata →</button>`:state.profile.pode_editar?`<button class="button secondary" data-action="create-ata" data-id="${esc(r.id)}">${icons.plus} Gerar ata</button>`:'<span class="table-sub">Aguardando registro</span>'}</td></tr>`).join('')}</tbody></table></div>`:empty('Nenhum alinhamento disponível','Os alinhamentos aparecerão após o cadastro ou a importação das ofertas e reuniões. Nenhum dado demonstrativo foi incluído no acervo.')}</section><p class="section-note">Uma reunião compartilhada mantém uma única ata vinculada às suas ofertas.</p>`;
}
function renderEditor(main){
  const a=state.current,write=editable(a,state.profile),offers=a.contexto?.ofertas||[],people=a.contexto?.participantes||[];
  main.innerHTML=`<div class="page-heading"><div><button class="text-button back-link" data-action="nav-records">${icons.back} Voltar ao acervo</button><h1>Ata de alinhamento <span style="color:#8da2ad">/</span> ${numberLabel(a.numero)}</h1><p>${esc(a.disciplina)}</p></div><div class="actions">${badge(a.status)}${a.tipo==='historica'?button('Baixar PDF original','download-original','secondary'):button('Imprimir / salvar PDF','print-ata','secondary')}${write?`${button('Salvar rascunho','save','secondary')}${button('Finalizar ata','finalize','primary',icons.check)}`:''}</div></div>${!write?`<div class="notice">${icons.lock}<div>${a.tipo==='historica'?'Este registro preserva o PDF histórico original, sem reconstrução ou reassinatura.':a.status==='finalizada'?'Conteúdo finalizado e bloqueado para edição. A integração de assinatura digital está em implantação.':'Seu perfil permite consultar esta ata.'}</div></div>`:''}<div class="editor-grid"><div><section class="panel"><div class="panel-head"><h2>Identificação do alinhamento</h2></div><div class="panel-body"><div class="editor-meta"><div><div class="meta-label">Número</div><div class="meta-value">${numberLabel(a.numero)}</div></div><div><div class="meta-label">Data do alinhamento</div><div class="meta-value">${formatDate(a.data_ata)}</div></div><div><div class="meta-label">Ordem da disciplina</div><div class="meta-value">${esc(ordemOf(a))}</div></div></div><div style="margin-top:23px"><div class="meta-label">Cursos e turmas</div><div class="chips">${offers.length?offers.map(o=>`<span class="chip">${esc(o.curso)} · ${esc(displayTurma(o.turma))}</span>`).join(''):'<span class="meta-value">Documento do acervo histórico</span>'}</div></div></div></section><section class="panel"><div class="panel-head"><div><h2>Registro do alinhamento</h2><p>${write?'Revise a redação antes de finalizar o documento.':'Conteúdo institucional preservado.'}</p></div>${icons.file}</div><label for="ata-text" class="sr-only">Texto da ata</label><textarea id="ata-text" class="editor-text" ${write?'':'readonly'} placeholder="Registre os assuntos discutidos, as decisões e os encaminhamentos do alinhamento.">${esc(state.text)}</textarea><div class="print-text">${esc(state.text)}</div><div class="editor-footer"><span id="editor-dirty">${state.dirty?'<span class="save-dot"></span>Alterações não salvas':'Conteúdo salvo'}</span><span id="editor-count">${state.text.length} caracteres</span></div></section><div id="editor-error" class="notice error" role="alert" hidden></div></div><aside class="editor-side"><section class="panel"><div class="panel-head"><h2>Participantes</h2></div><div class="panel-body details-stack">${[['docente','Docentes'],['mediador','Mediadores pedagógicos']].map(([role,title])=>`<div><h3>${title}</h3><div class="details-list">${people.filter(p=>p.papel===role).map(p=>`<div class="participant"><span class="participant-icon">${icons.user}</span>${esc(p.nome_completo)}</div>`).join('')||'<span class="table-sub">Ainda não informado</span>'}</div></div>`).join('')}</div></section><section class="panel"><div class="panel-body"><div class="meta-label">Assinatura</div><div class="meta-value">${esc(statusLabel(a.status_assinatura))}</div><p class="revision">Revisão ${a.revisao}<br>As alterações são registradas no histórico institucional.</p></div></section></aside></div>`;
}
async function bootIdentity(){
  if(bootPromise)return bootPromise;
  const currentEpoch=++epoch;
  bootPromise=(async()=>{
    const {data,error}=await client.auth.getUser();
    if(error||!data.user){if(currentEpoch===epoch)renderAuth();return;}
    state.user=data.user;
    try{const profile=await rpc('nead_meu_acesso');if(currentEpoch!==epoch)return;state.profile=profile;if(!profile.autorizado){renderGate(profile.mensagem);return;}state.permissions=await rpc('nead_permissoes');state.profile.pode_editar=state.permissions.atas==='escrita';if(state.view!=='painel'&&modules[state.view]&&nead.permission(state.view)==='negado')state.view=initialView;await loadData();}
    catch(error){if(currentEpoch===epoch)renderGate(errorMessage(error));}
  })();
  try{return await bootPromise;}finally{bootPromise=null;}
}
async function loadData(append=false){
  const currentEpoch=epoch;
  if(!append){shell();document.querySelector('#main').innerHTML='<div class="panel loading-panel"><span class="spinner" aria-hidden="true"></span> Carregando o acervo…</div>';}
  try{
    const params={p_limite:100,p_ano:append?state.records.at(-1)?.ano??null:null,p_numero:append?state.records.at(-1)?.numero??null:null,p_complemento:append?state.records.at(-1)?.numero_complemento??0:null};
    const [records,summary,alignments,carga]=state.permissions?.atas!=='negado'?await Promise.all([rpc('nead_listar_atas_v3',params),rpc('nead_resumo_atas'),rpc('nead_listar_alinhamentos'),rpc('nead_situacao_carga_atas')]):[[],{},[],null];
    if(currentEpoch!==epoch)return;
    const complete=await completeAtaList(records,p=>rpc('nead_listar_atas_v3',p),()=>currentEpoch===epoch);
    if(currentEpoch!==epoch)return;
    state.records=append?[...new Map([...state.records,...complete].map(a=>[a.id,a])).values()]:complete;
    state.carga=carga;state.hasMore=false;state.summary=summary;state.alignments=alignments;renderView();
  }catch(error){if(currentEpoch!==epoch)return;if(error.code==='42501'){state.profile=null;state.records=[];renderGate(errorMessage(error));return;}document.querySelector('#main').innerHTML=`<section class="panel">${empty('Não foi possível carregar o acervo',esc(errorMessage(error)),'reload','Tentar novamente')}</section>`;}
}
async function navigate(view){if(!canLeave())return;state.dirty=false;state.current=null;state.view=view==='historical'?'records':view;state.filter='';state.status='';state.ataTypes=[];state.ataCourses=[];state.ataYears=[];renderView();window.scrollTo(0,0);}
async function openRecord(id){
  if(!canLeave())return;
  const currentEpoch=epoch;
  try{const a=await rpc('nead_obter_ata',{p_ata:id});if(currentEpoch!==epoch)return;state.current=a;state.text=a.texto||'';state.iaSource=null;state.iaNotes='';state.dirty=false;state.view='editor';renderView();window.scrollTo(0,0);}
  catch(error){notify(errorMessage(error),true);}
}
async function saveRecord(finalize=false){
  if(state.busy||!editable(state.current,state.profile))return;
  state.busy=true;document.querySelectorAll('[data-action="save"],[data-action="finalize"]').forEach(b=>b.disabled=true);
  const currentEpoch=epoch;document.querySelector('#ata-text').readOnly=true;
  try{const updated=await rpc('nead_salvar_ata',{...savePayload(state.current,state.text,finalize),...(state.iaSource?{p_fonte_ia:state.iaSource}:{})});if(currentEpoch!==epoch)return;state.current=updated;state.dirty=state.text!==(updated.texto||'');state.records=state.records.map(a=>a.id===updated.id?updated:a);renderView();notify(finalize?'Ata finalizada. O conteúdo foi preservado.':'Rascunho salvo.');try{state.summary=await rpc('nead_resumo_atas');}catch{}}
  catch(error){if(currentEpoch!==epoch)return;const box=document.querySelector('#editor-error');if(!box)return;box.textContent=errorMessage(error);box.hidden=false;if(error.code==='40001'){const reload=document.createElement('button');reload.className='text-button';reload.dataset.action='reload-current';reload.textContent='Abrir versão atual';box.append(reload);}notify(errorMessage(error),true);}
  finally{state.busy=false;document.querySelectorAll('[data-action="save"],[data-action="finalize"]').forEach(b=>b.disabled=false);const text=document.querySelector('#ata-text');if(text)text.readOnly=!editable(state.current,state.profile);}
}

app.addEventListener('submit',async event=>{
  if(event.target.id==='historical-form'){event.preventDefault();const form=event.target,btn=form.querySelector('[type=submit]');btn.disabled=true;try{const {data,error}=await client.functions.invoke('nead-acervo',{body:new FormData(form)});if(error){let message='Importação não confirmada. Confira o número da ata antes de repetir.';try{message=(await error.context.json()).error||message;}catch{}throw Error(message);}form.closest('dialog').close();await loadData();await openRecord(data.ata.id);notify('PDF original preservado e ata registrada.');}catch(error){form.querySelector('[role=alert]').textContent=error.message;}finally{btn.disabled=false;}return;}
  if(event.target.id!=='auth-form')return;event.preventDefault();if(!config.emailPasswordEnabled)return;
  const form=event.target,mode=form.dataset.mode,data=new FormData(form),email=String(data.get('email')||'').trim(),password=String(data.get('password')||'');
  if(mode==='signup'&&password!==data.get('passwordConfirm')){authMessage('As senhas precisam ser iguais.',true);return;}
  const submit=form.querySelector('[type="submit"]');submit.disabled=true;submit.textContent=mode==='signup'?'Preparando cadastro…':'Entrando…';
  try{
    if(mode==='signup'){
      const {error}=await client.auth.signUp({email,password,options:{emailRedirectTo:applicationUrl(config,window.location.origin)} });if(error)throw error;
      authMessage('Confira seu e-mail e abra o link de confirmação neste mesmo navegador. Depois, volte a esta página e use “Entrar”.');form.reset();
    }else{
      const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;await bootIdentity();
    }
  }catch(error){authMessage(errorMessage(error),true);}
  finally{if(submit.isConnected){submit.disabled=false;submit.textContent=mode==='signup'?'Criar acesso e confirmar e-mail':'Entrar na Gestão NEAD';}}
});
app.addEventListener('input',event=>{
  if(event.target.id==='ata-text'){state.text=event.target.value;state.dirty=state.text!==(state.current.texto||'');document.querySelector('#editor-dirty').innerHTML=state.dirty?'<span class="save-dot"></span>Alterações não salvas':'Conteúdo salvo';document.querySelector('#editor-count').textContent=state.text.length+' caracteres';}
  if(event.target.id==='ia-notes')state.iaNotes=event.target.value;
  if(event.target.id==='record-search'){state.filter=event.target.value;updateRecordResults();}
});
app.addEventListener('change',event=>{if(event.target.matches('[data-multi-filter="record-status"]')){state.status=readMultiFilter(event.target).values;updateRecordResults();}});
app.addEventListener('click',async event=>{
  const el=event.target.closest('[data-action]');if(!el||el.disabled)return;
  if(state.busy)return;
  const action=el.dataset.action;
  if(action==='clear-record-filters'){state.filter='';state.status=[];return renderRecords(document.querySelector('#main'));}
  if(action==='auth-google'){
    el.disabled=true;el.textContent='Conectando ao Google…';
    try{const url=await prepareGoogleLogin(client,config,window.location.origin);window.location.assign(url);}
    catch(error){authMessage(error.message||'Não foi possível iniciar o login Google. Tente novamente.',true);if(el.isConnected){el.disabled=false;el.innerHTML='<span class="google-letter" aria-hidden="true">G</span> Entrar com Google';}}
    return;
  }
  if(['auth-login','auth-signup','show-password'].includes(action)&&!config.emailPasswordEnabled)return;
  if(action==='auth-login')return renderAuth('login');if(action==='auth-signup')return renderAuth('signup');
  if(action==='show-password'){const input=el.previousElementSibling;input.type=input.type==='password'?'text':'password';el.setAttribute('aria-label',input.type==='password'?'Mostrar senha':'Ocultar senha');return;}
  if(action==='nav')return navigate(el.dataset.view);if(action==='nav-records')return navigate('records');if(action==='nav-alignments')return navigate('alignments');
  if(action==='logout'){if(!canLeave())return;el.disabled=true;const {error}=await client.auth.signOut();if(error){el.disabled=false;notify(errorMessage(error),true);return;}++epoch;renderAuth();return;}
  if(action==='check-access')return bootIdentity();if(action==='reload'){if(!canLeave())return;state.dirty=false;return loadData();}
  if(action==='load-more'){el.disabled=true;return loadData(true);}
  if(action==='open')return openRecord(el.dataset.id);if(action==='reload-current')return openRecord(state.current.id);
  if(action==='create-ata'){
    if(!canLeave())return;el.disabled=true;const currentEpoch=epoch;
    try{const a=await rpc('nead_obter_ou_criar_ata',{p_reuniao:el.dataset.id});if(currentEpoch!==epoch)return;state.current=a;state.text=a.texto||'';state.dirty=false;state.view='editor';renderView();}
    catch(error){notify(errorMessage(error),true);if(el.isConnected)el.disabled=false;}return;
  }
  if(action==='import-historical'){let dialog=document.querySelector('#historical-dialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='historical-dialog';app.append(dialog);}dialog.innerHTML=`<h2>Importar ata histórica</h2><p>Preserve o PDF original e informe o número institucional. O número não será gerado novamente.</p><form id="historical-form" class="form-grid"><label class="field">Número institucional<input name="numero" type="number" min="1" required></label><label class="field">Identificação original<input name="numero_original" type="text"></label><label class="field">Data da ata<input name="data_ata" type="date" required></label><label class="field">Ordem da disciplina<input name="ordem_disciplina" type="text" placeholder="1 a 10 ou Módulo 1" required></label><label class="field">Disciplina<input name="disciplina" type="text" required></label><label class="field">PDF original (até 20 MB)<input name="arquivo" type="file" accept="application/pdf,.pdf" required></label><div class="form-actions"><span role="alert" class="form-message error"></span><button class="button primary" type="submit">Registrar original</button><button class="button secondary" type="button" data-action="close-historical">Cancelar</button></div></form>`;dialog.showModal();return;}
  if(action==='toggle-nav-group'){const id=el.dataset.group,expanded=el.getAttribute('aria-expanded')!=='true';state.navExpanded[id]=expanded;el.setAttribute('aria-expanded',String(expanded));document.querySelector('#nav-group-'+id).hidden=!expanded;return;}
  if(action==='close-historical'){document.querySelector('#historical-dialog').close();return;}
  if(action==='download-original'){el.disabled=true;try{const {data,error}=await client.functions.invoke('nead-acervo',{body:{ata_id:state.current.id}});if(error)throw Error('Não foi possível baixar o PDF original. Confira seu acesso e tente novamente.');const blob=data instanceof Blob?data:new Blob([data],{type:'application/pdf'}),link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='Ata-'+state.current.numero+'-original.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);}catch(error){notify(error.message,true);}finally{el.disabled=false;}return;}
  if(action==='print-ata'){if(state.dirty){notify('Salve o rascunho antes de emitir uma cópia.',true);return;}window.print();return;}
  if(action==='suggest-writing'){notify('O assistente de redação está desativado.',true);return;}
  if(action==='save')return saveRecord(false);
  if(action==='finalize'){
    if(!state.text.trim()){const box=document.querySelector('#editor-error');box.textContent='Preencha o texto da ata antes de finalizar.';box.hidden=false;document.querySelector('#ata-text').focus();return;}
    document.querySelector('#confirm-check').checked=false;document.querySelector('#confirm-submit').disabled=true;document.querySelector('#confirm-dialog').showModal();
  }
});
document.querySelector('#confirm-check').addEventListener('change',e=>document.querySelector('#confirm-submit').disabled=!e.target.checked);
document.querySelector('#confirm-dialog').addEventListener('close',e=>{if(e.target.returnValue==='confirm')saveRecord(true);});
window.addEventListener('beforeunload',e=>{if(state.dirty){e.preventDefault();e.returnValue='';}});
client.auth.onAuthStateChange((event)=>{queueMicrotask(()=>{if(event==='SIGNED_OUT'&&state.user){++epoch;renderAuth();}if(event==='SIGNED_IN'&&!state.user)bootIdentity();});});
const graduacao=installGraduacao({state,client,notify});
const calendars=installCalendars({state,rpc,client,notify});
const nead=installNead({state,rpc,renderView,notify,openRecord,refreshAccess:bootIdentity,invokeGoogle:async body=>{const {data,error}=await client.functions.invoke('nead-integracoes',{body});if(error){let message='Integração não confirmada. Confira a Central de agendamentos.';try{message=(await error.context.json()).error||message;}catch{}throw Error(message);}return data;},createAta:async id=>{const record=await rpc('nead_obter_ou_criar_ata',{p_reuniao:id});state.current=record;state.text=record.texto||'';state.dirty=false;state.view='editor';renderView();}});
const atas=installAtas({app,state,rpc,client,notify,renderView,loadData,openRecord});
await bootIdentity();
if(loginCallbackMessage){history.replaceState(null,'',clearOAuthErrorUrl(window.location.href));if(!state.user)authMessage(loginCallbackMessage,true);}

const calendarCallback=new URL(window.location.href);
if(calendarCallback.searchParams.has('calendario_google')){notify(calendarCallback.searchParams.get('calendario_google')==='conectado'?'Agenda pessoal conectada.':'A autorização da agenda pessoal não foi concluída. Confira a conta e tente reconectar.',calendarCallback.searchParams.get('calendario_google')!=='conectado');calendarCallback.searchParams.delete('calendario_google');history.replaceState(null,'',calendarCallback.href);}
