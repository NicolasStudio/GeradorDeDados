// =========================================================
// Gerador de senhas — usa crypto.getRandomValues (não Math.random)
// =========================================================

const CONJUNTOS = {
    maiusculas: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    minusculas: 'abcdefghijklmnopqrstuvwxyz',
    numeros: '0123456789',
};
const AMBIGUOS = /[0OoIl1|]/g;

// Inteiro uniforme em [0, max) sem viés de módulo
function randInt(max) {
    const limite = Math.floor(0x100000000 / max) * max;
    const buf = new Uint32Array(1);
    let x;
    do { crypto.getRandomValues(buf); x = buf[0]; } while (x >= limite);
    return x % max;
}

function embaralhar(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = randInt(i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function montarGrupos(cfg) {
    const grupos = [];
    const limpar = s => [...new Set(cfg.evitarAmbiguos ? s.replace(AMBIGUOS, '') : s)].join('');
    if (cfg.maiusculas) grupos.push(limpar(CONJUNTOS.maiusculas));
    if (cfg.minusculas) grupos.push(limpar(CONJUNTOS.minusculas));
    if (cfg.numeros) grupos.push(limpar(CONJUNTOS.numeros));
    if (cfg.simbolos && cfg.listaSimbolos) grupos.push(limpar(cfg.listaSimbolos.replace(/\s/g, '')));
    return grupos.filter(g => g.length > 0);
}

function gerarSenha(cfg) {
    const grupos = montarGrupos(cfg);
    if (!grupos.length) return null;
    const todos = [...new Set(grupos.join(''))].join('');
    const chars = [];
    if (cfg.cadaTipo) grupos.forEach(g => chars.push(g[randInt(g.length)]));
    while (chars.length < cfg.tamanho) chars.push(todos[randInt(todos.length)]);
    return embaralhar(chars).slice(0, cfg.tamanho).join('');
}

// Entropia teórica em bits = tamanho × log2(tamanho do alfabeto)
function entropia(cfg) {
    const alfabeto = new Set(montarGrupos(cfg).join('')).size;
    return alfabeto ? cfg.tamanho * Math.log2(alfabeto) : 0;
}

function classificar(bits) {
    if (bits < 40) return { texto: 'Fraca', cor: 'var(--danger)', pct: 20 };
    if (bits < 60) return { texto: 'Razoável', cor: 'var(--warning)', pct: 45 };
    if (bits < 80) return { texto: 'Boa', cor: '#22c55e', pct: 70 };
    if (bits < 120) return { texto: 'Forte', cor: 'var(--success)', pct: 88 };
    return { texto: 'Muito forte', cor: 'var(--success)', pct: 100 };
}

if (typeof module !== 'undefined') module.exports = { gerarSenha, entropia, montarGrupos };

// =========================================================
// Interface
// =========================================================
if (typeof document !== 'undefined') {
    const $ = id => document.getElementById(id);

    function config() {
        return {
            tamanho: Math.max(4, Math.min(128, parseInt($('tamanhoNum').value, 10) || 16)),
            maiusculas: $('optMaiusculas').checked,
            minusculas: $('optMinusculas').checked,
            numeros: $('optNumeros').checked,
            simbolos: $('optSimbolos').checked,
            listaSimbolos: $('simbolos').value,
            evitarAmbiguos: $('optAmbiguos').checked,
            cadaTipo: $('optCadaTipo').checked,
        };
    }

    function atualizarForca(cfg) {
        const bits = entropia(cfg);
        const c = classificar(bits);
        $('forcaBarra').style.width = c.pct + '%';
        $('forcaBarra').style.background = c.cor;
        $('forcaTexto').textContent = c.texto;
        $('forcaTexto').style.color = c.cor;
        $('forcaBits').textContent = `≈ ${Math.round(bits)} bits de entropia`;
    }

    function gerar() {
        const cfg = config();
        const senha = gerarSenha(cfg);
        if (!senha) {
            $('senha').value = '';
            $('forcaTexto').textContent = 'Selecione pelo menos um tipo de caractere';
            $('forcaTexto').style.color = 'var(--danger)';
            $('forcaBarra').style.width = '0';
            $('forcaBits').textContent = '';
            return;
        }
        $('senha').value = senha;
        atualizarForca(cfg);
    }

    function gerarMultiplas() {
        const cfg = config();
        const qtd = parseInt($('qtdMultiplas').value, 10);
        const senhas = Array.from({ length: qtd }, () => gerarSenha(cfg)).filter(Boolean);
        if (!senhas.length) { toast('Selecione pelo menos um tipo de caractere.', 'warning'); return; }
        $('listaSenhas').innerHTML = senhas.map((s, i) => `
            <div class="pw-item">
                <span class="n">${i + 1}</span>
                <code>${escaparHtml(s)}</code>
                <button class="icon-btn sm plain" data-senha="${escaparHtml(s)}" title="Copiar"><i class="fa-regular fa-copy"></i></button>
            </div>`).join('');
        $('listaSenhas').dataset.todas = senhas.join('\n');
        $('btnCopiarTodas').classList.remove('hidden');
    }

    function sincronizarTamanho(origem) {
        const v = Math.max(4, Math.min(128, parseInt(origem.value, 10) || 4));
        $('tamanhoNum').value = v;
        $('tamanho').value = Math.min(v, 64);
        atualizarRange($('tamanho'));
    }

    document.addEventListener('DOMContentLoaded', () => {
        $('simbolosPreview').textContent = $('simbolos').value;

        $('tamanho').addEventListener('input', e => { sincronizarTamanho(e.target); gerar(); });
        $('tamanhoNum').addEventListener('change', e => { sincronizarTamanho(e.target); gerar(); });
        ['optMaiusculas', 'optMinusculas', 'optNumeros', 'optSimbolos', 'optAmbiguos', 'optCadaTipo']
            .forEach(id => $(id).addEventListener('change', gerar));
        $('simbolos').addEventListener('input', () => {
            $('simbolosPreview').textContent = $('simbolos').value;
            gerar();
        });

        $('btnRegerar').addEventListener('click', gerar);
        $('btnCopiar').addEventListener('click', e => copiarTexto($('senha').value, e.currentTarget, 'Senha copiada'));
        $('btnMultiplas').addEventListener('click', gerarMultiplas);
        $('btnCopiarTodas').addEventListener('click', e =>
            copiarTexto($('listaSenhas').dataset.todas, e.currentTarget, 'Senhas copiadas'));
        $('listaSenhas').addEventListener('click', e => {
            const b = e.target.closest('[data-senha]');
            if (b) copiarTexto(b.dataset.senha, b, 'Senha copiada');
        });

        gerar();
    });
}
