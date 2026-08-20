// js/main.js
document.addEventListener('DOMContentLoaded', () => {
    const pills = document.querySelectorAll('.hero-pill');
    const sections = document.querySelectorAll('.rubric-section');

    pills.forEach(pill => {
        pill.addEventListener('click', function () {
            if (this.classList.contains('active')) return;

            // 1. Меняем активную плашку в шапке
            pills.forEach(p => p.classList.remove('active'));
            this.classList.add('active');

            // 2. Скрываем все секции калькуляторов и показываем нужную
            const targetId = this.dataset.target;
            sections.forEach(sec => sec.classList.remove('active'));
            document.getElementById(targetId).classList.add('active');
        });
    });
});