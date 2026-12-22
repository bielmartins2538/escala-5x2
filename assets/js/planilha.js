/* Escala 5x2 · Lê planilhas (.xlsx e .csv) no próprio navegador, sem biblioteca de fora.
 * (mesmo leitor do Gestão A & B.)
 * .xlsx é um arquivo .zip com XML dentro: o zip é aberto com DecompressionStream e o XML com DOMParser.
 */
(function () {
  window.ES = window.ES || {};
  const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const MAX_LINHAS = 20000;

  /* ---------- .zip / .xlsx ---------- */
  async function inflar(bytes, metodo) {
    if (metodo === 0) return bytes;
    if (metodo !== 8) throw new Error('Planilha com compactação que o app não conhece. Salve de novo como .xlsx.');
    if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador não consegue abrir .xlsx. Atualize o navegador ou salve a planilha como .csv.');
    const ds = new DecompressionStream('deflate-raw');
    const saida = new Blob([bytes]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(saida).arrayBuffer());
  }
  async function abrirZip(buf) {
    const b = new Uint8Array(buf), v = new DataView(buf);
    let fim = -1;
    for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { fim = i; break; }
    if (fim < 0) throw new Error('O arquivo não parece uma planilha .xlsx válida.');
    const total = v.getUint16(fim + 10, true); let p = v.getUint32(fim + 16, true);
    const arquivos = {}; const dec = new TextDecoder();
    for (let n = 0; n < total && p + 46 <= b.length; n++) {
      if (v.getUint32(p, true) !== 0x02014b50) break;
      const metodo = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true);
      const lNome = v.getUint16(p + 28, true), lExtra = v.getUint16(p + 30, true), lCom = v.getUint16(p + 32, true), local = v.getUint32(p + 42, true);
      const nome = dec.decode(b.subarray(p + 46, p + 46 + lNome));
      arquivos[nome.replace(/^\/+/, '')] = { metodo, tam, local };
      p += 46 + lNome + lExtra + lCom;
    }
    return async nome => {
      const a = arquivos[nome]; if (!a) return null;
      const ini = a.local + 30 + v.getUint16(a.local + 26, true) + v.getUint16(a.local + 28, true);
      return dec.decode(await inflar(b.subarray(ini, ini + a.tam), a.metodo));
    };
  }
  const xml = s => new DOMParser().parseFromString(s, 'application/xml');
  const tags = (no, nome) => Array.from(no.getElementsByTagNameNS('*', nome));
  function colunaDe(ref) { let c = 0; for (const ch of String(ref).replace(/\d+/g, '').toUpperCase()) c = c * 26 + ch.charCodeAt(0) - 64; return c - 1; }

  async function lerXlsx(buf) {
    const ler = await abrirZip(buf);
    const wb = await ler('xl/workbook.xml'); if (!wb) throw new Error('O arquivo não parece uma planilha .xlsx válida.');
    const rels = xml((await ler('xl/_rels/workbook.xml.rels')) || '<r/>');
    const alvo = {}; tags(rels, 'Relationship').forEach(r => { alvo[r.getAttribute('Id')] = r.getAttribute('Target'); });
    const textos = []; const ss = await ler('xl/sharedStrings.xml');
    if (ss) tags(xml(ss), 'si').forEach(si => textos.push(tags(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')));
    const abas = [];
    for (const sh of tags(xml(wb), 'sheet')) {
      const rid = sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || sh.getAttribute('r:id');
      let caminho = alvo[rid]; if (!caminho) continue;
      caminho = caminho.startsWith('/') ? caminho.slice(1) : 'xl/' + caminho.replace(/^\.\//, '');
      const conteudo = await ler(caminho); if (!conteudo) continue;
      const linhas = []; let proxLinha = 0;
      for (const row of tags(xml(conteudo), 'row')) {
        const r = row.getAttribute('r') ? Number(row.getAttribute('r')) - 1 : proxLinha; proxLinha = r + 1;
        if (r >= MAX_LINHAS) break;
        const linha = []; let proxCol = 0;
        for (const c of tags(row, 'c')) {
          const col = c.getAttribute('r') ? colunaDe(c.getAttribute('r')) : proxCol; proxCol = col + 1;
          if (col > 60) continue;
          const t = c.getAttribute('t'); const vEl = tags(c, 'v')[0]; const bruto = vEl ? vEl.textContent : '';
          let val;
          if (t === 's') val = textos[Number(bruto)] ?? '';
          else if (t === 'inlineStr') val = tags(c, 't').map(x => x.textContent).join('');
          else if (t === 'str' || t === 'e') val = bruto;
          else if (t === 'b') val = bruto === '1';
          else val = bruto === '' ? '' : Number(bruto);
          linha[col] = val;
        }
        linhas[r] = linha;
      }
      abas.push({ nome: sh.getAttribute('name') || 'Planilha', linhas: Array.from(linhas, l => l || []) });
    }
    return abas;
  }

  /* ---------- .csv ---------- */
  function decodificar(buf) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^\uFEFF/, ''); }
    catch (e) { return new TextDecoder('windows-1252').decode(buf); }
  }
  function lerCsv(buf) {
    const txt = decodificar(buf);
    const primeira = txt.split(/\r?\n/).find(l => l.trim()) || '';
    const sep = [';', ',', '\t'].map(s => [s, primeira.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const linhas = []; let linha = [], campo = '', aspas = false;
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      if (aspas) { if (ch === '"') { if (txt[i + 1] === '"') { campo += '"'; i++; } else aspas = false; } else campo += ch; continue; }
      if (ch === '"') aspas = true;
      else if (ch === sep) { linha.push(campo); campo = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; linha.push(campo); linhas.push(linha); linha = []; campo = ''; if (linhas.length >= MAX_LINHAS) break; }
      else campo += ch;
    }
    if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
    return [{ nome: 'CSV', linhas }];
  }

  ES.planilha = {
    lerXlsx, lerCsv,
    async lerArquivo(f) {
      const buf = await f.arrayBuffer();
      if (/\.csv$/i.test(f.name)) return lerCsv(buf);
      if (/\.xls$/i.test(f.name)) throw new Error('Arquivo .xls antigo: abra no Excel e salve como .xlsx.');
      return lerXlsx(buf);
    }
  };
})();
