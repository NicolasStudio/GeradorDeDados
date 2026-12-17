// =========================================================
// Conversor Base64
// =========================================================

// ---------- Funções puras ----------

// Limpa e valida: aceita data URI, espaços/quebras de linha e Base64 URL-safe
function limparBase64(entrada) {
    let s = String(entrada || '').trim();
    let mimeDataUri = null;
    const m = /^data:([^;,]*)(?:;[^,]*)?;base64,/i.exec(s);
    if (m) { mimeDataUri = m[1] || null; s = s.slice(m[0].length); }
    s = s.replace(/^["']|["']$/g, '');          // aspas de JSON copiadas junto
    s = s.replace(/\\[rn]/g, '');               // \n literais vindos de JSON/log
    s = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (!s) return { erro: 'vazio' };
    const invalido = s.search(/[^A-Za-z0-9+/=]/);
    if (invalido >= 0) return { erro: `Caractere inválido "${s[invalido]}" na posição ${invalido + 1}.` };
    if (/=[^=]/.test(s) || /={3,}$/.test(s)) return { erro: 'Sinal "=" fora do final do texto.' };
    s = s.replace(/=+$/, '');
    if (s.length % 4 === 1) return { erro: 'Tamanho inválido: o Base64 parece estar truncado (faltam caracteres).' };
    s += '='.repeat((4 - s.length % 4) % 4);
    return { b64: s, mimeDataUri };
}

function base64ParaBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
}

function bytesParaBase64(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
}

function pareceTexto(bytes) {
    try {
        const t = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, 65536));
        const controle = (t.match(/[\x00-\x08\x0E-\x1F\x7F]/g) || []).length;
        return controle <= t.length * 0.01;
    } catch (e) { return false; }
}

// Identifica o tipo pelo conteúdo ("magic bytes")
function detectarTipo(bytes) {
    const b = i => bytes[i];
    const asc = (i, n) => String.fromCharCode(...bytes.subarray(i, i + n));
    const T = (ext, mime, nome) => ({ ext, mime, nome });
    if (asc(0, 5) === '%PDF-') return T('pdf', 'application/pdf', 'PDF');
    if (b(0) === 0x89 && asc(1, 3) === 'PNG') return T('png', 'image/png', 'Imagem PNG');
    if (b(0) === 0xFF && b(1) === 0xD8 && b(2) === 0xFF) return T('jpg', 'image/jpeg', 'Imagem JPEG');
    if (asc(0, 4) === 'GIF8') return T('gif', 'image/gif', 'Imagem GIF');
    if (asc(0, 4) === 'RIFF' && asc(8, 4) === 'WEBP') return T('webp', 'image/webp', 'Imagem WEBP');
    if (asc(0, 2) === 'BM' && bytes.length > 26) return T('bmp', 'image/bmp', 'Imagem BMP');
    if (asc(0, 4) === 'II*\0' || asc(0, 4) === 'MM\0*') return T('tiff', 'image/tiff', 'Imagem TIFF');
    if (b(0) === 0 && b(1) === 0 && b(2) === 1 && b(3) === 0) return T('ico', 'image/x-icon', 'Ícone ICO');
    if (asc(4, 4) === 'ftyp') {
        const marca = asc(8, 4);
        if (marca === 'avif') return T('avif', 'image/avif', 'Imagem AVIF');
        if (/hei[cx]|mif1/.test(marca)) return T('heic', 'image/heic', 'Imagem HEIC');
        return T('mp4', 'video/mp4', 'Vídeo MP4');
    }
    if (asc(0, 4) === 'PK\x03\x04') {
        const inicio = asc(0, Math.min(bytes.length, 4000));
        if (inicio.includes('word/')) return T('docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Documento Word (DOCX)');
        if (inicio.includes('xl/')) return T('xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Planilha Excel (XLSX)');
        if (inicio.includes('ppt/')) return T('pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'Apresentação (PPTX)');
        return T('zip', 'application/zip', 'Arquivo ZIP');
    }
    if (b(0) === 0xD0 && b(1) === 0xCF && b(2) === 0x11 && b(3) === 0xE0) return T('doc', 'application/msword', 'Documento Office antigo (DOC/XLS)');
    if (b(0) === 0x1F && b(1) === 0x8B) return T('gz', 'application/gzip', 'Arquivo GZIP');
    if (asc(0, 4) === 'Rar!') return T('rar', 'application/vnd.rar', 'Arquivo RAR');
    if (asc(0, 3) === 'ID3' || (b(0) === 0xFF && (b(1) & 0xE0) === 0xE0)) return T('mp3', 'audio/mpeg', 'Áudio MP3');
    if (asc(0, 4) === 'OggS') return T('ogg', 'audio/ogg', 'Áudio OGG');
    if (asc(0, 4) === '%!PS') return T('eps', 'application/postscript', 'PostScript/EPS');

    if (pareceTexto(bytes)) {
        const txt = new TextDecoder().decode(bytes.subarray(0, 4096)).replace(/^﻿/, '').trimStart();
        if (/^<svg[\s>]/i.test(txt) || (/^<\?xml/i.test(txt) && txt.includes('<svg'))) return T('svg', 'image/svg+xml', 'Imagem SVG');
        if (/^<\?xml|^<[a-zA-Z][\w:.-]*[\s>]/.test(txt) && !/^<!doctype html|^<html/i.test(txt)) return T('xml', 'application/xml', 'XML');
        if (/^<!doctype html|^<html/i.test(txt)) return T('html', 'text/html', 'HTML');
        if (/^[[{]/.test(txt)) {
            try { JSON.parse(new TextDecoder().decode(bytes)); return T('json', 'application/json', 'JSON'); } catch (e) { /* não é JSON */ }
        }
        return T('txt', 'text/plain', 'Texto');
    }
    return T('bin', 'application/octet-stream', 'Binário desconhecido');
}

const formatarBytes = n => n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`;

if (typeof module !== 'undefined') module.exports = { limparBase64, base64ParaBytes, bytesParaBase64, detectarTipo, pareceTexto };

// =========================================================
// Interface
// =========================================================
if (typeof document !== 'undefined') {
    const $ = id => document.getElementById(id);
    let atual = null;      // { bytes, blob, ext, mime, url, texto, b64 }

    function nomePadrao() {
        const d = new Date(), p = n => String(n).padStart(2, '0');
        return `arquivo-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
    }

    function atualizarStatus() {
        const bar = $('statusBar'), st = $('status');
        const valor = $('entrada').value;
        bar.classList.remove('ok', 'erro');
        if (!valor.trim()) { st.className = 'muted'; st.textContent = 'Aguardando conteúdo'; return; }
        const r = limparBase64(valor);
        if (r.erro) { bar.classList.add('erro'); st.className = ''; st.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> ${escaparHtml(r.erro)}`; return; }
        try {
            const bytes = base64ParaBytes(r.b64);
            const tipo = detectarTipo(bytes);
            bar.classList.add('ok');
            st.className = '';
            st.innerHTML = `<i class="fa-solid fa-circle-check"></i> Base64 válido · ${formatarBytes(bytes.length)} · <span class="badge success">${escaparHtml(tipo.nome)}</span>`;
        } catch (e) {
            bar.classList.add('erro'); st.className = ''; st.textContent = 'Base64 inválido.';
        }
    }

    function converter() {
        const r = limparBase64($('entrada').value);
        if (r.erro) {
            toast(r.erro === 'vazio' ? 'Cole um Base64 primeiro.' : r.erro, r.erro === 'vazio' ? 'warning' : 'error');
            $('entrada').focus();
            return;
        }
        let bytes;
        try { bytes = base64ParaBytes(r.b64); } catch (e) { toast('Base64 inválido.', 'error'); return; }

        const detectado = detectarTipo(bytes);
        const saida = document.querySelector('input[name="saida"]:checked').value;
        let alvo = detectado;
        const avisos = [];

        if (saida === 'pdf') {
            alvo = { ext: 'pdf', mime: 'application/pdf', nome: 'PDF' };
            if (detectado.ext !== 'pdf') avisos.push(`O conteúdo não parece ser um PDF (detectado: <strong>${escaparHtml(detectado.nome)}</strong>). O arquivo pode não abrir. Tente "Automático".`);
        } else if (saida === 'txt') {
            alvo = { ext: 'txt', mime: 'text/plain', nome: 'Texto' };
            if (!pareceTexto(bytes)) avisos.push(`O conteúdo parece ser binário (detectado: <strong>${escaparHtml(detectado.nome)}</strong>), então o texto vai sair ilegível. Tente "Automático"${detectado.ext === 'pdf' ? ' ou "PDF"' : ''}.`);
        }

        let texto = null;
        let blob;
        if (alvo.ext === 'txt' || ['json', 'xml', 'html', 'svg'].includes(alvo.ext)) {
            texto = pareceTexto(bytes) ? new TextDecoder('utf-8').decode(bytes) : new TextDecoder('latin1').decode(bytes);
            texto = texto.replace(/^﻿/, '');
        }
        if (alvo.ext === 'txt') blob = new Blob([texto], { type: 'text/plain;charset=utf-8' });
        else blob = new Blob([bytes], { type: alvo.mime });

        abrirModal({ bytes, blob, ext: alvo.ext, mime: alvo.mime, nomeTipo: alvo.nome, detectado, texto, b64: r.b64, avisos });
    }

    function abrirModal(dados) {
        fecharModal(true);
        atual = dados;
        atual.url = URL.createObjectURL(dados.blob);

        $('modalTitulo').innerHTML = dados.avisos.length
            ? '<i class="fa-solid fa-triangle-exclamation" style="color: var(--warning)"></i> Arquivo gerado com avisos'
            : '<i class="fa-solid fa-circle-check"></i> Arquivo pronto';
        $('modalAviso').innerHTML = dados.avisos.map(a => `<div class="alert warning"><i class="fa-solid fa-triangle-exclamation"></i><span>${a}</span></div>`).join('');
        $('nomeArquivo').value = nomePadrao();
        $('extArquivo').textContent = '.' + dados.ext;
        $('modalMeta').innerHTML = `
            <span class="badge accent">${escaparHtml(dados.nomeTipo)}</span>
            <span class="badge">${formatarBytes(dados.blob.size)}</span>
            ${dados.detectado.ext !== dados.ext ? `<span class="badge">Conteúdo detectado: ${escaparHtml(dados.detectado.nome)}</span>` : ''}`;

        const prev = $('modalPreview');
        const ehImagem = /^image\/(png|jpeg|gif|webp|bmp|svg\+xml|x-icon|avif)$/.test(dados.mime);
        if (dados.ext === 'pdf' && dados.detectado.ext === 'pdf') {
            prev.innerHTML = `<iframe src="${atual.url}" title="Pré-visualização do PDF"></iframe>`;
        } else if (ehImagem) {
            prev.innerHTML = `<img src="${atual.url}" alt="Pré-visualização">`;
        } else if (dados.texto !== null) {
            prev.innerHTML = '<textarea class="input" readonly spellcheck="false"></textarea>';
            const t = dados.texto;
            prev.querySelector('textarea').value = t.length > 500000 ? t.slice(0, 500000) + '\n\n… (pré-visualização cortada; o arquivo baixado está completo)' : t;
        } else {
            prev.innerHTML = '<div class="empty"><i class="fa-regular fa-file"></i>Sem pré-visualização para este tipo de arquivo.</div>';
        }

        $('btnCopiarTexto').classList.toggle('hidden', dados.texto === null);
        $('btnAbrir').classList.toggle('hidden', !(dados.ext === 'pdf' || ehImagem));
        $('modal').classList.add('show');
        $('btnBaixar').focus();
    }

    function fecharModal(silencioso) {
        $('modal').classList.remove('show');
        if (atual?.url) {
            const url = atual.url;
            setTimeout(() => URL.revokeObjectURL(url), silencioso ? 0 : 1000);
        }
        $('modalPreview').innerHTML = '';
        atual = null;
    }

    function nomeFinal(ext) {
        const base = ($('nomeArquivo').value.trim() || nomePadrao()).replace(/[\\/:*?"<>|]/g, '_');
        return base.toLowerCase().endsWith('.' + ext) ? base : `${base}.${ext}`;
    }

    // ---------- Codificar ----------
    let origemCodificar = null; // { bytes, mime, nome }

    function atualizarSaidaB64() {
        if (!origemCodificar) { $('saidaB64').value = ''; $('saidaInfo').textContent = ''; return; }
        const b64 = bytesParaBase64(origemCodificar.bytes);
        const prefixo = $('optDataUri').checked ? `data:${origemCodificar.mime || 'application/octet-stream'};base64,` : '';
        $('saidaB64').value = prefixo + b64;
        $('saidaInfo').textContent = `${(prefixo.length + b64.length).toLocaleString('pt-BR')} caracteres · origem: ${origemCodificar.nome} (${formatarBytes(origemCodificar.bytes.length)})`;
    }

    async function carregarArquivo(file) {
        if (!file) return;
        const bytes = new Uint8Array(await file.arrayBuffer());
        origemCodificar = { bytes, mime: file.type || detectarTipo(bytes).mime, nome: file.name };
        $('arquivoInfo').innerHTML = `<strong>${escaparHtml(file.name)}</strong> · ${formatarBytes(file.size)}`;
        $('textoOrigem').value = '';
        atualizarSaidaB64();
    }

    document.addEventListener('DOMContentLoaded', () => {
        // Modo
        document.querySelectorAll('input[name="modo"]').forEach(r => r.addEventListener('change', () => {
            const dec = document.querySelector('input[name="modo"]:checked').value === 'decodificar';
            $('painelDecodificar').classList.toggle('hidden', !dec);
            $('painelCodificar').classList.toggle('hidden', dec);
        }));

        // Decodificar
        let timer;
        $('entrada').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(atualizarStatus, 150); });
        $('entrada').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); converter(); } });
        $('btnConverter').addEventListener('click', converter);
        $('btnLimpar').addEventListener('click', () => { $('entrada').value = ''; atualizarStatus(); $('entrada').focus(); });
        $('btnColar').addEventListener('click', async () => {
            try { $('entrada').value = await navigator.clipboard.readText(); atualizarStatus(); }
            catch (e) { toast('O navegador bloqueou a leitura. Use Ctrl+V no campo.', 'warning'); $('entrada').focus(); }
        });

        // Modal
        $('modalFechar').addEventListener('click', () => fecharModal());
        $('modal').addEventListener('click', e => { if (e.target === $('modal')) fecharModal(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('modal').classList.contains('show')) fecharModal(); });
        $('btnBaixar').addEventListener('click', () => {
            if (!atual) return;
            baixarArquivo(atual.blob, nomeFinal(atual.ext), atual.blob.type);
            toast('Download iniciado.');
        });
        $('btnBaixarOriginal').addEventListener('click', () => {
            if (!atual) return;
            const base = ($('nomeArquivo').value.trim() || nomePadrao()).replace(/[\\/:*?"<>|]/g, '_');
            baixarArquivo(atual.b64, `${base}.base64.txt`);
        });
        $('btnAbrir').addEventListener('click', () => { if (atual) window.open(atual.url, '_blank'); });
        $('btnCopiarTexto').addEventListener('click', e => { if (atual?.texto != null) copiarTexto(atual.texto, e.currentTarget, 'Texto copiado'); });

        // Codificar
        const drop = $('dropArquivo');
        drop.addEventListener('click', () => $('inputArquivo').click());
        drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('drag-over'); });
        drop.addEventListener('dragleave', () => drop.classList.remove('drag-over'));
        drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('drag-over'); carregarArquivo(e.dataTransfer.files[0]); });
        $('inputArquivo').addEventListener('change', e => carregarArquivo(e.target.files[0]));
        $('textoOrigem').addEventListener('input', () => {
            const t = $('textoOrigem').value;
            origemCodificar = t ? { bytes: new TextEncoder().encode(t), mime: 'text/plain;charset=utf-8', nome: 'texto digitado' } : null;
            $('arquivoInfo').textContent = 'PDF, imagem, TXT, qualquer arquivo';
            $('inputArquivo').value = '';
            atualizarSaidaB64();
        });
        $('optDataUri').addEventListener('change', atualizarSaidaB64);
        $('btnCopiarB64').addEventListener('click', e => copiarTexto($('saidaB64').value, e.currentTarget, 'Base64 copiado'));
        $('btnBaixarB64').addEventListener('click', () => {
            if (!$('saidaB64').value) { toast('Nada para baixar ainda.', 'warning'); return; }
            const base = origemCodificar?.nome && origemCodificar.nome !== 'texto digitado' ? origemCodificar.nome : 'texto';
            baixarArquivo($('saidaB64').value, `${base}.base64.txt`);
        });
    });
}
