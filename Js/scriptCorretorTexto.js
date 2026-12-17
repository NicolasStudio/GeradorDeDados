// =========================================================
// Corretor de texto
// - Ortografia/gramática: API pública do LanguageTool
// - Transformações: locais, com suporte correto a acentos e quebras de linha
// =========================================================

const LT_URL = 'https://api.languagetool.org/v2/check';
const LT_MAX_CHARS = 15000; // a API gratuita aceita ~20 KB por requisição

// ---------- Transformações (funções puras) ----------
const LETRA_INICIAL = /(^|[^\p{L}\p{N}'’])(\p{L})/gu;

const TRANSFORMACOES = {
    maiusculas: t => t.toLocaleUpperCase('pt-BR'),
    minusculas: t => t.toLocaleLowerCase('pt-BR'),
    titulo: t => t.toLocaleLowerCase('pt-BR').replace(LETRA_INICIAL, (_, a, l) => a + l.toLocaleUpperCase('pt-BR')),
    frase: t => t.toLocaleLowerCase('pt-BR')
        .replace(/(^\s*|[.!?…]\s+|\n\s*)(\p{L})/gu, (_, a, l) => a + l.toLocaleUpperCase('pt-BR')),
    alternado: t => { let i = 0; return [...t].map(c => /\p{L}/u.test(c) ? (i++ % 2 ? c.toLocaleUpperCase('pt-BR') : c.toLocaleLowerCase('pt-BR')) : c).join(''); },
    inverter: t => [...t].reverse().join(''),
    acentos: t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC'),
    // Só espaços e tabs: preserva quebras de linha (o código antigo juntava tudo numa linha só)
    espacos: t => t.split('\n').map(l => l.replace(/[ \t ]+/g, ' ').trim()).join('\n'),
    linhasVazias: t => t.split(/\r?\n/).filter(l => l.trim() !== '').join('\n'),
    umaLinha: t => t.replace(/\s*\r?\n\s*/g, ' ').trim(),
    ordenar: t => t.split(/\r?\n/).sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })).join('\n'),
    duplicadas: t => [...new Set(t.split(/\r?\n/))].join('\n'),
};

// Divide o texto em blocos que cabem na API, cortando em quebras de linha
function dividirEmBlocos(texto, max = LT_MAX_CHARS) {
    const blocos = [];
    let inicio = 0;
    while (inicio < texto.length) {
        let fim = Math.min(texto.length, inicio + max);
        if (fim < texto.length) {
            const quebra = texto.lastIndexOf('\n', fim);
            const espaco = texto.lastIndexOf(' ', fim);
            if (quebra > inicio + max / 2) fim = quebra + 1;
            else if (espaco > inicio + max / 2) fim = espaco + 1;
        }
        blocos.push({ offset: inicio, texto: texto.slice(inicio, fim) });
        inicio = fim;
    }
    return blocos;
}

function classificar(m) {
    const tipo = m.rule?.issueType || '';
    const cat = m.rule?.category?.id || '';
    if (tipo === 'misspelling' || cat === 'TYPOS') return { id: 'ortografia', nome: 'Ortografia', cls: 'danger' };
    if (tipo === 'typographical' || ['PUNCTUATION', 'TYPOGRAPHY', 'CASING'].includes(cat)) return { id: 'pontuacao', nome: 'Pontuação', cls: '' };
    if (['style', 'locale-violation', 'register'].includes(tipo) || ['STYLE', 'REDUNDANCY', 'REPETITIONS_STYLE'].includes(cat)) return { id: 'estilo', nome: 'Estilo', cls: 'accent' };
    return { id: 'gramatica', nome: 'Gramática', cls: 'warning' };
}

// Aplica substituições do fim para o começo (offsets continuam válidos)
function aplicarSubstituicoes(texto, itens) {
    return [...itens].sort((a, b) => b.offset - a.offset)
        .reduce((t, it) => t.slice(0, it.offset) + it.valor + t.slice(it.offset + it.length), texto);
}

if (typeof module !== 'undefined') module.exports = { TRANSFORMACOES, dividirEmBlocos, aplicarSubstituicoes, classificar };

// =========================================================
// Interface
// =========================================================
if (typeof document !== 'undefined') {
    const $ = id => document.getElementById(id);
    let problemas = [];          // { offset, length, original, mensagem, sugestoes[], tipo }
    let historico = [];          // pilha para desfazer
    let editandoProgramaticamente = false;

    const textarea = () => $('texto');

    function contar() {
        const t = textarea().value;
        $('contChars').textContent = [...t].length.toLocaleString('pt-BR');
        $('contPalavras').textContent = ((t.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) || []).length).toLocaleString('pt-BR');
    }

    function definirTexto(novo) {
        const atual = textarea().value;
        if (novo === atual) return false;
        historico.push(atual);
        if (historico.length > 50) historico.shift();
        $('btnDesfazer').disabled = false;
        editandoProgramaticamente = true;
        textarea().value = novo;
        editandoProgramaticamente = false;
        contar();
        return true;
    }

    function desfazer() {
        if (!historico.length) return;
        editandoProgramaticamente = true;
        textarea().value = historico.pop();
        editandoProgramaticamente = false;
        $('btnDesfazer').disabled = historico.length === 0;
        contar();
        if (problemas.length) $('alertaDesatualizado').classList.remove('hidden');
    }

    // ---------- Verificação ----------
    async function verificar() {
        const texto = textarea().value;
        if (!texto.trim()) { toast('Digite um texto para verificar.', 'warning'); textarea().focus(); return; }

        const btn = $('btnVerificar');
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verificando…';
        $('resumo').textContent = 'Consultando o LanguageTool…';

        try {
            const encontrados = [];
            for (const bloco of dividirEmBlocos(texto)) {
                const corpo = new URLSearchParams({ text: bloco.texto, language: $('idioma').value });
                if ($('optRigoroso').checked) corpo.set('level', 'picky');
                const resp = await fetch(LT_URL, { method: 'POST', body: corpo });
                if (resp.status === 429) throw new Error('Limite de verificações por minuto atingido. Aguarde alguns segundos e tente de novo.');
                if (!resp.ok) throw new Error(`O serviço respondeu com erro ${resp.status}.`);
                const json = await resp.json();
                json.matches.forEach(m => {
                    const offset = bloco.offset + m.offset;
                    encontrados.push({
                        offset,
                        length: m.length,
                        original: texto.slice(offset, offset + m.length),
                        mensagem: m.message,
                        sugestoes: (m.replacements || []).slice(0, 5).map(r => r.value),
                        tipo: classificar(m),
                        contexto: m.context,
                    });
                });
            }
            problemas = encontrados;
            $('alertaDesatualizado').classList.add('hidden');
            renderProblemas();
        } catch (e) {
            const offline = e instanceof TypeError;
            $('resumo').textContent = 'Não foi possível verificar.';
            $('listaProblemas').innerHTML = `<div class="alert danger"><i class="fa-solid fa-circle-xmark"></i><span>${
                offline ? 'Sem conexão com o LanguageTool. Verifique sua internet. As transformações rápidas continuam funcionando offline.' : escaparHtml(e.message)
            }</span></div>`;
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-spell-check"></i> Verificar texto';
        }
    }

    function renderProblemas() {
        const lista = $('listaProblemas');
        $('btnAplicarTodas').classList.toggle('hidden', !problemas.some(p => p.sugestoes.length));

        if (!problemas.length) {
            $('resumo').textContent = 'Nenhum problema encontrado.';
            lista.innerHTML = `<div class="empty ok"><i class="fa-solid fa-circle-check"></i>Tudo certo! Nenhum erro encontrado.</div>`;
            return;
        }

        const porTipo = problemas.reduce((acc, p) => (acc[p.tipo.nome] = (acc[p.tipo.nome] || 0) + 1, acc), {});
        $('resumo').textContent = `${problemas.length} sugest${problemas.length > 1 ? 'ões' : 'ão'} · ` +
            Object.entries(porTipo).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(', ');

        lista.innerHTML = problemas.map((p, i) => {
            const c = p.contexto;
            const ctx = c
                ? escaparHtml(c.text.slice(0, c.offset)) + '<mark>' + escaparHtml(c.text.slice(c.offset, c.offset + c.length)) + '</mark>' + escaparHtml(c.text.slice(c.offset + c.length))
                : `<mark>${escaparHtml(p.original)}</mark>`;
            return `<div class="issue t-${p.tipo.id}" data-i="${i}">
                <div class="issue-top">
                    <span class="badge ${p.tipo.cls}">${p.tipo.nome}</span>
                    <span class="spacer"></span>
                    <button class="icon-btn sm plain" data-ignorar="${i}" title="Ignorar"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="issue-msg">${escaparHtml(p.mensagem)}</div>
                <div class="issue-ctx">${ctx}</div>
                <div class="issue-sugs">${p.sugestoes.length
                    ? p.sugestoes.map((s, j) => `<button class="sug" data-i="${i}" data-j="${j}">${escaparHtml(s) || '<em>(remover)</em>'}</button>`).join('')
                    : '<span class="no-sug">Sem sugestão automática.</span>'}</div>
            </div>`;
        }).join('');
    }

    function aplicar(i, j) {
        const p = problemas[i];
        const texto = textarea().value;
        if (texto.slice(p.offset, p.offset + p.length) !== p.original) {
            toast('O texto mudou desde a verificação. Verifique novamente.', 'warning');
            $('alertaDesatualizado').classList.remove('hidden');
            return;
        }
        const valor = p.sugestoes[j];
        definirTexto(aplicarSubstituicoes(texto, [{ offset: p.offset, length: p.length, valor }]));

        // Ajusta os offsets das sugestões seguintes e remove as que se sobrepõem
        const delta = valor.length - p.length;
        problemas = problemas.filter((q, k) => k !== i && (q.offset + q.length <= p.offset || q.offset >= p.offset + p.length))
            .map(q => q.offset >= p.offset + p.length ? { ...q, offset: q.offset + delta } : q);
        renderProblemas();
    }

    function aplicarTodas() {
        const texto = textarea().value;
        const validos = problemas.filter(p => p.sugestoes.length && texto.slice(p.offset, p.offset + p.length) === p.original);
        // Evita sobreposição: mantém a primeira de cada região
        const escolhidos = [];
        validos.sort((a, b) => a.offset - b.offset).forEach(p => {
            const ult = escolhidos.at(-1);
            if (!ult || p.offset >= ult.offset + ult.length) escolhidos.push(p);
        });
        definirTexto(aplicarSubstituicoes(texto, escolhidos.map(p => ({ offset: p.offset, length: p.length, valor: p.sugestoes[0] }))));
        toast(`${escolhidos.length} correç${escolhidos.length === 1 ? 'ão aplicada' : 'ões aplicadas'}.`);
        problemas = [];
        renderProblemas();
        $('resumo').textContent = 'Correções aplicadas. Verifique de novo para conferir.';
        $('listaProblemas').innerHTML = `<div class="empty ok"><i class="fa-solid fa-circle-check"></i>Correções aplicadas.</div>`;
    }

    function selecionarNoTexto(p) {
        const ta = textarea();
        if (ta.value.slice(p.offset, p.offset + p.length) !== p.original) return;
        ta.focus();
        ta.setSelectionRange(p.offset, p.offset + p.length);
        // Rola o textarea até a seleção
        const antes = ta.value.slice(0, p.offset).split('\n').length;
        const alturaLinha = parseFloat(getComputedStyle(ta).lineHeight) || 24;
        ta.scrollTop = Math.max(0, (antes - 3) * alturaLinha);
    }

    document.addEventListener('DOMContentLoaded', () => {
        textarea().addEventListener('input', () => {
            contar();
            if (!editandoProgramaticamente && problemas.length) $('alertaDesatualizado').classList.remove('hidden');
        });
        textarea().addEventListener('keydown', e => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); verificar(); }
        });

        $('btnVerificar').addEventListener('click', verificar);
        $('linkReverificar').addEventListener('click', e => { e.preventDefault(); verificar(); });
        $('btnAplicarTodas').addEventListener('click', aplicarTodas);
        $('btnDesfazer').addEventListener('click', desfazer);
        $('btnCopiar').addEventListener('click', e => copiarTexto(textarea().value, e.currentTarget, 'Texto copiado'));
        $('btnLimpar').addEventListener('click', () => {
            definirTexto('');
            problemas = [];
            $('btnAplicarTodas').classList.add('hidden');
            $('alertaDesatualizado').classList.add('hidden');
            $('resumo').textContent = 'Clique em "Verificar texto" para começar.';
            $('listaProblemas').innerHTML = '<div class="empty"><i class="fa-regular fa-file-lines"></i>Nenhuma verificação feita ainda.</div>';
            textarea().focus();
        });

        document.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => {
            const t = textarea().value;
            if (!t) { toast('Digite um texto primeiro.', 'warning'); return; }
            if (definirTexto(TRANSFORMACOES[b.dataset.t](t))) {
                if (problemas.length) $('alertaDesatualizado').classList.remove('hidden');
            } else {
                toast('A transformação não alterou o texto.', 'info');
            }
        }));

        $('listaProblemas').addEventListener('click', e => {
            const sug = e.target.closest('.sug');
            if (sug) { aplicar(+sug.dataset.i, +sug.dataset.j); return; }
            const ign = e.target.closest('[data-ignorar]');
            if (ign) { problemas.splice(+ign.dataset.ignorar, 1); renderProblemas(); return; }
            const item = e.target.closest('.issue');
            if (item) selecionarNoTexto(problemas[+item.dataset.i]);
        });

        try { $('idioma').value = localStorage.getItem('corretor.idioma') || 'pt-BR'; } catch (e) { /* ignora */ }
        $('idioma').addEventListener('change', () => { try { localStorage.setItem('corretor.idioma', $('idioma').value); } catch (e) { /* ignora */ } });

        contar();
    });
}
