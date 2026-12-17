// =========================================================
// Shell compartilhado: navegação lateral, tema, toasts e cópia.
// =========================================================

const FERRAMENTAS = [
    { grupo: 'Dados de teste', itens: [
        { id: 'pessoas', nome: 'Gerador de Pessoas', icone: 'fa-solid fa-id-card', href: 'gerarPessoas.html',
          desc: 'Perfis fictícios com CPF, RG, CNPJ, endereço e contato válidos. Gera em lote com exportação CSV/JSON.' },
        { id: 'senha', nome: 'Gerador de Senhas', icone: 'fa-solid fa-key', href: 'gerarSenha.html',
          desc: 'Senhas criptograficamente aleatórias, com medidor de força e geração em lote.' },
    ]},
    { grupo: 'Texto e datas', itens: [
        { id: 'caracteres', nome: 'Contador de Caracteres', icone: 'fa-solid fa-text-height', href: 'contadorCaractere.html',
          desc: 'Caracteres, palavras, linhas, frases e bytes, com limites para validar campos.' },
        { id: 'datas', nome: 'Calculadora de Datas', icone: 'fa-solid fa-calendar-days', href: 'contadorData.html',
          desc: 'Intervalo entre datas, dias úteis, anos bissextos e soma/subtração de dias.' },
        { id: 'corretor', nome: 'Corretor de Texto', icone: 'fa-solid fa-spell-check', href: 'corrigirTexto.html',
          desc: 'Correção ortográfica e gramatical em português e transformações de texto.' },
    ]},
    { grupo: 'Arquivos', itens: [
        { id: 'leitor', nome: 'Leitor de PDF', icone: 'fa-solid fa-book-open-reader', href: 'leitorPDF.html',
          desc: 'Extrai o texto de um PDF e lê em voz alta.' },
        { id: 'conversorPdf', nome: 'Conversor de PDF', icone: 'fa-solid fa-file-pdf', href: 'conversorPDF.html',
          desc: 'PDF para imagens e imagens para PDF.' },
        { id: 'base64', nome: 'Conversor Base64', icone: 'fa-solid fa-code', href: 'base64.html',
          desc: 'Base64 para PDF, TXT ou arquivo original (com detecção automática), e arquivo/texto para Base64.' },
        { id: 'conversorImagem', nome: 'Conversor de Imagens', icone: 'fa-solid fa-image', href: 'conversorImagem.html',
          desc: 'Converte imagens entre PNG, JPG, WEBP e outros formatos.' },
    ]},
];

// ---------- Sidebar ----------
function renderizarSidebar() {
    const aside = document.getElementById('sidebar');
    if (!aside) return;
    const atual = document.body.dataset.page || '';

    let html = `
        <a class="brand" href="index.html">
            <span class="brand-mark"><i class="fa-solid fa-toolbox"></i></span>
            <span>
                <div class="brand-name">Work Tools</div>
                <div class="brand-sub">Utilitários para testes</div>
            </span>
        </a>
        <nav>
            <a class="nav-link ${atual === 'home' ? 'active' : ''}" href="index.html">
                <i class="fa-solid fa-house"></i> Início
            </a>`;

    FERRAMENTAS.forEach(secao => {
        html += `<div class="nav-section"><div class="nav-label">${secao.grupo}</div>`;
        secao.itens.forEach(f => {
            html += `<a class="nav-link ${atual === f.id ? 'active' : ''}" href="${f.href}">
                        <i class="${f.icone}"></i> ${f.nome}
                     </a>`;
        });
        html += `</div>`;
    });

    html += `</nav>
        <div class="sidebar-footer">Dados fictícios, apenas para testes.</div>`;
    aside.innerHTML = html;

    const backdrop = document.createElement('div');
    backdrop.className = 'sidebar-backdrop';
    backdrop.addEventListener('click', () => document.body.classList.remove('nav-open'));
    document.body.appendChild(backdrop);
}

// ---------- Tema ----------
function alternarTema() {
    const root = document.documentElement;
    const novo = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.classList.add('theme-transition');
    root.setAttribute('data-theme', novo);
    try { localStorage.setItem('theme', novo); } catch (e) { /* ignora */ }
    setTimeout(() => root.classList.remove('theme-transition'), 300);
}

// ---------- Toasts ----------
function toast(mensagem, tipo = 'success', duracao = 2600) {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
        stack = document.createElement('div');
        stack.className = 'toast-stack';
        stack.setAttribute('role', 'status');
        stack.setAttribute('aria-live', 'polite');
        document.body.appendChild(stack);
    }
    const icones = {
        success: 'fa-circle-check', error: 'fa-circle-xmark',
        warning: 'fa-triangle-exclamation', info: 'fa-circle-info'
    };
    const el = document.createElement('div');
    el.className = `toast-item ${tipo}`;
    el.innerHTML = `<i class="fa-solid ${icones[tipo] || icones.info}"></i><span></span>`;
    el.querySelector('span').textContent = mensagem;
    stack.appendChild(el);
    setTimeout(() => {
        el.classList.add('out');
        setTimeout(() => el.remove(), 200);
    }, duracao);
}

// ---------- Copiar para a área de transferência ----------
// Funciona também abrindo os arquivos direto do disco (file://),
// onde a Clipboard API às vezes não está disponível.
async function copiarTexto(texto, botao, mensagem = 'Copiado!') {
    if (!texto) {
        toast('Nada para copiar.', 'warning');
        return false;
    }
    let ok = false;
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(texto);
            ok = true;
        }
    } catch (e) { /* cai no fallback */ }

    if (!ok) {
        const ta = document.createElement('textarea');
        ta.value = texto;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        ta.remove();
    }

    if (ok) {
        if (botao) feedbackBotao(botao);
        toast(mensagem, 'success', 1600);
    } else {
        toast('Não foi possível copiar. Use Ctrl+C.', 'error');
    }
    return ok;
}

function feedbackBotao(botao) {
    if (botao._feedback) clearTimeout(botao._feedback);
    if (!botao.dataset.html) botao.dataset.html = botao.innerHTML;
    const soIcone = botao.classList.contains('icon-btn');
    botao.innerHTML = soIcone ? '<i class="fa-solid fa-check"></i>' : '<i class="fa-solid fa-check"></i> Copiado';
    botao.classList.add('is-success');
    botao._feedback = setTimeout(() => {
        botao.innerHTML = botao.dataset.html;
        delete botao.dataset.html;
        botao.classList.remove('is-success');
    }, 1400);
}

// ---------- Download de arquivo de texto ----------
function baixarArquivo(conteudo, nome, tipo = 'text/plain;charset=utf-8') {
    const blob = new Blob([conteudo], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escaparHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Preenche visualmente o trilho dos <input type="range" class="range">
function atualizarRange(input) {
    const min = parseFloat(input.min) || 0;
    const max = parseFloat(input.max) || 100;
    const pct = ((parseFloat(input.value) - min) / (max - min)) * 100;
    input.style.setProperty('--fill', pct + '%');
}

// Compatibilidade com o código antigo
function retornar() { window.location.href = 'index.html'; }

document.addEventListener('DOMContentLoaded', () => {
    renderizarSidebar();

    document.querySelectorAll('#toggleTheme, [data-action="theme"]').forEach(btn =>
        btn.addEventListener('click', alternarTema));

    document.querySelectorAll('[data-action="menu"]').forEach(btn =>
        btn.addEventListener('click', () => document.body.classList.toggle('nav-open')));

    document.querySelectorAll('input[type="range"].range').forEach(r => {
        atualizarRange(r);
        r.addEventListener('input', () => atualizarRange(r));
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') document.body.classList.remove('nav-open');
    });
});
