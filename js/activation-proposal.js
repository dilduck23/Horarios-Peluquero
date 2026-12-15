(function (window) {
    const local = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    const endpoint = (local ? window.location.origin : 'https://elpeluquero.ec') + '/api/horarios/activation-proposals';
    const titles = ['¿Qué actividad quieres proponer?', '¿Qué días la realizarías?', '¿Qué materiales necesitas?', 'Revisa tu propuesta'];
    const primary = 'min-h-11 rounded-xl bg-rose-700 px-4 text-sm font-bold text-white disabled:opacity-50';
    const secondary = 'min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold';
    const input = 'min-h-11 w-full min-w-0 rounded-lg border border-slate-300 p-2';
    const dateLabel = new Intl.DateTimeFormat('es-EC', { dateStyle: 'long', timeZone: 'America/Guayaquil' });
    const dateKey = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Guayaquil' });

    function escape(value) {
        return String(value ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[char]);
    }

    async function open(profile) {
        if (document.getElementById('horarios-activity-proposal')) return;
        const dialog = document.createElement('dialog');
        dialog.id = 'horarios-activity-proposal';
        dialog.setAttribute('aria-labelledby', 'proposal-heading');
        dialog.className = 'm-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl rounded-2xl border p-4 text-slate-950 shadow-xl backdrop:bg-black/50 sm:p-6';
        dialog.innerHTML = '<div class="flex items-center justify-between gap-3"><p class="font-bold">Proponer actividad</p><button type="button" data-close class="' +
            secondary + '">Cerrar</button></div><div data-body class="mt-4"></div>';
        const body = dialog.querySelector('[data-body]');
        const trigger = document.activeElement;
        let pending = false;
        dialog.querySelector('[data-close]').onclick = () => { if (!pending) dialog.close(); };
        dialog.addEventListener('cancel', event => { if (pending) event.preventDefault(); });
        dialog.addEventListener('close', () => { dialog.remove(); trigger?.focus(); }, { once: true });
        document.body.append(dialog);
        body.innerHTML = '<h2 id="proposal-heading" role="status">Cargando actividades…</h2>';
        dialog.showModal();
        let activities;
        try {
            const response = await fetch(endpoint, { cache: 'no-store' });
            const result = await response.json();
            if (!response.ok || !result.success) throw new Error();
            activities = result.data.activities;
        } catch {
            body.innerHTML = '<h2 id="proposal-heading" role="alert">No se pudieron cargar las actividades. Cierra el formulario y vuelve a intentar.</h2>';
            return;
        }
        if (!dialog.open) return;

        const requestId = crypto.randomUUID();
        const values = { activity: '', otherActivity: '', dates: [], materials: '' };
        const today = dateKey.format(new Date());
        const latest = dateKey.format(new Date(Date.now() + 366 * 86400000));
        let step = 0;

        function fields() {
            if (step === 0) return `<fieldset class="grid gap-2 sm:grid-cols-2">
                <legend class="sr-only">Elige una actividad</legend>
                ${Object.entries(activities).map(([key, label]) => `<label class="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border p-2 text-sm has-[:checked]:border-rose-700 has-[:checked]:bg-rose-50">
                  <input type="radio" name="activity" value="${escape(key)}" ${values.activity === key ? 'checked' : ''}> ${escape(label)}</label>`).join('')}
                </fieldset><label data-other ${values.activity === 'other' ? '' : 'hidden'}>Nombre de la actividad
                  <input name="other" maxlength="100" value="${escape(values.otherActivity)}" class="${input}"></label>`;
            if (step === 1) return `<label class="grid gap-1 text-sm font-medium">Fecha
                <input name="proposed-day" type="date" min="${today}" max="${latest}" class="${input}"></label>
                <button type="button" data-add class="${secondary}">Agregar fecha</button>
                <ul class="grid gap-2">${values.dates.map(day => `<li class="flex items-center justify-between gap-2 rounded-lg bg-rose-50 px-3 text-sm">
                    <time datetime="${day}">${dateLabel.format(new Date(day + 'T12:00:00-05:00'))}</time>
                    <button type="button" class="${secondary}" data-remove="${day}"
                      aria-label="Quitar ${dateLabel.format(new Date(day + 'T12:00:00-05:00'))}">Quitar</button></li>`).join('')}</ul>`;
            if (step === 2) return `<label class="grid gap-1 text-sm font-medium">Productos, herramientas y cantidades
                <textarea name="materials" rows="5" maxlength="1500" class="${input}">${escape(values.materials)}</textarea></label>`;
            return `<dl class="grid gap-3 text-sm"><div><dt class="font-bold">Impulsadora</dt><dd>${escape(profile.nombre_completo)}${profile.Marca ? ' · ' + escape(profile.Marca) : ''}</dd></div>
                <div><dt class="font-bold">Actividad</dt><dd>${escape(values.activity === 'other' ? values.otherActivity : activities[values.activity])}</dd></div>
                <div><dt class="font-bold">Fechas</dt><dd>${values.dates.map(day => dateLabel.format(new Date(day + 'T12:00:00-05:00'))).join(' · ')}</dd></div>
                <div><dt class="font-bold">Materiales</dt><dd class="whitespace-pre-wrap break-words">${escape(values.materials)}</dd></div></dl>`;
        }

        function showError(message) {
            const error = body.querySelector('[data-error]');
            error.textContent = message;
            error.hidden = false;
        }

        function addDate(field) {
            const day = field.value;
            if (!day || !field.checkValidity()) { showError('Elige una fecha válida.'); return false; }
            if (values.dates.includes(day)) { showError('Esa fecha ya está agregada.'); return false; }
            if (values.dates.length >= 20) { showError('Puedes proponer hasta 20 fechas.'); return false; }
            values.dates = [...values.dates, day].sort();
            return true;
        }

        function render() {
            body.innerHTML = `<p class="text-sm text-slate-600">Paso ${step + 1} de ${titles.length}</p>
                <h2 id="proposal-heading" tabindex="-1" class="my-2 text-xl font-bold">${titles[step]}</h2>
                <form class="grid gap-3">${fields()}<p data-error hidden role="alert" class="text-sm font-medium text-red-800"></p>
                    <div class="mt-2 flex flex-wrap justify-between gap-2">
                        ${step ? `<button type="button" class="${secondary}" data-back>Atrás</button>` : '<span></span>'}
                        <button class="${primary}" type="submit">${step === 3 ? 'Enviar para aprobación' : 'Continuar'}</button>
                    </div>
                </form>`;
            body.querySelector('h2').focus();
            const form = body.querySelector('form');
            const other = form.elements.other;
            form.addEventListener('input', event => {
                if (event.target.name === 'activity') {
                    values.activity = event.target.value;
                    form.querySelector('[data-other]').hidden = values.activity !== 'other';
                }
                if (event.target === other) values.otherActivity = other.value;
                if (event.target.name === 'materials') values.materials = event.target.value;
                body.querySelector('[data-error]').hidden = true;
            });
            form.querySelector('[data-back]')?.addEventListener('click', () => { step--; render(); });
            form.querySelector('[data-add]')?.addEventListener('click', () => {
                if (addDate(form.elements['proposed-day'])) { render(); body.querySelector('[name="proposed-day"]').focus(); }
            });
            form.querySelectorAll('[data-remove]').forEach(button => button.addEventListener('click', () => {
                values.dates = values.dates.filter(date => date !== button.dataset.remove);
                render();
                body.querySelector('[name="proposed-day"]').focus();
            }));
            form.addEventListener('submit', async event => {
                event.preventDefault();
                if (pending) return;
                if (step === 0 && !values.activity) return showError('Elige la actividad que quieres realizar.');
                if (step === 0 && values.activity === 'other' && values.otherActivity.trim().length < 3) return showError('Escribe el nombre de la actividad.');
                if (step === 1) {
                    const field = form.elements['proposed-day'];
                    if (field.value && !addDate(field)) return;
                    if (!values.dates.length) return showError('Agrega al menos una fecha.');
                }
                if (step === 2 && values.materials.trim().length < 2) return showError('Indica qué necesitas para la actividad.');
                if (step < 3) { step++; render(); return; }
                const token = sessionStorage.getItem('staffPlannerPinSession');
                if (!token) return showError('Tu sesión venció. Ingresa nuevamente con tu PIN.');
                pending = true;
                const submit = form.querySelector('[type="submit"]');
                const back = form.querySelector('[data-back]');
                submit.disabled = back.disabled = dialog.querySelector('[data-close]').disabled = true;
                submit.textContent = 'Enviando…';
                try {
                    const response = await fetch(endpoint, {
                        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            requestId, activity: values.activity, dates: values.dates, materials: values.materials,
                            ...(values.activity === 'other' ? { otherActivity: values.otherActivity } : {}),
                        }),
                    });
                    const result = await response.json();
                    if (!response.ok || !result.success) throw new Error(result.error || 'No se pudo enviar. Intenta de nuevo.');
                    body.innerHTML = '<h2 id="proposal-heading" tabindex="-1" class="font-bold">Propuesta enviada</h2><p class="mt-2 text-sm">Tu propuesta quedó en el panel para revisión.</p>';
                    body.querySelector('h2').focus();
                } catch (error) { showError(error.message); }
                finally {
                    pending = false;
                    submit.disabled = back.disabled = dialog.querySelector('[data-close]').disabled = false;
                    submit.textContent = 'Enviar para aprobación';
                }
            });
        }
        render();
    }

    window.HorariosProposal = { open };
})(window);
