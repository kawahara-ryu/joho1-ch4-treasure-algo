(function () {
    document.body.classList.add('legend-pac-on');
    document.body.setAttribute('data-pac-theme', 'classic');
    const bar = document.createElement('div');
    bar.className = 'legend-pac-hud';
    bar.innerHTML =
        '<div class="legend-pac-stat">' +
        '<span>1UP <strong>MAZE-LAB</strong></span>' +
        '<span>HI-SCORE <strong>100000</strong></span>' +
        '<span>MODE <strong id="pac-skin-lbl">CLASSIC</strong></span>' +
        '</div>' +
        '<div class="legend-pac-btns">' +
        '<button type="button" class="legend-pac-btn active" data-t="classic">青迷路</button>' +
        '<button type="button" class="legend-pac-btn" data-t="ms">桃迷路</button>' +
        '<button type="button" class="legend-pac-btn" data-t="proc">シアン</button>' +
        '<button type="button" class="legend-pac-btn" data-t="off">通常UI</button>' +
        '</div>';
    document.body.insertBefore(bar, document.body.firstChild);
    bar.querySelectorAll('.legend-pac-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const t = btn.getAttribute('data-t');
            bar.querySelectorAll('.legend-pac-btn').forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            const lbl = document.getElementById('pac-skin-lbl');
            if (t === 'off') {
                document.body.classList.remove('legend-pac-on');
                if (lbl) lbl.textContent = 'ORIGINAL';
            } else {
                document.body.classList.add('legend-pac-on');
                document.body.setAttribute('data-pac-theme', t);
                if (lbl) lbl.textContent = t === 'ms' ? 'MS-PINK' : t === 'proc' ? 'PROC-CYAN' : 'CLASSIC';
            }
        });
    });
})();
