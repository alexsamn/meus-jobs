/** Jobs: página web + planilha + Google Agenda
 *  Rode setup() uma vez. Depois: Implantar > Nova implantação > App da Web. */
const SHEET = 'TRABALHOS';
const CAL_NAME = '🎬 Jobs';
const TZ = 'America/Sao_Paulo';

const norm_ = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
const fmt_ = d => d instanceof Date ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd') : '';
const toDate_ = s => { const p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
// O app fica dentro da planilha (Extensões → Apps Script), então ela é achada sozinha.
// Só preencha o ID se o script estiver fora da planilha (o trecho entre /d/ e /edit no link dela).
const PLANILHA_ID = 'COLE_AQUI_O_ID_DA_SUA_PLANILHA';
const book_ = () => {
  const ativa = SpreadsheetApp.getActive();
  if (ativa) return ativa;
  if (PLANILHA_ID.startsWith('COLE_AQUI')) throw new Error('Falta o ID da planilha: troque PLANILHA_ID, no começo do Código.gs, pelo trecho do link da sua planilha entre /d/ e /edit.');
  return SpreadsheetApp.openById(PLANILHA_ID);
};
const sheet_ = () => book_().getSheetByName(SHEET);
const cal_ = () => CalendarApp.getCalendarsByName(CAL_NAME)[0] || CalendarApp.createCalendar(CAL_NAME);
// só o dono da implantação usa o app: protege os dados se alguém publicar como "Qualquer pessoa"
function dono_() {
  const quem = Session.getActiveUser().getEmail();
  if (!quem || quem !== Session.getEffectiveUser().getEmail()) throw new Error('Sem permissão para usar este app.');
}
// texto que começa com = + - @ vira fórmula na planilha; o apóstrofo guarda como texto
const txt_ = v => typeof v === 'string' && /^[=+\-@]/.test(v.trim()) ? "'" + v : v;

function headers_(sh) {
  const row = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], H = {};
  row.forEach((h, i) => { if (h !== '') H[norm_(h)] = i + 1; });
  return H;
}

// SONDAGEM = "tá livre dia X?" (ainda não fechou) · LIBERADO NF = produtora liberou a emissão da nota
const STATUS = ['SONDAGEM', 'CONVOCADO', 'AGENDADO', 'LIBERADO NF', 'NOTA GERADA', 'A RECEBER', 'PAGO', 'CANCELADO'];
const CONTAS = ['Juridica', 'Fisica', 'Especie']; // sem acento, igual aos dados e ao RESUMO ("*Juridica*")
// A CONFIRMAR = ainda não sabe se a produtora vai pedir nota (é o padrão de um job novo)
const NOTAS = ['NOTA FISCAL', 'SEM NOTA', 'A CONFIRMAR'];

// PAGOU EM só conta dias quando o job está PAGO (antes, a previsão de pagamento entrava na média)
const pagouEm_ = H => {
  const g = 'RC' + H['RECEBI'], f = 'RC' + H['DATA DO TRABALHO'], h = 'RC' + H['DATA DE RECEBIMENTO'];
  return '=IF(AND(' + g + '="PAGO",' + f + '<>"",' + h + '<>""),' + h + '-' + f + ',"")';
};

/** Troca a lista do dropdown de uma coluna (ou acrescenta um valor). Devolve uma mensagem para o log. */
function setList_(sh, col, values, add) {
  const last = Math.max(sh.getLastRow(), 2), rng = sh.getRange(2, col, last - 1, 1);
  const rule = rng.getCell(1, 1).getDataValidation();
  if (!rule || rule.getCriteriaType() !== SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) return 'sem lista';
  const cur = rule.getCriteriaValues()[0];
  const list = add ? cur.concat(values.filter(v => !cur.some(c => norm_(c) === norm_(v)))) : values;
  if (add && list.length === cur.length) return 'ok';
  try { rng.setDataValidation(rule.copy().requireValueInList(list, rule.getCriteriaValues()[1]).build()); return 'ok'; }
  catch (e) { return 'não consegui (' + e.message + ')'; }
}

const totalReemb_ = l => (Array.isArray(l) ? l : []).reduce((s, r) => s + (+(r && r.v) || 0), 0);

function setup() {
  const sh = sheet_();
  ['FUNÇÃO', 'LOCAL', 'HORÁRIO', 'ID_EVENTO', 'ID_COBRANCA'].forEach(h => {
    if (!headers_(sh)[norm_(h)]) sh.getRange(1, sh.getLastColumn() + 1).setValue(h);
  });
  const H = headers_(sh), n = Math.max(sh.getLastRow() - 1, 1), log = [];

  if (H['CONTA']) { // "Física " -> "Fisica" etc. nos dados que já existem
    const r = sh.getRange(2, H['CONTA'], n, 1);
    r.setValues(r.getValues().map(([v]) => [v === '' ? '' : CONTAS.find(c => norm_(c) === norm_(v)) || v]));
    log.push('Lista CONTA: ' + setList_(sh, H['CONTA'], CONTAS));
  }
  if (H['RECEBI']) log.push('Lista RECEBI (status): ' + setList_(sh, H['RECEBI'], STATUS));
  if (H['NOTA']) log.push('Lista NOTA: ' + setList_(sh, H['NOTA'], NOTAS, true));
  if (H['PAGOU EM'] && H['RECEBI'] && H['DATA DO TRABALHO'] && H['DATA DE RECEBIMENTO']) {
    sh.getRange(2, H['PAGOU EM'], n, 1).setFormulaR1C1(pagouEm_(H));
    log.push('PAGOU EM: fórmula atualizada em ' + n + ' linhas');
  }
  if (H['REEMBOLSOS'] && H['TOTAL REEMBOLSOS']) {
    const src = sh.getRange(2, H['REEMBOLSOS'], n, 1).getValues();
    sh.getRange(2, H['TOTAL REEMBOLSOS'], n, 1).setValues(src.map(([v]) => { try { return [totalReemb_(JSON.parse(v || '[]'))]; } catch (e) { return [0]; } }));
    log.push('TOTAL REEMBOLSOS: recalculado em ' + n + ' linhas');
  }
  cal_();
  log.push('Agenda "' + CAL_NAME + '": ok');
  console.log(log.join('\n'));
  return log.join('\n');
}

/** Linha para um job novo DENTRO da Tabela da planilha (assim ela herda dropdowns e formatação).
 *  Insere uma linha antes do último job, sobe esse job para ela e devolve a última linha, vazia. */
function newRow_(sh) {
  const last = sh.getLastRow();
  if (last < 2) return 2;
  const w = sh.getLastColumn();
  sh.insertRowBefore(last);
  sh.getRange(last + 1, 1, 1, w).copyTo(sh.getRange(last, 1, 1, w));
  sh.getRange(last + 1, 1, 1, w).clearContent();
  return last + 1;
}

function doGet() {
  // ícone da aba e da tela inicial (Android); fica público no GitHub, sem nenhum dado
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('Meus jobs')
    .setFaviconUrl('https://raw.githubusercontent.com/alexsamn/meus-jobs/main/docs/icone.png')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getJobs() { dono_(); return getJobs_(); }
// sem a trava: usada pelo resumo das 8h, que roda pelo gatilho (aí o Google pode não dizer quem é o usuário)
function getJobs_() {
  const sh = sheet_(), H = headers_(sh), v = sh.getDataRange().getValues(), out = [];
  const g = (r, k) => H[k] ? r[H[k] - 1] : '';
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    if (!g(r, 'CLIENTE')) continue;
    const hr = String(g(r, 'HORARIO') || '').match(/(\d{1,2}:\d{2})(?:\D+(\d{1,2}:\d{2}))?/) || [];
    out.push({
      hIni: hr[1] ? hr[1].padStart(5, '0') : '', hFim: hr[2] ? hr[2].padStart(5, '0') : '',
      reemb: (() => { try { const l = JSON.parse(g(r, 'REEMBOLSOS') || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } })(),
      row: i + 1, cliente: g(r, 'CLIENTE'), servico: g(r, 'SERVICO'), info: g(r, 'INFORMACOES'),
      valor: +g(r, 'VALOR') || 0, diarias: +g(r, 'DIARIAS') || 1, data: fmt_(g(r, 'DATA DO TRABALHO')),
      status: String(g(r, 'RECEBI') || 'AGENDADO').toUpperCase(), dataRec: fmt_(g(r, 'DATA DE RECEBIMENTO')),
      conta: g(r, 'CONTA'), nota: g(r, 'NOTA'), funcao: g(r, 'FUNCAO'), local: g(r, 'LOCAL'),
      camera: g(r, 'CAMERA'), lentes: g(r, 'KIT LENTES'), acess: g(r, 'LUZES E ACESSORIOS')
    });
  }
  return out;
}

function saveJob(j) {
  dono_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    let sh = sheet_(), H = headers_(sh);
    // coluna HORÁRIO aparece sozinha no primeiro job com horário (sem precisar rodar o setup de novo)
    if (j.hIni && !H['HORARIO']) { sh.getRange(1, sh.getLastColumn() + 1).setValue('HORÁRIO'); H = headers_(sh); }
    const reemb = Array.isArray(j.reemb) ? j.reemb : [];
    if (reemb.length && !H['REEMBOLSOS']) { sh.getRange(1, sh.getLastColumn() + 1).setValue('REEMBOLSOS'); H = headers_(sh); }
    if (reemb.length && !H['TOTAL REEMBOLSOS']) { sh.getRange(1, sh.getLastColumn() + 1).setValue('TOTAL REEMBOLSOS'); H = headers_(sh); }
    // linha 1 é o cabeçalho: nunca gravar nela nem fora da tabela
    if (j.row && (!Number.isInteger(+j.row) || +j.row < 2 || +j.row > sh.getLastRow())) throw new Error('Linha inválida (' + j.row + ').');
    const row = j.row ? +j.row : newRow_(sh);
    const set = (k, v) => { if (H[k]) sh.getRange(row, H[k]).setValue(txt_(v)); };
    // cliente ou serviço novo (ex.: uma produtora nova vinda de uma convocação) entra no dropdown, sem ficar "inválido"
    if (H['CLIENTE']) setList_(sh, H['CLIENTE'], [String(j.cliente).trim()], true);
    if (H['SERVICO'] && j.servico) setList_(sh, H['SERVICO'], [j.servico], true);
    if (H['NOTA'] && j.nota) setList_(sh, H['NOTA'], [j.nota], true);
    set('CLIENTE', String(j.cliente).trim()); set('SERVICO', j.servico); set('INFORMACOES', j.info);
    set('VALOR', +j.valor || 0); set('DIARIAS', +j.diarias || 1); set('DATA DO TRABALHO', toDate_(j.data));
    set('RECEBI', j.status); set('DATA DE RECEBIMENTO', j.dataRec ? toDate_(j.dataRec) : '');
    set('CONTA', j.conta); set('NOTA', j.nota); set('FUNCAO', j.funcao); set('LOCAL', j.local || '');
    set('CAMERA', j.camera); set('KIT LENTES', j.lentes); set('LUZES E ACESSORIOS', j.acess);
    if (H['HORARIO']) { // texto puro, para a planilha não converter "08:00" em hora
      sh.getRange(row, H['HORARIO']).setNumberFormat('@').setValue(j.hIni ? j.hIni + (j.hFim ? ' às ' + j.hFim : '') : '');
    }
    // reembolsos: lista em texto JSON, ex. [{"t":"Transporte","v":50,"nf":true}]
    if (H['REEMBOLSOS']) sh.getRange(row, H['REEMBOLSOS']).setNumberFormat('@').setValue(reemb.length ? JSON.stringify(reemb) : '');
    // TOTAL REEMBOLSOS: a soma em R$, para ler e somar na própria planilha (a coluna REEMBOLSOS é o dado do app)
    if (H['TOTAL REEMBOLSOS']) sh.getRange(row, H['TOTAL REEMBOLSOS']).setValue(totalReemb_(reemb));
    if (H['PAGOU EM'] && H['RECEBI'] && H['DATA DO TRABALHO'] && H['DATA DE RECEBIMENTO'])
      sh.getRange(row, H['PAGOU EM']).setFormulaR1C1(pagouEm_(H));
    sync_(sh, H, row, j);
    return row;
  } finally { lock.releaseLock(); }
}

function setStatus(row, status) {
  dono_();
  const j = getJobs().filter(x => x.row === row)[0];
  if (!j) throw new Error('Job não encontrado (linha ' + row + ')');
  j.status = status;
  if (status === 'PAGO') j.dataRec = fmt_(new Date());
  return saveJob(j);
}

/** Resolve a nota de um job: 'NOTA FISCAL' ou 'SEM NOTA'. */
function setNota(row, nota) {
  dono_();
  const j = getJobs().filter(x => x.row === row)[0];
  if (!j) throw new Error('Job não encontrado (linha ' + row + ')');
  j.nota = nota;
  return saveJob(j);
}

/** Reembolsos de um job (transporte, alimentação, extras): [{t, v, nf}]. nf = entra no valor da nota. */
function setReemb(row, list) {
  dono_();
  const j = getJobs().filter(x => x.row === row)[0];
  if (!j) throw new Error('Job não encontrado (linha ' + row + ')');
  j.reemb = (list || []).filter(r => r && +r.v > 0).map(r => ({t: String(r.t || 'Reembolso'), v: +r.v, nf: !!r.nf}));
  return saveJob(j);
}

function sync_(sh, H, row, j) {
  const cal = cal_(), cell = k => sh.getRange(row, H[k]), st = j.status;
  const start = toDate_(j.data), n = Math.max(1, +j.diarias || 1);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + n); // fim exclusivo
  const sond = st === 'SONDAGEM';
  // com horário e 1 diária: evento com hora marcada (sem fim = 10h de diária). Com mais diárias: dia todo, horário na descrição.
  const hm = s => { const m = String(s || '').match(/^(\d{1,2}):(\d{2})/); return m ? [+m[1], +m[2]] : null; };
  const hi = hm(j.hIni), hf = hm(j.hFim), timed = !!hi && n === 1 && !sond;
  let ts, te;
  if (timed) {
    ts = new Date(start.getFullYear(), start.getMonth(), start.getDate(), hi[0], hi[1]);
    te = hf ? new Date(start.getFullYear(), start.getMonth(), start.getDate(), hf[0], hf[1]) : new Date(ts.getTime() + 10 * 36e5);
    if (te <= ts) te.setDate(te.getDate() + 1); // vira a noite
  }
  const title = (sond ? '❔ ' : '') + [j.cliente, j.info || j.servico].filter(String).join(' · ');
  const desc = (sond ? 'Sondagem: ainda não fechado.\n' : '') + (hi ? 'Horário: ' + j.hIni + (j.hFim ? ' às ' + j.hFim : '') + '\n' : '') + 'Valor: R$ ' + j.valor
    + (j.reemb && j.reemb.length ? '\nReembolsos: ' + j.reemb.map(r => r.t + ' R$ ' + r.v + (r.nf ? ' (na nota)' : '')).join(', ') : '') + '\nFunção: ' + (j.funcao || '-')
    + '\nServiço: ' + (j.servico || '-') + '\nNota: ' + (j.nota || '-') + '\nPrevisão de pagamento: ' + (j.dataRec || '-') + '\nStatus: ' + st;
  const find = k => { const id = cell(k).getValue(); if (!id) return null; try { return cal.getEventById(id); } catch (e) { return null; } };

  let ev = find('ID_EVENTO');
  if (st === 'CANCELADO') {
    if (ev) ev.deleteEvent();
    cell('ID_EVENTO').clearContent();
  } else {
    if (ev && ev.isAllDayEvent() === timed) { ev.deleteEvent(); ev = null; } // trocou entre dia todo e hora marcada
    if (ev) { ev.setTitle(title); if (timed) ev.setTime(ts, te); else ev.setAllDayDates(start, end); }
    else ev = timed ? cal.createEvent(title, ts, te) : cal.createAllDayEvent(title, start, end);
    ev.setDescription(desc);
    ev.setLocation(j.local || '');
    const C = CalendarApp.EventColor;
    ev.setColor(sond ? C.GRAY : st === 'CONVOCADO' || st === 'AGENDADO' ? C.YELLOW : st === 'PAGO' ? C.GREEN : C.BLUE);
    cell('ID_EVENTO').setValue(ev.getId());
  }

  // lembrete de cobrança na data prevista de pagamento
  let cev = find('ID_COBRANCA');
  if (j.dataRec && st !== 'PAGO' && st !== 'CANCELADO' && !sond) {
    const t = '💰 Cobrar ' + j.cliente + ' · ' + (j.info || j.servico), d = toDate_(j.dataRec);
    if (cev) { cev.setTitle(t); cev.setAllDayDate(d); } else cev = cal.createAllDayEvent(t, d);
    cev.setColor(CalendarApp.EventColor.RED);
    cell('ID_COBRANCA').setValue(cev.getId());
  } else if (cev) { cev.deleteEvent(); cell('ID_COBRANCA').clearContent(); }
}

/** "Tá livre dia X?": tudo o que existe em TODAS as agendas do usuário entre a data e as diárias seguintes. */
function checkDay(date, n) {
  dono_();
  const start = toDate_(date), end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + Math.max(1, +n || 1));
  const sh = sheet_(), H = headers_(sh), rowOf = {};
  if (H['ID_EVENTO']) sh.getRange(2, H['ID_EVENTO'], Math.max(sh.getLastRow() - 1, 1), 1).getValues()
    .forEach((r, i) => { if (r[0]) rowOf[r[0]] = i + 2; });
  const out = [];
  CalendarApp.getAllCalendars().forEach(c => c.getEvents(start, end).forEach(e => {
    const t = e.getTitle();
    if (/^💰/.test(t)) return; // lembretes de cobrança não ocupam o dia
    out.push({
      row: rowOf[e.getId()] || null, title: t,
      when: e.isAllDayEvent() ? 'dia todo' : Utilities.formatDate(e.getStartTime(), TZ, 'dd/MM HH:mm') + '–' + Utilities.formatDate(e.getEndTime(), TZ, 'HH:mm')
    });
  }));
  return out;
}

/** Meu cadastro (CNPJ, PIX, banco...): fica nas propriedades do usuário, fora da planilha. */
function getProfile() {
  dono_();
  try { return JSON.parse(PropertiesService.getUserProperties().getProperty('perfil') || '{}'); } catch (e) { return {}; }
}
function saveProfile(p) {
  dono_();
  PropertiesService.getUserProperties().setProperty('perfil', JSON.stringify(p || {}));
  return true;
}

/* ---------- Resumo diário por e-mail (gatilho às 8h) ---------- */
const addDays_ = (s, n) => { const d = toDate_(s); d.setDate(d.getDate() + n); return fmt_(d); };
const dm_ = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '';
const brl_ = v => 'R$ ' + (+v || 0).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** O que precisa de atenção hoje, em grupos. Mesma lógica das mensagens do app. */
function resumo_() {
  const hoje = fmt_(new Date()), amanha = addDays_(hoje, 1), G = {cobrar: [], nota: [], agenda: [], sond: []};
  getJobs_().forEach(j => {
    if (!j.data || j.status === 'CANCELADO' || j.status === 'PAGO') return;
    const nome = j.cliente + (j.info ? ' · ' + j.info : ''), fim = addDays_(j.data, Math.max(1, j.diarias) - 1);
    if (j.status === 'SONDAGEM') {
      if (j.data < hoje) G.sond.push(nome + ': a data (' + dm_(j.data) + ') já passou. Fechou ou não rolou?');
      else if (j.data <= addDays_(hoje, 2)) G.sond.push(nome + ': sondagem para ' + dm_(j.data) + ' ainda sem resposta.');
      return;
    }
    if (j.dataRec && j.dataRec < hoje) {
      const n = Math.round((toDate_(hoje) - toDate_(j.dataRec)) / 864e5);
      G.cobrar.push(nome + ': ' + brl_(j.valor) + ', atrasado ' + n + (n > 1 ? ' dias' : ' dia') + '.');
    }
    if (j.data === hoje || (j.data < hoje && fim >= hoje)) G.agenda.push('Hoje: ' + nome + (j.local ? ' (' + j.local + ')' : '') + '.');
    else if (j.data === amanha) G.agenda.push('Amanhã: ' + nome + (j.local ? ' (' + j.local + ')' : '') + '.');
    if (fim >= hoje) return; // o resto só depois que o job acabou
    const st = j.status === 'AGENDADO' ? 'CONVOCADO' : j.status;
    if (j.nota === 'A CONFIRMAR' || !j.nota) G.nota.push(nome + ': pergunte à produtora se vai precisar de nota.');
    else if (j.nota === 'NOTA FISCAL' && st === 'CONVOCADO') G.nota.push(nome + ': pedir a liberação da NF.');
    else if (j.nota === 'NOTA FISCAL' && st === 'LIBERADO NF') G.nota.push(nome + ': nota liberada, falta emitir.');
  });
  return G;
}

function resumoHtml_(G) {
  const T = [['cobrar', 'Cobrar', '#9E2615'], ['nota', 'Nota fiscal', '#22211D'], ['agenda', 'Agenda', '#22211D'], ['sond', 'Sondagens', '#22211D']];
  let url = ''; try { url = ScriptApp.getService().getUrl() || ''; } catch (e) {}
  return '<div style="font-family:Arial,sans-serif;background:#F7F4E1;padding:20px;border-radius:16px;color:#22211D;max-width:520px">'
    + T.filter(([k]) => G[k].length).map(([k, t, c]) => '<h3 style="margin:16px 0 6px;font-size:15px;color:' + c + '">' + t + ' (' + G[k].length + ')</h3>'
      + '<ul style="margin:0;padding-left:18px;font-size:14px;line-height:21px">' + G[k].map(x => '<li>' + x.replace(/[<>&]/g, m => ({'<': '&lt;', '>': '&gt;', '&': '&amp;'})[m]) + '</li>').join('') + '</ul>').join('')
    + (url ? '<p style="margin:20px 0 0"><a href="' + url + '" style="background:#EC6A33;color:#22211D;font-weight:bold;padding:12px 18px;border-radius:12px;text-decoration:none;display:inline-block">Abrir Meus jobs</a></p>' : '')
    + '</div>';
}

/** Manda o resumo se tiver alguma coisa. Devolve quantos itens foram enviados (0 = nada a fazer, nada enviado). */
function enviarResumo() {
  const G = resumo_(), n = G.cobrar.length + G.nota.length + G.agenda.length + G.sond.length;
  if (!n) return 0;
  const partes = [G.cobrar.length && G.cobrar.length + ' para cobrar', G.nota.length && G.nota.length + ' de nota', G.agenda.length && G.agenda.length + ' na agenda', G.sond.length && G.sond.length + ' sondagem'].filter(Boolean);
  MailApp.sendEmail({to: Session.getEffectiveUser().getEmail(), subject: 'Jobs ' + dm_(fmt_(new Date())) + ': ' + partes.join(', '), htmlBody: resumoHtml_(G)});
  return n;
}
function resumoDiario() { enviarResumo(); } // chamado pelo gatilho

function getResumo() {
  dono_();
  return {on: ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'resumoDiario'), email: Session.getEffectiveUser().getEmail()};
}
/** Liga ou desliga o resumo diário às 8h (horário de São Paulo). */
function setResumo(on) {
  dono_();
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'resumoDiario').forEach(t => ScriptApp.deleteTrigger(t));
  if (on) ScriptApp.newTrigger('resumoDiario').timeBased().everyDays(1).atHour(8).inTimezone(TZ).create();
  return getResumo();
}

/* ---------- Equipamentos: listas das colunas CAMERA, KIT LENTES e LUZES E ACESSORIOS ---------- */
const EQUIP = {camera: 'CAMERA', lentes: 'KIT LENTES', acess: 'LUZES E ACESSORIOS'};

function listOf_(sh, col) {
  const rule = sh.getRange(2, col).getDataValidation();
  return rule && rule.getCriteriaType() === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST ? rule.getCriteriaValues()[0].slice() : [];
}
/** Troca a lista inteira do dropdown (cria um, se a coluna não tiver). */
function putList_(sh, col, list) {
  const rng = sh.getRange(2, col, Math.max(sh.getLastRow(), 2) - 1, 1), rule = rng.getCell(1, 1).getDataValidation();
  const ok = rule && rule.getCriteriaType() === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST;
  if (!list.length) return rng.clearDataValidations();
  rng.setDataValidation((ok ? rule.copy().requireValueInList(list, rule.getCriteriaValues()[1])
    : SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(true)).build());
}

function getEquip() {
  dono_();
  const sh = sheet_(), H = headers_(sh), out = {};
  Object.keys(EQUIP).forEach(k => out[k] = H[EQUIP[k]] ? listOf_(sh, H[EQUIP[k]]) : []);
  return out;
}

/** Adiciona (velho vazio), renomeia (velho e novo) ou tira da lista (novo vazio).
 *  Renomear também corrige o nome nos jobs já salvos. Tirar da lista não mexe nos jobs antigos. */
function saveEquip(cat, velho, novo) {
  dono_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_(), H = headers_(sh), col = H[EQUIP[cat]];
    if (!col) throw new Error('A planilha não tem a coluna ' + EQUIP[cat]);
    velho = String(velho || '').trim(); novo = String(novo || '').trim();
    if (/^[=+\-@]/.test(novo)) novo = "'" + novo; // nunca vira fórmula
    const same = (a, b) => norm_(a) === norm_(b);
    let list = listOf_(sh, col);
    if (velho && novo) {
      if (list.some(x => same(x, velho))) list = list.map(x => same(x, velho) ? novo : x); else list.push(novo);
      const n = sh.getLastRow() - 1;
      if (n > 0) {
        const r = sh.getRange(2, col, n, 1);
        r.setValues(r.getValues().map(([v]) => [v === '' ? '' : String(v).split(',').map(x => same(x, velho) ? novo : x.trim()).join(', ')]));
      }
    } else if (velho) list = list.filter(x => !same(x, velho));
    else if (novo && !list.some(x => same(x, novo))) list.push(novo);
    list = list.filter((x, i) => list.findIndex(y => same(x, y)) === i);
    putList_(sh, col, list);
    return getEquip();
  } finally { lock.releaseLock(); }
}
