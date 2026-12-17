// =========================================================
// Gerador de pessoas fictícias
// A geração é feita por funções puras (testáveis no Node);
// a parte de interface fica no final do arquivo.
// =========================================================

const NOMES_M = ['João', 'Pedro', 'Lucas', 'Gabriel', 'Rafael', 'Matheus', 'Gustavo', 'Felipe', 'Bruno', 'Thiago',
    'Carlos', 'Eduardo', 'Rodrigo', 'Leonardo', 'Daniel', 'Marcelo', 'André', 'Ricardo', 'Fernando', 'Paulo',
    'Antônio', 'Francisco', 'José', 'Vinícius', 'Henrique', 'Diego', 'Caio', 'Arthur', 'Heitor', 'Davi',
    'Samuel', 'Igor', 'Otávio', 'Renato', 'Fábio', 'Sérgio', 'Murilo', 'Enzo', 'Miguel', 'Leandro'];

const NOMES_F = ['Maria', 'Ana', 'Juliana', 'Fernanda', 'Camila', 'Beatriz', 'Larissa', 'Amanda', 'Gabriela', 'Patrícia',
    'Aline', 'Bruna', 'Carolina', 'Letícia', 'Mariana', 'Natália', 'Renata', 'Vanessa', 'Cláudia', 'Daniela',
    'Isabela', 'Júlia', 'Luana', 'Sofia', 'Helena', 'Alice', 'Laura', 'Valentina', 'Lívia', 'Manuela',
    'Débora', 'Priscila', 'Tatiane', 'Rafaela', 'Sabrina', 'Bianca', 'Viviane', 'Simone', 'Lorena', 'Yasmin'];

const SOBRENOMES = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira', 'Lima', 'Gomes',
    'Costa', 'Ribeiro', 'Martins', 'Carvalho', 'Almeida', 'Lopes', 'Soares', 'Fernandes', 'Vieira', 'Barbosa',
    'Rocha', 'Dias', 'Nascimento', 'Andrade', 'Moreira', 'Nunes', 'Marques', 'Machado', 'Mendes', 'Freitas',
    'Cardoso', 'Ramos', 'Gonçalves', 'Santana', 'Teixeira', 'Araújo', 'Melo', 'Castro', 'Campos', 'Moura',
    'Pinto', 'Correia', 'Cavalcanti', 'Monteiro', 'Duarte', 'Batista', 'Farias', 'Azevedo', 'Barros', 'Rezende'];

const LOGRADOUROS = ['Rua das Flores', 'Avenida Brasil', 'Rua XV de Novembro', 'Rua da Paz', 'Avenida Getúlio Vargas',
    'Rua São João', 'Avenida Rio Branco', 'Rua das Palmeiras', 'Avenida das Nações', 'Rua Sete de Setembro',
    'Rua Tiradentes', 'Avenida Independência', 'Rua Dom Pedro II', 'Rua Santos Dumont', 'Rua Marechal Deodoro',
    'Avenida Presidente Vargas', 'Rua Rui Barbosa', 'Rua José Bonifácio', 'Rua Castro Alves', 'Alameda dos Ipês',
    'Travessa das Acácias', 'Rua Benjamin Constant', 'Avenida Juscelino Kubitschek', 'Rua Barão do Rio Branco', 'Rua Monteiro Lobato'];

const BAIRROS = ['Centro', 'Jardim América', 'Vila Nova', 'Boa Vista', 'Santa Cruz', 'São José', 'Jardim Paulista',
    'Vila Mariana', 'Industrial', 'Jardim das Flores', 'Parque Residencial', 'Alto da Glória', 'Bela Vista',
    'Cidade Nova', 'Liberdade', 'Santo Antônio', 'Jardim Europa', 'Vila Rica', 'Planalto', 'Nova Esperança'];

const COMPLEMENTOS = ['', '', '', 'Apto 101', 'Apto 302', 'Apto 1204', 'Casa 2', 'Bloco B', 'Fundos', 'Sala 5'];

// Cidade, UF, DDD e faixa de CEP coerentes entre si (faixas aproximadas dos Correios)
const CIDADES = [
    { cidade: 'São Paulo', uf: 'SP', ddd: '11', cep: [1000, 5999] },
    { cidade: 'Guarulhos', uf: 'SP', ddd: '11', cep: [7000, 7399] },
    { cidade: 'Campinas', uf: 'SP', ddd: '19', cep: [13000, 13139] },
    { cidade: 'Santos', uf: 'SP', ddd: '13', cep: [11000, 11099] },
    { cidade: 'Ribeirão Preto', uf: 'SP', ddd: '16', cep: [14000, 14114] },
    { cidade: 'Rio de Janeiro', uf: 'RJ', ddd: '21', cep: [20000, 23799] },
    { cidade: 'Niterói', uf: 'RJ', ddd: '21', cep: [24000, 24399] },
    { cidade: 'Vitória', uf: 'ES', ddd: '27', cep: [29000, 29099] },
    { cidade: 'Belo Horizonte', uf: 'MG', ddd: '31', cep: [30000, 31999] },
    { cidade: 'Uberlândia', uf: 'MG', ddd: '34', cep: [38400, 38415] },
    { cidade: 'Salvador', uf: 'BA', ddd: '71', cep: [40000, 42599] },
    { cidade: 'Aracaju', uf: 'SE', ddd: '79', cep: [49000, 49099] },
    { cidade: 'Recife', uf: 'PE', ddd: '81', cep: [50000, 52999] },
    { cidade: 'Maceió', uf: 'AL', ddd: '82', cep: [57000, 57099] },
    { cidade: 'João Pessoa', uf: 'PB', ddd: '83', cep: [58000, 58099] },
    { cidade: 'Natal', uf: 'RN', ddd: '84', cep: [59000, 59139] },
    { cidade: 'Fortaleza', uf: 'CE', ddd: '85', cep: [60000, 61599] },
    { cidade: 'Teresina', uf: 'PI', ddd: '86', cep: [64000, 64099] },
    { cidade: 'São Luís', uf: 'MA', ddd: '98', cep: [65000, 65109] },
    { cidade: 'Belém', uf: 'PA', ddd: '91', cep: [66000, 66999] },
    { cidade: 'Macapá', uf: 'AP', ddd: '96', cep: [68900, 68914] },
    { cidade: 'Manaus', uf: 'AM', ddd: '92', cep: [69000, 69099] },
    { cidade: 'Boa Vista', uf: 'RR', ddd: '95', cep: [69300, 69339] },
    { cidade: 'Rio Branco', uf: 'AC', ddd: '68', cep: [69900, 69923] },
    { cidade: 'Brasília', uf: 'DF', ddd: '61', cep: [70000, 72799] },
    { cidade: 'Goiânia', uf: 'GO', ddd: '62', cep: [74000, 74899] },
    { cidade: 'Palmas', uf: 'TO', ddd: '63', cep: [77000, 77249] },
    { cidade: 'Porto Velho', uf: 'RO', ddd: '69', cep: [76800, 76834] },
    { cidade: 'Cuiabá', uf: 'MT', ddd: '65', cep: [78000, 78109] },
    { cidade: 'Campo Grande', uf: 'MS', ddd: '67', cep: [79000, 79124] },
    { cidade: 'Curitiba', uf: 'PR', ddd: '41', cep: [80000, 82999] },
    { cidade: 'Londrina', uf: 'PR', ddd: '43', cep: [86000, 86099] },
    { cidade: 'Florianópolis', uf: 'SC', ddd: '48', cep: [88000, 88099] },
    { cidade: 'Joinville', uf: 'SC', ddd: '47', cep: [89200, 89239] },
    { cidade: 'Porto Alegre', uf: 'RS', ddd: '51', cep: [90000, 91999] },
    { cidade: 'Caxias do Sul', uf: 'RS', ddd: '54', cep: [95000, 95124] },
];

const PROVEDORES = ['gmail.com', 'outlook.com', 'hotmail.com', 'yahoo.com.br', 'uol.com.br', 'bol.com.br'];

// ---------- Utilitários ----------
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const digitos = n => Array.from({ length: n }, () => rand(0, 9));
const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const pad = (n, t) => String(n).padStart(t, '0');

// ---------- Documentos ----------
// Dígito verificador no padrão módulo 11 usado por CPF e CNPJ
function dvMod11(nums, pesos) {
    const soma = nums.reduce((acc, n, i) => acc + n * pesos[i], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
}

function gerarCPF() {
    let base;
    do { base = digitos(9); } while (base.every(d => d === base[0])); // evita 111.111.111-11 etc.
    const d1 = dvMod11(base, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
    const d2 = dvMod11([...base, d1], [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
    return [...base, d1, d2].join('');
}

function validarCPF(cpf) {
    const n = String(cpf).replace(/\D/g, '');
    if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false;
    const d = n.split('').map(Number);
    return dvMod11(d.slice(0, 9), [10, 9, 8, 7, 6, 5, 4, 3, 2]) === d[9]
        && dvMod11(d.slice(0, 10), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]) === d[10];
}

function gerarCNPJ() {
    const base = [...digitos(8), 0, 0, 0, 1]; // matriz: 0001
    const d1 = dvMod11(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    const d2 = dvMod11([...base, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    return [...base, d1, d2].join('');
}

function validarCNPJ(cnpj) {
    const n = String(cnpj).replace(/\D/g, '');
    if (n.length !== 14 || /^(\d)\1+$/.test(n)) return false;
    const d = n.split('').map(Number);
    return dvMod11(d.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === d[12]
        && dvMod11(d.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === d[13];
}

// RG no padrão SSP-SP: 8 dígitos + DV (pesos 2..9, resto 10 = "X")
function gerarRG() {
    const base = digitos(8);
    const soma = base.reduce((acc, n, i) => acc + n * (i + 2), 0);
    const dv = 11 - (soma % 11);
    const dvStr = dv === 10 ? 'X' : dv === 11 ? '0' : String(dv);
    return base.join('') + dvStr;
}

// ---------- Dados pessoais ----------
function gerarNascimento(idadeMin, idadeMax, hoje = new Date()) {
    // Sorteia um dia entre as duas datas-limite (inclui 29/02 quando cair em ano bissexto)
    const maisNovo = new Date(hoje.getFullYear() - idadeMin, hoje.getMonth(), hoje.getDate());
    const maisVelho = new Date(hoje.getFullYear() - idadeMax - 1, hoje.getMonth(), hoje.getDate() + 1);
    const t = rand(maisVelho.getTime(), maisNovo.getTime());
    const d = new Date(t);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function calcularIdade(nasc, hoje = new Date()) {
    let idade = hoje.getFullYear() - nasc.getFullYear();
    const fezAniversario = hoje.getMonth() > nasc.getMonth()
        || (hoje.getMonth() === nasc.getMonth() && hoje.getDate() >= nasc.getDate());
    return fezAniversario ? idade : idade - 1;
}

function gerarEmail(primeiro, ultimo, ano) {
    const p = semAcento(primeiro).toLowerCase().replace(/[^a-z]/g, '');
    const u = semAcento(ultimo).toLowerCase().replace(/[^a-z]/g, '');
    const formatos = [
        `${p}.${u}`, `${p}${u}`, `${p}_${u}`, `${p}.${u}${rand(1, 99)}`,
        `${p}${String(ano).slice(2)}`, `${p[0]}${u}${rand(10, 999)}`
    ];
    return `${pick(formatos)}@${pick(PROVEDORES)}`;
}

function gerarPerfil(opcoes = {}) {
    const { genero = '', uf = '', idadeMin = 18, idadeMax = 70 } = opcoes;
    const g = genero || (Math.random() < 0.5 ? 'M' : 'F');
    const primeiro = pick(g === 'M' ? NOMES_M : NOMES_F);

    const s1 = pick(SOBRENOMES);
    let s2;
    do { s2 = pick(SOBRENOMES); } while (s2 === s1);

    const nomeMae = `${pick(NOMES_F)} ${pick(SOBRENOMES)} ${s1}`;

    const min = Math.max(0, Math.min(idadeMin, idadeMax));
    const max = Math.min(120, Math.max(idadeMin, idadeMax));
    const nasc = gerarNascimento(min, max);

    const cidades = uf ? CIDADES.filter(c => c.uf === uf) : CIDADES;
    const local = pick(cidades.length ? cidades : CIDADES);
    const cep = pad(rand(local.cep[0], local.cep[1]), 5) + pad(rand(0, 999), 3);

    return {
        nome: `${primeiro} ${s1} ${s2}`,
        genero: g === 'M' ? 'Masculino' : 'Feminino',
        nascimento: nasc,
        idade: calcularIdade(nasc),
        mae: nomeMae,
        cpf: gerarCPF(),
        rg: gerarRG(),
        cnpj: gerarCNPJ(),
        email: gerarEmail(primeiro, s2, nasc.getFullYear()),
        celular: local.ddd + '9' + rand(6, 9) + digitos(7).join(''),
        telefone: local.ddd + rand(2, 5) + digitos(7).join(''),
        cep,
        logradouro: pick(LOGRADOUROS),
        numero: String(rand(1, 3500)),
        complemento: pick(COMPLEMENTOS),
        bairro: pick(BAIRROS),
        cidade: local.cidade,
        uf: local.uf,
    };
}

// ---------- Formatação ----------
const mascaras = {
    cpf: v => v.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'),
    cnpj: v => v.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5'),
    rg: v => v.replace(/(\d{2})(\d{3})(\d{3})(\w)/, '$1.$2.$3-$4'),
    cep: v => v.replace(/(\d{5})(\d{3})/, '$1-$2'),
    celular: v => v.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3'),
    telefone: v => v.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3'),
};

function formatarData(d) {
    return `${pad(d.getDate(), 2)}/${pad(d.getMonth() + 1, 2)}/${d.getFullYear()}`;
}

// Campos exibidos, na ordem, com grupo e ícone
const CAMPOS = [
    { grupo: 'Pessoal' },
    { k: 'nome', l: 'Nome', i: 'fa-signature' },
    { k: 'genero', l: 'Gênero', i: 'fa-venus-mars' },
    { k: 'nascimento', l: 'Nascimento', i: 'fa-cake-candles' },
    { k: 'idade', l: 'Idade', i: 'fa-hourglass-half' },
    { k: 'mae', l: 'Nome da mãe', i: 'fa-person-dress' },
    { grupo: 'Documentos' },
    { k: 'cpf', l: 'CPF', i: 'fa-id-card' },
    { k: 'rg', l: 'RG (SSP-SP)', i: 'fa-address-card' },
    { k: 'cnpj', l: 'CNPJ', i: 'fa-building' },
    { grupo: 'Contato' },
    { k: 'email', l: 'E-mail', i: 'fa-envelope' },
    { k: 'celular', l: 'Celular', i: 'fa-mobile-screen' },
    { k: 'telefone', l: 'Telefone fixo', i: 'fa-phone' },
    { grupo: 'Endereço' },
    { k: 'cep', l: 'CEP', i: 'fa-location-dot' },
    { k: 'logradouro', l: 'Logradouro', i: 'fa-road' },
    { k: 'numero', l: 'Número', i: 'fa-hashtag' },
    { k: 'complemento', l: 'Complemento', i: 'fa-building-user' },
    { k: 'bairro', l: 'Bairro', i: 'fa-map' },
    { k: 'cidade', l: 'Cidade', i: 'fa-city' },
    { k: 'uf', l: 'UF', i: 'fa-flag' },
];

function valorFormatado(perfil, chave, comMascara) {
    const v = perfil[chave];
    if (chave === 'nascimento') return formatarData(v);
    if (chave === 'idade') return `${v} anos`;
    if (comMascara && mascaras[chave]) return mascaras[chave](v);
    return String(v);
}

function perfilParaObjeto(perfil, comMascara) {
    const obj = {};
    CAMPOS.filter(c => c.k).forEach(c => {
        obj[c.k] = c.k === 'idade' ? perfil.idade : valorFormatado(perfil, c.k, comMascara);
    });
    return obj;
}

// ---------- Exportação ----------
function paraCSV(perfis, comMascara) {
    const campos = CAMPOS.filter(c => c.k);
    const esc = v => /[;"\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v;
    const linhas = [campos.map(c => c.k).join(';')];
    perfis.forEach(p => {
        const o = perfilParaObjeto(p, comMascara);
        linhas.push(campos.map(c => esc(String(o[c.k]))).join(';'));
    });
    return '﻿' + linhas.join('\r\n'); // BOM para o Excel abrir acentos corretamente
}

function paraJSON(perfis, comMascara) {
    return JSON.stringify(perfis.map(p => perfilParaObjeto(p, comMascara)), null, 2);
}

function paraSQL(perfis, comMascara) {
    const campos = CAMPOS.filter(c => c.k).map(c => c.k);
    const sqlVal = v => typeof v === 'number' ? v : `'${String(v).replace(/'/g, "''")}'`;
    const valores = perfis.map(p => {
        const o = perfilParaObjeto(p, comMascara);
        return `  (${campos.map(c => sqlVal(o[c])).join(', ')})`;
    });
    return `INSERT INTO pessoas (${campos.join(', ')}) VALUES\n${valores.join(',\n')};\n`;
}

// Exporta para testes no Node
if (typeof module !== 'undefined') {
    module.exports = { gerarCPF, validarCPF, gerarCNPJ, validarCNPJ, gerarRG, gerarPerfil, gerarNascimento,
        calcularIdade, mascaras, paraCSV, paraJSON, paraSQL, CIDADES };
}

// =========================================================
// Interface
// =========================================================
if (typeof document !== 'undefined') {
    let perfilAtual = null;
    let loteAtual = null;

    const $ = id => document.getElementById(id);

    function opcoes() {
        return {
            genero: $('optGenero').value,
            uf: $('optUf').value,
            idadeMin: parseInt($('optIdadeMin').value, 10) || 0,
            idadeMax: parseInt($('optIdadeMax').value, 10) || 0,
        };
    }

    const comMascara = () => $('optMascara').checked;

    function renderPerfil(animar = false) {
        const el = $('perfil');
        const m = comMascara();
        el.innerHTML = CAMPOS.map(c => {
            if (c.grupo) return `<div class="data-group-title">${c.grupo}</div>`;
            const v = valorFormatado(perfilAtual, c.k, m);
            return `<div class="data-row">
                <div class="data-key"><i class="fa-solid ${c.i}"></i>${c.l}</div>
                <div class="data-val ${v ? '' : 'empty'} ${animar ? 'flash' : ''}">${v ? escaparHtml(v) : '—'}</div>
                <button class="icon-btn sm plain" data-copiar="${c.k}" title="Copiar ${c.l}" ${v ? '' : 'disabled'}>
                    <i class="fa-regular fa-copy"></i>
                </button>
            </div>`;
        }).join('');
    }

    function gerar() {
        perfilAtual = gerarPerfil(opcoes());
        renderPerfil(true);
    }

    function textoCompleto() {
        const m = comMascara();
        return CAMPOS.filter(c => c.k)
            .map(c => `${c.l}: ${valorFormatado(perfilAtual, c.k, m) || '-'}`)
            .join('\n');
    }

    function gerarLote() {
        const qtd = Math.max(1, Math.min(5000, parseInt($('loteQtd').value, 10) || 1));
        $('loteQtd').value = qtd;
        const o = opcoes();
        loteAtual = Array.from({ length: qtd }, () => gerarPerfil(o));

        const m = comMascara();
        const campos = CAMPOS.filter(c => c.k);
        const mostrar = loteAtual.slice(0, 100);
        $('loteTabela').innerHTML = `
            <thead><tr><th>#</th>${campos.map(c => `<th>${c.l}</th>`).join('')}</tr></thead>
            <tbody>${mostrar.map((p, i) => `<tr><td>${i + 1}</td>${campos.map(c =>
                `<td>${escaparHtml(valorFormatado(p, c.k, m))}</td>`).join('')}</tr>`).join('')}</tbody>`;

        $('loteInfo').textContent = qtd > 100
            ? `${qtd} registros gerados. Exibindo os 100 primeiros; o arquivo baixado contém todos.`
            : `${qtd} registro${qtd > 1 ? 's' : ''} gerado${qtd > 1 ? 's' : ''}.`;
        $('loteResultado').classList.remove('hidden');
        $('loteResultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function conteudoLote() {
        const fmt = document.querySelector('input[name="loteFormato"]:checked').value;
        const m = comMascara();
        if (fmt === 'json') return { conteudo: paraJSON(loteAtual, m), ext: 'json', tipo: 'application/json' };
        if (fmt === 'sql') return { conteudo: paraSQL(loteAtual, m), ext: 'sql', tipo: 'text/plain' };
        return { conteudo: paraCSV(loteAtual, m), ext: 'csv', tipo: 'text/csv' };
    }

    document.addEventListener('DOMContentLoaded', () => {
        const ufs = [...new Set(CIDADES.map(c => c.uf))].sort();
        $('optUf').insertAdjacentHTML('beforeend', ufs.map(uf => `<option value="${uf}">${uf}</option>`).join(''));

        $('btnGerar').addEventListener('click', gerar);
        $('btnCopiarTudo').addEventListener('click', e => copiarTexto(textoCompleto(), e.currentTarget, 'Perfil copiado'));
        $('btnCopiarJson').addEventListener('click', e =>
            copiarTexto(JSON.stringify(perfilParaObjeto(perfilAtual, comMascara()), null, 2), e.currentTarget, 'JSON copiado'));

        $('perfil').addEventListener('click', e => {
            const btn = e.target.closest('[data-copiar]');
            if (!btn) return;
            const k = btn.dataset.copiar;
            copiarTexto(valorFormatado(perfilAtual, k, comMascara()), btn);
        });

        $('optMascara').addEventListener('change', () => renderPerfil());
        ['optGenero', 'optUf'].forEach(id => $(id).addEventListener('change', gerar));

        $('btnLote').addEventListener('click', gerarLote);
        $('btnLoteCopiar').addEventListener('click', e => copiarTexto(conteudoLote().conteudo.replace(/^﻿/, ''), e.currentTarget));
        $('btnLoteBaixar').addEventListener('click', () => {
            const { conteudo, ext, tipo } = conteudoLote();
            baixarArquivo(conteudo, `pessoas-${loteAtual.length}.${ext}`, tipo + ';charset=utf-8');
        });

        document.addEventListener('keydown', e => {
            const alvo = e.target.tagName;
            if (e.key.toLowerCase() === 'g' && !e.ctrlKey && !e.metaKey && !['INPUT', 'SELECT', 'TEXTAREA'].includes(alvo)) {
                gerar();
            }
        });

        gerar();
    });
}
