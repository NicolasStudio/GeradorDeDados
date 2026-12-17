// =========================================================
// Conversor de imagens — conversão real no navegador.
// Decodifica com createImageBitmap/<img>, desenha num canvas e codifica:
//  - PNG, JPEG, WEBP, AVIF: encoder nativo do navegador (canvas.toBlob)
//  - GIF, BMP, TIFF, ICO, CUR, PSD, EPS, SVG: encoders de Js/encoders.js
// =========================================================

const FORMATOS_SAIDA = {
    jpg:  { mime: 'image/jpeg', nativo: true, semAlfa: true, qualidade: true },
    jpeg: { mime: 'image/jpeg', nativo: true, semAlfa: true, qualidade: true },
    png:  { mime: 'image/png', nativo: true },
    webp: { mime: 'image/webp', nativo: true, qualidade: true },
    avif: { mime: 'image/avif', nativo: true, qualidade: true },
    gif:  { mime: 'image/gif', enc: 'encodeGIF' },
    bmp:  { mime: 'image/bmp', enc: 'encodeBMP', semAlfa: true },
    tiff: { mime: 'image/tiff', enc: 'encodeTIFF' },
    tif:  { mime: 'image/tiff', enc: 'encodeTIFF' },
    psd:  { mime: 'image/vnd.adobe.photoshop', enc: 'encodePSD' },
    eps:  { mime: 'application/postscript', enc: 'encodeEPS', semAlfa: true },
    ico:  { mime: 'image/x-icon', especial: 'ico' },
    cur:  { mime: 'image/x-icon', especial: 'cur' },
    svg:  { mime: 'image/svg+xml', especial: 'svg' },
};

const EXTENSOES_IMAGEM = /\.(jpe?g|png|gif|bmp|webp|avif|ico|cur|svg|tiff?|heic|heif|jfif|pjpeg|apng)$/i;

class SimpleImageConverter {
    constructor() {
        this.selectedFiles = [];
        this.selectedFormat = null;
        this.convertedFiles = [];
        this.suporteNativo = {};
        this.init();
    }

    init() {
        this.bindElements();
        this.bindEvents();
        this.detectarSuporte();
    }

    bindElements() {
        this.uploadBox = document.getElementById('uploadBox');
        this.fileInput = document.getElementById('simpleFileInput');
        this.selectedFileRow = document.getElementById('selectedFileRow');
        this.filesPreview = document.getElementById('filesPreview');
        this.previewList = document.getElementById('previewList');
        this.fileName = document.getElementById('fileName');
        this.fileSize = document.getElementById('fileSize');
        this.dropdownToggle = document.getElementById('dropdownToggle');
        this.dropdownMenu = document.getElementById('dropdownMenu');
        this.dropdownItems = document.querySelectorAll('.dropdown-item');
        this.selectedFormatText = document.getElementById('selectedFormatText');
        this.formatSearch = document.getElementById('formatSearch');
        this.progressArea = document.getElementById('progressArea');
        this.progressFill = document.querySelector('.progress-fill');
        this.progressPercentage = document.querySelector('.progress-percentage');
        this.progressFilename = document.querySelector('.progress-filename');
        this.toastContainer = document.getElementById('toastContainer');
        this.downloadModal = document.getElementById('downloadModal');
        this.modalMessage = document.getElementById('modalMessage');
        this.downloadList = document.getElementById('downloadList');
        this.downloadAllBtn = document.getElementById('downloadAllBtn');
        this.qualityField = document.getElementById('qualityField');
        this.qualityInput = document.getElementById('qualityInput');
        this.qualityValue = document.getElementById('qualityValue');
        this.convertMultiBtn = document.getElementById('convertMultiBtn');
    }

    bindEvents() {
        this.uploadBox.addEventListener('click', () => this.fileInput.click());
        this.uploadBox.addEventListener('dragover', e => { e.preventDefault(); this.uploadBox.classList.add('drag-over'); });
        this.uploadBox.addEventListener('dragleave', () => this.uploadBox.classList.remove('drag-over'));
        this.uploadBox.addEventListener('drop', e => { this.uploadBox.classList.remove('drag-over'); this.handleDrop(e); });
        this.fileInput.addEventListener('change', e => this.handleFileSelect(e));

        this.dropdownToggle.addEventListener('click', () => {
            this.dropdownMenu.classList.toggle('show');
            this.dropdownToggle.classList.toggle('active', this.dropdownMenu.classList.contains('show'));
            if (this.dropdownMenu.classList.contains('show')) this.formatSearch?.focus();
        });

        document.addEventListener('click', e => {
            if (!this.dropdownToggle.contains(e.target) && !this.dropdownMenu.contains(e.target)) {
                this.dropdownMenu.classList.remove('show');
                this.dropdownToggle.classList.remove('active');
            }
        });

        this.dropdownItems.forEach(item => {
            item.addEventListener('click', () => {
                if (item.classList.contains('disabled')) {
                    this.showToast(`${item.querySelector('.item-name').textContent} não é suportado como saída neste navegador.`, 'warning');
                    return;
                }
                this.selectFormat(item.dataset.format, item.querySelector('.item-name').textContent);
                this.dropdownMenu.classList.remove('show');
                this.dropdownToggle.classList.remove('active');
            });
        });

        this.formatSearch?.addEventListener('input', e => this.searchFormats(e.target.value));
        this.downloadAllBtn?.addEventListener('click', () => this.downloadAllFiles());
        this.convertMultiBtn?.addEventListener('click', () => this.convert());

        this.qualityInput?.addEventListener('input', () => {
            this.qualityValue.textContent = this.qualityInput.value + '%';
        });

        this.downloadModal.addEventListener('click', e => { if (e.target === this.downloadModal) this.closeModal(); });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && this.downloadModal.classList.contains('show')) this.closeModal();
        });
    }

    // O canvas devolve PNG silenciosamente quando não sabe codificar um tipo:
    // testamos de verdade e desabilitamos o que o navegador não suporta.
    async detectarSuporte() {
        const c = document.createElement('canvas');
        c.width = c.height = 2;
        for (const [fmt, cfg] of Object.entries(FORMATOS_SAIDA)) {
            if (!cfg.nativo) continue;
            const blob = await new Promise(r => c.toBlob(r, cfg.mime, 0.8));
            const ok = !!blob && blob.type === cfg.mime;
            this.suporteNativo[fmt] = ok;
            if (!ok) {
                document.querySelectorAll(`.dropdown-item[data-format="${fmt}"]`).forEach(item => {
                    item.classList.add('disabled');
                    item.querySelector('.item-ext').textContent = 'não suportado';
                    item.title = 'Este navegador não consegue gerar este formato';
                });
            }
        }
    }

    handleDrop(e) {
        e.preventDefault();
        this.addFiles(Array.from(e.dataTransfer.files));
    }

    handleFileSelect(e) {
        this.addFiles(Array.from(e.target.files));
    }

    addFiles(files) {
        const imageFiles = files.filter(f => f.type.startsWith('image/') || EXTENSOES_IMAGEM.test(f.name));

        if (imageFiles.length === 0) {
            this.showToast('Selecione apenas arquivos de imagem.', 'error');
            return;
        }

        this.selectedFiles = imageFiles;
        this.atualizarSelecao();
        this.showToast(`${imageFiles.length} arquivo(s) adicionado(s).`, 'success');
    }

    atualizarSelecao() {
        if (this.selectedFiles.length === 0) {
            this.selectedFileRow.style.display = 'none';
            this.filesPreview.style.display = 'none';
            this.fileInput.value = '';
        } else if (this.selectedFiles.length === 1) {
            this.selectedFileRow.style.display = 'flex';
            this.filesPreview.style.display = 'none';
            const file = this.selectedFiles[0];
            this.fileName.textContent = file.name;
            this.fileSize.textContent = this.formatFileSize(file.size);
        } else {
            this.selectedFileRow.style.display = 'none';
            this.filesPreview.style.display = 'flex';
            this.updatePreviewList();
        }
    }

    updatePreviewList() {
        this.previewList.innerHTML = this.selectedFiles.map((file, index) => `
            <div class="preview-item">
                <span class="file-icon"><i class="fa-regular fa-image"></i></span>
                <span class="file-name">${escaparHtml(file.name)}</span>
                <span class="file-size">${this.formatFileSize(file.size)}</span>
                <button class="remove-file" onclick="simpleConverter.removeFile(${index})" title="Remover">✕</button>
            </div>`).join('');
    }

    removeFile(index) {
        this.selectedFiles.splice(index, 1);
        this.atualizarSelecao();
        this.showToast('Arquivo removido', 'info');
    }

    clearFile() {
        this.selectedFiles = [];
        this.atualizarSelecao();
    }

    clearAllFiles() {
        this.clearFile();
        this.showToast('Todos os arquivos foram removidos', 'info');
    }

    selectFormat(format, formatName) {
        this.selectedFormat = format;
        this.selectedFormatText.textContent = formatName;
        this.dropdownItems.forEach(item => item.classList.toggle('selected', item.dataset.format === format));
        if (this.qualityField) this.qualityField.style.display = FORMATOS_SAIDA[format]?.qualidade ? 'flex' : 'none';
    }

    searchFormats(query) {
        const termo = query.toLowerCase();
        this.dropdownItems.forEach(item => {
            const nome = item.querySelector('.item-name').textContent.toLowerCase();
            const ext = item.dataset.format;
            item.style.display = nome.includes(termo) || ext.includes(termo) ? 'flex' : 'none';
        });
    }

    formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }

    showToast(message, type = 'info') {
        const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };
        const el = document.createElement('div');
        el.className = `toast ${type}`;
        el.innerHTML = `
            <span class="toast-icon"><i class="fa-solid ${icons[type] || icons.info}"></i></span>
            <span class="toast-message"></span>
            <button class="toast-close" onclick="this.parentElement.remove()">×</button>`;
        el.querySelector('.toast-message').textContent = message;
        this.toastContainer.appendChild(el);
        setTimeout(() => el.remove(), 5000);
    }

    // =====================================================
    // Conversão
    // =====================================================
    async convert() {
        if (this.selectedFiles.length === 0) { this.showToast('Selecione uma imagem primeiro!', 'warning'); return; }
        if (!this.selectedFormat) {
            this.showToast('Escolha o formato de saída.', 'warning');
            this.dropdownMenu.classList.add('show');
            return;
        }
        if (this.convertendo) return;
        this.convertendo = true;

        const botoes = document.querySelectorAll('#convertBtn, #convertMultiBtn');
        botoes.forEach(b => b.disabled = true);
        this.progressArea.style.display = 'block';
        this.convertedFiles = [];
        const falhas = [];
        const total = this.selectedFiles.length;

        for (let i = 0; i < total; i++) {
            const file = this.selectedFiles[i];
            this.updateProgress((i / total) * 100, file.name);
            await new Promise(r => setTimeout(r, 30)); // deixa a interface atualizar
            try {
                const blob = await this.converterArquivo(file, this.selectedFormat);
                const nome = file.name.replace(/\.[^/.]+$/, '') + '.' + this.selectedFormat;
                this.convertedFiles.push({ name: nome, size: blob.size, blob, originalName: file.name });
            } catch (e) {
                console.error(e);
                falhas.push({ nome: file.name, motivo: e.message });
            }
        }

        this.updateProgress(100, '');
        setTimeout(() => { this.progressArea.style.display = 'none'; }, 400);
        botoes.forEach(b => b.disabled = false);
        this.convertendo = false;

        falhas.forEach(f => this.showToast(`${f.nome}: ${f.motivo}`, 'error'));
        if (this.convertedFiles.length) this.showDownloadModal(falhas.length);
    }

    async decodificar(file) {
        try {
            const bmp = await createImageBitmap(file);
            return { fonte: bmp, w: bmp.width, h: bmp.height, liberar: () => bmp.close && bmp.close() };
        } catch (e) { /* tenta com <img> (ex.: SVG) */ }

        const url = URL.createObjectURL(file);
        try {
            const img = await new Promise((res, rej) => {
                const im = new Image();
                im.onload = () => res(im);
                im.onerror = () => rej(new Error('formato não suportado pelo navegador como entrada'));
                im.src = url;
            });
            const w = img.naturalWidth || 512, h = img.naturalHeight || 512;
            return { fonte: img, w, h, liberar: () => URL.revokeObjectURL(url) };
        } catch (e) {
            URL.revokeObjectURL(url);
            const ext = (file.name.split('.').pop() || '').toLowerCase();
            if (['heic', 'heif', 'tif', 'tiff', 'psd'].includes(ext)) {
                throw new Error(`o navegador não consegue abrir arquivos .${ext}. Converta a partir de PNG, JPG, WEBP, GIF, BMP ou SVG.`);
            }
            throw new Error('não foi possível ler a imagem (arquivo corrompido ou formato não suportado).');
        }
    }

    desenhar(img, w, h, fundoBranco, caixa) {
        const canvas = document.createElement('canvas');
        canvas.width = caixa ? caixa : w;
        canvas.height = caixa ? caixa : h;
        const ctx = canvas.getContext('2d');
        if (fundoBranco) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        ctx.imageSmoothingQuality = 'high';
        if (caixa) {
            // Encaixa centralizado num quadrado (ícones)
            const esc = Math.min(caixa / w, caixa / h);
            const dw = Math.max(1, Math.round(w * esc)), dh = Math.max(1, Math.round(h * esc));
            ctx.drawImage(img.fonte, Math.floor((caixa - dw) / 2), Math.floor((caixa - dh) / 2), dw, dh);
        } else {
            ctx.drawImage(img.fonte, 0, 0, w, h);
        }
        return canvas;
    }

    canvasParaBlob(canvas, mime, qualidade) {
        return new Promise((res, rej) => canvas.toBlob(b => {
            if (!b) rej(new Error('falha ao gerar a imagem (talvez seja grande demais).'));
            else if (b.type !== mime) rej(new Error(`este navegador não gera ${mime}.`));
            else res(b);
        }, mime, qualidade));
    }

    async converterArquivo(file, formato) {
        const cfg = FORMATOS_SAIDA[formato];
        if (!cfg) throw new Error(`formato .${formato} não suportado.`);
        const img = await this.decodificar(file);
        try {
            const { w, h } = img;
            const qualidade = (parseInt(this.qualityInput?.value, 10) || 92) / 100;

            if (cfg.nativo) {
                const canvas = this.desenhar(img, w, h, cfg.semAlfa);
                return await this.canvasParaBlob(canvas, cfg.mime, cfg.qualidade ? qualidade : undefined);
            }

            if (cfg.enc) {
                const canvas = this.desenhar(img, w, h, cfg.semAlfa);
                const rgba = canvas.getContext('2d').getImageData(0, 0, w, h).data;
                return new Blob([ImageEncoders[cfg.enc](rgba, w, h)], { type: cfg.mime });
            }

            if (cfg.especial === 'ico') {
                const maior = Math.max(w, h);
                const tamanhos = [16, 24, 32, 48, 64, 128, 256].filter(s => s <= Math.max(maior, 32));
                const imagens = [];
                for (const s of tamanhos) {
                    const png = await this.canvasParaBlob(this.desenhar(img, w, h, false, s), 'image/png');
                    imagens.push({ w: s, h: s, dados: new Uint8Array(await png.arrayBuffer()) });
                }
                return new Blob([ImageEncoders.encodeIconContainer(imagens, 1)], { type: cfg.mime });
            }

            if (cfg.especial === 'cur') {
                const s = 32;
                const rgba = this.desenhar(img, w, h, false, s).getContext('2d').getImageData(0, 0, s, s).data;
                const dib = ImageEncoders.encodeDIB(rgba, s, s);
                return new Blob([ImageEncoders.encodeIconContainer([{ w: s, h: s, dados: dib }], 2, [0, 0])], { type: cfg.mime });
            }

            if (cfg.especial === 'svg') {
                // SVG com a imagem rasterizada incorporada (não é vetorização)
                const png = await this.canvasParaBlob(this.desenhar(img, w, h, false), 'image/png');
                const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(png); });
                const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n  <image width="${w}" height="${h}" href="${b64}" xlink:href="${b64}"/>\n</svg>\n`;
                return new Blob([svg], { type: cfg.mime });
            }
            throw new Error('formato sem conversor.');
        } finally {
            img.liberar();
        }
    }

    updateProgress(percentage, filename) {
        this.progressFill.style.width = `${percentage}%`;
        this.progressPercentage.textContent = `${Math.round(percentage)}%`;
        this.progressFilename.textContent = filename ? `Convertendo: ${filename}` : 'Concluído';
    }

    showDownloadModal(qtdFalhas = 0) {
        this.modalMessage.textContent = `${this.convertedFiles.length} arquivo(s) convertido(s) para ${this.selectedFormat.toUpperCase()}` +
            (qtdFalhas ? ` · ${qtdFalhas} falha(s), veja os avisos.` : '.');

        this.downloadList.innerHTML = this.convertedFiles.map((file, index) => `
            <div class="download-item">
                <span class="download-icon"><i class="fa-regular fa-file-image"></i></span>
                <div class="download-info">
                    <span class="download-name">${escaparHtml(file.name)}</span>
                    <span class="download-size">${this.formatFileSize(file.size)}</span>
                </div>
                <button class="download-btn" onclick="simpleConverter.downloadFile(${index})">Baixar</button>
            </div>`).join('');

        this.downloadModal.classList.add('show');
    }

    downloadFile(index) {
        const file = this.convertedFiles[index];
        const url = URL.createObjectURL(file.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    }

    downloadAllFiles() {
        this.convertedFiles.forEach((_, index) => setTimeout(() => this.downloadFile(index), index * 400));
    }

    closeModal() {
        this.downloadModal.classList.remove('show');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.simpleConverter = new SimpleImageConverter();
});
