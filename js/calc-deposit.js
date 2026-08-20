// js/calc-deposit.js
(() => {
    const container = document.getElementById('calc-deposit');
    if (!container) return;

    // --- Настройки налогов ---
    const CB_KEY_RATE = 16; // Максимальная ключевая ставка ЦБ в году (%)
    const TAX_RATE = 0.13;  // Ставка НДФЛ 13%

    const state = {
        amount: 1000000,
        term: 1,
        termType: 'год',
        addition: 30000,
        rate: 16,
        isComplexRate: false,
        welcomePeriod: 2,
        baseRate: 12,
        isCapitalization: true,
        freqDay: false
    };

    // Объект для хранения текущих значений анимации
    const displayState = {
        free: 0,
        gross: 0,
        tax: 0,
        net: 0
    };
    const animationIds = {};

    const formatNumber = (num) => new Intl.NumberFormat('ru-RU').format(num).replace(/\s/g, '\u00A0');

    function getPlural(number, words) {
        let absNum = Math.abs(number) % 100;
        let num10 = absNum % 10;
        if (absNum > 10 && absNum < 20) return words[2];
        if (num10 > 1 && num10 < 5) return words[1];
        if (num10 === 1) return words[0];
        return words[2];
    }

    function calculateYield() {
        const amount = state.amount || 0;
        let term = state.term || 0;
        const addition = state.addition || 0;
        const rate = state.rate || 0;
        const welcomePeriod = state.welcomePeriod || 0;
        const baseRate = state.baseRate || 0;

        if (term > 100) term = 100;
        let currentBalance = amount;
        let totalInterest = 0;
        const termMonths = state.termType === 'год' ? term * 12 : term;

        if (termMonths <= 0) return 0;

        for (let m = 1; m <= termMonths; m++) {
            let currentRate = state.isComplexRate ? ((m <= welcomePeriod) ? rate : baseRate) : rate;
            if (currentRate > 200) currentRate = 200;

            let monthlyInterest = 0;

            if (state.freqDay) {
                const daysInMonth = 365 / 12;
                const dailyRate = currentRate / 100 / 365;
                if (state.isCapitalization) {
                    const newBalance = currentBalance * Math.pow(1 + dailyRate, daysInMonth);
                    monthlyInterest = newBalance - currentBalance;
                    currentBalance = newBalance;
                } else {
                    monthlyInterest = currentBalance * dailyRate * daysInMonth;
                }
            } else {
                monthlyInterest = currentBalance * (currentRate / 100 / 12);
                if (state.isCapitalization) currentBalance += monthlyInterest;
            }

            if (!state.isCapitalization) totalInterest += monthlyInterest;

            // В конце месяца добавляем пополнение к телу вклада
            currentBalance += addition;
        }

        if (state.isCapitalization) {
            totalInterest = currentBalance - amount - (addition * termMonths);
        }

        return (totalInterest < 0 || isNaN(totalInterest)) ? 0 : Math.round(totalInterest);
    }

    // Универсальная функция анимации чисел
    function animateValue(key, targetValue, elementId) {
        if (displayState[key] === targetValue) return;
        const startValue = displayState[key];
        const duration = 350;
        const startTime = performance.now();
        const el = container.querySelector(`#${elementId}`);

        if (animationIds[key]) cancelAnimationFrame(animationIds[key]);

        function tick(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const current = Math.round(startValue + (targetValue - startValue) * progress);

            if (el) el.textContent = `${formatNumber(current)}\u00A0₽`;

            if (progress < 1) {
                animationIds[key] = requestAnimationFrame(tick);
            } else {
                displayState[key] = targetValue;
            }
        }
        animationIds[key] = requestAnimationFrame(tick);
    }

    function updateDeclensions() {
        const toggleYearTextDeposit = container.querySelector('.toggle[data-value="год"]');
        const toggleMonthTextDeposit = container.querySelector('.toggle[data-value="месяц"]');
        if (toggleYearTextDeposit) toggleYearTextDeposit.textContent = getPlural(state.term, ['год', 'года', 'лет']);
        if (toggleMonthTextDeposit) toggleMonthTextDeposit.textContent = getPlural(state.term, ['месяц', 'месяца', 'месяцев']);

        const welcomeSuffix = container.querySelector('#welcome-suffix');
        if (welcomeSuffix) welcomeSuffix.textContent = getPlural(state.welcomePeriod, ['месяц', 'месяца', 'месяцев']);
    }

    function updateUI(updateInputs = true) {
        const yieldResult = calculateYield();

        // 1. Обновляем инпуты
        if (updateInputs) {
            container.querySelectorAll('.variable-wrapper:not(.editing)').forEach(wrapper => {
                const target = wrapper.querySelector('.edit-target');
                const param = wrapper.dataset.param;
                if (!target || state[param] === undefined) return;

                target.textContent = (param.toLowerCase().includes('rate'))
                    ? state[param].toString().replace('.', ',')
                    : formatNumber(state[param]);
            });
        }
        updateDeclensions();

        // 2. Считаем налоги и переключаем блоки
        const taxFreeLimit = 1000000 * (CB_KEY_RATE / 100);
        let tax = 0;
        let net = yieldResult;

        const divFree = container.querySelector('#deposit-result-tax-free');
        const divTaxable = container.querySelector('#deposit-result-taxable');

        if (yieldResult > taxFreeLimit) {
            // Начисляем налог только на сумму превышения
            tax = Math.round((yieldResult - taxFreeLimit) * TAX_RATE);
            net = yieldResult - tax;

            if (divFree) divFree.style.display = 'none';
            if (divTaxable) divTaxable.style.display = 'block';

            animateValue('gross', yieldResult, 'result-yield-gross');
            animateValue('tax', tax, 'result-tax');
            animateValue('net', net, 'result-yield-net');
        } else {
            if (divFree) divFree.style.display = 'block';
            if (divTaxable) divTaxable.style.display = 'none';

            animateValue('free', yieldResult, 'result-yield-free');
        }
    }

    container.querySelectorAll('.toggle-group').forEach(group => {
        group.addEventListener('click', (e) => {
            const toggle = e.target.closest('.toggle');
            if (!toggle || toggle.classList.contains('active')) return;
            if (e.target.closest('.variable-wrapper')) return;

            const param = group.dataset.param;
            let val = toggle.dataset.value;
            if (val === 'true') val = true;
            if (val === 'false') val = false;

            state[param] = val;

            group.querySelectorAll('.toggle').forEach(t => {
                t.classList.remove('active');
                t.classList.add('inactive');
            });
            toggle.classList.remove('inactive');
            toggle.classList.add('active');

            updateUI();
        });
    });

    container.querySelectorAll('.variable-wrapper').forEach(wrapper => {
        const target = wrapper.querySelector('.edit-target');
        const param = wrapper.dataset.param;
        const min = parseFloat(wrapper.dataset.min) || 0;

        wrapper.addEventListener('click', (e) => {
            if (wrapper.classList.contains('editing')) return;
            e.preventDefault();
            wrapper.classList.add('editing');
            target.contentEditable = true;
            target.focus();

            const range = document.createRange();
            range.selectNodeContents(target);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
        });

        target.addEventListener('input', function () {
            let sel = window.getSelection();
            let offsetBefore = sel.focusOffset;
            let lengthBefore = this.textContent.length;

            let rawVal = this.textContent.replace(/\s/g, '').replace(/\u00A0/g, '').replace(',', '.');
            rawVal = rawVal.replace(/[^\d.]/g, '');

            let formatted = rawVal;
            if (!rawVal.endsWith('.')) {
                let parsed = parseFloat(rawVal);
                if (!isNaN(parsed) && !param.toLowerCase().includes('rate')) {
                    formatted = formatNumber(parsed);
                }
            }

            if (this.textContent !== formatted) {
                this.textContent = formatted;
                let lengthDiff = formatted.length - lengthBefore;
                let newOffset = Math.max(0, Math.min(formatted.length, offsetBefore + lengthDiff));
                let newRange = document.createRange();

                if (this.childNodes.length > 0) {
                    newRange.setStart(this.childNodes[0], newOffset);
                } else {
                    newRange.setStart(this, 0);
                }
                newRange.collapse(true);
                sel.removeAllRanges();
                sel.addRange(newRange);
            }

            let finalVal = parseFloat(rawVal);
            if (!isNaN(finalVal)) {
                state[param] = finalVal;
                updateUI(false);
            }
        });

        target.addEventListener('blur', () => {
            wrapper.classList.remove('editing');
            target.contentEditable = false;

            let rawStr = target.textContent.replace(/\s/g, '').replace(/\u00A0/g, '').replace(',', '.');
            rawStr = rawStr.replace(/[^\d.]/g, '');
            let val = parseFloat(rawStr);

            if (isNaN(val) || val < min) val = min;
            state[param] = val;
            updateUI(true);
        });

        target.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                target.blur();
            }
        });
    });

    updateUI();
})();