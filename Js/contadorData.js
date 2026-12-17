// =========================================================
// Calculadora de datas
// Toda a aritmética usa "número do dia" (dias desde 01/01/1970 em UTC),
// então fuso horário e horário de verão nunca interferem.
// =========================================================

const MS_DIA = 86400000;
const DIAS_SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

const ehBissexto = a => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;
const diasNoMes = (a, m) => [31, ehBissexto(a) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

// 'AAAA-MM-DD' -> número do dia
function parseISO(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || '');
    if (!m) return null;
    const a = +m[1], me = +m[2], d = +m[3];
    if (me < 1 || me > 12 || d < 1 || d > diasNoMes(a, me)) return null;
    return Date.UTC(a, me - 1, d) / MS_DIA;
}
const diaNum = (a, m, d) => Date.UTC(a, m - 1, d) / MS_DIA;
function partes(n) {
    const dt = new Date(n * MS_DIA);
    return { a: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}
const diaSemana = n => new Date(n * MS_DIA).getUTCDay();
const pad2 = n => String(n).padStart(2, '0');
function formatar(n) { const p = partes(n); return `${pad2(p.d)}/${pad2(p.m)}/${p.a}`; }
function paraISO(n) { const p = partes(n); return `${p.a}-${pad2(p.m)}-${pad2(p.d)}`; }

// Hoje no fuso LOCAL (o antigo toISOString() dava o dia seguinte depois das 21h no Brasil)
function hoje() { const d = new Date(); return diaNum(d.getFullYear(), d.getMonth() + 1, d.getDate()); }

// Soma meses mantendo o dia; se não existir, usa o último dia do mês (31/01 + 1 mês = 28 ou 29/02)
function somarMeses(n, meses) {
    const p = partes(n);
    const total = p.a * 12 + (p.m - 1) + meses;
    const a = Math.floor(total / 12), m = (total % 12 + 12) % 12 + 1;
    return diaNum(a, m, Math.min(p.d, diasNoMes(a, m)));
}

// Diferença em anos/meses/dias (mesma regra de java.time.Period)
function diferencaAMD(ini, fim) {
    const pi = partes(ini), pf = partes(fim);
    let meses = (pf.a - pi.a) * 12 + (pf.m - pi.m);
    if (meses > 0 && pf.d < pi.d) meses--;
    let dias = fim - somarMeses(ini, meses);
    if (dias < 0) { meses--; dias = fim - somarMeses(ini, meses); }
    return { anos: Math.floor(meses / 12), meses: meses % 12, dias, mesesTotais: meses };
}

// Lista dos 29/02 dentro de [ini, fimExclusivo)
function fevereiros29(ini, fimExc) {
    const lista = [];
    const a0 = partes(ini).a, a1 = partes(fimExc).a;
    for (let a = a0; a <= a1; a++) {
        if (!ehBissexto(a)) continue;
        const n = diaNum(a, 2, 29);
        if (n >= ini && n < fimExc) lista.push(a);
    }
    return lista;
}

// Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher)
function pascoa(a) {
    const b = a % 19, c = Math.floor(a / 100), d = a % 100;
    const e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25);
    const h = Math.floor((c - g + 1) / 3);
    const i = (19 * b + c - e - h + 15) % 30;
    const k = Math.floor(d / 4), l = d % 4;
    const m = (32 + 2 * f + 2 * k - i - l) % 7;
    const n = Math.floor((b + 11 * i + 22 * m) / 451);
    const mes = Math.floor((i + m - 7 * n + 114) / 31);
    const dia = ((i + m - 7 * n + 114) % 31) + 1;
    return diaNum(a, mes, dia);
}

// Feriados de um ano -> Map(numeroDoDia => nome)
const _cacheFeriados = {};
function feriadosDoAno(a, facultativos) {
    const chave = a + (facultativos ? 'f' : '');
    if (_cacheFeriados[chave]) return _cacheFeriados[chave];
    const f = new Map();
    const add = (m, d, nome) => f.set(diaNum(a, m, d), nome);
    add(1, 1, 'Confraternização Universal');
    add(4, 21, 'Tiradentes');
    add(5, 1, 'Dia do Trabalho');
    add(9, 7, 'Independência do Brasil');
    add(10, 12, 'Nossa Senhora Aparecida');
    add(11, 2, 'Finados');
    add(11, 15, 'Proclamação da República');
    if (a >= 2024) add(11, 20, 'Dia da Consciência Negra');
    add(12, 25, 'Natal');
    const p = pascoa(a);
    f.set(p - 2, 'Sexta-feira Santa');
    if (facultativos) {
        f.set(p - 48, 'Carnaval (segunda)');
        f.set(p - 47, 'Carnaval (terça)');
        f.set(p + 60, 'Corpus Christi');
    }
    _cacheFeriados[chave] = f;
    return f;
}

function feriado(n, opts) {
    if (!opts || !opts.feriados) return null;
    return feriadosDoAno(partes(n).a, opts.facultativos).get(n) || null;
}

const ehDiaUtil = (n, opts) => { const s = diaSemana(n); return s !== 0 && s !== 6 && !feriado(n, opts); };

// Conta dias úteis e feriados em dia de semana dentro de [ini, fimExc)
function contarUteis(ini, fimExc, opts) {
    let uteis = 0, fds = 0;
    const feriadosNoPeriodo = [];
    for (let n = ini; n < fimExc; n++) {
        const s = diaSemana(n);
        if (s === 0 || s === 6) { fds++; continue; }
        const nome = feriado(n, opts);
        if (nome) feriadosNoPeriodo.push({ n, nome });
        else uteis++;
    }
    return { uteis, fds, feriados: feriadosNoPeriodo };
}

function calcularIntervalo(iniStr, fimStr, opts = {}) {
    let ini = parseISO(iniStr), fim = parseISO(fimStr);
    if (ini === null || fim === null) return null;
    const invertido = fim < ini;
    if (invertido) [ini, fim] = [fim, ini];

    const fimExc = fim + (opts.inclusivo ? 1 : 0);
    const amd = diferencaAMD(ini, fimExc);
    const lista29 = fevereiros29(ini, fimExc);
    const corridos = fimExc - ini;
    const totalDias = opts.sem29 ? corridos - lista29.length : corridos;
    const u = contarUteis(ini, fimExc, opts);

    return {
        ini, fim, invertido,
        ...amd,
        totalDias, corridos,
        semanas: Math.floor(totalDias / 7), restoSemanas: totalDias % 7,
        uteis: u.uteis, fimDeSemana: u.fds, feriados: u.feriados,
        fevereiros29: lista29,
        bissextosNoIntervalo: (() => { const r = []; for (let a = partes(ini).a; a <= partes(fim).a; a++) if (ehBissexto(a)) r.push(a); return r; })(),
    };
}

function somar(baseStr, qtd, unidade, sinal, opts = {}) {
    const base = parseISO(baseStr);
    if (base === null || !Number.isFinite(qtd)) return null;
    const q = Math.abs(Math.trunc(qtd)) * sinal;
    switch (unidade) {
        case 'dias': return base + q;
        case 'semanas': return base + q * 7;
        case 'meses': return somarMeses(base, q);
        case 'anos': return somarMeses(base, q * 12);
        case 'uteis': {
            let n = base, falta = Math.abs(q);
            while (falta > 0) { n += sinal; if (ehDiaUtil(n, opts)) falta--; }
            return n;
        }
    }
    return null;
}

if (typeof module !== 'undefined') {
    module.exports = { parseISO, formatar, paraISO, ehBissexto, diferencaAMD, fevereiros29, pascoa,
        feriadosDoAno, contarUteis, calcularIntervalo, somar, somarMeses, diaSemana };
}

// =========================================================
// Interface
// =========================================================
if (typeof document !== 'undefined') {
    const $ = id => document.getElementById(id);
    const plural = (n, s, p) => `${n.toLocaleString('pt-BR')} ${n === 1 ? s : p}`;

    function opcoes() {
        return {
            inclusivo: $('optInclusivo').checked,
            sem29: $('optSem29').checked,
            feriados: $('optFeriados').checked,
            facultativos: $('optFacultativos').checked,
        };
    }

    function atualizarSemana(inputId, hintId) {
        const n = parseISO($(inputId).value);
        $(hintId).textContent = n === null ? ' ' : DIAS_SEMANA[diaSemana(n)];
    }

    function renderIntervalo() {
        atualizarSemana('dataInicial', 'semanaInicial');
        atualizarSemana('dataFinal', 'semanaFinal');
        const el = $('resultadoIntervalo');
        const r = calcularIntervalo($('dataInicial').value, $('dataFinal').value, opcoes());
        if (!r) {
            el.innerHTML = `<div class="empty"><i class="fa-regular fa-calendar"></i>Escolha as duas datas para ver o resultado.</div>`;
            return;
        }

        const partesTxt = [];
        if (r.anos) partesTxt.push(plural(r.anos, 'ano', 'anos'));
        if (r.meses) partesTxt.push(plural(r.meses, 'mês', 'meses'));
        if (r.dias || !partesTxt.length) partesTxt.push(plural(r.dias, 'dia', 'dias'));
        const principal = partesTxt.length > 1
            ? partesTxt.slice(0, -1).join(', ') + ' e ' + partesTxt.at(-1)
            : partesTxt[0];

        const resumoCopia = `De ${formatar(r.ini)} a ${formatar(r.fim)}: ${principal} (${plural(r.totalDias, 'dia', 'dias')}; ${plural(r.uteis, 'dia útil', 'dias úteis')})`;

        const o = opcoes();
        el.innerHTML = `
            <div class="result-hero">
                <div>
                    <div class="big">${principal}</div>
                    <div class="sub">${formatar(r.ini)} → ${formatar(r.fim)}${o.inclusivo ? ' · incluindo o dia final' : ''}</div>
                </div>
                <button class="btn btn-secondary btn-sm" id="btnCopiarIntervalo"><i class="fa-regular fa-copy"></i> Copiar</button>
            </div>
            <div class="result-stats">
                <div class="stat"><div class="stat-label">Total de dias</div><div class="stat-value">${r.totalDias.toLocaleString('pt-BR')}</div></div>
                <div class="stat"><div class="stat-label">Dias úteis</div><div class="stat-value">${r.uteis.toLocaleString('pt-BR')}</div></div>
                <div class="stat"><div class="stat-label">Fins de semana</div><div class="stat-value">${r.fimDeSemana.toLocaleString('pt-BR')}<small>dias</small></div></div>
                <div class="stat"><div class="stat-label">Semanas</div><div class="stat-value">${r.semanas.toLocaleString('pt-BR')}<small>${r.restoSemanas ? '+ ' + plural(r.restoSemanas, 'dia', 'dias') : ''}</small></div></div>
                <div class="stat"><div class="stat-label">Meses completos</div><div class="stat-value">${r.mesesTotais.toLocaleString('pt-BR')}</div></div>
                <div class="stat"><div class="stat-label">29/02 no período</div><div class="stat-value">${r.fevereiros29.length}</div></div>
            </div>
            ${r.invertido ? `<div class="alert warning note"><i class="fa-solid fa-triangle-exclamation"></i><span>A data final é anterior à inicial. O cálculo foi feito com as datas na ordem correta.</span></div>` : ''}
            <div class="alert note"><i class="fa-solid fa-circle-info"></i><span>
                ${r.fevereiros29.length
                    ? `O intervalo passa por ${plural(r.fevereiros29.length, 'dia 29 de fevereiro', 'dias 29 de fevereiro')} (${r.fevereiros29.join(', ')}).
                       ${o.sem29 ? `Eles foram <strong>descontados</strong> do total (${r.corridos.toLocaleString('pt-BR')} dias corridos − ${r.fevereiros29.length}).` : 'Eles já estão contados no total de dias.'}`
                    : `Nenhum 29 de fevereiro cai dentro deste intervalo${r.bissextosNoIntervalo.length ? ` (anos bissextos envolvidos: ${r.bissextosNoIntervalo.join(', ')}, mas o 29/02 fica fora das datas escolhidas)` : ''}.`}
            </span></div>
            ${r.feriados.length ? `
                <details class="holiday-list">
                    <summary>${plural(r.feriados.length, 'feriado descontado', 'feriados descontados')} dos dias úteis</summary>
                    <ul>${r.feriados.map(f => `<li><span>${formatar(f.n)}</span>${f.nome}</li>`).join('')}</ul>
                </details>` : ''}
        `;
        $('btnCopiarIntervalo').addEventListener('click', e => copiarTexto(resumoCopia, e.currentTarget));
    }

    function renderSoma() {
        const el = $('resultadoSoma');
        const sinal = parseInt(document.querySelector('input[name="operacao"]:checked').value, 10);
        const qtd = parseInt($('quantidade').value, 10);
        const unidade = $('unidade').value;
        $('hintUteis').classList.toggle('hidden', unidade !== 'uteis');
        const n = somar($('dataBase').value, qtd, unidade, sinal, opcoes());
        if (n === null || Number.isNaN(n)) {
            el.innerHTML = `<div class="empty"><i class="fa-regular fa-calendar"></i>Informe a data base e a quantidade.</div>`;
            return;
        }
        const nomes = { dias: ['dia', 'dias'], uteis: ['dia útil', 'dias úteis'], semanas: ['semana', 'semanas'], meses: ['mês', 'meses'], anos: ['ano', 'anos'] };
        const base = parseISO($('dataBase').value);
        const fer = feriado(n, { feriados: true, facultativos: $('optFacultativos').checked });
        const s = diaSemana(n);
        el.innerHTML = `
            <div class="result-hero">
                <div>
                    <div class="big">${formatar(n)}</div>
                    <div class="sub">${DIAS_SEMANA[s]} · ${formatar(base)} ${sinal > 0 ? '+' : '−'} ${plural(Math.abs(qtd), ...nomes[unidade])}</div>
                </div>
                <button class="btn btn-secondary btn-sm" id="btnCopiarSoma"><i class="fa-regular fa-copy"></i> Copiar</button>
            </div>
            ${(s === 0 || s === 6 || fer) && unidade !== 'uteis' ? `<div class="alert warning note"><i class="fa-solid fa-triangle-exclamation"></i><span>A data resultante cai em ${fer ? `feriado (${fer})` : 'fim de semana'}.</span></div>` : ''}
        `;
        $('btnCopiarSoma').addEventListener('click', e => copiarTexto(formatar(n), e.currentTarget));
    }

    function trocarModo() {
        const modo = document.querySelector('input[name="modo"]:checked').value;
        $('painelIntervalo').classList.toggle('hidden', modo !== 'intervalo');
        $('painelSomar').classList.toggle('hidden', modo !== 'somar');
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('[data-hoje]').forEach(b => b.addEventListener('click', () => {
            $(b.dataset.hoje).value = paraISO(hoje());
            renderIntervalo(); renderSoma();
        }));

        ['dataInicial', 'dataFinal', 'optInclusivo', 'optSem29', 'optFeriados', 'optFacultativos']
            .forEach(id => $(id).addEventListener('input', () => { renderIntervalo(); renderSoma(); }));
        ['dataBase', 'quantidade', 'unidade'].forEach(id => $(id).addEventListener('input', renderSoma));
        document.querySelectorAll('input[name="operacao"]').forEach(r => r.addEventListener('change', renderSoma));
        document.querySelectorAll('input[name="modo"]').forEach(r => r.addEventListener('change', trocarModo));

        $('btnInverter').addEventListener('click', () => {
            const a = $('dataInicial').value;
            $('dataInicial').value = $('dataFinal').value;
            $('dataFinal').value = a;
            renderIntervalo();
        });

        $('dataBase').value = paraISO(hoje());
        renderIntervalo();
        renderSoma();
    });
}
