// Página inicial: monta os cards a partir de FERRAMENTAS (script.js) e filtra pela busca.
document.addEventListener('DOMContentLoaded', () => {
    const lista = document.getElementById('listaFerramentas');
    const busca = document.getElementById('busca');
    const vazio = document.getElementById('semResultado');

    const normalizar = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

    function render(filtro = '') {
        const f = normalizar(filtro.trim());
        let total = 0;
        lista.innerHTML = FERRAMENTAS.map(secao => {
            const itens = secao.itens.filter(i => !f || normalizar(i.nome + ' ' + i.desc).includes(f));
            total += itens.length;
            if (!itens.length) return '';
            return `<section class="tool-group">
                <div class="section-label">${secao.grupo}</div>
                <div class="tools">
                    ${itens.map(i => `
                        <a class="tool" href="${i.href}">
                            <span class="tool-icon"><i class="${i.icone}"></i></span>
                            <div>
                                <h3>${i.nome}</h3>
                                <p>${i.desc}</p>
                            </div>
                            <i class="fa-solid fa-arrow-right go"></i>
                        </a>`).join('')}
                </div>
            </section>`;
        }).join('');
        vazio.classList.toggle('hidden', total > 0);
    }

    busca.addEventListener('input', () => render(busca.value));
    busca.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            const primeiro = lista.querySelector('.tool');
            if (primeiro) window.location.href = primeiro.getAttribute('href');
        }
    });
    document.addEventListener('keydown', e => {
        if (e.key === '/' && document.activeElement !== busca) {
            e.preventDefault();
            busca.focus();
        }
    });

    render();
});
