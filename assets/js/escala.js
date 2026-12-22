/* Escala 5x2 · Regras e cálculos (sem tela). Tudo em minutos; dias da semana com Seg = 0 ... Dom = 6. */
(function () {
  const ES = window.ES = window.ES || {};

  const SEM_FOLGA = 3; // movimento do dia em que ninguém pode folgar
  const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const DIAS_LONGOS = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'];
  const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const ESTADOS = {
    T: { curto: 'T', nome: 'Trabalho' },
    F: { curto: 'F', nome: 'Folga' },
    FE: { curto: 'FÉR', nome: 'Férias' },
    AT: { curto: 'AT', nome: 'Atestado / falta' }
  };
  const JORNADAS = [
    { min: 480, nome: '8h00 por dia · 40h na semana' },
    { min: 504, nome: '8h24 por dia · 42h na semana' },
    { min: 528, nome: '8h48 por dia · 44h na semana' }
  ];

  /* Funções agrupadas em categorias (para cor, emoji e cobertura). A ordem importa: "Aux. Sushiman" cai em Sushi antes de Cozinha. */
  const CATEGORIAS = [
    { id: 'sushi', nome: 'Sushi', emoji: '🍣', cor: '#D9480F', re: /sushi/ },
    { id: 'pizza', nome: 'Pizzaria', emoji: '🍕', cor: '#C2410C', re: /pizza/ },
    { id: 'bar', nome: 'Bar', emoji: '🍸', cor: '#7C3AED', re: /barm|bartend|barist|drink/ },
    { id: 'caixa', nome: 'Caixa', emoji: '💳', cor: '#0E7490', re: /caixa|recep/ },
    { id: 'salao', nome: 'Salão', emoji: '🍽️', cor: '#1D4ED8', re: /garc|atend|cumim|commis|hostess|maitre|salao/ },
    { id: 'limpeza', nome: 'Limpeza', emoji: '🧽', cor: '#0F766E', re: /faxin|limpe|copeir|lava|steward|servicos gerais/ },
    { id: 'entrega', nome: 'Entrega', emoji: '🛵', cor: '#B45309', re: /moto|entreg|delivery/ },
    { id: 'gerencia', nome: 'Gerência', emoji: '⭐', cor: '#A16207', re: /gerent|supervis|encarreg|lider|coorden/ },
    { id: 'adm', nome: 'Administrativo', emoji: '💼', cor: '#475569', re: /admin|rh\b|financ|escrit|compras|estoqu/, semCobertura: true },
    { id: 'eventos', nome: 'Eventos', emoji: '🎉', cor: '#BE185D', re: /evento/, semCobertura: true },
    { id: 'cozinha', nome: 'Cozinha', emoji: '👨‍🍳', cor: '#C8161D', re: /cozin|chef|chapeir|produc|saladeir|confeit|padeir|churrasq|grelh/ },
    { id: 'outros', nome: 'Outras funções', emoji: '👤', cor: '#64748B', re: /.*/ }
  ];

  const pad = n => String(n).padStart(2, '0');
  const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const categoria = funcao => { const f = norm(funcao); return CATEGORIAS.find(c => c.re.test(f)); };

  /* ---------- horas ---------- */
  function hm(s) {
    const m = /^(\d{1,2})[:h](\d{2})$/.exec(String(s == null ? '' : s).trim());
    if (!m) return null;
    const h = +m[1], mi = +m[2];
    return h > 23 || mi > 59 ? null : h * 60 + mi;
  }
  const relogio = min => { const x = ((Math.round(min) % 1440) + 1440) % 1440; return pad(Math.floor(x / 60)) + ':' + pad(x % 60); };
  const duracao = min => { const x = Math.round(min); return pad(Math.floor(x / 60)) + 'h' + pad(x % 60); };
  const duracaoCurta = min => { const x = Math.round(min), h = Math.floor(x / 60), m = x % 60; return m ? `${h}h${pad(m)}` : `${h}h`; };
  const intervaloTxt = min => min >= 60 ? (min % 60 ? `${Math.floor(min / 60)}h${pad(min % 60)}` : `${min / 60} hora${min > 60 ? 's' : ''}`) : `${min} min`;

  /** Turno de uma pessoa em minutos desde 00:00 do dia em que entra (fim pode passar de 1440 = vira a noite). */
  function turno(p) {
    const ini = hm(p.entrada);
    if (ini == null) return null;
    return { ini, fim: ini + p.jornadaMin + p.intervaloMin };
  }
  const saida = p => { const t = turno(p); return t ? relogio(t.fim) : '--:--'; };
  const horarioTxt = p => `${p.entrada || '--:--'} às ${saida(p)}`;

  /* ---------- datas ---------- */
  const diaSemana = (y, m, d) => (new Date(y, m, d).getDay() + 6) % 7;
  const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const diasNoMes = (y, m) => new Date(y, m + 1, 0).getDate();
  const deIso = s => { const [y, m, d] = s.split('-').map(Number); return { y, m: m - 1, d }; };

  function pascoa(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mes - 1, dia);
  }
  const cacheFeriados = {};
  /** Feriados nacionais (e pontos facultativos mais comuns). Feriados estaduais e municipais não entram. */
  function feriados(y) {
    if (cacheFeriados[y]) return cacheFeriados[y];
    const f = {};
    const fixo = (m, d, nome) => { f[iso(y, m - 1, d)] = { nome, tipo: 'feriado' }; };
    fixo(1, 1, 'Confraternização Universal'); fixo(4, 21, 'Tiradentes'); fixo(5, 1, 'Dia do Trabalho');
    fixo(9, 7, 'Independência'); fixo(10, 12, 'Nossa Senhora Aparecida'); fixo(11, 2, 'Finados');
    fixo(11, 15, 'Proclamação da República'); if (y >= 2024) fixo(11, 20, 'Consciência Negra'); fixo(12, 25, 'Natal');
    const p = pascoa(y);
    const rel = (dias, nome, tipo) => { const d = new Date(p); d.setDate(d.getDate() + dias); f[iso(d.getFullYear(), d.getMonth(), d.getDate())] = { nome, tipo }; };
    rel(-48, 'Carnaval (segunda)', 'facultativo'); rel(-47, 'Carnaval (terça)', 'facultativo');
    rel(-2, 'Sexta-feira Santa', 'feriado'); rel(60, 'Corpus Christi', 'facultativo');
    return (cacheFeriados[y] = f);
  }

  /* ---------- escala ---------- */
  function estadoDia(p, y, m, d) {
    const ex = p.excecoes && p.excecoes[iso(y, m, d)];
    if (ex && ESTADOS[ex]) return ex;
    return (p.folgas || []).includes(diaSemana(y, m, d)) ? 'F' : 'T';
  }

  function resumoMes(p, y, m) {
    const n = diasNoMes(y, m), dias = [], conta = { T: 0, F: 0, FE: 0, AT: 0 }, datasFolga = [];
    for (let d = 1; d <= n; d++) {
      const e = estadoDia(p, y, m, d);
      conta[e]++; dias.push(e);
      if (e === 'F') datasFolga.push(pad(d));
    }
    const domingosFolga = dias.filter((e, i) => e === 'F' && diaSemana(y, m, i + 1) === 6).length;
    return { n, dias, conta, datasFolga, domingosFolga, horas: conta.T * p.jornadaMin };
  }

  const listaDatas = (datas, m) => !datas.length ? '—' : (datas.length === 1 ? datas[0] : datas.slice(0, -1).join(', ') + ' e ' + datas[datas.length - 1]) + '/' + pad(m + 1);
  const listaDias = idx => { const n = [...idx].sort((a, b) => a - b).map(i => DIAS_LONGOS[i]); return n.length <= 1 ? (n[0] || '—') : n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1]; };

  /** Quantas pessoas trabalham em cada dia da semana (padrão fixo, sem exceções). */
  function coberturaSemana(pessoas) {
    const c = [0, 0, 0, 0, 0, 0, 0];
    pessoas.forEach(p => { for (let d = 0; d < 7; d++) if (!(p.folgas || []).includes(d)) c[d]++; });
    return c;
  }

  /* ---------- nota da escala ---------- */
  /** Confere a escala e devolve nota (0 a 100) e a lista do que ajustar. */
  function saude(unidades, pessoas, y, m) {
    const itens = [];
    const add = (nivel, peso, texto, extra = {}) => itens.push({ nivel, peso, texto, ...extra });
    pessoas.forEach(p => {
      const nome = p.nome.split(' ')[0];
      const nf = (p.folgas || []).length;
      if (nf !== 2) add('erro', 8, `${nome} está com ${nf} folga${nf === 1 ? '' : 's'} na semana. O 5x2 pede 2.`, { pessoaId: p.id });
      if (p.jornadaMin * 5 > 44 * 60) add('erro', 10, `${nome} passa de 44h por semana (${duracaoCurta(p.jornadaMin * 5)}).`, { pessoaId: p.id });
      if (p.jornadaMin > 360 && p.intervaloMin < 60) add('erro', 8, `${nome} trabalha mais de 6h com intervalo menor que 1 hora.`, { pessoaId: p.id });
      if (p.intervaloMin > 120) add('aviso', 3, `${nome} tem intervalo acima de 2 horas (pede acordo escrito).`, { pessoaId: p.id });
      if (1440 - p.jornadaMin - p.intervaloMin < 660) add('erro', 8, `${nome} descansa menos de 11h entre um turno e outro.`, { pessoaId: p.id });
      if (hm(p.entrada) == null) add('erro', 5, `${nome} está sem horário de entrada.`, { pessoaId: p.id });
    });
    unidades.forEach(u => {
      const equipe = pessoas.filter(p => p.unidadeId === u.id);
      if (!equipe.length) return;
      const aberto = u.aberto || [1, 1, 1, 1, 1, 1, 1];
      equipe.forEach(p => {
        if (categoria(p.funcao).semCobertura) return; // escritório pode trabalhar com o salão fechado
        const ruins = [0, 1, 2, 3, 4, 5, 6].filter(d => !aberto[d] && !(p.folgas || []).includes(d));
        if (ruins.length) add('aviso', 3, `${p.nome.split(' ')[0]} está na escala de ${ruins.map(d => DIAS[d]).join(' e ')}, mas ${u.nome} fecha nesse dia.`, { pessoaId: p.id });
      });
      const mov = u.movimento || [];
      const travados = [0, 1, 2, 3, 4, 5, 6].filter(d => aberto[d] && mov[d] === SEM_FOLGA);
      equipe.forEach(p => {
        const ruins = (p.folgas || []).filter(d => travados.includes(d));
        if (ruins.length) add('erro', 6, `${p.nome.split(' ')[0]} folga ${ruins.map(d => DIAS_LONGOS[d].toLowerCase()).join(' e ')}, mas em ${u.nome} ninguém folga nesse dia.`, { pessoaId: p.id });
      });
      if (travados.length && 7 - travados.length < 2) add('erro', 5, `${u.nome}: com ${travados.length} dias sem folga não sobram 2 dias para as folgas da semana.`, { unidadeId: u.id });
      const grupos = {};
      equipe.forEach(p => { const c = categoria(p.funcao); if (!c.semCobertura) (grupos[c.id] = grupos[c.id] || { c, gente: [] }).gente.push(p); });
      const sozinhos = [];
      Object.values(grupos).forEach(({ c, gente }) => {
        const cob = coberturaSemana(gente);
        const vazios = [0, 1, 2, 3, 4, 5, 6].filter(d => aberto[d] && cob[d] === 0);
        if (!vazios.length) return;
        if (gente.length === 1) sozinhos.push(`${c.nome} ${c.emoji} (${vazios.map(d => DIAS[d]).join(', ')})`);
        else add('aviso', 5, `${u.nome}: ${vazios.map(d => DIAS[d]).join(', ')} fica sem ninguém de ${c.nome} ${c.emoji}.`, { unidadeId: u.id });
      });
      if (sozinhos.length) add('dica', 1, `${u.nome}: só 1 pessoa em ${sozinhos.join(', ')}. Na folga dela ninguém cobre: combine quem assume.`, { unidadeId: u.id });
      const cob = coberturaSemana(equipe);
      const abertos = [0, 1, 2, 3, 4, 5, 6].filter(d => aberto[d]);
      const media = abertos.reduce((s, d) => s + cob[d], 0) / (abertos.length || 1);
      abertos.filter(d => mov[d] === 2 && cob[d] < media - 0.01).forEach(d =>
        add('dica', 2, `${u.nome}: ${DIAS_LONGOS[d]} é dia forte, mas tem menos gente (${cob[d]}) que a média da semana (${media.toFixed(1).replace('.', ',')}).`, { unidadeId: u.id }));
      if (aberto[6] && y != null) {
        const semDomingo = equipe.filter(p => resumoMes(p, y, m).domingosFolga === 0);
        if (semDomingo.length) add('dica', 2, mov[6] === SEM_FOLGA
          ? `${u.nome}: domingo está como "sem folga", então ninguém folga domingo em ${MESES[m]}. A lei pede que a folga caia num domingo de tempos em tempos (o prazo depende da atividade e da convenção coletiva). Dá para dar um domingo de folga a cada pessoa na aba Mês.`
          : `${u.nome}: ${semDomingo.length} pessoa${semDomingo.length > 1 ? 's' : ''} sem nenhum domingo de folga em ${MESES[m]}. Confira a regra de domingos da convenção coletiva.`, { unidadeId: u.id, lista: semDomingo.map(p => p.id) });
      }
    });
    const ordem = { erro: 0, aviso: 1, dica: 2 };
    itens.sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
    const nota = Math.max(0, Math.min(100, 100 - itens.reduce((s, i) => s + i.peso, 0)));
    return { nota, itens };
  }

  /* ---------- distribuir folgas ---------- */
  /** Sugere 2 folgas por pessoa. Usa primeiro os dias em que a casa fecha; depois tira gente de onde sobra mais
   *  em relação ao movimento do dia (calmo pede ~80% da equipe de um dia normal, forte ~125%),
   *  espalha as folgas dentro de cada função e nunca deixa uma função de 2+ pessoas sem ninguém num dia aberto.
   *  Dia marcado como "sem folga" nunca recebe folga (a não ser que a semana não tenha outros 2 dias).
   *  Administrativo e eventos não entram na conta: se estiverem sem 2 folgas, ficam com sábado e domingo
   *  (ou com os primeiros dias livres, se o fim de semana for "sem folga"). */
  function distribuir(unidade, equipe, opcoes = {}) {
    const aberto = unidade.aberto || [1, 1, 1, 1, 1, 1, 1];
    const mov = unidade.movimento || [1, 1, 1, 1, 1, 1, 1];
    const dem = d => !aberto[d] ? 0 : [0.8, 1, 1.25, 0][mov[d] ?? 1];
    const travado = d => aberto[d] && mov[d] === SEM_FOLGA; // dia em que ninguém pode folgar
    const seguidos = (a, b) => b - a === 1 || (a === 0 && b === 6);
    const muda = p => !opcoes.apenas || opcoes.apenas.has(p.id);
    const resultado = {};
    const casa = equipe.filter(p => !categoria(p.funcao).semCobertura);
    const livres = [5, 6, 0, 1, 2, 3, 4].filter(d => !travado(d));
    equipe.filter(p => categoria(p.funcao).semCobertura && muda(p)).forEach(p => {
      const f = p.folgas || [];
      resultado[p.id] = f.length === 2 && !f.some(travado) ? [...f].sort((a, b) => a - b) : (livres.length >= 2 ? livres.slice(0, 2) : [5, 6]).sort((a, b) => a - b);
    });
    const N = casa.length || 1;
    const trab = [0, 1, 2, 3, 4, 5, 6].map(d => casa.filter(p => !muda(p) ? !(p.folgas || []).includes(d) : true).length);
    const grupos = {};
    casa.forEach(p => { const c = categoria(p.funcao).id; (grupos[c] = grupos[c] || []).push(p); });
    Object.values(grupos).sort((a, b) => b.length - a.length).forEach(gente => {
      const gN = gente.length;
      const trabG = [0, 1, 2, 3, 4, 5, 6].map(d => gente.filter(p => !muda(p) ? !(p.folgas || []).includes(d) : true).length);
      gente.filter(muda).forEach(p => {
        const nota = d => travado(d) ? -1000 : dem(d) === 0 ? 1000 : trab[d] / (N * dem(d)) + 0.6 * (trabG[d] - 1) / gN - (gN >= 2 && trabG[d] <= 1 ? 5 : 0);
        const atual = [...(p.folgas || [])].sort((x, y) => x - y).join(',');
        let melhor = null, maior = -Infinity;
        for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) {
          let n = nota(a) + nota(b);
          if (opcoes.seguidas && !seguidos(a, b)) n -= 1.5;
          if (`${a},${b}` === atual) n += 0.001;
          if (n > maior + 1e-9) { maior = n; melhor = [a, b]; }
        }
        resultado[p.id] = melhor;
        melhor.forEach(d => { trab[d]--; trabG[d]--; });
      });
    });
    return resultado;
  }

  /* ---------- importar a planilha de escala (uma aba por unidade, ou lista simples) ---------- */
  function minutosDe(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number' && isFinite(v)) { const frac = v - Math.floor(v); return Math.round(frac * 1440) % 1440; }
    const s = String(v).trim();
    const m = /^(\d{1,2})[:h](\d{2})/.exec(s);
    return m ? (+m[1] % 24) * 60 + +m[2] : null;
  }
  const diaDeTexto = t => { const n = norm(t).slice(0, 3); return ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'].indexOf(n); };

  function importarPlanilha(abas, nomeArquivo) {
    const unidades = [], pessoas = [], avisos = [];
    let idn = 0; const novoId = pre => pre + Date.now().toString(36) + (idn++).toString(36);
    abas.forEach(aba => {
      const linhas = aba.linhas || [];
      let cab = -1;
      for (let r = 0; r < Math.min(linhas.length, 40); r++) {
        const l = (linhas[r] || []).map(norm);
        if (l.includes('nome') && l.some(x => x.startsWith('funcao') || x === 'cargo')) { cab = r; break; }
      }
      if (cab < 0) return;
      const h = (linhas[cab] || []).map(norm);
      const col = (...testes) => { for (const t of testes) { const i = h.findIndex(x => typeof t === 'string' ? x === t : t.test(x)); if (i >= 0) return i; } return -1; };
      const c = {
        nome: h.indexOf('nome'),
        funcao: col(/^funcao/, 'cargo'),
        entAtual: col(/^entrada atual/), saiAtual: col(/^saida atual/), intAtual: col(/^intervalo atual/),
        ent: col(/^entrada 5x2/, /^entrada$/, /^entrada/), sai: col(/^saida 5x2/, /^saida$/, /^saida/), int: col(/^intervalo 5x2/, /^intervalo$/, /^intervalo/),
        folgas: col(/^folgas?( semanais)?$/)
      };
      if (c.ent === c.entAtual && c.entAtual >= 0 && col(/^entrada 5x2/) < 0) { c.ent = c.entAtual; c.sai = c.saiAtual; c.int = c.intAtual; c.entAtual = c.saiAtual = c.intAtual = -1; }
      const dias = [];
      for (let i = 0; i < h.length; i++) { const d = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'].indexOf(h[i]); if (d >= 0 && dias[d] == null) dias[d] = i; }
      const temDias = dias.filter(x => x != null).length === 7;
      const u = { id: novoId('u'), nome: String(aba.nome || 'Unidade').trim().slice(0, 60) || 'Unidade', aberto: [0, 0, 0, 0, 0, 0, 0], movimento: [1, 1, 1, 1, 2, 2, 1] };
      const daUnidade = [];
      for (let r = cab + 1; r < linhas.length; r++) {
        const l = linhas[r] || [];
        const nome = String(l[c.nome] == null ? '' : l[c.nome]).trim();
        const n = norm(nome);
        if (!nome || /^(categoria|subtotal|total|\*|obs|nota)/.test(n) || typeof l[c.nome] === 'number') continue;
        const ent = minutosDe(l[c.ent]), sai = minutosDe(l[c.sai]);
        let int = minutosDe(l[c.int]);
        if (int == null) int = 60;
        if (ent == null || sai == null) { avisos.push(`${aba.nome}: "${nome}" ficou sem horário (confira depois).`); }
        let folgas = [];
        if (temDias) folgas = dias.map((ci, d) => (norm(l[ci]).startsWith('f') ? d : -1)).filter(d => d >= 0);
        else if (c.folgas >= 0) folgas = String(l[c.folgas] || '').split(/\s+e\s+|[,;/]+/).map(diaDeTexto).filter(d => d >= 0);
        folgas = [...new Set(folgas)].slice(0, 7);
        let jornada = ent != null && sai != null ? ((sai - ent - int) % 1440 + 1440) % 1440 : 504;
        if (jornada <= 0) jornada = 504;
        const p = {
          id: novoId('p'), unidadeId: u.id, nome: nome.replace(/\s+/g, ' ').slice(0, 80),
          funcao: String(l[c.funcao] || '').trim().slice(0, 40) || 'Colaborador',
          entrada: ent != null ? relogio(ent) : '', jornadaMin: jornada, intervaloMin: int, folgas, excecoes: {}
        };
        const ea = minutosDe(l[c.entAtual]), sa = minutosDe(l[c.saiAtual]);
        if (ea != null && sa != null) p.antes = { entrada: relogio(ea), saida: relogio(sa), intervaloMin: minutosDe(l[c.intAtual]) ?? 60 };
        daUnidade.push(p);
      }
      if (!daUnidade.length) return;
      for (let d = 0; d < 7; d++) u.aberto[d] = daUnidade.some(p => !p.folgas.includes(d)) ? 1 : 0;
      unidades.push(u); pessoas.push(...daUnidade);
    });
    if (!pessoas.length) avisos.unshift(`Não achei nenhuma pessoa em "${nomeArquivo || 'planilha'}". A planilha precisa de uma linha de títulos com "Nome" e "Função".`);
    return { unidades, pessoas, avisos };
  }

  Object.assign(ES, {
    DIAS, DIAS_LONGOS, MESES, ESTADOS, JORNADAS, CATEGORIAS, pad, norm, categoria,
    hm, relogio, duracao, duracaoCurta, intervaloTxt, turno, saida, horarioTxt,
    diaSemana, iso, deIso, diasNoMes, feriados, estadoDia, resumoMes, listaDatas, listaDias,
    coberturaSemana, saude, distribuir, importarPlanilha, SEM_FOLGA
  });
})();
