// js/calc-save.js
(() => {
    const container = document.getElementById('calc-save');
    if (!container) return;

    const state = {
        activeScenario: 'scenario-save-regular',

        saveIncome: 170000,
        saveRent: 50565,
        saveFood: 36111,
        saveTransport: 14444,
        saveEntertainment: 29000,
        saveSpontaneous: 20000,

        goalName: 'крутую фигню',
        goalPrice: 250000,
        goalTerm: 7,
        goalCurrent: 32000,
        goalIncome: 150000,
        goalMandatory: 90000,
        goalBuffer: 25000
    };

    const formatNumber = (num) => new Intl.NumberFormat('ru-RU').format(num).replace(/\s/g, '\u00A0');

    function getPlural(number, words) {
        let absNum = Math.abs(number) % 100;
        let num10 = absNum % 10;
        if (absNum > 10 && absNum < 20) return words[2];
        if (num10 > 1 && num10 < 5) return words[1];
        if (num10 === 1) return words[0];
        return words[2];
    }

    container.querySelectorAll('.main-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            if (tab.classList.contains('active')) return;

            container.querySelectorAll('.main-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const targetScenario = tab.dataset.tab;
            state.activeScenario = targetScenario;

            container.querySelectorAll('.calc-scenario').forEach(scen => scen.style.display = 'none');
            container.querySelector(`#${targetScenario}`).style.display = 'block';

            updateUI();
        });
    });

    function updateUI(updateInputs = true) {
        if (state.activeScenario === 'scenario-save-regular') {
            const expenses = state.saveRent + state.saveFood + state.saveTransport + state.saveEntertainment + state.saveSpontaneous;
            const available = state.saveIncome - expenses;

            const successBlock = container.querySelector('#save-regular-success');
            const errorBlock = container.querySelector('#save-regular-error');

            if (available > 0) {
                successBlock.style.display = 'block';
                errorBlock.style.display = 'none';
                container.querySelector('#save-regular-month').textContent = `${formatNumber(available)}\u00A0₽`;
                container.querySelector('#save-regular-year').textContent = `${formatNumber(available * 12)}\u00A0₽`;
            } else {
                successBlock.style.display = 'none';
                errorBlock.style.display = 'block';
            }
        } else {
            // Сценарий "Копить конкретно"
            const available = state.goalIncome - (state.goalMandatory + state.goalBuffer);
            const needed = state.goalPrice - state.goalCurrent;

            const divNormal = container.querySelector('#save-goal-success-normal');
            const divSlow = container.querySelector('#save-goal-success-slow');
            const divReached = container.querySelector('#save-goal-already-reached');
            const divError = container.querySelector('#save-goal-error');

            // Сначала скрываем все результаты
            if (divNormal) divNormal.style.display = 'none';
            if (divSlow) divSlow.style.display = 'none';
            if (divReached) divReached.style.display = 'none';
            if (divError) divError.style.display = 'none';

            // Проверяем условия по приоритету
            if (needed <= 0) {
                // Денег уже хватает
                if (divReached) divReached.style.display = 'block';
            } else if (available > 0) {
                // Деньги на откладывание есть
                const monthsNeeded = Math.ceil(needed / available);

                if (monthsNeeded <= state.goalTerm) {
                    // Успеваем в желаемый срок
                    if (divNormal) divNormal.style.display = 'block';
                    const nameNode = container.querySelector('#goal-name-normal');
                    if (nameNode) nameNode.textContent = state.goalName;

                    container.querySelector('#goal-monthly-normal').textContent = `${formatNumber(available)}\u00A0₽`;
                    container.querySelector('#goal-months-normal').textContent = `${monthsNeeded} ${getPlural(monthsNeeded, ['месяц', 'месяца', 'месяцев'])}`;
                } else {
                    // Не успеваем, копить придется дольше
                    if (divSlow) divSlow.style.display = 'block';
                    const nameNode = container.querySelector('#goal-name-slow');
                    if (nameNode) nameNode.textContent = state.goalName;

                    container.querySelector('#goal-monthly-slow').textContent = `${formatNumber(available)}\u00A0₽`;
                    container.querySelector('#goal-months-slow').textContent = `${monthsNeeded} ${getPlural(monthsNeeded, ['месяц', 'месяца', 'месяцев'])}`;
                }
            } else {
                // Свободных денег на накопления нет
                if (divError) divError.style.display = 'block';
            }
        }

        const termText = container.querySelector('#goal-term-text');
        if (termText) termText.textContent = getPlural(state.goalTerm, ['месяц', 'месяца', 'месяцев']);

        if (updateInputs) {
            container.querySelectorAll('.variable-wrapper:not(.editing)').forEach(wrapper => {
                const target = wrapper.querySelector('.edit-target');
                const param = wrapper.dataset.param;
                const isString = wrapper.dataset.type === 'string';

                if (!target || state[param] === undefined) return;

                if (isString) {
                    target.textContent = state[param];
                } else {
                    target.textContent = formatNumber(state[param]);
                }
            });
        }
    }

    container.querySelectorAll('.variable-wrapper').forEach(wrapper => {
        const target = wrapper.querySelector('.edit-target');
        const param = wrapper.dataset.param;
        const min = parseFloat(wrapper.dataset.min) || 0;
        const isString = wrapper.dataset.type === 'string';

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
            if (isString) {
                state[param] = this.textContent;
                updateUI(false);
                return;
            }

            let sel = window.getSelection();
            let offsetBefore = sel.focusOffset;
            let lengthBefore = this.textContent.length;

            let rawVal = this.textContent.replace(/\s/g, '').replace(/\u00A0/g, '').replace(',', '.');
            rawVal = rawVal.replace(/[^\d.]/g, '');

            let formatted = rawVal;
            if (!rawVal.endsWith('.')) {
                let parsed = parseFloat(rawVal);
                if (!isNaN(parsed)) {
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

            if (isString) {
                if (target.textContent.trim() === '') {
                    target.textContent = 'цель';
                    state[param] = 'цель';
                }
                updateUI(true);
                return;
            }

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