// =========================================================
// Contador de caracteres + gerador de texto com tamanho exato
// =========================================================

// Conta por "code point": emoji e letras acentuadas valem 1
const contarChars = s => [...s].length;

function analisar(texto, ignorarNumeros = false) {
    const t = ignorarNumeros ? texto.replace(/[0-9]/g, '') : texto;
    const semEspacos = t.replace(/\s/g, '');
    const palavras = (t.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) || []).length;
    return {
        comEspacos: contarChars(t),
        semEspacos: contarChars(semEspacos),
        palavras,
        linhas: t === '' ? 0 : t.split(/\r\n|\r|\n/).length,
        frases: t.split(/[.!?…]+(?:\s|$)/).filter(s => /[\p{L}\p{N}]/u.test(s)).length,
        paragrafos: t.split(/(?:\r?\n\s*){2,}/).filter(p => p.trim()).length,
        bytes: new TextEncoder().encode(t).length,
        leituraSeg: Math.round(palavras / 200 * 60),
    };
}

const LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. ';

function gerarTexto(qtd, tipo, caractere = 'a') {
    qtd = Math.max(0, Math.floor(qtd));
    if (tipo === 'regua') {
        return '1234567890'.repeat(Math.ceil(qtd / 10)).slice(0, qtd);
    }
    if (tipo === 'posicao') {
        // Cada bloco termina exatamente na posição indicada: "........10........20"
        const blocos = [];
        for (let k = 1; k * 10 - 10 < qtd; k++) {
            const marca = String(k * 10);
            blocos.push('.'.repeat(10 - marca.length) + marca);
        }
        return blocos.join('').slice(0, qtd);
    }
    if (tipo === 'repetido') {
        const c = [...(caractere || 'a')][0];
        return c.repeat(qtd);
    }
    // Lorem: evita terminar com espaço
    let s = LOREM.repeat(Math.ceil(qtd / LOREM.length) + 1).slice(0, qtd);
    if (s.endsWith(' ')) s = s.slice(0, -1) + '.';
    return s;
}

if (typeof module !== 'undefined') module.exports = { analisar, gerarTexto };

// =========================================================
// Interface
// =========================================================
if (typeof document !== 'undefined') {
    const $ = id => document.getElementById(id);
    const fmt = n => n.toLocaleString('pt-BR');

    function formatarTempo(seg) {
        if (seg < 60) return `${seg} s`;
        const m = Math.floor(seg / 60), s = seg % 60;
        return s ? `${m} min ${s} s` : `${m} min`;
    }

    function atualizar() {
        const r = analisar($('texto').value, $('optIgnorarNumeros').checked);
        $('contador').textContent = fmt(r.comEspacos);
        $('sComEspacos').textContent = fmt(r.comEspacos);
        $('sSemEspacos').textContent = fmt(r.semEspacos);
        $('sPalavras').textContent = fmt(r.palavras);
        $('sLinhas').textContent = fmt(r.linhas);
        $('sFrases').textContent = fmt(r.frases);
        $('sParagrafos').textContent = fmt(r.paragrafos);
        $('sBytes').textContent = fmt(r.bytes);
        $('sLeitura').textContent = formatarTempo(r.leituraSeg);

        const limite = parseInt($('limite').value, 10);
        const info = $('limiteInfo'), barra = $('limiteBarra');
        if (limite > 0) {
            const diff = limite - r.comEspacos;
            info.classList.remove('hidden');
            barra.classList.remove('hidden');
            info.className = 'limit-info ' + (diff >= 0 ? 'ok' : 'over');
            info.textContent = diff >= 0 ? `${fmt(diff)} restantes de ${fmt(limite)}` : `${fmt(-diff)} acima do limite de ${fmt(limite)}`;
            barra.classList.toggle('over', diff < 0);
            barra.querySelector('span').style.width = Math.min(100, r.comEspacos / limite * 100) + '%';
        } else {
            info.classList.add('hidden');
            barra.classList.add('hidden');
        }
        try { localStorage.setItem('contador.limite', $('limite').value); } catch (e) { /* ignora */ }
    }

    function textoGerado() {
        return gerarTexto(parseInt($('gerarQtd').value, 10) || 0, $('gerarTipo').value, $('gerarChar').value);
    }

    document.addEventListener('DOMContentLoaded', () => {
        try { $('limite').value = localStorage.getItem('contador.limite') || ''; } catch (e) { /* ignora */ }

        ['texto', 'limite', 'optIgnorarNumeros'].forEach(id => $(id).addEventListener('input', atualizar));
        $('btnCopiar').addEventListener('click', e => copiarTexto($('texto').value, e.currentTarget, 'Texto copiado'));
        $('btnLimpar').addEventListener('click', () => { $('texto').value = ''; atualizar(); $('texto').focus(); });

        $('gerarTipo').addEventListener('change', () =>
            $('campoCaractere').classList.toggle('hidden', $('gerarTipo').value !== 'repetido'));
        $('btnGerar').addEventListener('click', () => { $('texto').value = textoGerado(); atualizar(); });
        $('btnGerarCopiar').addEventListener('click', e => copiarTexto(textoGerado(), e.currentTarget, 'Texto de teste copiado'));

        atualizar();
    });
}
