// =========================================================
// Codificadores de imagem escritos em JS puro.
// Recebem pixels RGBA (como em ImageData) e devolvem Uint8Array.
// O navegador só codifica PNG/JPEG/WEBP nativamente; os demais ficam aqui.
// =========================================================
(function (global) {

    // ---------- Utilitário de escrita binária ----------
    class Escritor {
        constructor(tamanho) { this.buf = new Uint8Array(tamanho); this.dv = new DataView(this.buf.buffer); this.p = 0; }
        u8(v) { this.buf[this.p++] = v; }
        u16le(v) { this.dv.setUint16(this.p, v, true); this.p += 2; }
        u32le(v) { this.dv.setUint32(this.p, v, true); this.p += 4; }
        u16be(v) { this.dv.setUint16(this.p, v, false); this.p += 2; }
        u32be(v) { this.dv.setUint32(this.p, v, false); this.p += 4; }
        bytes(arr) { this.buf.set(arr, this.p); this.p += arr.length; }
        ascii(s) { for (let i = 0; i < s.length; i++) this.u8(s.charCodeAt(i)); }
    }

    // ---------- BMP (24 bits, sem transparência) ----------
    function encodeBMP(rgba, w, h) {
        const linha = Math.ceil(w * 3 / 4) * 4;
        const tamDados = linha * h;
        const e = new Escritor(54 + tamDados);
        e.ascii('BM'); e.u32le(54 + tamDados); e.u32le(0); e.u32le(54);
        e.u32le(40); e.u32le(w); e.u32le(h); e.u16le(1); e.u16le(24); e.u32le(0);
        e.u32le(tamDados); e.u32le(2835); e.u32le(2835); e.u32le(0); e.u32le(0);
        for (let y = h - 1; y >= 0; y--) {           // BMP grava de baixo para cima
            const ini = e.p;
            for (let x = 0; x < w; x++) {
                const i = (y * w + x) * 4;
                e.u8(rgba[i + 2]); e.u8(rgba[i + 1]); e.u8(rgba[i]);
            }
            e.p = ini + linha;
        }
        return e.buf;
    }

    // DIB 32 bits + máscara AND (formato usado dentro de .ico/.cur)
    function encodeDIB(rgba, w, h) {
        const mascLinha = Math.ceil(w / 32) * 4;
        const e = new Escritor(40 + w * h * 4 + mascLinha * h);
        e.u32le(40); e.u32le(w); e.u32le(h * 2); e.u16le(1); e.u16le(32); e.u32le(0);
        e.u32le(w * h * 4); e.u32le(0); e.u32le(0); e.u32le(0); e.u32le(0);
        for (let y = h - 1; y >= 0; y--) {
            for (let x = 0; x < w; x++) {
                const i = (y * w + x) * 4;
                e.u8(rgba[i + 2]); e.u8(rgba[i + 1]); e.u8(rgba[i]); e.u8(rgba[i + 3]);
            }
        }
        // Máscara AND: zeros (a transparência vem do canal alfa)
        return e.buf;
    }

    // ---------- ICO / CUR ----------
    // imagens: [{ w, h, dados: Uint8Array }] (dados = PNG ou DIB)
    function encodeIconContainer(imagens, tipo /* 1 = ico, 2 = cur */, hotspot = [0, 0]) {
        const cab = 6 + 16 * imagens.length;
        const total = cab + imagens.reduce((s, im) => s + im.dados.length, 0);
        const e = new Escritor(total);
        e.u16le(0); e.u16le(tipo); e.u16le(imagens.length);
        let offset = cab;
        imagens.forEach(im => {
            e.u8(im.w >= 256 ? 0 : im.w); e.u8(im.h >= 256 ? 0 : im.h); e.u8(0); e.u8(0);
            if (tipo === 2) { e.u16le(hotspot[0]); e.u16le(hotspot[1]); }
            else { e.u16le(1); e.u16le(32); }
            e.u32le(im.dados.length); e.u32le(offset);
            offset += im.dados.length;
        });
        imagens.forEach(im => e.bytes(im.dados));
        return e.buf;
    }

    // ---------- TIFF (baseline, RGBA 8 bits, sem compressão) ----------
    function encodeTIFF(rgba, w, h) {
        const nTags = 14;
        const ifd = 8;
        const ifdTam = 2 + nTags * 12 + 4;
        const offBits = ifd + ifdTam;           // 4 × SHORT
        const offXRes = offBits + 8;            // RATIONAL
        const offYRes = offXRes + 8;
        const offDados = offYRes + 8;
        const tamDados = w * h * 4;
        const e = new Escritor(offDados + tamDados);
        e.ascii('II'); e.u16le(42); e.u32le(ifd);
        e.u16le(nTags);
        const tag = (id, tipo, n, valor) => {
            e.u16le(id); e.u16le(tipo); e.u32le(n);
            if (tipo === 3 && n === 1) { e.u16le(valor); e.u16le(0); } else e.u32le(valor);
        };
        tag(256, 4, 1, w);                 // ImageWidth
        tag(257, 4, 1, h);                 // ImageLength
        tag(258, 3, 4, offBits);           // BitsPerSample 8,8,8,8
        tag(259, 3, 1, 1);                 // Compression: nenhuma
        tag(262, 3, 1, 2);                 // Photometric: RGB
        tag(273, 4, 1, offDados);          // StripOffsets
        tag(277, 3, 1, 4);                 // SamplesPerPixel
        tag(278, 4, 1, h);                 // RowsPerStrip
        tag(279, 4, 1, tamDados);          // StripByteCounts
        tag(282, 5, 1, offXRes);           // XResolution
        tag(283, 5, 1, offYRes);           // YResolution
        tag(284, 3, 1, 1);                 // PlanarConfiguration: contíguo
        tag(296, 3, 1, 2);                 // ResolutionUnit: polegada
        tag(338, 3, 1, 2);                 // ExtraSamples: alfa não associado
        e.u32le(0);                        // fim da lista de IFDs
        for (let i = 0; i < 4; i++) e.u16le(8);
        e.u32le(72); e.u32le(1); e.u32le(72); e.u32le(1);
        e.bytes(rgba.subarray ? rgba.subarray(0, tamDados) : rgba);
        return e.buf;
    }

    // ---------- PSD (Photoshop, imagem achatada, sem compressão) ----------
    function encodePSD(rgba, w, h) {
        const canais = 4;
        const e = new Escritor(26 + 4 + 4 + 4 + 2 + w * h * canais);
        e.ascii('8BPS'); e.u16be(1); for (let i = 0; i < 6; i++) e.u8(0);
        e.u16be(canais); e.u32be(h); e.u32be(w); e.u16be(8); e.u16be(3); // RGB
        e.u32be(0);   // color mode data
        e.u32be(0);   // image resources
        e.u32be(0);   // layers/masks
        e.u16be(0);   // dados brutos
        const n = w * h;
        for (let c = 0; c < canais; c++) {        // planar: R..., G..., B..., A...
            for (let i = 0; i < n; i++) e.u8(rgba[i * 4 + c]);
        }
        return e.buf;
    }

    // ---------- EPS (PostScript com imagem RGB em hexadecimal) ----------
    function encodeEPS(rgba, w, h) {
        const hex = '0123456789abcdef';
        const cab = `%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 ${w} ${h}\n%%HiResBoundingBox: 0 0 ${w} ${h}\n%%Creator: Work Tools\n%%LanguageLevel: 2\n%%Pages: 1\n%%EndComments\n` +
            `gsave\n/DeviceRGB setcolorspace\n${w} ${h} scale\n` +
            `<< /ImageType 1 /Width ${w} /Height ${h} /BitsPerComponent 8 /Decode [0 1 0 1 0 1] ` +
            `/ImageMatrix [${w} 0 0 -${h} 0 ${h}] /DataSource currentfile /ASCIIHexDecode filter >> image\n`;
        const rod = '>\ngrestore\nshowpage\n%%EOF\n';
        const n = w * h;
        const linhas = Math.ceil(n * 6 / 72);
        const e = new Escritor(cab.length + n * 6 + linhas + rod.length);
        e.ascii(cab);
        let col = 0;
        for (let i = 0; i < n; i++) {
            for (let c = 0; c < 3; c++) {
                const v = rgba[i * 4 + c];
                e.u8(hex.charCodeAt(v >> 4)); e.u8(hex.charCodeAt(v & 15));
            }
            col += 6;
            if (col >= 72) { e.u8(10); col = 0; }
        }
        e.ascii(rod);
        return e.buf.subarray(0, e.p);
    }

    // ---------- GIF (paleta de até 256 cores, median cut + LZW) ----------
    function quantizar(rgba, maxCores) {
        const n = rgba.length / 4;

        // Se a imagem já tem poucas cores, usa a paleta exata
        const exatas = new Map();
        for (let i = 0; i < n && exatas.size <= maxCores; i++) {
            if (rgba[i * 4 + 3] < 128) continue;
            const k = (rgba[i * 4] << 16) | (rgba[i * 4 + 1] << 8) | rgba[i * 4 + 2];
            if (!exatas.has(k)) exatas.set(k, exatas.size);
        }
        if (exatas.size <= maxCores) {
            const paleta = [...exatas.keys()].map(k => [k >> 16, (k >> 8) & 255, k & 255]);
            return { paleta, mapear: (r, g, b) => exatas.get((r << 16) | (g << 8) | b) };
        }

        // Histograma em 5 bits por canal
        const hist = new Uint32Array(32768);
        for (let i = 0; i < n; i++) {
            if (rgba[i * 4 + 3] < 128) continue;
            hist[((rgba[i * 4] >> 3) << 10) | ((rgba[i * 4 + 1] >> 3) << 5) | (rgba[i * 4 + 2] >> 3)]++;
        }
        const baldes = [];
        for (let k = 0; k < 32768; k++) if (hist[k]) baldes.push(k);

        const canal = (k, c) => c === 0 ? k >> 10 : c === 1 ? (k >> 5) & 31 : k & 31;
        const caixa = itens => {
            const min = [31, 31, 31], max = [0, 0, 0]; let total = 0;
            for (const k of itens) {
                for (let c = 0; c < 3; c++) { const v = canal(k, c); if (v < min[c]) min[c] = v; if (v > max[c]) max[c] = v; }
                total += hist[k];
            }
            return { itens, min, max, total };
        };

        let caixas = [caixa(baldes)];
        while (caixas.length < maxCores) {
            // Divide a caixa com maior (faixa × população)
            let melhor = -1, nota = -1;
            caixas.forEach((cx, i) => {
                if (cx.itens.length < 2) return;
                const faixa = Math.max(cx.max[0] - cx.min[0], cx.max[1] - cx.min[1], cx.max[2] - cx.min[2]);
                const s = faixa * Math.sqrt(cx.total);
                if (s > nota) { nota = s; melhor = i; }
            });
            if (melhor < 0) break;
            const cx = caixas[melhor];
            const dims = [0, 1, 2].map(c => cx.max[c] - cx.min[c]);
            const c = dims.indexOf(Math.max(...dims));
            const ord = cx.itens.slice().sort((a, b) => canal(a, c) - canal(b, c));
            let acc = 0, corte = 1;
            for (let i = 0; i < ord.length; i++) { acc += hist[ord[i]]; if (acc >= cx.total / 2) { corte = Math.max(1, Math.min(ord.length - 1, i + 1)); break; } }
            caixas.splice(melhor, 1, caixa(ord.slice(0, corte)), caixa(ord.slice(corte)));
        }

        const paleta = caixas.map(cx => {
            let r = 0, g = 0, b = 0;
            for (const k of cx.itens) { const q = hist[k]; r += ((k >> 10) * 8 + 4) * q; g += (((k >> 5) & 31) * 8 + 4) * q; b += ((k & 31) * 8 + 4) * q; }
            return [Math.round(r / cx.total), Math.round(g / cx.total), Math.round(b / cx.total)];
        });

        const cache = new Map();
        const mapear = (r, g, b) => {
            const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
            let idx = cache.get(k);
            if (idx === undefined) {
                let dmin = Infinity;
                for (let i = 0; i < paleta.length; i++) {
                    const p = paleta[i];
                    const d = (p[0] - r) ** 2 * 2 + (p[1] - g) ** 2 * 4 + (p[2] - b) ** 2 * 3;
                    if (d < dmin) { dmin = d; idx = i; }
                }
                cache.set(k, idx);
            }
            return idx;
        };
        return { paleta, mapear };
    }

    function lzw(indices, minBits) {
        const clear = 1 << minBits, eoi = clear + 1;
        let tam = minBits + 1, prox = eoi + 1;
        const dic = new Map();
        const saida = [];
        let acc = 0, nBits = 0;
        const emitir = cod => {
            acc |= cod << nBits; nBits += tam;
            while (nBits >= 8) { saida.push(acc & 255); acc >>>= 8; nBits -= 8; }
        };
        emitir(clear);
        let prefixo = indices[0];
        for (let i = 1; i < indices.length; i++) {
            const k = indices[i];
            const chave = (prefixo << 8) | k;
            const achado = dic.get(chave);
            if (achado !== undefined) { prefixo = achado; continue; }
            emitir(prefixo);
            if (prox === 4096) {
                emitir(clear);
                dic.clear(); prox = eoi + 1; tam = minBits + 1;
            } else {
                if (prox >= (1 << tam)) tam++;
                dic.set(chave, prox++);
            }
            prefixo = k;
        }
        emitir(prefixo);
        emitir(eoi);
        if (nBits > 0) saida.push(acc & 255);
        return saida;
    }

    function encodeGIF(rgba, w, h) {
        const n = w * h;
        let temTransp = false;
        for (let i = 0; i < n; i++) if (rgba[i * 4 + 3] < 128) { temTransp = true; break; }

        const { paleta, mapear } = quantizar(rgba, temTransp ? 255 : 256);
        const idxTransp = paleta.length;
        const indices = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
            indices[i] = rgba[i * 4 + 3] < 128 ? idxTransp : mapear(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
        }
        const coresUsadas = paleta.length + (temTransp ? 1 : 0);
        let bitsTabela = 1;
        while ((1 << bitsTabela) < coresUsadas) bitsTabela++;
        const minBits = Math.max(2, bitsTabela);
        const dados = lzw(indices, minBits);

        const blocos = Math.ceil(dados.length / 255);
        const e = new Escritor(13 + 3 * (1 << bitsTabela) + 8 + 10 + 1 + dados.length + blocos + 2);
        e.ascii('GIF89a'); e.u16le(w); e.u16le(h);
        e.u8(0x80 | ((bitsTabela - 1) << 4) | (bitsTabela - 1)); e.u8(0); e.u8(0);
        for (let i = 0; i < (1 << bitsTabela); i++) {
            const p = paleta[i] || [0, 0, 0];
            e.u8(p[0]); e.u8(p[1]); e.u8(p[2]);
        }
        if (temTransp) { e.u8(0x21); e.u8(0xF9); e.u8(4); e.u8(1); e.u16le(0); e.u8(idxTransp); e.u8(0); }
        e.u8(0x2C); e.u16le(0); e.u16le(0); e.u16le(w); e.u16le(h); e.u8(0);
        e.u8(minBits);
        for (let i = 0; i < dados.length; i += 255) {
            const bloco = dados.slice(i, i + 255);
            e.u8(bloco.length); e.bytes(bloco);
        }
        e.u8(0); e.u8(0x3B);
        return e.buf.subarray(0, e.p);
    }

    const api = { encodeBMP, encodeDIB, encodeIconContainer, encodeTIFF, encodePSD, encodeEPS, encodeGIF, quantizar, lzw };
    if (typeof module !== 'undefined') module.exports = api;
    global.ImageEncoders = api;
})(typeof window !== 'undefined' ? window : globalThis);
