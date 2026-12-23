/* Escala 5x2 · Telas. Sem login: tudo fica no localStorage deste aparelho (chave escala5x2:v1). */
(function () {
  'use strict';
  const ES = window.ES;
  const CHAVE = 'escala5x2:v1';
  const SITE_GAB = 'https://bielmartins2538.github.io/gestao-ab/';
  const WHATS_GAB = 'https://wa.me/5516991212551?text=' + encodeURIComponent('Olá! Usei o app Escala 5x2 e quero conhecer o Gestão A&B.');
  const FUNCOES = ['Garçom', 'Garçonete', 'Cozinheiro(a)', 'Aux. Cozinha', 'Chef de Cozinha', 'Chapeiro', 'Sushiman', 'Aux. Sushiman', 'Pizzaiolo', 'Aux. Pizzaiolo', 'Barman', 'Caixa', 'Gerente', 'Faxineira', 'Motoboy', 'Aux. Administrativo', 'Aux. Produção', 'Copeiro(a)', 'Hostess', 'Aux. Eventos'];
  const MOV = [{ nome: 'calmo', ic: '' }, { nome: 'normal', ic: '' }, { nome: 'forte', ic: '' }, { nome: 'sem folga', ic: 'ban' }];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const agora = () => new Date();
  const hojeIso = () => { const d = agora(); return ES.iso(d.getFullYear(), d.getMonth(), d.getDate()); };
  let idn = 0;
  const idNovo = pre => pre + Date.now().toString(36) + (idn++).toString(36) + Math.random().toString(36).slice(2, 5);

  /* ---------- dados ---------- */
  function padrao() { const d = agora(); return { v: 1, unidades: [], pessoas: [], empresa: '', responsavel: '', filtro: 'todas', ano: d.getFullYear(), mes: d.getMonth() }; }
  const int = (v, min, max, def) => { const n = Math.round(Number(v)); return isFinite(n) && n >= min && n <= max ? n : def; };
  const texto = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  function higienizar(x) {
    const s = padrao();
    s.empresa = texto(x.empresa, 80); s.responsavel = texto(x.responsavel, 80);
    s.ano = int(x.ano, 2000, 2100, s.ano); s.mes = int(x.mes, 0, 11, s.mes);
    const ids = new Set();
    s.unidades = (Array.isArray(x.unidades) ? x.unidades : []).filter(u => u && typeof u.id === 'string' && !ids.has(u.id)).slice(0, 50).map(u => {
      ids.add(u.id);
      const ab = Array.isArray(u.aberto) ? u.aberto : [];
      const mv = Array.isArray(u.movimento) ? u.movimento : [];
      return { id: texto(u.id, 40), nome: texto(u.nome, 60) || 'Unidade', aberto: [0, 1, 2, 3, 4, 5, 6].map(d => (ab[d] === 0 || ab[d] === false) ? 0 : 1), movimento: [0, 1, 2, 3, 4, 5, 6].map(d => int(mv[d], 0, 3, 1)) };
    });
    const pids = new Set();
    s.pessoas = (Array.isArray(x.pessoas) ? x.pessoas : []).filter(p => p && typeof p.id === 'string' && ids.has(p.unidadeId) && !pids.has(p.id)).slice(0, 1000).map(p => {
      pids.add(p.id);
      const exc = {};
      if (p.excecoes && typeof p.excecoes === 'object') Object.keys(p.excecoes).slice(0, 800).forEach(k => { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && ES.ESTADOS[p.excecoes[k]]) exc[k] = p.excecoes[k]; });
      const q = {
        id: texto(p.id, 40), unidadeId: p.unidadeId, nome: texto(p.nome, 80) || 'Sem nome', funcao: texto(p.funcao, 40) || 'Colaborador',
        entrada: ES.hm(p.entrada) != null ? ES.relogio(ES.hm(p.entrada)) : '', jornadaMin: int(p.jornadaMin, 30, 900, 504), intervaloMin: int(p.intervaloMin, 0, 300, 60),
        folgas: [...new Set((Array.isArray(p.folgas) ? p.folgas : []).map(Number).filter(d => d >= 0 && d <= 6 && Number.isInteger(d)))].slice(0, 7), excecoes: exc
      };
      if (p.antes && ES.hm(p.antes.entrada) != null && ES.hm(p.antes.saida) != null) q.antes = { entrada: ES.relogio(ES.hm(p.antes.entrada)), saida: ES.relogio(ES.hm(p.antes.saida)), intervaloMin: int(p.antes.intervaloMin, 0, 300, 60) };
      return q;
    });
    s.filtro = x.filtro === 'todas' || s.unidades.some(u => u.id === x.filtro) ? x.filtro : 'todas';
    return s;
  }
  function carregar() {
    try { const x = JSON.parse(localStorage.getItem(CHAVE)); if (x && x.v === 1) return higienizar(x); } catch (e) { /* começa vazio */ }
    return padrao();
  }
  let S = carregar();
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(S)); }
    catch (e) { toast('Não consegui salvar neste aparelho (memória cheia?). Baixe uma cópia de segurança em Mais.'); }
  }
  const foto = () => JSON.stringify({ unidades: S.unidades, pessoas: S.pessoas });
  function voltarFoto(f) { const x = JSON.parse(f); S.unidades = x.unidades; S.pessoas = x.pessoas; S = higienizar(S); salvar(); render(); }

  const unidade = id => S.unidades.find(u => u.id === id);
  const pessoa = id => S.pessoas.find(p => p.id === id);
  const unidadesVisiveis = () => S.filtro === 'todas' ? S.unidades : S.unidades.filter(u => u.id === S.filtro);
  const ordemCat = p => ES.CATEGORIAS.indexOf(ES.categoria(p.funcao));
  const ordenar = lista => [...lista].sort((a, b) => ordemCat(a) - ordemCat(b) || (ES.hm(a.entrada) ?? 9999) - (ES.hm(b.entrada) ?? 9999) || a.nome.localeCompare(b.nome, 'pt-BR'));
  const equipeDe = uid => ordenar(S.pessoas.filter(p => p.unidadeId === uid));
  const pessoasVisiveis = () => { const ids = new Set(unidadesVisiveis().map(u => u.id)); return ordenar(S.pessoas.filter(p => ids.has(p.unidadeId))); };
  const primeiro = nome => String(nome).split(' ')[0];
  const nomeCurto = nome => { const p = String(nome).trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0]; };
  const icone = (n, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;
  const horasTxt = min => { const h = Math.floor(min / 60), r = Math.round(min % 60); return h.toLocaleString('pt-BR') + 'h' + (r ? ES.pad(r) : ''); };

  /* ---------- pedacinhos de tela ---------- */
  function corDe(nome) { let h = 0; for (const ch of String(nome)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 48% 38%)`; }
  function iniciais(nome) { const p = String(nome).trim().split(/\s+/).filter(x => !/^(d[aeo]s?|e)$/i.test(x)); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
  const av = (p, g) => `<span class="av${g ? ' g' : ''}" style="--c:${corDe(p.nome)}" aria-hidden="true">${esc(iniciais(p.nome))}</span>`;
  const semanaMini = p => `<span class="semana-mini" aria-label="Folgas: ${esc(ES.listaDias(p.folgas))}">${ES.DIAS.map((d, i) => `<i class="${p.folgas.includes(i) ? 'f' : ''}">${d[0]}</i>`).join('')}</span>`;
  function anel(nota, grande) {
    const cor = nota >= 90 ? 'var(--ok)' : nota >= 70 ? '#D97706' : 'var(--ruim)';
    return `<span class="anel" style="--p:${nota};--cor:${cor}${grande ? ';width:96px;height:96px' : ''}" data-nota="${nota}"></span>`;
  }
  const rotuloEstado = e => ({ T: 'Trabalho', F: 'Folga', FE: 'Férias', AT: 'Atestado' }[e]);
  const corEstado = e => ({ T: 'var(--azul-100)', F: 'var(--verm)', FE: 'var(--ferias)', AT: '#F59E0B' }[e]);
  const dataLonga = (y, m, d) => `${ES.DIAS_LONGOS[ES.diaSemana(y, m, d)]}, ${d} de ${ES.MESES[m].toLowerCase()}`;

  /* ---------- roteamento ---------- */
  const ABAS = ['hoje', 'geral', 'semana', 'mes', 'equipe', 'mais'];
  const abaAtual = () => { const h = location.hash.replace('#', ''); return ABAS.includes(h) ? h : 'hoje'; };
  let diaVer = null; // data vista na aba Hoje (null = hoje)
  let notaAnterior = null;

  function render() {
    const aba = abaAtual();
    $$('.abas a').forEach(a => { if (a.dataset.aba === aba) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (S.filtro !== 'todas' && !unidade(S.filtro)) S.filtro = 'todas';
    const f = $('#filtro-unidade');
    f.innerHTML = S.unidades.length > 1 && aba !== 'mais'
      ? [`<button aria-pressed="${S.filtro === 'todas'}" data-acao="filtro" data-id="todas">Todas as unidades</button>`, ...S.unidades.map(u => `<button aria-pressed="${S.filtro === u.id}" data-acao="filtro" data-id="${esc(u.id)}">${esc(u.nome)}</button>`)].join('')
      : '';
    const tela = $('#tela');
    const vazio = !S.pessoas.length;
    if (vazio && (aba === 'hoje' || aba === 'geral' || aba === 'semana' || aba === 'mes')) tela.innerHTML = telaBoasVindas();
    else tela.innerHTML = faixaExemplo() + { hoje: telaHoje, geral: telaGeral, semana: telaSemana, mes: telaMes, equipe: telaEquipe, mais: telaMais }[aba]();
    document.title = `${{ hoje: 'Hoje', geral: 'Visão geral', semana: 'Semana', mes: 'Mês', equipe: 'Equipe', mais: 'Mais' }[aba]} · Escala 5x2 · Gestão A&B`;
    conferirNota();
  }
  function conferirNota() {
    if (!S.pessoas.length) { notaAnterior = null; return; }
    const n = ES.saude(S.unidades, S.pessoas, S.ano, S.mes).nota;
    if (notaAnterior != null && notaAnterior < 100 && n === 100) { toast('Nota 100: tudo certo na escala'); }
    notaAnterior = n;
  }

  /* ---------- boas-vindas ---------- */
  function telaBoasVindas() {
    const sem = ['T', 'T', 'T', 'T', 'T', 'F', 'F'];
    return `
    <section class="hero">
      <div class="sobretitulo">Grátis, sem cadastro e funciona no celular</div>
      <h1>Sua escala 5x2 pronta em minutos</h1>
      <p>Cadastre a equipe, toque nos dias de folga e o app monta a semana, o mês, a contagem de gente por dia e as fichas para assinar.</p>
      <div class="acoes">
        <button class="btn btn-pri" data-acao="tour">Fazer o tour (1 min)</button>
        <button class="btn btn-sec" data-acao="nova-pessoa">Começar minha escala</button>
      </div>
      <p class="hero-link">Já tem a escala numa planilha? <a href="#mais">Importe aqui</a></p>
      <div class="semana-anim" aria-hidden="true">${sem.map((e, i) => `<span class="${e === 'F' ? 'f' : ''}" style="animation-delay:${.15 + i * .08}s"><span>${ES.DIAS[i]}<b>${e === 'F' ? 'folga' : 'trabalho'}</b></span></span>`).join('')}</div>
    </section>
    <div class="passos">
      <div class="passo"><div class="n">1</div><h3>Cadastre a equipe</h3><p>Nome, função e hora de entrada. A saída sai sozinha: 8h24 de trabalho + 1h de intervalo.</p></div>
      <div class="passo"><div class="n">2</div><h3>Escolha as folgas</h3><p>Toque em 2 dias por pessoa ou deixe o app espalhar as folgas pelos dias mais calmos.</p></div>
      <div class="passo"><div class="n">3</div><h3>Confira e imprima</h3><p>Veja quem está na casa a cada hora, a nota da escala e imprima a ficha do mês de cada um.</p></div>
    </div>
    ${ctaGab()}`;
  }
  function ctaGab() {
    return `<aside class="cta-gab">
      <img src="assets/img/logo-160.png" alt="Logo Gestão A&B" width="84" height="84">
      <div><h2>Escala organizada. E o custo dos pratos?</h2>
      <p>O <b>Gestão A&amp;B</b> calcula ficha técnica, CMV e margem de cada prato, monta a lista de compras e a cotação com fornecedores.</p>
      <div class="acoes"><a class="btn btn-pri" href="${SITE_GAB}" target="_blank" rel="noopener">Conhecer o Gestão A&amp;B</a><a class="btn btn-sec" href="${WHATS_GAB}" target="_blank" rel="noopener">Falar no WhatsApp</a></div></div>
    </aside>`;
  }

  /* ---------- horas do mês (como o resumo mensal da planilha) ---------- */
  function resumoHoras(eq, y, m) {
    const rs = eq.map(p => ({ p, r: ES.resumoMes(p, y, m) }));
    const soma = k => rs.reduce((s, x) => s + (k === 'A' ? x.r.conta.FE + x.r.conta.AT : k === 'h' ? x.r.horas : k === 'dom' ? x.r.domingosFolga : x.r.conta[k]), 0);
    return `<div class="resumo-horas"><h3>Horas e dias de ${ES.MESES[m].toLowerCase()}</h3>
      <div class="tabela-rolagem"><table class="tabela">
        <thead><tr><th scope="col">Pessoa</th><th scope="col">Dias de trabalho</th><th scope="col">Folgas</th><th scope="col">Domingos de folga</th><th scope="col">Férias e atestado</th><th scope="col">Horas no mês</th></tr></thead>
        <tbody>${rs.map(({ p, r }) => `<tr><th scope="row"><button class="link-pessoa" data-acao="abrir-pessoa" data-id="${esc(p.id)}">${esc(p.nome)}</button><small>${ES.duracaoCurta(p.jornadaMin)} por dia</small></th><td>${r.conta.T}</td><td>${r.conta.F}</td><td>${r.domingosFolga}</td><td>${r.conta.FE + r.conta.AT || '–'}</td><td>${horasTxt(r.horas)}</td></tr>`).join('')}</tbody>
        <tfoot><tr><th scope="row">Total da unidade</th><td>${soma('T')}</td><td>${soma('F')}</td><td>${soma('dom')}</td><td>${soma('A') || '–'}</td><td>${horasTxt(soma('h'))}</td></tr></tfoot>
      </table></div><p class="dica-campo">Horas no mês = dias de trabalho × jornada líquida (sem o intervalo). Hora extra e banco de horas não entram.</p></div>`;
  }

  /* ---------- VISÃO GERAL: todas as unidades de uma vez ---------- */
  function trocasDoMes(p, y, m) {
    const pre = `${y}-${ES.pad(m + 1)}-`, ks = Object.keys(p.excecoes || {}).filter(k => k.startsWith(pre)).sort(), faixas = [];
    ks.forEach(k => {
      const d = +k.slice(8), e = p.excecoes[k], ult = faixas[faixas.length - 1];
      if (ult && ult.e === e && ult.ate === d - 1) ult.ate = d; else faixas.push({ e, de: d, ate: d });
    });
    return faixas;
  }
  function telaGeral() {
    const dIso = diaVer || hojeIso();
    const { y, m, d } = ES.deIso(dIso), n = ES.diasNoMes(y, m), w = ES.diaSemana(y, m, d);
    const us = unidadesVisiveis();
    const linhas = us.map(u => {
      const eq = equipeDe(u.id), est = eq.map(p => ES.estadoDia(p, y, m, d)), rs = eq.map(p => ES.resumoMes(p, y, m));
      return { u, eq: eq.length, aberto: u.aberto[w], T: est.filter(e => e === 'T').length, F: est.filter(e => e === 'F').length, A: est.filter(e => e === 'FE' || e === 'AT').length,
        trocas: eq.reduce((s, p) => s + trocasDoMes(p, y, m).length, 0), dias: rs.reduce((s, r) => s + r.conta.T, 0), horas: rs.reduce((s, r) => s + r.horas, 0) };
    });
    const tot = k => linhas.reduce((s, l) => s + l[k], 0);
    const linhaHtml = (nome, l, total) => `<tr${total ? ' class="total"' : ''}><th scope="row">${nome}</th><td>${l.eq}</td><td>${l.aberto === false ? '<span class="muted">fechado</span>' : l.T}</td><td class="${l.F ? 'tem-folga' : ''}">${l.F}</td><td>${l.A || '–'}</td><td>${l.trocas || '–'}</td><td>${l.dias}</td><td>${horasTxt(l.horas)}</td></tr>`;
    /* efetivo do mês por função: cada célula é quanta gente daquela função trabalha no dia */
    const cab = Array.from({ length: n }, (_, i) => { const dw = ES.diaSemana(y, m, i + 1); return `<th class="${dw >= 5 ? 'fds' : ''}${i + 1 === d ? ' dia-c' : ''}">${i + 1}<small>${ES.DIAS[dw][0]}</small></th>`; }).join('');
    const efetivo = us.map(u => {
      const eq = equipeDe(u.id); if (!eq.length) return '';
      const grupos = []; eq.forEach(p => { const c = ES.categoria(p.funcao); let g = grupos.find(g => g.c === c); if (!g) grupos.push(g = { c, gente: [] }); g.gente.push(p); });
      const fila = (nome, gente, cls) => {
        const v = Array.from({ length: n }, (_, i) => gente.filter(p => ES.estadoDia(p, y, m, i + 1) === 'T').length);
        const abertos = v.filter((_, i) => u.aberto[ES.diaSemana(y, m, i + 1)]);
        const max = Math.max(1, ...v), media = abertos.length ? abertos.reduce((a, b) => a + b, 0) / abertos.length : 0;
        return `<tr class="${cls || ''}"><th scope="row">${nome}<small>${gente.length} pessoa${gente.length > 1 ? 's' : ''}</small></th>${v.map((x, i) => { const ab = u.aberto[ES.diaSemana(y, m, i + 1)]; return !ab ? '<td class="ef fechado">·</td>' : `<td class="ef${x === 0 ? ' zero' : ''}${x / max > .5 ? ' escuro' : ''}${i + 1 === d ? ' dia-c' : ''}" style="--a:${(x / max).toFixed(2)}">${x}</td>`; }).join('')}<td class="media">${media.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td></tr>`;
      };
      return `${us.length > 1 ? `<tr class="ef-unidade"><th colspan="${n + 2}">${esc(u.nome)}</th></tr>` : ''}${grupos.map(g => fila(esc(g.c.nome), g.gente)).join('')}${fila('Na casa', eq, 'ef-total')}`;
    }).join('');
    const trocas = us.flatMap(u => equipeDe(u.id).flatMap(p => trocasDoMes(p, y, m).map(f => ({ u, p, f }))));
    const rotTroca = e => ({ T: 'Trabalha na folga (troca)', F: 'Folga trocada', FE: 'Férias', AT: 'Atestado ou falta' }[e]);
    const periodo = f => f.de === f.ate ? `${ES.pad(f.de)}/${ES.pad(m + 1)}` : `${ES.pad(f.de)} a ${ES.pad(f.ate)}/${ES.pad(m + 1)}`;
    const todos = us.flatMap(u => equipeDe(u.id));
    const contaNome = {}; todos.forEach(p => { const k = p.nome.trim().toLowerCase(); contaNome[k] = (contaNome[k] || 0) + 1; });
    const repetidos = Object.values(contaNome).filter(c => c > 1).length, fora = todos.filter(p => (p.folgas || []).length !== 2).length;
    const sau = ES.saude(us, todos, y, m);
    const conf = [[fora, 'pessoa', 'pessoas', 'sem 2 folgas por semana'], [repetidos, 'nome repetido', 'nomes repetidos', 'na equipe'], [sau.itens.length, 'ponto', 'pontos', 'para ajustar na nota da escala']];
    return `
    <div class="cab"><div><div class="sobretitulo">${ES.DIAS_LONGOS[w]}, ${ES.pad(d)}/${ES.pad(m + 1)}/${y}</div><h1>Visão geral</h1>
      <p class="sub">Todas as unidades no mesmo lugar: o dia consultado e o mês de ${ES.MESES[m].toLowerCase()}.</p></div>
      <div class="dia-nav">
        <button class="btn-icone" data-acao="dia" data-delta="-1" aria-label="Dia anterior">${icone('chevron-left')}</button>
        ${diaVer ? '<button class="btn btn-peq" data-acao="dia" data-delta="0">Voltar para hoje</button>' : ''}
        <button class="btn-icone" data-acao="dia" data-delta="1" aria-label="Próximo dia">${icone('chevron-right')}</button>
      </div></div>
    <section class="card geral-unidades"><div class="card-cab"><h2>Unidades</h2><span class="muted pequeno">dia ${ES.pad(d)}/${ES.pad(m + 1)} e mês de ${ES.MESES[m].toLowerCase()}</span></div>
      <div class="tabela-rolagem"><table class="tabela">
        <thead><tr><th scope="col">Unidade</th><th scope="col">Equipe</th><th scope="col">Trabalhando no dia</th><th scope="col">De folga no dia</th><th scope="col">Férias e atestado no dia</th><th scope="col">Trocas no mês</th><th scope="col">Dias de trabalho no mês</th><th scope="col">Horas no mês</th></tr></thead>
        <tbody>${linhas.map(l => linhaHtml(esc(l.u.nome), l)).join('')}</tbody>
        ${linhas.length > 1 ? `<tfoot>${linhaHtml('Total', { eq: tot('eq'), aberto: true, T: tot('T'), F: tot('F'), A: tot('A'), trocas: tot('trocas'), dias: tot('dias'), horas: tot('horas') }, true)}</tfoot>` : ''}
      </table></div></section>
    <div class="grade-2 geral-baixo">
      <section class="card"><div class="card-cab"><h2>Trocas, férias e atestados</h2><span class="muted pequeno">${ES.MESES[m]} ${y}</span></div>
        ${trocas.length ? `<div class="tabela-rolagem"><table class="tabela tabela-esq"><thead><tr><th scope="col">Pessoa</th>${us.length > 1 ? '<th scope="col">Unidade</th>' : ''}<th scope="col">Quando</th><th scope="col">O que muda</th></tr></thead>
          <tbody>${trocas.map(({ u, p, f }) => `<tr><th scope="row"><button class="link-pessoa" data-acao="abrir-pessoa" data-id="${esc(p.id)}">${esc(p.nome)}</button></th>${us.length > 1 ? `<td>${esc(u.nome)}</td>` : ''}<td>${periodo(f)}</td><td><span class="estado e-${f.e}">${rotTroca(f.e)}</span></td></tr>`).join('')}</tbody></table></div>`
          : `<p class="muted">Nenhuma troca, férias ou atestado em ${ES.MESES[m].toLowerCase()}. Para lançar, toque no dia da pessoa na aba <a href="#mes">Mês</a>.</p>`}
      </section>
      <section class="card"><div class="card-cab"><h2>Conferência</h2></div>
        <ul class="conferencia">${conf.map(([q, um, varios, txt]) => `<li class="${q ? 'tem' : 'ok'}">${icone(q ? 'triangle' : 'check-circle')}<span><b class="num">${q}</b> ${q === 1 ? um : varios} ${txt}</span></li>`).join('')}</ul>
        ${sau.itens.length ? '<button class="btn btn-peq" data-acao="ver-nota">Ver os pontos da nota</button>' : ''}
      </section>
    </div>
    <section class="card"><div class="card-cab"><h2>Gente trabalhando por função, dia a dia</h2><span class="muted pequeno">${ES.MESES[m]} ${y} · média por dia aberto</span></div>
      ${efetivo ? `<div class="tabela-rolagem"><table class="tabela-efetivo"><thead><tr><th scope="col">Função</th>${cab}<th scope="col" class="media">Média</th></tr></thead><tbody>${efetivo}</tbody></table></div>
      <div class="legenda"><span><i class="lg-ef"></i>mais escuro = mais gente</span><span><i class="lg-zero"></i>dia aberto sem ninguém da função</span><span><i class="lg-fechado"></i>· unidade fechada</span></div>` : '<p class="muted">Cadastre a equipe para ver o efetivo do mês.</p>'}
    </section>`;
  }

  /* ---------- HOJE ---------- */
  function telaHoje() {
    const dIso = diaVer || hojeIso();
    const { y, m, d } = ES.deIso(dIso);
    const ehHoje = dIso === hojeIso();
    const gente = pessoasVisiveis();
    const est = gente.map(p => ({ p, e: ES.estadoDia(p, y, m, d) }));
    const na = est.filter(x => x.e === 'T').map(x => x.p);
    const folga = est.filter(x => x.e === 'F');
    const fora = est.filter(x => x.e === 'FE' || x.e === 'AT');
    const fer = ES.feriados(y)[dIso];
    const sau = ES.saude(unidadesVisiveis(), gente, y, m);
    const horas = na.reduce((s, p) => s + p.jornadaMin, 0);
    const fechadas = unidadesVisiveis().filter(u => !u.aberto[ES.diaSemana(y, m, d)]);
    return `
    <div class="cab">
      <div><div class="sobretitulo">${ehHoje ? 'Hoje · ' : ''}${esc(dataLonga(y, m, d))}</div><h1>${ehHoje ? 'Quem está na casa hoje' : 'Quem trabalha neste dia'}</h1></div>
      <div class="dia-nav">
        <button class="btn-icone" data-acao="dia" data-delta="-1" aria-label="Dia anterior">${icone('chevron-left')}</button>
        ${ehHoje ? '' : '<button class="btn btn-peq" data-acao="dia" data-delta="0">Voltar para hoje</button>'}
        <button class="btn-icone" data-acao="dia" data-delta="1" aria-label="Próximo dia">${icone('chevron-right')}</button>
      </div>
    </div>
    ${fer ? `<div class="feriado-faixa">${icone('calendar')}<span>${esc(fer.nome)} (${fer.tipo === 'feriado' ? 'feriado nacional' : 'ponto facultativo'}). Confira na convenção coletiva como fica o trabalho neste dia.</span></div>` : ''}
    ${fechadas.length ? `<div class="feriado-faixa neutra">${icone('lock')}<span>Fechado neste dia: ${fechadas.map(u => esc(u.nome)).join(', ')}</span></div>` : ''}
    <div class="kpis">
      <div class="kpi destaque"><div class="rot">Na casa</div><div class="val">${na.length}</div><div class="det">de ${gente.length} pessoa${gente.length === 1 ? '' : 's'}</div></div>
      <div class="kpi folga"><div class="rot">De folga</div><div class="val">${folga.length}</div><div class="det">${fora.length ? `+ ${fora.length} em férias/atestado` : 'folga semanal'}</div></div>
      <div class="kpi"><div class="rot">Horas de trabalho</div><div class="val">${Math.round(horas / 60)}h</div><div class="det">somando a equipe no dia</div></div>
      <button class="kpi kpi-nota" data-acao="ver-nota">${anel(sau.nota)}<span><span class="rot">Nota da escala</span><span class="det" style="display:block">${sau.itens.length ? `${sau.itens.length} ponto${sau.itens.length > 1 ? 's' : ''} para ajustar` : 'Tudo certo'}</span></span></button>
    </div>
    <div class="grade-2">
      <div>
        <section class="card"><div class="card-cab"><h2>Linha do tempo</h2><span class="muted pequeno">toque num nome para abrir</span></div>${linhaTempo(na, ehHoje)}</section>
        <section class="card"><div class="card-cab"><h2>Gente na casa por hora</h2></div>${graficoGente(na)}</section>
      </div>
      <div>
        <section class="card"><div class="card-cab"><h2>De folga</h2></div>
          ${folga.length || fora.length ? `<div class="chips">${[...folga, ...fora].map(x => `<button class="chip ${x.e === 'F' ? 'folga' : x.e === 'FE' ? 'ferias' : 'atestado'}" data-acao="abrir-pessoa" data-id="${esc(x.p.id)}">${av(x.p)}${esc(x.p.nome)}${x.e !== 'F' ? ` · ${rotuloEstado(x.e)}` : ''}</button>`).join('')}</div>` : '<p class="vazio">Ninguém de folga neste dia.</p>'}
        </section>
        <section class="card"><div class="card-cab"><h2>Nota da escala</h2>${anel(sau.nota)}</div>${listaNota(sau, 4)}</section>
        ${proximasFolgas(gente, y, m, d)}
      </div>
    </div>
    ${ctaGab()}`;
  }
  function linhaTempo(na, ehHoje) {
    const ts = na.map(p => ({ p, t: ES.turno(p) })).filter(x => x.t);
    if (!ts.length) return '<div class="vazio">' + icone('moon', 'grande') + '<p>Ninguém trabalhando neste dia</p></div>';
    const ini = Math.floor(Math.min(...ts.map(x => x.t.ini)) / 60) * 60;
    const fim = Math.ceil(Math.max(...ts.map(x => x.t.fim)) / 60) * 60;
    const horas = Math.max(1, (fim - ini) / 60);
    const passo = horas > 14 ? 2 : 1;
    const marcas = [];
    for (let h = 0; h < horas; h += passo) marcas.push(`<span>${ES.relogio(ini + h * 60).slice(0, 2)}h</span>`);
    let agoraHtml = '';
    if (ehHoje) {
      const n = agora(); let min = n.getHours() * 60 + n.getMinutes();
      if (min < ini && min + 1440 <= fim) min += 1440;
      if (min >= ini && min <= fim) agoraHtml = `<div class="lt-agora" style="left:calc(var(--rotulo) + (100% - var(--rotulo)) * ${(min - ini) / (fim - ini)})"></div>`;
    }
    const grupos = [];
    ts.forEach(x => { const c = ES.categoria(x.p.funcao); let g = grupos.find(g => g.c === c); if (!g) grupos.push(g = { c, itens: [] }); g.itens.push(x); });
    let i = 0;
    return `<div class="linha-tempo" style="--horas:${horas}">
      <div class="lt-eixo" style="grid-template-columns:repeat(${Math.ceil(horas / passo)},1fr)">${marcas.join('')}</div>
      <div class="lt-corpo">${agoraHtml}${grupos.map(g => `<div class="lt-grupo"><div class="lt-grupo-nome">${esc(g.c.nome)}</div>${g.itens.map(x => `
        <div class="lt-linha"><div class="lt-nome" title="${esc(x.p.nome)}"><span class="so-largo">${esc(x.p.nome)}</span><span class="so-curto">${esc(nomeCurto(x.p.nome))}</span></div>
        <div class="lt-trilho"><button class="lt-barra" data-acao="abrir-pessoa" data-id="${esc(x.p.id)}" style="left:${(x.t.ini - ini) / (fim - ini) * 100}%;width:${(x.t.fim - x.t.ini) / (fim - ini) * 100}%" title="${esc(x.p.nome)}: ${esc(ES.horarioTxt(x.p))}">${esc(x.p.entrada)}–${esc(ES.saida(x.p))}</button></div></div>`).join('')}</div>`).join('')}</div>
    </div>`;
  }
  function graficoGente(na) {
    const ts = na.map(ES.turno).filter(Boolean);
    if (!ts.length) return '<p class="vazio">Sem turnos neste dia.</p>';
    const ini = Math.floor(Math.min(...ts.map(t => t.ini)) / 60) * 60, fim = Math.ceil(Math.max(...ts.map(t => t.fim)) / 60) * 60;
    const slots = [];
    for (let s = ini; s < fim; s += 30) slots.push({ s, n: ts.filter(t => t.ini <= s && s < t.fim).length });
    const max = Math.max(...slots.map(x => x.n));
    const picos = slots.filter(x => x.n === max);
    return `<div class="grafico-gente" role="img" aria-label="Pico de ${max} pessoas">${slots.map(x => `<span class="${x.n === max ? 'pico' : ''}" style="height:${x.n / max * 100}%" title="${ES.relogio(x.s)}: ${x.n} pessoa${x.n === 1 ? '' : 's'}"></span>`).join('')}</div>
      <div class="grafico-eixo"><span>${ES.relogio(ini)}</span><span>${ES.relogio((ini + fim) / 2)}</span><span>${ES.relogio(fim)}</span></div>
      <p class="pequeno" style="margin-top:10px">Pico de <b>${max} pessoa${max === 1 ? '' : 's'}</b> das ${ES.relogio(picos[0].s)} às ${ES.relogio(picos[picos.length - 1].s + 30)}. O intervalo de cada um não aparece aqui.</p>`;
  }
  function proximasFolgas(gente, y, m, d) {
    const base = new Date(y, m, d + 1);
    const amanha = gente.filter(p => ES.estadoDia(p, base.getFullYear(), base.getMonth(), base.getDate()) !== 'T');
    if (!gente.length) return '';
    return `<section class="card"><div class="card-cab"><h2>Amanhã de folga</h2><span class="muted pequeno">${esc(ES.DIAS_LONGOS[(ES.diaSemana(y, m, d) + 1) % 7])}</span></div>
      ${amanha.length ? `<div class="chips">${amanha.map(p => `<button class="chip folga" data-acao="abrir-pessoa" data-id="${esc(p.id)}">${av(p)}${esc(p.nome)}</button>`).join('')}</div>` : '<p class="muted">Todo mundo trabalha amanhã.</p>'}</section>`;
  }
  function listaNota(sau, limite) {
    if (!sau.itens.length) return '<div class="tudo-certo">' + icone('check-circle') + '<span>Tudo certo: 2 folgas por pessoa, intervalos, horas e cobertura conferidos.</span></div>';
    const itens = limite ? sau.itens.slice(0, limite) : sau.itens;
    const ic = { erro: icone('octagon'), aviso: icone('triangle'), dica: icone('bulb') };
    return `<ul class="lista-nota">${itens.map(i => `<li class="${i.nivel}"><span aria-hidden="true">${ic[i.nivel]}</span><span>${esc(i.texto)}</span>${i.pessoaId ? `<button class="btn btn-peq" data-acao="abrir-pessoa" data-id="${esc(i.pessoaId)}">Ajustar</button>` : i.unidadeId ? `<button class="btn btn-peq" data-acao="ir-semana" data-id="${esc(i.unidadeId)}">Ver semana</button>` : ''}</li>`).join('')}</ul>
      ${limite && sau.itens.length > limite ? `<button class="btn btn-peq" style="margin-top:10px" data-acao="ver-nota">Ver os ${sau.itens.length} pontos</button>` : ''}`;
  }
  function abrirNota() {
    const sau = ES.saude(unidadesVisiveis(), pessoasVisiveis(), S.ano, S.mes);
    abrirModal('Nota da escala', `<div style="display:flex;gap:16px;align-items:center;margin-bottom:16px">${anel(sau.nota, true)}<p class="muted">A nota começa em 100 e perde pontos por folga faltando, intervalo curto, mais de 44h na semana (o limite da lei; a escala padrão do app tem 42h), menos de 11h de descanso entre turnos, função sem ninguém num dia aberto e pouca gente em dia forte. Domingos de folga são conferidos no mês de ${ES.MESES[S.mes]}.</p></div>${listaNota(sau)}`);
  }

  /* ---------- SEMANA ---------- */
  function telaSemana() {
    const us = unidadesVisiveis().filter(u => equipeDe(u.id).length);
    return `
    <div class="cab"><div><div class="sobretitulo">Padrão da semana</div><h1>Folgas da semana</h1><p class="sub">Toque num dia para dar ou tirar folga. Embaixo aparece quanta gente fica em cada dia.</p></div>
      <div class="acoes"><button class="btn" data-acao="nova-pessoa">${icone('plus')}Pessoa</button></div></div>
    ${us.length ? us.map(cardSemana).join('') : '<div class="card vazio">Nenhuma pessoa nesta unidade ainda. <a href="#equipe">Cadastrar equipe</a></div>'}`;
  }
  function cardSemana(u) {
    const eq = equipeDe(u.id);
    const cob = ES.coberturaSemana(eq);
    const abertosCob = [0, 1, 2, 3, 4, 5, 6].filter(d => u.aberto[d]).map(d => cob[d]);
    const max = Math.max(1, ...abertosCob);
    const grupos = [];
    eq.forEach(p => { const c = ES.categoria(p.funcao); let g = grupos.find(g => g.c === c); if (!g) grupos.push(g = { c, gente: [] }); g.gente.push(p); });
    const movBtn = d => {
      if (!u.aberto[d]) return `<button class="mov fechado" data-acao="mov" data-u="${esc(u.id)}" data-d="${d}" title="Toque para mudar">${icone('lock')}fechado</button>`;
      const mv = MOV[u.movimento[d]];
      return `<button class="mov m${u.movimento[d]}" data-acao="mov" data-u="${esc(u.id)}" data-d="${d}" title="Movimento do dia: toque para mudar">${mv.ic ? icone(mv.ic) : ''}${mv.nome}</button>`;
    };
    const corCob = (n, d) => {
      if (!u.aberto[d]) return `--c:#E5E7EB;--ct:#6B7280`;
      if (n === 0) return `--c:var(--ruim-bg);--ct:var(--ruim)`;
      const r = n / max; return `--c:hsl(214 60% ${92 - r * 62}%);--ct:${r > .55 ? '#fff' : 'var(--tinta)'}`;
    };
    return `<section class="card">
      <div class="card-cab"><div><h2>${esc(u.nome)}</h2><span class="muted pequeno">${eq.length} pessoa${eq.length === 1 ? '' : 's'} · toque no movimento do dia para mudar (normal, forte, sem folga, calmo, fechado)</span></div>
        <div class="acoes"><button class="btn btn-pri" data-acao="distribuir" data-u="${esc(u.id)}">Distribuir folgas</button><button class="btn" data-acao="editar-unidade" data-id="${esc(u.id)}">Editar unidade</button></div></div>
      <div class="tabela-rolagem"><table class="grade-semana">
        <thead><tr><th class="col-nome" scope="col">Equipe</th>${ES.DIAS.map((n, d) => `<th scope="col">${n}${movBtn(d)}</th>`).join('')}</tr></thead>
        <tbody>${grupos.map(g => `<tr class="grupo-cab"><td colspan="8">${esc(g.c.nome)}</td></tr>${g.gente.map(p => {
          const nf = p.folgas.length;
          return `<tr><td class="pessoa"><button class="pessoa-mini" data-acao="abrir-pessoa" data-id="${esc(p.id)}">${av(p)}<span><strong>${esc(p.nome)}</strong><small>${esc(ES.horarioTxt(p))} <span class="badge ${nf === 2 ? '' : 'mal'}">${nf} folga${nf === 1 ? '' : 's'}</span></small></span></button></td>
          ${[0, 1, 2, 3, 4, 5, 6].map(d => { const f = p.folgas.includes(d); return `<td><button class="cel ${f ? 'f' : 't'}${!u.aberto[d] ? ' fechado' : ''}" data-acao="folga" data-p="${esc(p.id)}" data-d="${d}" aria-pressed="${f}" aria-label="${esc(primeiro(p.nome))}, ${ES.DIAS_LONGOS[d]}: ${f ? 'folga' : 'trabalho'}">${f ? 'FOLGA' : 'T'}</button></td>`; }).join('')}</tr>`;
        }).join('')}`).join('')}</tbody>
        <tfoot>
          <tr class="cobertura"><th class="col-nome" scope="row">Na casa</th>${cob.map((n, d) => `<td><div class="cob" style="${corCob(n, d)}">${u.aberto[d] ? n : '–'}<small>${u.aberto[d] ? (n === 1 ? 'pessoa' : 'pessoas') : 'fechado'}</small></div></td>`).join('')}</tr>
          ${grupos.length > 1 ? grupos.filter(g => !g.c.semCobertura).map(g => { const c = ES.coberturaSemana(g.gente); return `<tr><th class="col-nome pequeno" scope="row" style="font-weight:500">${esc(g.c.nome)}</th>${c.map((n, d) => `<td style="text-align:center;font-weight:600;font-size:13px;color:${u.aberto[d] && n === 0 ? 'var(--ruim)' : 'var(--tinta-2)'}">${u.aberto[d] ? n : '·'}</td>`).join('')}</tr>`; }).join('') : ''}
        </tfoot>
      </table></div>
      <div class="legenda"><span><i style="background:var(--azul-50);box-shadow:inset 0 0 0 1px var(--azul-100)"></i>T = trabalho</span><span><i style="background:var(--verm)"></i>Folga</span><span><i style="background:var(--ruim-bg)"></i>Dia aberto sem ninguém</span></div>
    </section>`;
  }
  function abrirDistribuir(uid) {
    const u = unidade(uid); if (!u) return;
    const eq = equipeDe(uid);
    const faltando = eq.filter(p => p.folgas.length !== 2).length;
    abrirModal(`Distribuir folgas · ${u.nome}`, `
      <p class="muted">O app dá 2 folgas para cada pessoa, primeiro nos dias em que a casa fecha, depois nos dias calmos, e espalha as folgas de cada função para não deixar um dia sem ninguém. Os dias fortes ficam com mais gente e nos dias sem folga ninguém folga.</p>
      <div class="form" style="margin-top:14px">
        <fieldset class="campo"><legend>Quem recebe folgas novas</legend>
          <label><input type="radio" name="d-quem" value="todos" checked> Toda a equipe da unidade (${eq.length})</label>
          <label><input type="radio" name="d-quem" value="faltando"> Só quem não está com 2 folgas (${faltando})</label>
        </fieldset>
        <label><input type="checkbox" id="d-seguidas"> Folgas em dias seguidos (ex.: Seg e Ter)</label>
        <div id="d-previa"></div>
      </div>
      <div class="modal-rodape"><button class="btn" data-fechar>Cancelar</button><button class="btn btn-pri" data-acao="aplicar-dist" data-u="${esc(uid)}">Aplicar</button></div>`);
    const previa = () => {
      const r = calcularDist(uid);
      const mudam = eq.filter(p => r[p.id] && r[p.id].join() !== [...p.folgas].sort((a, b) => a - b).join());
      $('#d-previa').innerHTML = mudam.length
        ? `<p class="pequeno" style="font-weight:700;margin-bottom:6px">${mudam.length} pessoa${mudam.length > 1 ? 's' : ''} muda${mudam.length > 1 ? 'm' : ''} de folga:</p><ul class="lista-nota">${mudam.map(p => `<li class="dica">${av(p)}<span><b>${esc(p.nome)}</b><br><span class="muted">${p.folgas.length ? esc([...p.folgas].sort((a, b) => a - b).map(d => ES.DIAS[d]).join(' e ')) : 'sem folga'} → </span><b>${r[p.id].map(d => ES.DIAS[d]).join(' e ')}</b></span></li>`).join('')}</ul>`
        : '<div class="tudo-certo">As folgas atuais já são a melhor distribuição. Nada muda.</div>';
    };
    $('#modal-corpo').addEventListener('change', previa);
    previa();
  }
  function calcularDist(uid) {
    const u = unidade(uid), eq = equipeDe(uid);
    const quem = ($('input[name="d-quem"]:checked') || {}).value;
    const apenas = quem === 'faltando' ? new Set(eq.filter(p => p.folgas.length !== 2).map(p => p.id)) : null;
    return ES.distribuir(u, eq, { seguidas: $('#d-seguidas') && $('#d-seguidas').checked, apenas });
  }

  /* ---------- MÊS ---------- */
  function telaMes() {
    const y = S.ano, m = S.mes, n = ES.diasNoMes(y, m);
    const fer = ES.feriados(y);
    const us = unidadesVisiveis().filter(u => equipeDe(u.id).length);
    const ferMes = Object.entries(fer).filter(([k]) => k.startsWith(`${y}-${ES.pad(m + 1)}`));
    const hIso = hojeIso();
    const cab = Array.from({ length: n }, (_, i) => { const d = i + 1, k = ES.iso(y, m, d), w = ES.diaSemana(y, m, d); return `<th class="${w === 6 ? 'fds' : ''} ${fer[k] ? 'feriado' : ''}" ${fer[k] ? `title="${esc(fer[k].nome)}"` : ''}>${d}${fer[k] ? '★' : ''}<small>${ES.DIAS[w][0]}</small></th>`; }).join('');
    return `
    <div class="cab"><div><div class="sobretitulo">Escala do mês</div>
      <div class="mes-nav"><button class="btn-icone" data-acao="mes" data-delta="-1" aria-label="Mês anterior">${icone('chevron-left')}</button><strong>${ES.MESES[m]} ${y}</strong><button class="btn-icone" data-acao="mes" data-delta="1" aria-label="Próximo mês">${icone('chevron-right')}</button></div></div>
      <div class="acoes"><button class="btn btn-pri" data-acao="imprimir-fichas">${icone('printer')}Fichas individuais</button><button class="btn" data-acao="imprimir-quadro">${icone('printer')}Quadro do mês</button></div></div>
    ${ferMes.length ? `<div class="feriado-faixa">${icone('calendar')}<span>Feriados nacionais em ${ES.MESES[m].toLowerCase()}: ${ferMes.map(([k, f]) => `${k.slice(8)}/${k.slice(5, 7)} ${esc(f.nome)}${f.tipo === 'facultativo' ? ' (facultativo)' : ''}`).join(' · ')}. Feriados do estado e da cidade não entram.</span></div>` : ''}
    ${us.length ? us.map(u => {
      const eq = equipeDe(u.id);
      const tot = Array.from({ length: n }, (_, i) => eq.filter(p => ES.estadoDia(p, y, m, i + 1) === 'T').length);
      return `<section class="card"><div class="card-cab"><h2>${esc(u.nome)}</h2><span class="muted pequeno">toque num dia para marcar férias, atestado ou trocar a folga</span></div>
        <div class="tabela-rolagem"><table class="grade-mes"><thead><tr><th class="col-nome" scope="col">Equipe</th>${cab}</tr></thead>
        <tbody>${eq.map(p => `<tr><td class="col-nome" data-acao="abrir-pessoa" data-id="${esc(p.id)}" title="${esc(p.nome)}">${esc(p.nome)}</td>${Array.from({ length: n }, (_, i) => {
          const d = i + 1, k = ES.iso(y, m, d), e = ES.estadoDia(p, y, m, d);
          return `<td><button class="dm ${e}${p.excecoes[k] ? ' mudou' : ''}${k === hIso ? ' hoje' : ''}" data-acao="menu-dia" data-p="${esc(p.id)}" data-k="${k}" aria-label="${esc(primeiro(p.nome))}, ${d}/${m + 1}: ${rotuloEstado(e)}">${ES.ESTADOS[e].curto}</button></td>`;
        }).join('')}</tr>`).join('')}</tbody>
        <tfoot><tr><td class="col-nome">Na casa</td>${tot.map(t => `<td>${t}</td>`).join('')}</tr></tfoot></table></div>
        ${resumoHoras(eq, y, m)}
        <div class="legenda"><span><i style="background:var(--azul-50)"></i>T trabalho</span><span><i style="background:var(--verm)"></i>F folga</span><span><i style="background:var(--ferias-bg)"></i>FÉR férias</span><span><i style="background:var(--atestado-bg)"></i>AT atestado/falta</span><span><i style="box-shadow:inset 0 0 0 2px var(--tinta)"></i>mudado à mão</span></div>
      </section>`;
    }).join('') : '<div class="card vazio">Nenhuma pessoa nesta unidade ainda. <a href="#equipe">Cadastrar equipe</a></div>'}`;
  }

  /* ---------- EQUIPE ---------- */
  let busca = '';
  function telaEquipe() {
    return `
    <div class="cab"><div><div class="sobretitulo">Cadastro</div><h1>Equipe</h1><p class="sub">${S.pessoas.length} pessoa${S.pessoas.length === 1 ? '' : 's'} em ${S.unidades.length} unidade${S.unidades.length === 1 ? '' : 's'}</p></div>
      <div class="acoes"><button class="btn btn-pri" data-acao="nova-pessoa">${icone('plus')}Pessoa</button><button class="btn" data-acao="varias">${icone('plus')}Várias de uma vez</button><button class="btn" data-acao="nova-unidade">${icone('plus')}Unidade</button></div></div>
    ${S.pessoas.length > 6 ? `<input class="busca" type="search" id="busca" placeholder="Buscar por nome ou função" value="${esc(busca)}" aria-label="Buscar na equipe">` : ''}
    <div id="lista-equipe">${listaEquipe()}</div>`;
  }
  function listaEquipe() {
    const b = ES.norm(busca);
    const us = unidadesVisiveis();
    if (!S.unidades.length) return `<div class="card vazio" style="margin-top:16px">${icone('store', 'grande')}<p>Comece pela unidade (o restaurante) e depois a equipe.</p><div class="acoes" style="justify-content:center;margin-top:12px"><button class="btn btn-pri" data-acao="nova-pessoa">${icone('plus')}Primeira pessoa</button><button class="btn" data-acao="exemplo">Ver exemplo</button></div></div>`;
    return us.map(u => {
      const eq = equipeDe(u.id).filter(p => !b || ES.norm(p.nome + ' ' + p.funcao).includes(b));
      return `<section class="unidade-bloco"><div class="unidade-cab"><h2>${esc(u.nome)}</h2>
        <span class="dias-abertos" aria-label="Dias abertos">${ES.DIAS.map((n, d) => `<i class="${u.aberto[d] ? '' : 'fechado'}" title="${ES.DIAS_LONGOS[d]}: ${u.aberto[d] ? 'aberto' : 'fechado'}">${n[0]}</i>`).join('')}</span>
        <button class="btn btn-peq" data-acao="editar-unidade" data-id="${esc(u.id)}">Editar</button></div>
        <div class="cards-pessoas">${eq.map(cartaoPessoa).join('')}${b ? '' : `<button class="cartao add-card" data-acao="nova-pessoa" data-u="${esc(u.id)}">${icone('plus')}Adicionar em ${esc(u.nome)}</button>`}</div></section>`;
    }).join('') || '<p class="vazio">Nada encontrado.</p>';
  }
  function cartaoPessoa(p) {
    const c = ES.categoria(p.funcao);
    return `<button class="cartao" style="--cor:${c.cor}" data-acao="abrir-pessoa" data-id="${esc(p.id)}">
      <span class="cartao-topo">${av(p, true)}<span><strong>${esc(p.nome)}</strong><small>${esc(p.funcao)}</small></span></span>
      <span class="hora">${esc(p.entrada || '--:--')} – ${esc(ES.saida(p))} <small>· ${ES.duracaoCurta(p.jornadaMin)}/dia</small></span>
      ${semanaMini(p)}
    </button>`;
  }

  /* ---------- MAIS ---------- */
  function telaMais() {
    return `
    <div class="cab"><div><div class="sobretitulo">Ajustes e ajuda</div><h1>Mais</h1></div></div>
    <div class="lista-mais">
      <section class="card"><h2>Sua empresa</h2><p class="muted pequeno" style="margin:4px 0 12px">Aparece no topo e na assinatura das fichas impressas.</p>
        <div class="form"><label class="campo"><span>Nome da empresa ou grupo</span><input id="cfg-empresa" value="${esc(S.empresa)}" maxlength="80" placeholder="Ex.: Grupo Sabor"></label>
        <label class="campo"><span>Responsável / RH</span><input id="cfg-resp" value="${esc(S.responsavel)}" maxlength="80" placeholder="Nome de quem assina pela empresa"></label></div></section>
      <section class="card"><h2>Importar planilha</h2>
        <p class="muted pequeno" style="margin:4px 0 12px">Aceita a planilha de escala 5x2 com uma aba por unidade (colunas Nome, Função, Entrada 5x2, Saída 5x2, Intervalo 5x2 e Seg a Dom com T ou FOLGA) ou uma planilha simples com Nome, Função, Entrada, Saída, Intervalo e Folgas. A planilha é lida aqui no aparelho e não é enviada para lugar nenhum.</p>
        <div class="acoes"><label class="btn btn-pri arquivo">${icone('upload')}Escolher planilha (.xlsx ou .csv)<input type="file" id="imp-arquivo" accept=".xlsx,.csv"></label></div>
        <label class="pequeno" style="display:block;margin-top:10px"><input type="checkbox" id="imp-substituir"> Apagar a equipe atual antes de importar</label>
        <div id="imp-res" class="pequeno" style="margin-top:10px"></div></section>
      <section class="card"><h2>Cópia de segurança</h2><p class="muted pequeno" style="margin:4px 0 12px">Os dados ficam só neste navegador. Baixe uma cópia para guardar ou passar para outro celular ou computador.</p>
        <div class="acoes"><button class="btn" data-acao="backup">${icone('download')}Baixar cópia</button><label class="btn arquivo">${icone('upload')}Restaurar cópia<input type="file" id="restaurar" accept=".json,application/json"></label></div></section>
      <section class="card"><h2>Tour e exemplo</h2><p class="muted pequeno" style="margin:4px 0 12px">O tour mostra o app com um restaurante de exemplo. Se você já tem uma escala, ela fica guardada e volta quando você apagar o exemplo.</p>
        <div class="acoes"><button class="btn btn-pri" data-acao="tour">Ver o tour</button><button class="btn" data-acao="exemplo">Carregar exemplo</button><button class="btn btn-perigo" data-acao="apagar-tudo">Apagar tudo</button></div></section>
    </div>
    <section class="card faq" style="margin-top:16px"><h2>Como funciona a escala 5x2</h2>
      <details open><summary>O que é a 5x2?</summary><p>A pessoa trabalha 5 dias e folga 2 em toda semana. As folgas podem ser seguidas (sábado e domingo) ou separadas (segunda e quinta), e são as mesmas toda semana.</p></details>
      <details><summary>De onde vem o 8h24?</summary><p>42 horas por semana ÷ 5 dias = 8h24 por dia. Somando 1 hora de intervalo, a pessoa fica 9h24 no restaurante: entra 14:00 e sai 23:24. Com 44h (o limite da lei) são 8h48 por dia; com 40h, 8h.</p></details>
      <details><summary>Intervalo e descanso entre turnos</summary><p>Quem trabalha mais de 6 horas por dia tem direito a pelo menos 1 hora e no máximo 2 horas de intervalo (CLT, art. 71), salvo acordo ou convenção. Entre o fim de um turno e o começo do outro precisa haver pelo menos 11 horas de descanso (art. 66). O app avisa quando a escala não cumpre isso.</p></details>
      <details><summary>E o domingo?</summary><p>A folga semanal deve cair no domingo de tempos em tempos. De quanto em quanto tempo depende da atividade e da convenção coletiva do sindicato da sua cidade. O app avisa quem não tem nenhum domingo de folga no mês para você conferir.</p></details>
      <details><summary>Dá para ninguém folgar no fim de semana?</summary><p>Sim. Na aba Semana, toque no movimento do sábado e do domingo até aparecer "sem folga". O botão "Distribuir folgas" passa a dar as 2 folgas só de segunda a sexta, e a nota avisa se alguém ficar de folga num desses dias. Lembre que a folga precisa cair num domingo de tempos em tempos: dá para dar esse domingo na aba Mês.</p></details>
      <details><summary>Feriados</summary><p>O app marca os feriados nacionais (★). Feriados do estado e da cidade não entram. Como fica o trabalho em feriado (folga compensatória ou pagamento em dobro) segue a convenção coletiva.</p></details>
      <details><summary>Isso substitui o contador?</summary><p>Não. O app organiza e confere a escala, mas as regras da sua convenção coletiva e a orientação do contador ou do jurídico vêm primeiro.</p></details>
    </section>
    ${ctaGab()}`;
  }

  /* ---------- modal ---------- */
  let modalCtx = null, focoAntes = null;
  function abrirModal(titulo, html, ctx = null) {
    focoAntes = focoAntes || document.activeElement;
    modalCtx = ctx;
    $('#modal-titulo').textContent = titulo;
    $('#modal-corpo').innerHTML = html;
    const novo = $('#modal-corpo').cloneNode(true); $('#modal-corpo').replaceWith(novo); // remove ouvintes antigos
    $('#modal').hidden = false;
    document.body.style.overflow = 'hidden';
    const f = $('#modal-corpo input:not([type=hidden]), #modal-corpo select, #modal-corpo button');
    if (f && window.innerWidth > 760) f.focus(); else $('#modal .modal-caixa').focus?.();
  }
  function fecharModal() {
    $('#modal').hidden = true; modalCtx = null; fecharMenu();
    document.body.style.overflow = '';
    if (focoAntes && document.contains(focoAntes)) focoAntes.focus(); focoAntes = null;
  }

  /* ---------- pessoa ---------- */
  let rasc = null;
  function abrirPessoa(id, opcoes = {}) {
    const p = id ? pessoa(id) : null;
    if (id && !p) return;
    if (!p && !S.unidades.length) { S.unidades.push({ id: idNovo('u'), nome: S.empresa || 'Meu restaurante', aberto: [1, 1, 1, 1, 1, 1, 1], movimento: [1, 1, 1, 1, 2, 2, 1] }); salvar(); }
    rasc = p ? JSON.parse(JSON.stringify(p)) : { id: null, unidadeId: opcoes.unidadeId || (S.filtro !== 'todas' ? S.filtro : S.unidades[0].id), nome: '', funcao: '', entrada: '14:00', jornadaMin: 504, intervaloMin: 60, folgas: [], excecoes: {} };
    const aba = opcoes.aba || 'dados';
    const ctx = { tipo: 'pessoa', id, aba, ano: S.ano, mes: S.mes };
    abrirModal(p ? p.nome : 'Nova pessoa', corpoPessoa(ctx), ctx);
    ligarFormPessoa();
  }
  function corpoPessoa(ctx) {
    const abas = ctx.id ? `<div class="abas-modal" role="tablist"><button role="tab" aria-selected="${ctx.aba === 'dados'}" data-acao="aba-pessoa" data-aba="dados">Dados e folgas</button><button role="tab" aria-selected="${ctx.aba === 'cal'}" data-acao="aba-pessoa" data-aba="cal">Calendário do mês</button></div>` : '';
    return abas + (ctx.aba === 'cal' ? calPessoa(ctx) : formPessoa());
  }
  function formPessoa() {
    const r = rasc;
    const jOutra = !ES.JORNADAS.some(j => j.min === r.jornadaMin);
    const ints = [15, 30, 45, 60, 90, 120]; if (!ints.includes(r.intervaloMin)) ints.push(r.intervaloMin);
    return `<form class="form" id="form-pessoa" novalidate>
      <label class="campo"><span>Nome completo</span><input id="f-nome" value="${esc(r.nome)}" maxlength="80" required autocomplete="off" placeholder="Ex.: Maria da Silva"></label>
      <div class="form-2">
        <label class="campo"><span>Função</span><input id="f-funcao" value="${esc(r.funcao)}" maxlength="40" list="lista-funcoes" placeholder="Ex.: Garçonete"><datalist id="lista-funcoes">${FUNCOES.map(f => `<option value="${esc(f)}">`).join('')}</datalist></label>
        <label class="campo"><span>Unidade</span><select id="f-unidade">${S.unidades.map(u => `<option value="${esc(u.id)}" ${u.id === r.unidadeId ? 'selected' : ''}>${esc(u.nome)}</option>`).join('')}</select></label>
      </div>
      <div class="form-2">
        <label class="campo"><span>Entrada</span><input id="f-entrada" type="time" value="${esc(r.entrada)}" required></label>
        <label class="campo"><span>Intervalo</span><select id="f-intervalo">${ints.sort((a, b) => a - b).map(i => `<option value="${i}" ${i === r.intervaloMin ? 'selected' : ''}>${ES.intervaloTxt(i)}</option>`).join('')}</select></label>
      </div>
      <label class="campo"><span>Jornada (horas trabalhadas)</span><select id="f-jornada">${ES.JORNADAS.map(j => `<option value="${j.min}" ${j.min === r.jornadaMin ? 'selected' : ''}>${j.nome}</option>`).join('')}<option value="outra" ${jOutra ? 'selected' : ''}>Outra…</option></select></label>
      <label class="campo" id="f-jornada-outra-c" ${jOutra ? '' : 'hidden'}><span>Horas por dia (hh:mm)</span><input id="f-jornada-outra" type="time" value="${esc(ES.relogio(r.jornadaMin))}"></label>
      <div class="resultado-horario" id="f-resultado"></div>
      <fieldset class="campo"><legend>Folgas da semana <span class="muted">(toque em 2 dias)</span></legend>
        <div class="dias-escolha">${ES.DIAS.map((n, d) => `<button type="button" data-acao="f-folga" data-d="${d}" aria-pressed="${r.folgas.includes(d)}"${diaSemFolga(r.unidadeId, d) ? ' title="Dia sem folga nesta unidade"' : ''}>${n}${diaSemFolga(r.unidadeId, d) ? icone('ban', 'mini') : ''}</button>`).join('')}</div>
        <span class="dica-campo" id="f-folgas-txt"></span></fieldset>
      <details class="abrir" ${r.antes ? 'open' : ''}><summary>Horário de antes do 5x2 (opcional, para comparar)</summary>
        <div class="form-2"><label class="campo"><span>Entrada antes</span><input id="f-a-ent" type="time" value="${esc(r.antes ? r.antes.entrada : '')}"></label><label class="campo"><span>Saída antes</span><input id="f-a-sai" type="time" value="${esc(r.antes ? r.antes.saida : '')}"></label></div>
        <p class="dica-campo" id="f-antes-txt" style="margin-top:8px"></p></details>
      <div class="modal-rodape">
        ${r.id ? '<button type="button" class="btn btn-perigo" data-acao="excluir-pessoa" style="margin-right:auto">Excluir</button><button type="button" class="btn" data-acao="duplicar-pessoa">Duplicar</button>' : ''}
        <button type="button" class="btn" data-fechar>Cancelar</button><button type="submit" class="btn btn-pri">${r.id ? 'Salvar' : 'Adicionar'}</button>
      </div></form>`;
  }
  function lerForm() {
    if (!$('#form-pessoa')) return;
    rasc.nome = texto($('#f-nome').value, 80); rasc.funcao = texto($('#f-funcao').value, 40);
    rasc.unidadeId = $('#f-unidade').value; rasc.entrada = $('#f-entrada').value;
    rasc.intervaloMin = +$('#f-intervalo').value;
    const j = $('#f-jornada').value;
    $('#f-jornada-outra-c').hidden = j !== 'outra';
    rasc.jornadaMin = j === 'outra' ? (ES.hm($('#f-jornada-outra').value) || 504) : +j;
    const ae = $('#f-a-ent').value, as = $('#f-a-sai').value;
    rasc.antes = ES.hm(ae) != null && ES.hm(as) != null ? { entrada: ae, saida: as, intervaloMin: (rasc.antes && rasc.antes.intervaloMin) || 60 } : undefined;
  }
  function atualizarForm() {
    lerForm();
    const r = rasc, t = ES.turno(r), sem = r.jornadaMin * 5;
    const ok = sem <= 44 * 60 && !(r.jornadaMin > 360 && r.intervaloMin < 60) && 1440 - r.jornadaMin - r.intervaloMin >= 660;
    $('#f-resultado').innerHTML = t
      ? `<div><small>Horário 5x2</small><span class="grande">${esc(r.entrada)} – ${ES.relogio(t.fim)}</span>${t.fim > 1440 ? '<small>sai no dia seguinte</small>' : ''}</div><div style="text-align:right"><small>${ES.duracao(r.jornadaMin)} por dia + ${ES.intervaloTxt(r.intervaloMin)} de intervalo</small><b>${ES.duracaoCurta(sem)} por semana</b> ${ok ? icone('check-circle', 'ok-txt') : icone('triangle', 'mal-txt')}</div>`
      : '<div><small>Horário 5x2</small><span class="grande">--:--</span></div><small>Escolha a hora de entrada</small>';
    const n = r.folgas.length;
    const travados = r.folgas.filter(d => diaSemFolga(r.unidadeId, d));
    $('#f-folgas-txt').innerHTML = travados.length ? `<span class="mal-txt">${esc(ES.listaDias(travados))}: nesta unidade ninguém folga nesse dia.</span>` : n === 2 ? `<span class="ok-txt">Folga ${esc(ES.listaDias(r.folgas))}</span>` : n < 2 ? `Escolha mais ${2 - n} dia${n === 1 ? '' : 's'}.` : `<span class="mal-txt">${n} folgas: o 5x2 tem 2.</span>`;
    const at = $('#f-antes-txt');
    if (r.antes && t) {
      let dur = (ES.hm(r.antes.saida) - ES.hm(r.antes.entrada) + 1440) % 1440 - r.antes.intervaloMin;
      const dif = r.jornadaMin - dur;
      at.innerHTML = `Antes: ${esc(r.antes.entrada)}–${esc(r.antes.saida)} (${ES.duracao(dur)} trabalhadas com 1h de intervalo). Agora: ${ES.duracao(r.jornadaMin)}, <b>${dif >= 0 ? '+' : '−'}${ES.duracao(Math.abs(dif))} por dia</b>.`;
    } else at.textContent = 'Preencha entrada e saída para ver a diferença por dia.';
  }
  function ligarFormPessoa() {
    const f = $('#form-pessoa'); if (!f) return;
    f.addEventListener('input', atualizarForm);
    f.addEventListener('change', atualizarForm);
    f.addEventListener('submit', e => { e.preventDefault(); salvarPessoa(); });
    atualizarForm();
  }
  function salvarPessoa() {
    lerForm();
    const r = rasc;
    if (!r.nome) { toast('Escreva o nome.'); $('#f-nome').focus(); return; }
    if (ES.hm(r.entrada) == null) { toast('Escolha a hora de entrada.'); $('#f-entrada').focus(); return; }
    r.funcao = r.funcao || 'Colaborador';
    r.folgas = [...r.folgas];
    if (!r.antes) delete r.antes;
    const novo = !r.id;
    if (!novo && pessoa(r.id)) r.excecoes = pessoa(r.id).excecoes;
    if (novo) { r.id = idNovo('p'); S.pessoas.push(r); }
    else S.pessoas[S.pessoas.findIndex(p => p.id === r.id)] = r;
    salvar(); fecharModal(); render();
    toast(novo ? `${primeiro(r.nome)} entrou na escala` : 'Salvo');
  }
  function calPessoa(ctx) {
    const p = pessoa(ctx.id); if (!p) return '';
    const y = ctx.ano, m = ctx.mes, r = ES.resumoMes(p, y, m), fer = ES.feriados(y);
    const ini = ES.diaSemana(y, m, 1), hIso = hojeIso();
    let cel = ES.DIAS.map(d => `<div class="dsem">${d}</div>`).join('') + '<span></span>'.repeat(ini);
    for (let d = 1; d <= r.n; d++) {
      const k = ES.iso(y, m, d), e = r.dias[d - 1];
      cel += `<button class="${e}${p.excecoes[k] ? ' mudou' : ''}${fer[k] ? ' fer' : ''}" data-acao="menu-dia" data-p="${esc(p.id)}" data-k="${k}" ${k === hIso ? 'style="outline:2px solid var(--foco)"' : ''} title="${fer[k] ? esc(fer[k].nome) : ''}" aria-label="${d}: ${rotuloEstado(e)}">${d}<small>${e === 'T' ? esc(p.entrada) : rotuloEstado(e)}</small></button>`;
    }
    const extra = [r.conta.FE ? `${r.conta.FE} de férias` : '', r.conta.AT ? `${r.conta.AT} de atestado/falta` : ''].filter(Boolean).join(' · ');
    return `<div class="mes-nav" style="justify-content:center;margin-bottom:12px"><button class="btn-icone" data-acao="mes-pessoa" data-delta="-1" aria-label="Mês anterior">${icone('chevron-left')}</button><strong>${ES.MESES[m]} ${y}</strong><button class="btn-icone" data-acao="mes-pessoa" data-delta="1" aria-label="Próximo mês">${icone('chevron-right')}</button></div>
      <div class="cal">${cel}</div>
      <div class="resumo-linha"><div><b>${r.conta.T}</b><span>dias de trabalho</span></div><div><b>${r.conta.F}</b><span>folgas</span></div><div><b>${Math.round(r.horas / 60)}h</b><span>no mês</span></div></div>
      ${extra ? `<p class="pequeno" style="margin-bottom:8px">${extra}</p>` : ''}
      <p class="pequeno"><b>Datas de folga:</b> ${esc(ES.listaDatas(r.datasFolga, m))}</p>
      <p class="dica-campo" style="margin-top:6px">Toque num dia para marcar férias, atestado ou trocar a folga só naquele dia.</p>
      <div class="modal-rodape"><button class="btn btn-whats" data-acao="whats-pessoa">Enviar no WhatsApp</button><button class="btn" data-acao="copiar-pessoa">Copiar texto</button><button class="btn btn-pri" data-acao="imprimir-pessoa">${icone('printer')}Imprimir ficha</button></div>`;
  }
  function atualizarModalPessoa() {
    if (!modalCtx || modalCtx.tipo !== 'pessoa') return;
    const p = pessoa(modalCtx.id);
    if (modalCtx.id && !p) { fecharModal(); return; }
    if (modalCtx.aba === 'dados') { rasc = rasc || JSON.parse(JSON.stringify(p)); }
    $('#modal-corpo').innerHTML = corpoPessoa(modalCtx);
    if (modalCtx.aba === 'dados') ligarFormPessoa();
  }
  function textoWhats(p, y, m) {
    const u = unidade(p.unidadeId), r = ES.resumoMes(p, y, m);
    const datas = tipo => r.dias.map((e, i) => e === tipo ? ES.pad(i + 1) : null).filter(Boolean);
    return [`*Escala de ${ES.MESES[m]}/${y}${u ? ' — ' + u.nome : ''}*`, `Olá, ${primeiro(p.nome)}! Segue sua escala 5x2:`, '',
      `🕐 Horário: ${ES.horarioTxt(p)} (intervalo de ${ES.intervaloTxt(p.intervaloMin)})`,
      `🗓️ Folgas fixas: ${ES.listaDias(p.folgas)}`,
      `📅 Datas de folga: ${ES.listaDatas(r.datasFolga, m)}`,
      r.conta.FE ? `🏖️ Férias: ${ES.listaDatas(datas('FE'), m)}` : '',
      '', `Total: ${r.conta.T} dias de trabalho e ${r.conta.F} folgas no mês.`].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
  }

  /* ---------- várias pessoas / unidade ---------- */
  function abrirVarias() {
    if (!S.unidades.length) { S.unidades.push({ id: idNovo('u'), nome: S.empresa || 'Meu restaurante', aberto: [1, 1, 1, 1, 1, 1, 1], movimento: [1, 1, 1, 1, 2, 2, 1] }); salvar(); }
    abrirModal('Várias pessoas de uma vez', `<form class="form" id="form-varias">
      <label class="campo"><span>Uma pessoa por linha (a função vem depois do traço)</span><textarea id="v-lista" placeholder="Maria da Silva - Garçonete&#10;João Souza - Cozinheiro&#10;Ana Lima - Caixa"></textarea></label>
      <div class="form-2"><label class="campo"><span>Unidade</span><select id="v-unidade">${S.unidades.map(u => `<option value="${esc(u.id)}" ${u.id === S.filtro ? 'selected' : ''}>${esc(u.nome)}</option>`).join('')}</select></label>
        <label class="campo"><span>Entrada de todos</span><input id="v-entrada" type="time" value="15:00"></label></div>
      <label class="campo"><span>Jornada</span><select id="v-jornada">${ES.JORNADAS.map(j => `<option value="${j.min}" ${j.min === 504 ? 'selected' : ''}>${j.nome}</option>`).join('')}</select></label>
      <label><input type="checkbox" id="v-dist" checked> Já distribuir as folgas (2 por pessoa) pelos dias mais calmos</label>
      <p class="dica-campo">Depois dá para ajustar o horário e as folgas de cada um.</p>
      <div class="modal-rodape"><button type="button" class="btn" data-fechar>Cancelar</button><button class="btn btn-pri" type="submit">Adicionar</button></div></form>`);
    $('#form-varias').addEventListener('submit', e => {
      e.preventDefault();
      const uid = $('#v-unidade').value, ent = $('#v-entrada').value || '15:00', jor = +$('#v-jornada').value;
      const novos = $('#v-lista').value.split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(0, 300).map(l => {
        const [nome, funcao] = l.split(/\s+[-–—]\s+|;|\t/).map(x => texto(x, 80));
        return { id: idNovo('p'), unidadeId: uid, nome: nome || 'Sem nome', funcao: texto(funcao, 40) || 'Colaborador', entrada: ent, jornadaMin: jor, intervaloMin: 60, folgas: [], excecoes: {} };
      });
      if (!novos.length) { toast('Escreva pelo menos um nome.'); return; }
      const antes = foto();
      S.pessoas.push(...novos);
      if ($('#v-dist').checked) { const r = ES.distribuir(unidade(uid), equipeDe(uid), { apenas: new Set(novos.map(p => p.id)) }); novos.forEach(p => { p.folgas = r[p.id] || []; }); }
      salvar(); fecharModal(); render();
      toast(`${novos.length} pessoa${novos.length > 1 ? 's' : ''} adicionada${novos.length > 1 ? 's' : ''}`, antes);
    });
  }
  let rascU = null;
  function abrirUnidade(id) {
    const u = id ? unidade(id) : null;
    rascU = u ? JSON.parse(JSON.stringify(u)) : { id: null, nome: '', aberto: [1, 1, 1, 1, 1, 1, 1], movimento: [1, 1, 1, 1, 2, 2, 1] };
    abrirModal(u ? 'Editar unidade' : 'Nova unidade', `<form class="form" id="form-unidade">
      <label class="campo"><span>Nome da unidade (restaurante)</span><input id="u-nome" value="${esc(rascU.nome)}" maxlength="60" placeholder="Ex.: Restaurante Centro"></label>
      <fieldset class="campo"><legend>Movimento de cada dia <span class="muted">(toque para mudar)</span></legend><div class="dias-escolha" id="u-dias"></div>
      <span class="dica-campo">Normal, forte, sem folga (a equipe toda trabalha), calmo ou fechado. O botão "Distribuir folgas" usa isso para deixar mais gente nos dias fortes e não dar folga nos dias sem folga.</span></fieldset>
      <div class="modal-rodape">${u ? '<button type="button" class="btn btn-perigo" data-acao="excluir-unidade" style="margin-right:auto">Excluir</button>' : ''}<button type="button" class="btn" data-fechar>Cancelar</button><button class="btn btn-pri" type="submit">Salvar</button></div></form>`, { tipo: 'unidade', id });
    desenharDiasUnidade();
    $('#form-unidade').addEventListener('submit', e => {
      e.preventDefault();
      rascU.nome = texto($('#u-nome').value, 60) || 'Unidade';
      if (!rascU.id) { rascU.id = idNovo('u'); S.unidades.push(rascU); }
      else S.unidades[S.unidades.findIndex(x => x.id === rascU.id)] = rascU;
      salvar(); fecharModal(); render(); toast('Unidade salva');
    });
  }
  function desenharDiasUnidade() {
    $('#u-dias').innerHTML = ES.DIAS.map((n, d) => { const r = rascU; const t = !r.aberto[d] ? icone('lock') : MOV[r.movimento[d]].ic ? icone(MOV[r.movimento[d]].ic) : ''; return `<button type="button" data-acao="u-dia" data-d="${d}" aria-pressed="${!r.aberto[d]}" aria-label="${ES.DIAS_LONGOS[d]}: ${!r.aberto[d] ? 'fechado' : MOV[r.movimento[d]].nome}" title="${!r.aberto[d] ? 'fechado' : MOV[r.movimento[d]].nome}"><span class="ud-dia">${n}</span><span class="ud-ic">${t}</span><small>${!r.aberto[d] ? 'fechado' : MOV[r.movimento[d]].nome}</small></button>`; }).join('');
  }
  const cicloMov = (u, d) => { // normal → forte → sem folga → calmo → fechado → normal
    if (!u.aberto[d]) { u.aberto[d] = 1; u.movimento[d] = 1; return; }
    const seguinte = { 1: 2, 2: 3, 3: 0 }[u.movimento[d]];
    if (seguinte != null) u.movimento[d] = seguinte; else u.aberto[d] = 0;
  };
  const diaSemFolga = (uid, d) => { const u = unidade(uid); return !!u && !!u.aberto[d] && u.movimento[d] === ES.SEM_FOLGA; };

  /* ---------- menu do dia (férias, atestado, troca) ---------- */
  let menuCtx = null;
  function abrirMenuDia(btn) {
    const p = pessoa(btn.dataset.p); if (!p) return;
    const k = btn.dataset.k, { y, m, d } = ES.deIso(k);
    const pad = p.folgas.includes(ES.diaSemana(y, m, d)) ? 'F' : 'T', atual = ES.estadoDia(p, y, m, d);
    const menu = $('#menu-dia');
    menu.innerHTML = `<div class="titulo">${esc(primeiro(p.nome))} · ${ES.DIAS[ES.diaSemana(y, m, d)]} ${d}/${ES.pad(m + 1)}</div>` +
      ['T', 'F', 'FE', 'AT'].map(e => `<button role="menuitem" data-acao="dia-estado" data-e="${e}"><i style="background:${corEstado(e)}"></i>${ES.ESTADOS[e].nome}${e === atual ? ' ✓' : ''}</button>`).join('') +
      (p.excecoes[k] ? `<button role="menuitem" data-acao="dia-estado" data-e="">↺ Voltar ao padrão (${rotuloEstado(pad).toLowerCase()})</button>` : '');
    menuCtx = { pid: p.id, k, pad, btn };
    menu.hidden = false;
    const r = btn.getBoundingClientRect(), h = menu.offsetHeight, w = menu.offsetWidth;
    menu.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + h + 8 > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
    menu.querySelector('button').focus();
  }
  function fecharMenu() { $('#menu-dia').hidden = true; if (menuCtx && menuCtx.btn && document.contains(menuCtx.btn)) menuCtx.btn.focus(); menuCtx = null; }

  /* ---------- impressão ---------- */
  function fichaHtml(p, y, m, i, total) {
    const u = unidade(p.unidadeId) || { nome: '' }, r = ES.resumoMes(p, y, m), fer = ES.feriados(y);
    const empresa = S.empresa ? S.empresa + ' — ' : '';
    const ini = ES.diaSemana(y, m, 1);
    const linhas = []; let lin = [];
    for (let k = 0; k < ini; k++) lin.push('<td class="vazio"></td>');
    for (let d = 1; d <= r.n; d++) {
      const e = r.dias[d - 1], f = fer[ES.iso(y, m, d)];
      lin.push(`<td class="${e === 'T' ? '' : e}"><b>${ES.pad(d)} <i>${ES.ESTADOS[e].curto}</i></b><span>${e === 'T' ? `${esc(p.entrada)}–${esc(ES.saida(p))}` : rotuloEstado(e)}</span>${f ? `<em>★ ${esc(f.nome)}</em>` : ''}</td>`);
      if (lin.length === 7) { linhas.push(lin); lin = []; }
    }
    if (lin.length) { while (lin.length < 7) lin.push('<td class="vazio"></td>'); linhas.push(lin); }
    const extra = [r.conta.FE ? `<th>Férias</th>` : '', r.conta.AT ? `<th>Atestado/falta</th>` : ''].join('');
    const extraV = [r.conta.FE ? `<td>${r.conta.FE}</td>` : '', r.conta.AT ? `<td>${r.conta.AT}</td>` : ''].join('');
    return `<section class="folha">
      <div class="f-topo"><div style="display:flex;gap:10px;align-items:center"><img src="assets/img/logo-160.png" alt=""><div><div class="f-sup">${esc(empresa)}Unidade ${esc(u.nome)}</div><h1>Escala Mensal Individual (5x2)</h1></div></div>
        <div class="f-dir">${ES.MESES[m]} / ${y}<small>Ficha ${ES.pad(i)} de ${ES.pad(total)}</small></div></div>
      <table class="f-info"><tr><td class="r">Colaborador</td><td>${esc(p.nome)}</td><td class="r">Função</td><td>${esc(p.funcao)}</td></tr>
        <tr><td class="r">Horário 5x2</td><td>${esc(ES.horarioTxt(p))}</td><td class="r">Intervalo</td><td>${ES.relogio(p.intervaloMin)} (${ES.intervaloTxt(p.intervaloMin)})</td></tr>
        <tr><td class="r">Jornada líquida</td><td>${ES.duracao(p.jornadaMin)}min / dia (${ES.duracaoCurta(p.jornadaMin * 5)}/sem)</td><td class="r">Folgas semanais</td><td>${esc(ES.listaDias(p.folgas))}</td></tr></table>
      <h3>Padrão semanal de escala</h3>
      <table class="f-padrao"><tr>${ES.DIAS.map(d => `<th>${d}</th>`).join('')}</tr><tr>${ES.DIAS.map((_, d) => p.folgas.includes(d) ? '<td class="f">FOLGA</td>' : '<td>TRABALHO</td>').join('')}</tr></table>
      <h3>Calendário de trabalho e folgas — ${ES.MESES[m]} / ${y}</h3>
      <table class="f-cal"><tr>${ES.DIAS_LONGOS.map(d => `<th>${d.replace('-feira', '')}</th>`).join('')}</tr>${linhas.map(l => `<tr>${l.join('')}</tr>`).join('')}</table>
      <h3>Resumo do mês</h3>
      <table class="f-res"><tr><th>Dias no mês</th><th>Dias trabalhados (T)</th><th>Folgas no mês (F)</th>${extra}<th>Datas de folga</th></tr>
        <tr><td>${r.n}</td><td>${r.conta.T}</td><td>${r.conta.F}</td>${extraV}<td>${esc(ES.listaDatas(r.datasFolga, m))}</td></tr></table>
      <p class="f-leg"><b>Legenda:</b> T = dia de trabalho (${ES.duracao(p.jornadaMin)}min líquidos + ${ES.relogio(p.intervaloMin).replace(':', 'h')}min de intervalo) · F = folga semanal remunerada${r.conta.FE ? ' · FÉR = férias' : ''}${r.conta.AT ? ' · AT = atestado/falta' : ''} · ★ = feriado nacional.</p>
      <div class="f-ass"><div>${esc(p.nome)}<small>Assinatura do colaborador</small></div><div>${esc(S.responsavel || ((S.empresa ? S.empresa + ' — ' : '') + u.nome))}<small>Responsável / RH</small></div></div>
      <div class="f-pe"><span>${esc(empresa)}${esc(u.nome)} | ${esc(p.nome)}</span><span>Gerado no app Escala 5x2 · Gestão A&amp;B · ${ES.MESES[m]} / ${y}</span></div>
    </section>`;
  }
  function quadroHtml(u, y, m) {
    const eq = equipeDe(u.id), n = ES.diasNoMes(y, m), fer = ES.feriados(y);
    const dias = Array.from({ length: n }, (_, i) => i + 1);
    return `<section class="folha paisagem">
      <div class="f-topo"><div style="display:flex;gap:10px;align-items:center"><img src="assets/img/logo-160.png" alt=""><div><div class="f-sup">${esc(S.empresa ? S.empresa + ' — ' : '')}Unidade ${esc(u.nome)}</div><h1>Quadro de escala 5x2</h1></div></div><div class="f-dir">${ES.MESES[m]} / ${y}<small>${eq.length} pessoas</small></div></div>
      <table class="f-quadro"><thead><tr><th style="text-align:left;padding:2px 5px">Nome</th><th>Horário</th>${dias.map(d => { const w = ES.diaSemana(y, m, d); return `<th class="${w >= 5 ? 'fds' : ''}">${d}${fer[ES.iso(y, m, d)] ? '★' : ''}<br>${ES.DIAS[w][0]}</th>`; }).join('')}</tr></thead>
      <tbody>${eq.map(p => `<tr><td class="nome">${esc(p.nome)} <span style="font-weight:500;color:#6B7288">· ${esc(p.funcao)}</span></td><td style="white-space:nowrap;padding:0 4px">${esc(p.entrada)}–${esc(ES.saida(p))}</td>${dias.map(d => { const e = ES.estadoDia(p, y, m, d); return `<td class="${e === 'T' ? '' : e}">${e === 'T' ? '' : ES.ESTADOS[e].curto}</td>`; }).join('')}</tr>`).join('')}</tbody>
      <tfoot><tr><td class="nome" colspan="2">Na casa</td>${dias.map(d => `<td>${eq.filter(p => ES.estadoDia(p, y, m, d) === 'T').length}</td>`).join('')}</tr></tfoot></table>
      <p class="f-leg">Em branco = trabalho · F = folga · FÉR = férias · AT = atestado/falta · ★ = feriado nacional</p>
      <div class="f-pe"><span>${esc(u.nome)}</span><span>Gerado no app Escala 5x2 · Gestão A&amp;B</span></div></section>`;
  }
  function imprimir(html) {
    $('#impressao').innerHTML = html;
    const imgs = $$('#impressao img');
    Promise.all(imgs.map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }))).then(() => setTimeout(() => window.print(), 50));
  }

  /* ---------- importar / cópia ---------- */
  async function importarArquivo(file) {
    const res = $('#imp-res');
    res.textContent = 'Lendo a planilha…';
    try {
      const abas = await ES.planilha.lerArquivo(file);
      const r = ES.importarPlanilha(abas, file.name);
      if (!r.pessoas.length) { res.innerHTML = `<span class="mal-txt">${esc(r.avisos[0] || 'Nenhuma pessoa encontrada.')}</span>`; return; }
      const antes = foto();
      if ($('#imp-substituir').checked) { S.unidades = []; S.pessoas = []; }
      r.unidades.forEach(u => {
        const igual = S.unidades.find(x => ES.norm(x.nome) === ES.norm(u.nome));
        if (igual) r.pessoas.filter(p => p.unidadeId === u.id).forEach(p => { p.unidadeId = igual.id; });
        else S.unidades.push(u);
      });
      S.pessoas.push(...r.pessoas);
      S = higienizar(S); salvar();
      res.innerHTML = `<span class="ok-txt">${r.pessoas.length} pessoas em ${r.unidades.length} unidade${r.unidades.length > 1 ? 's' : ''}: ${r.unidades.map(u => esc(u.nome)).join(', ')}.</span>${r.avisos.length ? `<br>${r.avisos.slice(0, 8).map(esc).join('<br>')}` : ''}<br><a href="#semana">Ver a semana ›</a>`;
      toast(`Planilha importada: ${r.pessoas.length} pessoas`, antes);
    } catch (e) { res.innerHTML = `<span class="mal-txt">${esc(e.message || 'Não consegui ler a planilha.')}</span>`; }
  }
  function baixar(nome, conteudo, tipo) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    a.download = nome; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- aviso e confete ---------- */
  let tTimer = null;
  function toast(msg, desfazer) {
    const t = $('#toast');
    t.innerHTML = `<span>${esc(msg)}</span>${desfazer ? '<button data-acao="desfazer">Desfazer</button>' : ''}`;
    t.hidden = false; t._desfazer = desfazer || null;
    clearTimeout(tTimer); tTimer = setTimeout(() => { t.hidden = true; t._desfazer = null; }, desfazer ? 7000 : 3200);
  }
  function confete() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cores = ['#C8161D', '#03264C', '#FFB020', '#1F9D55', '#5B85C2'];
    for (let i = 0; i < 60; i++) {
      const c = document.createElement('i');
      c.className = 'confete';
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = cores[i % cores.length];
      c.style.animationDuration = 1.6 + Math.random() * 1.6 + 's'; c.style.animationDelay = Math.random() * .4 + 's';
      document.body.appendChild(c); setTimeout(() => c.remove(), 4000);
    }
  }

  /* ---------- cliques ---------- */
  document.addEventListener('click', e => {
    if (e.target.closest('[data-fechar]')) { fecharModal(); return; }
    if (!e.target.closest('#menu-dia') && !e.target.closest('[data-acao="menu-dia"]') && !$('#menu-dia').hidden) fecharMenu();
    const b = e.target.closest('[data-acao]'); if (!b) return;
    const a = b.dataset.acao;
    switch (a) {
      case 'filtro': S.filtro = b.dataset.id; salvar(); render(); break;
      case 'exemplo': {
        const antes = S.pessoas.length ? foto() : null;
        carregarExemplo();
        irPara('hoje', () => toast('Exemplo carregado: 2 restaurantes, 16 pessoas', antes)); break;
      }
      case 'tour': tourIr(-1); break;
      case 'apagar-exemplo': apagarExemplo(); break;
      case 'nova-pessoa': abrirPessoa(null, { unidadeId: b.dataset.u }); break;
      case 'abrir-pessoa': fecharModal(); abrirPessoa(b.dataset.id, { aba: b.closest('.grade-mes') ? 'cal' : 'dados' }); break;
      case 'aba-pessoa': if (modalCtx) { if (modalCtx.aba === 'dados') lerForm(); modalCtx.aba = b.dataset.aba; if (b.dataset.aba === 'dados' && !rasc) rasc = JSON.parse(JSON.stringify(pessoa(modalCtx.id))); atualizarModalPessoa(); } break;
      case 'f-folga': {
        const d = +b.dataset.d, i = rasc.folgas.indexOf(d);
        if (i >= 0) rasc.folgas.splice(i, 1); else { rasc.folgas.push(d); if (rasc.folgas.length > 2) rasc.folgas.shift(); }
        $$('[data-acao="f-folga"]').forEach(x => x.setAttribute('aria-pressed', rasc.folgas.includes(+x.dataset.d)));
        atualizarForm(); break;
      }
      case 'excluir-pessoa': {
        const p = pessoa(rasc.id); if (!p) break;
        const antes = foto(); S.pessoas = S.pessoas.filter(x => x.id !== p.id); salvar(); fecharModal(); render();
        toast(`${primeiro(p.nome)} saiu da escala`, antes); break;
      }
      case 'duplicar-pessoa': {
        lerForm(); const c = JSON.parse(JSON.stringify(rasc)); c.id = null; c.nome = ''; c.excecoes = {}; delete c.antes;
        fecharModal(); abrirPessoa(null); rasc = c; atualizarModalPessoaNovo(); break;
      }
      case 'mes-pessoa': if (modalCtx) { const dt = new Date(modalCtx.ano, modalCtx.mes + +b.dataset.delta, 1); modalCtx.ano = dt.getFullYear(); modalCtx.mes = dt.getMonth(); atualizarModalPessoa(); } break;
      case 'whats-pessoa': { const p = pessoa(modalCtx.id); window.open('https://wa.me/?text=' + encodeURIComponent(textoWhats(p, modalCtx.ano, modalCtx.mes)), '_blank', 'noopener'); break; }
      case 'copiar-pessoa': { const p = pessoa(modalCtx.id); navigator.clipboard.writeText(textoWhats(p, modalCtx.ano, modalCtx.mes)).then(() => toast('Texto copiado'), () => toast('Não consegui copiar.')); break; }
      case 'imprimir-pessoa': { const p = pessoa(modalCtx.id); imprimir(fichaHtml(p, modalCtx.ano, modalCtx.mes, 1, 1)); break; }
      case 'menu-dia': if (menuCtx && menuCtx.btn === b) fecharMenu(); else abrirMenuDia(b); break;
      case 'dia-estado': {
        const p = pessoa(menuCtx.pid), k = menuCtx.k, e2 = b.dataset.e;
        if (!e2 || e2 === menuCtx.pad) delete p.excecoes[k]; else p.excecoes[k] = e2;
        salvar(); fecharMenu(); render(); atualizarModalPessoa(); break;
      }
      case 'ver-nota': abrirNota(); break;
      case 'ir-semana': fecharModal(); S.filtro = b.dataset.id; salvar(); location.hash = '#semana'; render(); break;
      case 'dia': { if (+b.dataset.delta === 0) diaVer = null; else { const { y, m, d } = ES.deIso(diaVer || hojeIso()); const n = new Date(y, m, d + +b.dataset.delta); diaVer = ES.iso(n.getFullYear(), n.getMonth(), n.getDate()); if (diaVer === hojeIso()) diaVer = null; } render(); break; }
      case 'folga': {
        const p = pessoa(b.dataset.p), d = +b.dataset.d; if (!p) break;
        const i = p.folgas.indexOf(d); if (i >= 0) p.folgas.splice(i, 1); else p.folgas.push(d);
        salvar(); render();
        const nb = $(`.cel[data-p="${CSS.escape(p.id)}"][data-d="${d}"]`); if (nb) { nb.classList.add('pulse'); nb.focus({ preventScroll: true }); }
        if (p.folgas.includes(d) && diaSemFolga(p.unidadeId, d)) toast(`${ES.DIAS_LONGOS[d]} está como sem folga nesta unidade`);
        else if (p.folgas.length !== 2) toast(`${primeiro(p.nome)} está com ${p.folgas.length} folga${p.folgas.length === 1 ? '' : 's'} (o 5x2 tem 2)`);
        break;
      }
      case 'mov': { const u = unidade(b.dataset.u); cicloMov(u, +b.dataset.d); salvar(); render(); const nb = $(`.mov[data-u="${CSS.escape(u.id)}"][data-d="${b.dataset.d}"]`); if (nb) nb.focus({ preventScroll: true }); break; }
      case 'distribuir': abrirDistribuir(b.dataset.u); break;
      case 'aplicar-dist': {
        const uid = b.dataset.u, r = calcularDist(uid), antes = foto();
        let n = 0; equipeDe(uid).forEach(p => { if (r[p.id] && r[p.id].join() !== [...p.folgas].sort((x, y) => x - y).join()) { p.folgas = r[p.id]; n++; } });
        salvar(); fecharModal(); render(); toast(n ? `Folgas de ${n} pessoa${n > 1 ? 's' : ''} distribuídas` : 'Nada mudou', n ? antes : null); break;
      }
      case 'editar-unidade': abrirUnidade(b.dataset.id); break;
      case 'nova-unidade': abrirUnidade(null); break;
      case 'u-dia': cicloMov(rascU, +b.dataset.d); desenharDiasUnidade(); $(`[data-acao="u-dia"][data-d="${b.dataset.d}"]`).focus(); break;
      case 'excluir-unidade': {
        const u = unidade(rascU.id); const n = equipeDe(u.id).length;
        if (n && !confirm(`Excluir ${u.nome} e as ${n} pessoas dela?`)) break;
        const antes = foto(); S.unidades = S.unidades.filter(x => x.id !== u.id); S.pessoas = S.pessoas.filter(p => p.unidadeId !== u.id);
        salvar(); fecharModal(); render(); toast(`${u.nome} excluída`, antes); break;
      }
      case 'varias': abrirVarias(); break;
      case 'mes': { const dt = new Date(S.ano, S.mes + +b.dataset.delta, 1); S.ano = dt.getFullYear(); S.mes = dt.getMonth(); salvar(); render(); break; }
      case 'imprimir-fichas': { const g = pessoasVisiveis(); imprimir(g.map((p, i) => fichaHtml(p, S.ano, S.mes, i + 1, g.length)).join('')); break; }
      case 'imprimir-quadro': imprimir(unidadesVisiveis().filter(u => equipeDe(u.id).length).map(u => quadroHtml(u, S.ano, S.mes)).join('')); break;
      case 'backup': baixar(`escala-5x2-${hojeIso()}.json`, JSON.stringify({ app: 'Escala 5x2 · Gestão A&B', ...S }, null, 1), 'application/json'); toast('Cópia baixada'); break;
      case 'apagar-tudo': {
        if (!confirm('Apagar todas as unidades e pessoas deste aparelho?')) break;
        const antes = foto(); S.unidades = []; S.pessoas = []; salvar(); render(); toast('Tudo apagado', antes); break;
      }
      case 'desfazer': { const t = $('#toast'); if (t._desfazer) { if (modalCtx && modalCtx.tipo === 'unidade' && !modalCtx.id) fecharModal(); voltarFoto(t._desfazer); t.hidden = true; t._desfazer = null; } break; }
    }
  });
  function atualizarModalPessoaNovo() { $('#modal-corpo').innerHTML = corpoPessoa(modalCtx); ligarFormPessoa(); $('#f-nome').focus(); }

  document.addEventListener('input', e => {
    if (e.target.id === 'busca') { busca = e.target.value; $('#lista-equipe').innerHTML = listaEquipe(); }
    if (e.target.id === 'cfg-empresa') { S.empresa = texto(e.target.value, 80); salvar(); }
    if (e.target.id === 'cfg-resp') { S.responsavel = texto(e.target.value, 80); salvar(); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'imp-arquivo' && e.target.files[0]) { importarArquivo(e.target.files[0]); e.target.value = ''; }
    if (e.target.id === 'restaurar' && e.target.files[0]) {
      const f = e.target.files[0]; e.target.value = '';
      f.text().then(t => {
        const x = JSON.parse(t); if (!x || x.v !== 1) throw new Error();
        const antes = foto(); S = higienizar(x); salvar(); render(); toast(`Cópia restaurada: ${S.pessoas.length} pessoas`, antes);
      }).catch(() => toast('Esse arquivo não é uma cópia do Escala 5x2.'));
    }
  });
  document.addEventListener('keydown', e => {
    if (tour && teclaTour(e)) return;
    if (e.key === 'Escape') { if (!$('#menu-dia').hidden) fecharMenu(); else if (!$('#modal').hidden) fecharModal(); }
  });
  window.addEventListener('scroll', () => { if (!$('#menu-dia').hidden) fecharMenu(); }, { passive: true });
  $('#modal').addEventListener('scroll', () => { if (!$('#menu-dia').hidden) fecharMenu(); }, true);
  window.addEventListener('hashchange', () => {
    fecharModal(); render(); $('#tela').focus({ preventScroll: true }); window.scrollTo(0, 0);
    if (depoisDeIr) { const f = depoisDeIr; depoisDeIr = null; f(); }
  });
  window.addEventListener('storage', e => { if (e.key === CHAVE) { S = carregar(); render(); } });


  /* ---------- exemplo e tour guiado ---------- */
  const CHAVE_ANTES = 'escala5x2:antesExemplo', CHAVE_TOUR = 'escala5x2:tourVisto';
  const lerLS = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const gravarLS = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* sem espaço */ } };
  const exemploAtivo = () => S.unidades.some(u => u.id.startsWith('ex-'));
  const temEscalaGuardada = () => { try { const x = JSON.parse(lerLS(CHAVE_ANTES)); return !!(x && x.pessoas && x.pessoas.length); } catch (e) { return false; } };
  /** Troca a equipe pelo exemplo. Se havia uma escala de verdade, ela fica guardada para voltar depois. */
  function carregarExemplo() {
    if (!exemploAtivo()) gravarLS(CHAVE_ANTES, S.pessoas.length ? foto() : null);
    const ex = ES.exemplo(); S.unidades = ex.unidades; S.pessoas = ex.pessoas; S.filtro = 'todas'; salvar();
  }
  /** Tira o exemplo (unidades e pessoas "ex-") e devolve a escala guardada, se houver. Dá para desfazer. */
  function apagarExemplo() {
    const antes = foto();
    let salvo = null; try { salvo = JSON.parse(lerLS(CHAVE_ANTES)); } catch (e) { salvo = null; }
    let us = S.unidades.filter(u => !u.id.startsWith('ex-')), ps = S.pessoas.filter(p => !p.id.startsWith('ex-'));
    if (salvo && Array.isArray(salvo.unidades) && Array.isArray(salvo.pessoas)) {
      us = us.concat(salvo.unidades.filter(u => u && !us.some(x => x.id === u.id)));
      ps = ps.concat(salvo.pessoas.filter(p => p && !ps.some(x => x.id === p.id)));
    }
    S.unidades = us; S.pessoas = ps; S.filtro = 'todas'; S = higienizar(S); salvar();
    if (S.pessoas.length) irPara('hoje', () => toast('Exemplo apagado. Esta é a sua escala', antes));
    else irPara('equipe', () => { if (!S.unidades.length) abrirUnidade(null); toast('Exemplo apagado', antes); });
  }
  const faixaExemplo = () => exemploAtivo() && !tour ? `<div class="faixa-exemplo"><span class="faixa-txt">${icone('info')}<span><b><span class="so-largo">Restaurante de exemplo</span><span class="so-curto">Exemplo</span></b><span class="so-largo">, com nomes inventados</span></span></span>
    <span class="acoes"><button class="btn btn-peq" data-acao="tour">Ver o tour</button><button class="btn btn-peq btn-pri" data-acao="apagar-exemplo">Apagar exemplo<span class="so-largo"> e ${temEscalaGuardada() ? 'voltar para a minha escala' : 'começar do zero'}</span></button></span></div>` : '';

  const PASSOS = [
    { aba: 'hoje', alvo: '.kpis', titulo: 'O dia num olhar', texto: 'Quantas pessoas estão na casa, quantas estão de folga e quantas horas a equipe trabalha no dia. As setas ‹ › lá em cima mostram outros dias.' },
    { aba: 'hoje', alvo: '.kpi-nota', titulo: 'Nota da escala', texto: 'Começa em 100 e perde pontos quando falta folga, o intervalo é curto, alguém passa do limite da lei (44h por semana; a escala padrão do app tem 42h, 8h24 × 5 dias) ou um dia fica sem ninguém. Toque nela para ver o que ajustar.' },
    { aba: 'hoje', alvo: '.linha-tempo', card: true, titulo: 'Linha do tempo', texto: 'Cada barra é o turno de uma pessoa, separado por função. A linha vermelha marca a hora de agora. Tocando numa barra você abre a ficha da pessoa.' },
    { aba: 'semana', alvo: '.grade-semana thead', titulo: 'O movimento de cada dia', texto: 'Toque no dia para mudar: normal, forte, sem folga (ninguém folga), calmo ou fechado. As folgas automáticas seguem isso.' },
    { aba: 'semana', alvo: '.grade-semana tbody tr:not(.grupo-cab)', titulo: 'Dar ou tirar folga', texto: 'Cada quadradinho é um dia. Toque para trocar entre T (trabalho) e FOLGA. Na 5x2 cada pessoa tem 2 folgas por semana.' },
    { aba: 'semana', alvo: '[data-acao="distribuir"]', titulo: 'Distribuir folgas', texto: 'Quer ir mais rápido? O app monta as folgas da equipe toda sozinho, deixando mais gente nos dias fortes. Antes de aplicar ele mostra o que muda, e dá para desfazer.' },
    { aba: 'semana', alvo: '.grade-semana tfoot', titulo: 'Quanta gente fica', texto: 'Aqui embaixo aparece quantas pessoas trabalham em cada dia, no total e por função. Vermelho é dia aberto sem ninguém.' },
    { aba: 'mes', alvo: '.grade-mes', titulo: 'O mês inteiro', texto: 'Toque no dia de alguém para marcar férias, atestado ou trocar a folga só naquela data. Os feriados nacionais aparecem com ★.' },
    { aba: 'mes', alvo: '[data-acao="imprimir-fichas"]', titulo: 'Fichas para assinar', texto: 'Imprima a ficha do mês de cada pessoa, pronta para assinar, ou o quadro do mês para pendurar na cozinha.' },
    { aba: 'geral', alvo: '.geral-unidades', titulo: 'Tudo de uma vez', texto: 'Cada unidade numa linha: quem trabalha, quem folga e as horas do mês. Embaixo, quantas pessoas de cada função trabalham em cada dia.' },
    { aba: 'equipe', alvo: '#tela .cab .acoes', titulo: 'Cadastre a sua equipe', texto: 'Uma pessoa por vez ou várias de uma vez, colando uma lista. Você põe a hora de entrada e o app calcula a saída (8h24 de trabalho + 1h de intervalo).' },
    { aba: 'mais', alvo: '#imp-arquivo', card: true, titulo: 'Já tem planilha?', texto: 'Importe a escala da sua planilha (.xlsx ou .csv). Tudo fica só neste aparelho, sem login. De vez em quando, baixe uma cópia de segurança.' }
  ];
  let tour = null, alvoTour = null, depoisDeIr = null, rafTour = 0;
  function irPara(aba, depois) {
    if (abaAtual() === aba && location.hash) { render(); window.scrollTo(0, 0); if (depois) depois(); }
    else { depoisDeIr = depois || null; location.hash = '#' + aba; }
  }
  function tourIr(i) {
    const n = PASSOS.length;
    tour = { i: Math.max(-1, Math.min(n, i)) };
    fecharModal();
    $('#tour').hidden = false; document.body.classList.add('em-tour');
    if (tour.i < 0 || tour.i >= n) { alvoTour = null; desenharBalao(); return; }
    irPara(PASSOS[tour.i].aba, desenharBalao);
  }
  function fecharTour() {
    tour = null; alvoTour = null;
    $('#tour').hidden = true; document.body.classList.remove('em-tour');
    render();
  }
  function acharAlvo(p) {
    let el = $(p.alvo);
    if (el && p.card) el = el.closest('.card') || el;
    return el && el.getClientRects().length ? el : null;
  }
  function desenharBalao() {
    if (!tour) return;
    const i = tour.i, n = PASSOS.length, bal = $('#tour .tour-balao');
    if (i < 0) {
      const propria = S.pessoas.length && !exemploAtivo();
      bal.innerHTML = `<h2 id="tour-titulo">${propria ? 'Tour guiado' : 'Primeira vez aqui?'}</h2>
        <p>Em 1 minuto eu mostro como montar a escala 5x2 usando um restaurante de exemplo, com nomes inventados.${propria ? ' A sua escala fica guardada e volta no final.' : ' No final você apaga o exemplo e começa a sua.'}</p>
        <div class="tour-botoes"><button class="btn" data-tour="fechar">Agora não</button><button class="btn btn-pri" data-tour="comecar">Começar o tour</button></div>`;
    } else if (i >= n) {
      const volta = temEscalaGuardada();
      bal.innerHTML = `<h2 id="tour-titulo">Pronto, agora é com você</h2>
        <p>${volta ? 'Apague o exemplo para voltar para a sua escala.' : 'Apague o exemplo e comece a sua escala do zero: primeiro o nome do restaurante, depois a equipe.'}</p>
        <div class="tour-botoes coluna"><button class="btn btn-pri" data-tour="apagar">Apagar o exemplo e ${volta ? 'voltar para a minha escala' : 'começar do zero'}</button><button class="btn" data-tour="continuar">Continuar vendo o exemplo</button></div>
        <p class="pequeno muted" style="margin-top:12px">O tour fica em Mais, se quiser ver de novo.</p>`;
    } else {
      const p = PASSOS[i];
      bal.innerHTML = `<div class="tour-topo"><span class="tour-conta">${i + 1} de ${n}</span><button class="tour-x" data-tour="pular">Pular tour</button></div>
        <h2 id="tour-titulo">${p.titulo}</h2><p>${p.texto}</p>
        <div class="tour-progresso" aria-hidden="true"><i style="width:${(i + 1) / n * 100}%"></i></div>
        <div class="tour-botoes">${i > 0 ? '<button class="btn" data-tour="voltar">Voltar</button>' : ''}<button class="btn btn-pri" data-tour="proximo">${i === n - 1 ? 'Terminar' : 'Próximo'}</button></div>`;
    }
    alvoTour = i >= 0 && i < n ? acharAlvo(PASSOS[i]) : null;
    bal.classList.remove('entra'); void bal.offsetWidth; bal.classList.add('entra');
    if (alvoTour) rolarAte(alvoTour);
    posicionarTour();
    const foco = bal.querySelector('.btn-verm, .btn-pri'); if (foco) foco.focus({ preventScroll: true });
  }
  function rolarAte(el) {
    const topo = $('.topo').offsetHeight, r = el.getBoundingClientRect();
    const mob = innerWidth <= 760, livre = innerHeight - topo;
    const dy = mob || r.height > livre - 60 ? r.top - topo - 14 : r.top + r.height / 2 - (topo + livre / 2);
    window.scrollBy({ top: dy, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const t = el.closest('.tabela-rolagem'); if (t) t.scrollLeft = 0;
  }
  function posicionarTour() {
    if (!tour) return;
    const luz = $('#tour .tour-luz'), bal = $('#tour .tour-balao');
    const el = alvoTour && document.contains(alvoTour) ? alvoTour : null;
    $('#tour').classList.toggle('sem-alvo', !el);
    bal.classList.toggle('centro', !el);
    if (!el) { bal.style.top = bal.style.left = ''; return; }
    const r = el.getBoundingClientRect(), f = 6;
    const top = Math.max(4, r.top - f), left = Math.max(4, r.left - f);
    const bottom = Math.min(innerHeight - 4, r.bottom + f), right = Math.min(innerWidth - 4, r.right + f);
    Object.assign(luz.style, { top: top + 'px', left: left + 'px', width: Math.max(0, right - left) + 'px', height: Math.max(0, bottom - top) + 'px' });
    if (innerWidth <= 760) { bal.style.top = bal.style.left = ''; bal.classList.toggle('em-cima', (top + bottom) / 2 > innerHeight * 0.58); return; }
    const w = bal.offsetWidth, h = bal.offsetHeight;
    let y = bottom + 14;
    if (y + h > innerHeight - 12) y = top - 14 - h;
    if (y < 12) y = innerHeight - h - 16;
    bal.style.top = y + 'px';
    bal.style.left = Math.max(12, Math.min(left, innerWidth - w - 12)) + 'px';
  }
  const reposicionarTour = () => { if (tour && !rafTour) rafTour = requestAnimationFrame(() => { rafTour = 0; posicionarTour(); }); };
  window.addEventListener('scroll', reposicionarTour, { passive: true });
  window.addEventListener('resize', reposicionarTour);
  $('#tour').addEventListener('click', e => {
    const b = e.target.closest('[data-tour]'); if (!b || !tour) return;
    switch (b.dataset.tour) {
      case 'comecar': gravarLS(CHAVE_TOUR, '1'); carregarExemplo(); tourIr(0); break;
      case 'fechar': gravarLS(CHAVE_TOUR, '1'); fecharTour(); break;
      case 'proximo': tourIr(tour.i + 1); break;
      case 'voltar': tourIr(tour.i - 1); break;
      case 'pular': tourIr(PASSOS.length); break;
      case 'apagar': fecharTour(); apagarExemplo(); break;
      case 'continuar': fecharTour(); break;
    }
  });
  function teclaTour(e) {
    const n = PASSOS.length, i = tour.i;
    if (e.key === 'Escape') { e.preventDefault(); if (i < 0) { gravarLS(CHAVE_TOUR, '1'); fecharTour(); } else if (i >= n) fecharTour(); else tourIr(n); return true; }
    if (e.key === 'ArrowRight' && i >= 0 && i < n) { tourIr(i + 1); return true; }
    if (e.key === 'ArrowLeft' && i > 0 && i < n) { tourIr(i - 1); return true; }
    if (e.key === 'Tab') { // o foco fica dentro do balão
      const bs = $$('#tour .tour-balao button'); if (!bs.length) return true;
      const a = bs.indexOf(document.activeElement);
      const prox = e.shiftKey ? (a <= 0 ? bs.length - 1 : a - 1) : (a < 0 || a === bs.length - 1 ? 0 : a + 1);
      e.preventDefault(); bs[prox].focus(); return true;
    }
    return false;
  }

  render();
  if (!lerLS(CHAVE_TOUR) && !S.pessoas.length) tourIr(-1);
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
