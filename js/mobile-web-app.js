(function (window) {
    const db = window.StaffPlanner.db;
    const tables = window.StaffPlanner.tables;

    const monthNames = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    const monthShort = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const weekLabels = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];
    const dayNamesFull = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];
    const officialClock = {
        offsetMs: 0,
        status: 'syncing',
        syncedAt: null,
        tickTimer: null,
        syncTimer: null
    };

    const storeLegendItems = [
        ['C', '#FACE68', 'Rumichaca entre Sucre y Colon', 'https://maps.app.goo.gl/GFjNtPVYuY8TQZvm9'],
        ['V', '#D2DCB6', 'Velez y Garcia Aviles', 'https://maps.app.goo.gl/vAzf9j127ZpVJq2XA'],
        ['S', '#5A9CB5', 'Lorenzo de Garaycoa entre Luque y Aguirre', 'https://maps.app.goo.gl/w1PL8sSKujL5LoFAA'],
        ['P', '#A7AAE1', 'Portete y la 19', 'https://maps.app.goo.gl/MGewoEzfABcrqLPk9'],
        ['T', '#FA6868', 'C.C. Plaza Tia Bastion', 'https://maps.app.goo.gl/BATM7wJ7jznPwcaq6'],
        ['J', '#DEE791', 'La Joya C.C. Plaza Diamante', 'https://maps.app.goo.gl/W1rf9nBUo4w4y4hu9'],
        ['M', '#2FA08E', 'Mapasingue Oeste C.C. Plaza Tia El Trebol', 'https://maps.app.goo.gl/nGmWBBGKC8mDEYLe9']
    ];
    const promoterAliases = [
        { brand: 'DMUJERES', from: 'SILVANA', to: 'SILVIA' }
    ];
    const plannerIncidentOptions = [
        ['FALTA INJUSTIFICADA', 'Falta injustificada'],
        ['FALTA JUSTIFICADA', 'Falta justificada'],
        ['IMPUNTUALIDAD', 'Impuntualidad'],
        ['PRESENTACION', 'Presentación'],
        ['ACTITUD', 'Actitud'],
        ['QUEJA DE CLIENTE', 'Queja de cliente'],
        ['OTROS', 'Otros']
    ];
    const storeIncidentOptions = [
        ['IMPUNTUALIDAD', 'Impuntualidad'],
        ['PRESENTACION', 'Presentación'],
        ['ACTITUD', 'Actitud'],
        ['QUEJA DE CLIENTE', 'Queja de cliente'],
        ['OTROS', 'Otros']
    ];
    const automaticAbsenceSubject = 'FALTA NO APROBADA';
    const attendanceCloseCutoffHour = 20;
    const internalDayOffType = 'DIA LIBRE';
    const internalAssignmentTypes = ['TRABAJO', 'VACACIONES', 'PERMISO', 'LICENCIA', internalDayOffType];
    const internalFreeTypes = ['VACACIONES', 'PERMISO', 'LICENCIA', 'LIBRE', internalDayOffType, 'DESCANSO', 'DESCANSO SEMANAL', 'OFF'];
    const desktopMediaQuery = '(min-width: 981px)';
    const vendorIntegrationApiUrl = ['localhost', '127.0.0.1'].includes(window.location.hostname)
        ? `${window.location.origin}/api/horarios/vendor-integrations`
        : 'https://elpeluquero.ec/api/horarios/vendor-integrations';
    let layoutMode = 'mobile';
    let layoutPreference = 'auto';

    function navItems() {
        const roleId = window.StaffPlanner?.getRoleId?.();
        if (roleId === 3) {
            return [
                ['store', 'calendario-tienda.html', 'storefront', 'Tienda'],
                ['messages', 'mensajes.html', 'inbox', 'Buzón'],
                ['planner', 'index.html', 'space_dashboard', 'Planificar'],
                ['pickups', 'retiros.html', 'qr_code_scanner', 'Retiros'],
                ...(layoutMode === 'desktop' ? [['activations', 'activaciones.html', 'event_available', 'Agendar']] : []),
                ['nav', 'navegacion.html', 'apps', 'Navegación']
            ];
        }
        if (roleId === 5) {
            return [
                ['planner', 'index.html', 'space_dashboard', 'Planificar'],
                ['store', 'calendario-tienda.html', 'storefront', 'Tienda'],
                ['internal', 'personal.html', 'work_outline', 'Interno'],
                ['reports', 'reportes.html', 'report_problem', 'Reportes'],
                ['sales', 'ventas.html', 'point_of_sale', 'Ventas'],
                ['nav', 'navegacion.html', 'apps', 'Navegación']
            ];
        }
        const items = [
            ['planner', 'index.html', 'space_dashboard', 'Planificar'],
            ['messages', 'mensajes.html', 'inbox', 'Mensajes'],
            ['store', 'calendario-tienda.html', 'storefront', 'Tienda'],
            ['internal', 'personal.html', 'work_outline', 'Interno'],
            ['reports', 'reportes.html', 'report_problem', 'Reportes'],
            ['nav', 'navegacion.html', 'apps', 'Navegación']
        ];
        if (layoutMode === 'desktop') items.splice(-1, 0,
            ['pickups', 'retiros.html', 'qr_code_scanner', 'Retiros'],
            ['activations', 'activaciones.html', 'event_available', 'Agendar'],
            ['sales', 'ventas.html', 'point_of_sale', 'Ventas'],
            ['vendors', 'proveedores-web.html', 'link', 'Proveedores web']);
        return items;
    }

    function detectedLayoutMode() {
        if (typeof window.matchMedia === 'function') {
            return window.matchMedia(desktopMediaQuery).matches ? 'desktop' : 'mobile';
        }
        return window.innerWidth > 980 ? 'desktop' : 'mobile';
    }

    function resolveLayoutMode(layout) {
        if (layout === 'desktop' || layout === 'mobile') return layout;
        return detectedLayoutMode();
    }

    function setLayoutPreference(layout) {
        layoutPreference = layout === 'desktop' || layout === 'mobile' ? layout : 'auto';
        layoutMode = resolveLayoutMode(layoutPreference);
    }

    function refreshResponsiveLayout() {
        if (layoutPreference !== 'auto') {
            updateDesktopScrollFrames();
            return;
        }
        const nextLayout = resolveLayoutMode('auto');
        if (nextLayout === layoutMode) {
            updateDesktopScrollFrames();
            return;
        }
        layoutMode = nextLayout;
        if (nextLayout === 'mobile' && window.mobileApp?.active === 'planner' && window.mobileApp.sideMode) {
            window.mobileApp.sideMode = false;
        }
        if (window.mobileApp?.render) {
            window.mobileApp.render();
        }
    }

    function h(value) {
        return String(value ?? '').replace(/[&<>"']/g, (char) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[char]));
    }

    function pickupImageUrl(value) {
        if (typeof value !== 'string' || !value.trim()) return '';
        try {
            const url = new URL(value, 'https://elpeluquero.ec');
            return url.protocol === 'https:' ? url.href : '';
        } catch {
            return '';
        }
    }

    function pickupThumbnailUrl(imageUrl) {
        return imageUrl.replace(
            'https://elpeluquero.ec/api/img/q_auto,f_auto/',
            'https://elpeluquero.ec/api/img/w_96,h_96,c_limit,q_auto,f_auto/'
        );
    }

    function asText(value, fallback = '') {
        if (value === null || value === undefined || value === '') return fallback;
        return String(value);
    }

    function asInt(value, fallback = 0) {
        const parsed = parseInt(value, 10);
        return Number.isFinite(parsed) ? parsed : fallback;
    }

    function byId(rows, id) {
        const target = asInt(id, NaN);
        return rows.find((row) => asInt(row.id, NaN) === target) || null;
    }

    function dateKey(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function officialNow() {
        return new Date(Date.now() + officialClock.offsetMs);
    }

    function dateKeyInGuayaquil(date = officialNow()) {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Guayaquil',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).formatToParts(date);
        const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
        return `${values.year}-${values.month}-${values.day}`;
    }

    function todayKeyInGuayaquil() {
        return dateKeyInGuayaquil();
    }

    function isPastDateKey(value) {
        const key = asText(value).slice(0, 10);
        return /^\d{4}-\d{2}-\d{2}$/.test(key) && key < todayKeyInGuayaquil();
    }

    function pageParams() {
        return new URLSearchParams(window.location.search || '');
    }

    function storeViewUrl(storeId, fecha) {
        const params = new URLSearchParams();
        const id = asInt(storeId, null);
        const key = asText(fecha).slice(0, 10);
        if (id) params.set('store', String(id));
        if (/^\d{4}-\d{2}-\d{2}$/.test(key)) params.set('date', key);
        const query = params.toString();
        return `calendario-tienda.html${query ? `?${query}` : ''}`;
    }

    function timeInGuayaquil(value) {
        if (!value) return '';
        try {
            return new Intl.DateTimeFormat('es-EC', {
                timeZone: 'America/Guayaquil',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            }).format(new Date(value));
        } catch (error) {
            return asText(value).slice(11, 16);
        }
    }

    function dateTimeInGuayaquil(value) {
        if (!value) return '';
        try {
            return new Intl.DateTimeFormat('es-EC', {
                timeZone: 'America/Guayaquil',
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            }).format(new Date(value));
        } catch (error) {
            return asText(value);
        }
    }

    function attendanceLunchMinutes(attendance) {
        const stored = asInt(attendance?.almuerzo_minutos, NaN);
        if (Number.isFinite(stored)) return stored;
        const out = attendance?.almuerzo_salida_en ? new Date(attendance.almuerzo_salida_en).getTime() : NaN;
        const back = attendance?.almuerzo_ingreso_en ? new Date(attendance.almuerzo_ingreso_en).getTime() : NaN;
        if (!Number.isFinite(out) || !Number.isFinite(back) || back < out) return null;
        return Math.max(0, Math.round((back - out) / 60000));
    }

    function parseDate(value) {
        if (!value) return null;
        const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
        if (!year || !month || !day) return null;
        return new Date(year, month - 1, day);
    }

    function closeCutoffInstant(fecha) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(asText(fecha))) return null;
        const date = new Date(`${fecha}T${String(attendanceCloseCutoffHour).padStart(2, '0')}:00:00-05:00`);
        return Number.isFinite(date.getTime()) ? date : null;
    }

    function isPrematureAutomaticAbsence(incident, schedule) {
        if (asText(incident?.asunto).toUpperCase() !== automaticAbsenceSubject) return false;
        const cutoff = closeCutoffInstant(asText(schedule?.fecha));
        const createdAt = incident?.creado_en ? new Date(incident.creado_en) : null;
        return Boolean(cutoff && createdAt && Number.isFinite(createdAt.getTime()) && createdAt < cutoff);
    }

    function monthStart(date) {
        return new Date(date.getFullYear(), date.getMonth(), 1);
    }

    function monthEnd(date) {
        return new Date(date.getFullYear(), date.getMonth() + 1, 0);
    }

    function prettyDate(date) {
        return `${dayNamesFull[date.getDay()]}, ${date.getDate()} ${monthShort[date.getMonth()]} ${date.getFullYear()}`;
    }

    function monthLabel(date) {
        return `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
    }

    function shortDateLabel(key) {
        const date = parseDate(key);
        if (!date) return '';
        return `${date.getDate()} ${monthShort[date.getMonth()]} ${date.getFullYear()}`;
    }

    function daysBetweenKeys(fromKey, toKey) {
        const from = parseDate(fromKey);
        const to = parseDate(toKey);
        if (!from || !to) return 0;
        return Math.round((to.getTime() - from.getTime()) / 86400000);
    }

    function clampMonthDay(year, monthIndex, day) {
        const last = new Date(year, monthIndex + 1, 0).getDate();
        return Math.max(1, Math.min(last, asInt(day, 1)));
    }

    function monthKeyFor(year, monthIndex) {
        return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
    }

    function messageStateKey(messageId, occurrenceKey) {
        return `${asInt(messageId)}:${asText(occurrenceKey, 'single')}`;
    }

    function messageStateMap(states) {
        const map = new Map();
        states.forEach((state) => map.set(messageStateKey(state.mensaje_id, state.occurrence_key), state));
        return map;
    }

    function messageAction(message) {
        if (asText(message?.accion_requerida, '').trim()) return asText(message.accion_requerida);
        return asText(message?.tipo) === 'tarea' ? 'completado' : 'visto';
    }

    function isMessageArchived(message, state) {
        if (!state) return false;
        if (state.archivado_en) return true;
        return messageAction(message) === 'completado' ? Boolean(state.completado_en) : Boolean(state.visto_en);
    }

    function monthlyStartForMessage(message, today) {
        const published = parseDate(message?.publicar_en) || today;
        const floor = new Date(today.getFullYear(), today.getMonth() - 18, 1);
        const start = published > floor ? published : floor;
        return new Date(start.getFullYear(), start.getMonth(), 1);
    }

    function messageOccurrenceEntries(messages, states, archived = false) {
        const todayKey = todayKeyInGuayaquil();
        const today = parseDate(todayKey) || new Date();
        const stateMap = messageStateMap(states);
        const entries = [];

        messages.filter((message) => message?.activo !== false).forEach((message) => {
            if (asText(message.recurrencia, 'ninguna') === 'mensual') {
                const publishDay = asInt(message.dia_publicacion_mensual, 1);
                const dueDay = asInt(message.dia_vencimiento_mensual, publishDay);
                const messagePublishKey = asText(message.publicar_en).slice(0, 10);
                let cursor = monthlyStartForMessage(message, today);
                while (cursor.getFullYear() < today.getFullYear() || (cursor.getFullYear() === today.getFullYear() && cursor.getMonth() <= today.getMonth())) {
                    const rawPublishKey = dateKey(new Date(cursor.getFullYear(), cursor.getMonth(), clampMonthDay(cursor.getFullYear(), cursor.getMonth(), publishDay)));
                    const occurrenceKey = monthKeyFor(cursor.getFullYear(), cursor.getMonth());
                    const publishKey = messagePublishKey.startsWith(occurrenceKey) && rawPublishKey < messagePublishKey ? messagePublishKey : rawPublishKey;
                    if (publishKey <= todayKey) {
                        const dueMonthBase = new Date(cursor.getFullYear(), cursor.getMonth() + (dueDay < publishDay ? 1 : 0), 1);
                        const dueKey = dateKey(new Date(dueMonthBase.getFullYear(), dueMonthBase.getMonth(), clampMonthDay(dueMonthBase.getFullYear(), dueMonthBase.getMonth(), dueDay)));
                        const state = stateMap.get(messageStateKey(message.id, occurrenceKey)) || null;
                        if (isMessageArchived(message, state) === archived) {
                            entries.push({ message, state, occurrenceKey, publishKey, dueKey });
                        }
                    }
                    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
                }
                return;
            }

            const publishKey = asText(message.publicar_en).slice(0, 10) || todayKey;
            if (publishKey > todayKey) return;
            const occurrenceKey = 'single';
            const state = stateMap.get(messageStateKey(message.id, occurrenceKey)) || null;
            if (isMessageArchived(message, state) === archived) {
                entries.push({
                    message,
                    state,
                    occurrenceKey,
                    publishKey,
                    dueKey: asText(message.vence_en).slice(0, 10)
                });
            }
        });

        return entries.sort((a, b) => {
            if (!archived) {
                const today = todayKeyInGuayaquil();
                const aOverdue = a.dueKey && a.dueKey < today ? 0 : 1;
                const bOverdue = b.dueKey && b.dueKey < today ? 0 : 1;
                if (aOverdue !== bOverdue) return aOverdue - bOverdue;
                const aDue = a.dueKey || '9999-12-31';
                const bDue = b.dueKey || '9999-12-31';
                if (aDue !== bDue) return aDue.localeCompare(bDue);
                return asText(b.publishKey).localeCompare(asText(a.publishKey));
            }
            const aArchived = asText(a.state?.archivado_en || a.state?.completado_en || a.state?.visto_en);
            const bArchived = asText(b.state?.archivado_en || b.state?.completado_en || b.state?.visto_en);
            return bArchived.localeCompare(aArchived);
        });
    }

    function messageDueBadge(entry) {
        if (!entry.dueKey) return '';
        const today = todayKeyInGuayaquil();
        const diff = daysBetweenKeys(today, entry.dueKey);
        if (diff < 0) return `<span class="message-due-badge overdue">Vencida hace ${Math.abs(diff)} d</span>`;
        if (diff === 0) return '<span class="message-due-badge today">Vence hoy</span>';
        if (diff <= 3) return `<span class="message-due-badge soon">Vence en ${diff} d</span>`;
        return `<span class="message-due-badge">Vence ${h(shortDateLabel(entry.dueKey))}</span>`;
    }

    function messageOccurrenceMonth(entry) {
        return parseDate(`${asText(entry?.occurrenceKey)}-01`);
    }

    function messageUsesPreviousMonth(message) {
        const haystack = normalizeSearch(`${asText(message?.titulo)} ${asText(message?.resumen)} ${asText(message?.detalle)}`);
        return haystack.includes('mes anterior')
            || haystack.includes('{mes reporte}')
            || haystack.includes('{mes_reporte}')
            || (haystack.includes('reporte de ingresos') && haystack.includes('egresos'));
    }

    function messageUsesNextMonth(message) {
        const haystack = normalizeSearch(`${asText(message?.titulo)} ${asText(message?.resumen)} ${asText(message?.detalle)}`);
        return haystack.includes('{mes siguiente}')
            || haystack.includes('{mes_siguiente}');
    }

    function messageReferenceMonth(entry) {
        const occurrenceMonth = messageOccurrenceMonth(entry);
        if (!occurrenceMonth) return null;
        if (messageUsesPreviousMonth(entry?.message)) {
            return new Date(occurrenceMonth.getFullYear(), occurrenceMonth.getMonth() - 1, 1);
        }
        if (messageUsesNextMonth(entry?.message)) {
            return new Date(occurrenceMonth.getFullYear(), occurrenceMonth.getMonth() + 1, 1);
        }
        return occurrenceMonth;
    }

    function messageTextForEntry(entry, value) {
        const raw = asText(value);
        if (!raw) return '';
        const occurrenceMonth = messageOccurrenceMonth(entry);
        const referenceMonth = messageReferenceMonth(entry);
        return raw
            .replace(/\{mes_reporte\}/gi, referenceMonth ? monthLabel(referenceMonth) : '')
            .replace(/\{mes_actual\}/gi, occurrenceMonth ? monthLabel(occurrenceMonth) : '')
            .replace(/\{mes_siguiente\}/gi, referenceMonth ? monthLabel(referenceMonth) : '');
    }

    function messageEntryTitle(entry) {
        const title = asText(entry?.message?.titulo, 'Mensaje');
        if (asText(entry?.message?.recurrencia) !== 'mensual') return title;
        const monthDate = messageReferenceMonth(entry);
        return monthDate ? `${title} - ${monthLabel(monthDate)}` : title;
    }

    function messagePreview(message) {
        return asText(message?.resumen || message?.detalle, 'Sin detalle.');
    }

    function messageEntryPreview(entry) {
        return messageTextForEntry(entry, entry?.message?.resumen || entry?.message?.detalle) || 'Sin detalle.';
    }

    function messageKindIcon(message) {
        return messageAction(message) === 'completado' ? 'task_alt' : 'mark_email_unread';
    }

    function messageActionIcon(message) {
        return messageAction(message) === 'completado' ? 'check_circle' : 'done';
    }

    function messageActionLabel(message) {
        return messageAction(message) === 'completado' ? 'Marcar completada' : 'Marcar visto';
    }

    function messageDetailHtml(entry) {
        const message = entry.message;
        const detail = messageTextForEntry(entry, message.detalle || message.resumen) || 'Sin detalle.';
        const meta = [
            asText(message.tipo) === 'tarea' ? 'Tarea' : 'Aviso',
            asText(message.recurrencia) === 'mensual' ? 'Mensual' : 'Unico',
            entry.dueKey ? `Vence ${shortDateLabel(entry.dueKey)}` : ''
        ].filter(Boolean);
        return `
            <div class="message-detail text-left">
                <div class="message-detail-meta">${meta.map((item) => `<span>${h(item)}</span>`).join('')}</div>
                <p>${h(detail)}</p>
                ${messageDueBadge(entry)}
            </div>`;
    }

    async function archiveMessageEntry(entry) {
        const userId = asInt(sessionStorage.getItem('staffPlannerUserId'));
        if (!userId) throw new Error('No se encontró el usuario de la sesión.');
        const now = new Date().toISOString();
        const payload = {
            mensaje_id: asInt(entry.message.id),
            usuario_id: userId,
            occurrence_key: asText(entry.occurrenceKey, 'single'),
            archivado_en: now,
            actualizado_en: now
        };
        if (messageAction(entry.message) === 'completado') {
            payload.visto_en = entry.state?.visto_en || now;
            payload.completado_en = now;
        } else {
            payload.visto_en = now;
        }
        const { data, error } = await db
            .from(tables.messageStates)
            .upsert(payload, { onConflict: 'mensaje_id,usuario_id,occurrence_key' })
            .select();
        if (error) throw error;
        return data?.[0] || null;
    }

    function isLightColor(hexColor) {
        const hex = asText(hexColor, '#ffffff').replace('#', '');
        if (hex.length < 6) return true;
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        return ((r * 299 + g * 587 + b * 114) / 1000) > 155;
    }

    function colorFromStore(store, fallback = '#0E9F8F') {
        return asText(store?.color_hex, fallback);
    }

    function activePromoter(person) {
        return person && person.Habilitado !== false;
    }

    function activeInternal(person) {
        return person && person.Habilitado !== false && person.habilitado !== false;
    }

    function initials(name, count = 2) {
        return asText(name, 'N')
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map((part) => part[0])
            .join('')
            .slice(0, count)
            .toUpperCase();
    }

    function normalizeSearch(value) {
        return asText(value)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .toLowerCase();
    }

    function promoterDisplayName(person) {
        const brand = normalizeSearch(person?.Marca);
        const name = normalizeSearch(person?.nombre_completo);
        const alias = promoterAliases.find((item) => normalizeSearch(item.brand) === brand && normalizeSearch(item.from) === name);
        return alias ? alias.to : asText(person?.nombre_completo, 'Sin nombre');
    }

    function promoterPin(person) {
        return asText(person?.pin ?? person?.PIN);
    }

    function promoterVendorMeta(person) {
        const parts = [asText(person?.Marca, 'Sin marca')];
        if (asText(person?.idVendedor)) parts.push(`Codigo ${asText(person.idVendedor)}`);
        if (promoterPin(person)) parts.push(`PIN ${promoterPin(person)}`);
        return parts.join(' - ');
    }

    function promoterProviderSearchText(person) {
        return [asText(person?.Proveedor), ...(person?._providerNames || []).map((name) => asText(name))].filter(Boolean).join(' ');
    }

    function promoterCanonicalKey(person) {
        return `${normalizeSearch(person?.Marca)}|${normalizeSearch(promoterDisplayName(person))}`;
    }

    function promoterIds(person) {
        const ids = person?._ids?.length ? person._ids : [asInt(person?.id)];
        const primary = asInt(person?.id);
        return primary ? [primary, ...ids.filter((id) => id !== primary)] : ids;
    }

    function promoterMatchesRow(person, row) {
        return promoterIds(person).includes(asInt(row.impulsadora_id));
    }

    function betterPromoter(a, b, preferredId = null) {
        if (!a) return b;
        if (preferredId && asInt(b.id) === preferredId) return b;
        if (preferredId && asInt(a.id) === preferredId) return a;
        const aVendor = asText(a.idVendedor);
        const bVendor = asText(b.idVendedor);
        if (!!aVendor !== !!bVendor) return bVendor ? b : a;
        if (activePromoter(a) !== activePromoter(b)) return activePromoter(b) ? b : a;
        return asInt(b.id) < asInt(a.id) ? b : a;
    }

    function mergePromoterOptions(promoters, preferredId = null) {
        const groups = new Map();
        promoters.forEach((person) => {
            const key = promoterCanonicalKey(person);
            const current = groups.get(key);
            const best = betterPromoter(current?.best, person, preferredId);
            const ids = current?.ids || [];
            if (!ids.includes(asInt(person.id))) ids.push(asInt(person.id));
            groups.set(key, { best, ids });
        });
        return [...groups.values()]
            .map((item) => ({ ...item.best, nombre_completo: promoterDisplayName(item.best), _ids: item.ids }))
            .sort((a, b) => asText(a.nombre_completo).localeCompare(asText(b.nombre_completo)));
    }

    function promoterSearchLabel(person) {
        return `${promoterDisplayName(person)} - ${asText(person?.Marca, 'Sin marca')}`;
    }

    function resolvePromoterSearch(value, promoters) {
        const needle = normalizeSearch(value);
        if (!needle) return { id: 0, state: 'empty' };
        const exact = promoters.find((person) => normalizeSearch(promoterSearchLabel(person)) === needle);
        if (exact) return { id: asInt(exact.id), state: 'ok' };
        const matches = promoters.filter((person) => {
            const label = normalizeSearch(promoterSearchLabel(person));
            return label.includes(needle)
                || normalizeSearch(person?.nombre_completo).includes(needle)
                || normalizeSearch(person?.Marca).includes(needle);
        });
        if (matches.length === 1) return { id: asInt(matches[0].id), state: 'ok' };
        return { id: 0, state: matches.length > 1 ? 'ambiguous' : 'missing' };
    }

    function storePickerColors(store) {
        if (!store) return { background: '#ffffff', color: '#111827', border: '#e8e2dd' };
        const background = colorFromStore(store, '#ffffff');
        return {
            background,
            color: isLightColor(background) ? '#111827' : '#ffffff',
            border: background
        };
    }

    function storePickerStyle(store) {
        const colors = storePickerColors(store);
        return `background:${h(colors.background)} !important;color:${h(colors.color)} !important;border-color:${h(colors.border)} !important;font-weight:900;`;
    }

    function storeBadge(store, size = 48) {
        const color = colorFromStore(store);
        const alias = h(asText(store?.alias_tienda, 'T'));
        const textColor = isLightColor(color) ? '#111827' : '#ffffff';
        return `<span class="store-badge-ui" style="width:${size}px;height:${size}px;background:${h(color)};color:${textColor};font-size:${Math.max(11, Math.round(size / 3.2))}px">${alias}</span>`;
    }

    function miniChip(label, color = '#E85D75') {
        return `<span class="mini-chip"><span class="mini-chip-dot" style="background:${h(color)}"></span>${h(label)}</span>`;
    }

    function emptyState(icon, title, message) {
        return `<div class="empty-state"><span class="material-icons">${h(icon)}</span><strong>${h(title)}</strong><p>${h(message)}</p></div>`;
    }

    function loadingState() {
        return `<div class="p-4 space-y-3"><div class="skeleton h-20 rounded-xl"></div><div class="skeleton h-20 rounded-xl"></div><div class="skeleton h-20 rounded-xl"></div></div>`;
    }

    async function rows(query) {
        const { data, error } = await query;
        if (error) throw error;
        return data || [];
    }

    async function pagedRows(queryForRange, pageSize = 100) {
        const result = [];
        let from = 0;
        while (true) {
            const page = await rows(queryForRange(from, from + pageSize - 1));
            result.push(...page);
            if (page.length < pageSize) return result;
            from += pageSize;
        }
    }

    async function rowsByIds(table, ids, chunkSize = 100) {
        const uniqueIds = [...new Set(ids.map((id) => asInt(id)).filter(Boolean))];
        const requests = [];
        for (let index = 0; index < uniqueIds.length; index += chunkSize) {
            requests.push(rows(db.from(table)
                .select('*')
                .in('id', uniqueIds.slice(index, index + chunkSize))));
        }
        return (await Promise.all(requests)).flat();
    }

    function isMissingMessageTable(error) {
        const message = asText(error?.message || error?.details || error);
        return error?.code === '42P01'
            || error?.code === 'PGRST205'
            || message.includes('Tiendas_Mensajes');
    }

    async function messageRows(query) {
        const { data, error } = await query;
        if (error) {
            if (isMissingMessageTable(error)) return [];
            throw error;
        }
        return data || [];
    }

    function isMissingAttendanceTable(error) {
        const message = asText(error?.message || error?.details || error);
        return error?.code === '42P01' || error?.code === 'PGRST205' || message.includes('Tiendas_Asistencia');
    }

    async function copyText(text) {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return;
        }
        const input = document.createElement('textarea');
        input.value = text;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
    }

    function officialClockLabel() {
        const now = officialNow();
        const time = new Intl.DateTimeFormat('es-EC', {
            timeZone: 'America/Guayaquil',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        }).format(now);
        const date = new Intl.DateTimeFormat('es-EC', {
            timeZone: 'America/Guayaquil',
            weekday: 'short',
            day: '2-digit',
            month: 'short'
        }).format(now).replace('.', '');
        return { time, date };
    }

    function updateLunchTimers() {
        document.querySelectorAll('[data-lunch-start]').forEach((node) => {
            const startedAt = Date.parse(node.dataset.lunchStart || '');
            const label = node.querySelector('[data-lunch-elapsed]');
            if (!label || !Number.isFinite(startedAt)) return;
            const minutes = Math.max(0, Math.floor((officialNow().getTime() - startedAt) / 60000));
            label.textContent = `${minutes} min`;
        });
    }

    function globalClockMarkup() {
        return `
            <div class="official-clock ${h(officialClock.status)}" title="Reloj oficial America/Guayaquil">
                <span class="material-icons">schedule</span>
                <span class="official-clock-copy">
                    <strong data-official-clock-time>--:--:--</strong>
                    <small><span data-official-clock-date>Sincronizando</span> · <span data-official-clock-status>Oficial</span></small>
                </span>
            </div>`;
    }

    function renderOfficialClock() {
        const label = officialClockLabel();
        document.querySelectorAll('[data-official-clock-time]').forEach((node) => { node.textContent = label.time; });
        document.querySelectorAll('[data-official-clock-date]').forEach((node) => { node.textContent = label.date; });
        document.querySelectorAll('[data-official-clock-status]').forEach((node) => {
            node.textContent = officialClock.status === 'synced' ? 'Oficial' : 'Local';
        });
        document.querySelectorAll('.official-clock').forEach((node) => {
            node.classList.toggle('synced', officialClock.status === 'synced');
            node.classList.toggle('fallback', officialClock.status !== 'synced');
        });
        updateLunchTimers();
        window.mobileApp?.updatePickupDeadlines?.();
    }

    async function syncOfficialClock() {
        const previousDateKey = todayKeyInGuayaquil();
        try {
            const requestStartedAt = Date.now();
            const { data, error } = await db.functions.invoke('server-clock', { body: {} });
            const requestFinishedAt = Date.now();
            if (error) throw error;
            const serverMs = Date.parse(data?.iso);
            if (!Number.isFinite(serverMs)) throw new Error('Hora oficial invalida');
            const networkMidpointMs = requestStartedAt + ((requestFinishedAt - requestStartedAt) / 2);
            officialClock.offsetMs = serverMs - networkMidpointMs;
            officialClock.status = 'synced';
            officialClock.syncedAt = new Date().toISOString();
        } catch (error) {
            console.error('No se pudo sincronizar reloj oficial:', error);
            officialClock.status = 'fallback';
        }
        renderOfficialClock();
        if (previousDateKey !== todayKeyInGuayaquil() && window.mobileApp?.reload) {
            window.mobileApp.reload();
        }
    }

    function startOfficialClock() {
        if (!officialClock.tickTimer) {
            officialClock.tickTimer = window.setInterval(renderOfficialClock, 1000);
        }
        if (!officialClock.syncTimer) {
            syncOfficialClock();
            officialClock.syncTimer = window.setInterval(syncOfficialClock, 5 * 60 * 1000);
        }
        renderOfficialClock();
    }

    function session() {
        const roleId = window.StaffPlanner.getRoleId();
        return {
            roleId,
            roleName: sessionStorage.getItem('staffPlannerRoleName') || 'Usuario',
            user: JSON.parse(sessionStorage.getItem('staffPlannerUser') || '{}'),
            storeId: window.StaffPlanner.getTiendaId() || null,
            isAdmin: roleId === 1,
            isManager: roleId === 1 || roleId === 2,
            isStoreUser: roleId === 3,
            isScheduleReader: roleId === 5
        };
    }

    function ensureAdminAuth() {
        if (sessionStorage.getItem('staffPlannerAuth') !== 'true' || !window.StaffPlanner.canAccessAdminViews()) {
            window.location.href = 'login.html';
            return false;
        }
        return true;
    }

    function nav(active) {
        const items = navItems();
        if (layoutMode === 'desktop') {
            return `
                <nav class="desktop-nav">
                    ${items.map(([key, href, icon, label]) => `
                        <a href="${href}" class="desktop-nav-item ${key === active ? 'active' : ''}">
                            <span class="material-icons">${icon}</span>
                            <span>${label}</span>
                            ${key === 'pickups' ? '<span class="pickup-nav-badge" data-pickup-badge hidden aria-hidden="true"></span>' : ''}
                        </a>
                    `).join('')}
                </nav>`;
        }
        return `
            <nav class="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-3 py-2 z-50 nav-safe">
                <div class="flex justify-around items-center">
                    ${items.map(([key, href, icon, label]) => `
                        <a href="${href}" class="nav-item ${key === active ? 'active' : ''} flex flex-col items-center gap-1 p-2">
                            <span class="nav-icon w-10 h-10 rounded-xl flex items-center justify-center"><span class="material-icons">${icon}</span>${key === 'pickups' ? '<span class="pickup-nav-badge" data-pickup-badge hidden aria-hidden="true"></span>' : ''}</span>
                            <span class="text-[10px] font-semibold">${label}</span>
                        </a>
                    `).join('')}
                </div>
            </nav>`;
    }

    function shell(active, title, subtitle, actions, content) {
        if (layoutMode === 'desktop') {
            const current = navItems().find((item) => item[0] === active);
            const user = session();
            document.getElementById('mainApp').innerHTML = `
                <div class="desktop-app">
                    <aside class="desktop-sidebar">
                        <div class="desktop-brand">
                            <span>Novepsa Planner</span>
                        </div>
                        ${nav(active)}
                        <div class="desktop-user-card">
                            <div class="desktop-user-profile">
                                <span class="store-badge-ui" style="width:42px;height:42px;background:#111827;color:#fff">${h(initials(asText(user.user?.email, 'U'), 1))}</span>
                                <span class="min-w-0">
                                    <strong>${h(user.roleName)}</strong>
                                    <small>${h(asText(user.user?.email, 'Usuario'))}</small>
                                </span>
                            </div>
                            <button class="desktop-logout-btn" type="button" onclick="mobileApp.logout()">
                                <span class="material-icons">logout</span>
                                <span>Cerrar sesión</span>
                            </button>
                        </div>
                    </aside>
                    <section class="desktop-main">
                        <header class="desktop-topbar">
                            <div class="desktop-title-block">
                                <div class="desktop-breadcrumb">${h(current?.[3] || title)}</div>
                                <h1>${h(title)}</h1>
                                ${subtitle ? `<p>${h(subtitle)}</p>` : ''}
                            </div>
                            <div class="desktop-topbar-tools">
                                ${globalClockMarkup()}
                                <div class="planner-actions">${actions || ''}</div>
                            </div>
                        </header>
                        <main class="desktop-content">${content}</main>
                    </section>
                </div>`;
            startOfficialClock();
            window.PickupBadge?.mount({ managedByPickups: active === 'pickups' });
            updateDesktopScrollFrames();
            return;
        }
        document.getElementById('mainApp').innerHTML = `
            <div class="planner-page">
                <header class="planner-topbar">
                    <div class="planner-topbar-title">
                        <h1 class="app-page-title">${h(title)}</h1>
                        ${subtitle ? `<p class="app-page-subtitle">${h(subtitle)}</p>` : ''}
                    </div>
                    ${globalClockMarkup()}
                    <div class="planner-actions">${actions || ''}</div>
                </header>
                <main class="planner-content">${content}</main>
                ${nav(active)}
            </div>`;
        startOfficialClock();
        window.PickupBadge?.mount({ managedByPickups: active === 'pickups' });
    }

    function iconButton(icon, handler, title = '', active = false, tone = '', iconOnly = false) {
        const compact = iconOnly || title === 'Actualizar';
        const label = layoutMode === 'desktop' && title && !compact ? `<span class="planner-btn-label">${h(title)}</span>` : '';
        return `<button type="button" class="planner-icon-btn ${tone ? h(tone) : ''} ${compact ? 'icon-only' : ''} ${active ? 'active' : ''}" title="${h(title)}" aria-label="${h(title || icon)}" onclick="${handler}"><span class="material-icons">${h(icon)}</span>${label}</button>`;
    }

    function syncScrollFrame(frame) {
        const track = frame?.querySelector('.desktop-scroll-track');
        if (!track) return;
        const canScroll = track.scrollWidth > track.clientWidth + 4;
        frame.classList.toggle('can-scroll', canScroll);
        frame.classList.toggle('at-start', track.scrollLeft <= 2);
        frame.classList.toggle('at-end', track.scrollLeft + track.clientWidth >= track.scrollWidth - 2);
    }

    function restoreScrollInstantly(element, left, top) {
        const previousBehavior = element.style.scrollBehavior;
        element.style.scrollBehavior = 'auto';
        element.scrollLeft = left;
        element.scrollTop = top;
        element.style.scrollBehavior = previousBehavior;
    }

    function updateDesktopScrollFrames() {
        if (layoutMode !== 'desktop') return;
        const schedule = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : ((callback) => setTimeout(callback, 0));
        schedule(() => {
            document.querySelectorAll('.desktop-scroll-frame').forEach((frame) => {
                const track = frame.querySelector('.desktop-scroll-track');
                if (!track) return;
                track.onscroll = () => syncScrollFrame(frame);
                syncScrollFrame(frame);
            });
        });
    }

    function restoreSearchFocus(input, selectionStart, selectionEnd) {
        if (!input) return;
        const key = input.dataset?.searchInput || '';
        const selector = key ? `[data-search-input="${key}"]` : '[data-search-input]';
        const schedule = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : ((callback) => setTimeout(callback, 0));
        schedule(() => {
            const nextInput = document.querySelector(selector);
            if (!nextInput) return;
            nextInput.focus({ preventScroll: true });
            try {
                const start = Number.isFinite(selectionStart) ? selectionStart : nextInput.value.length;
                const end = Number.isFinite(selectionEnd) ? selectionEnd : start;
                nextInput.setSelectionRange(start, end);
            } catch (error) {
                // Some input types do not support cursor ranges.
            }
        });
    }

    function scrollFrame(trackClass, content, label) {
        if (layoutMode !== 'desktop') return `<div class="${trackClass}">${content}</div>`;
        return `
            <div class="desktop-scroll-frame at-start">
                <button type="button" class="desktop-scroll-arrow left" aria-label="Desplazar ${h(label)} a la izquierda" onclick="mobileApp.scrollBlock(this, -1)">
                    <span class="material-icons">chevron_left</span>
                </button>
                <div class="${trackClass} desktop-scroll-track">${content}</div>
                <button type="button" class="desktop-scroll-arrow right" aria-label="Desplazar ${h(label)} a la derecha" onclick="mobileApp.scrollBlock(this, 1)">
                    <span class="material-icons">chevron_right</span>
                </button>
            </div>`;
    }

    function monthControls(date, prevHandler, nextHandler) {
        return `
            <div class="month-controls">
                <button class="month-arrow" onclick="${prevHandler}"><span class="material-icons">chevron_left</span></button>
                <div class="month-title">${h(monthLabel(date))}</div>
                <button class="month-arrow" onclick="${nextHandler}"><span class="material-icons">chevron_right</span></button>
            </div>`;
    }

    function dateStrip(selected, handlerPrefix) {
        const today = officialNow();
        const days = [];
        for (let i = -2; i <= 4; i += 1) {
            days.push(new Date(today.getFullYear(), today.getMonth(), today.getDate() + i));
        }
        const content = `
            ${days.map((date) => {
                const active = dateKey(date) === dateKey(selected);
                return `<button class="date-chip ${active ? 'active' : ''}" onclick="${handlerPrefix}('${dateKey(date)}')"><span>${h(weekLabels[date.getDay()])}</span><strong>${date.getDate()}</strong></button>`;
            }).join('')}
            <button class="date-chip" onclick="${handlerPrefix}('__picker__')"><span class="material-icons">calendar_month</span></button>`;
        return scrollFrame('date-strip', content, 'fechas');
    }

    function groupByDay(rowsInMonth, date) {
        const grouped = {};
        rowsInMonth.forEach((row) => {
            const parsed = parseDate(row.fecha);
            if (!parsed || parsed.getFullYear() !== date.getFullYear() || parsed.getMonth() !== date.getMonth()) return;
            const day = parsed.getDate();
            if (!grouped[day]) grouped[day] = [];
            grouped[day].push(row);
        });
        return grouped;
    }

    function calendarBoard(options) {
        const selected = options.selected;
        const daysInMonth = monthEnd(selected).getDate();
        const firstDay = monthStart(selected);
        const leadingEmpty = firstDay.getDay();
        const totalCells = leadingEmpty + daysInMonth;
        const trailingEmpty = (7 - (totalCells % 7)) % 7;
        const cellCount = totalCells + trailingEmpty;
        const grouped = groupByDay(options.rows, selected);
        const peopleCount = new Set(options.rows.map(options.personId)).size;
        const storeCount = new Set(options.rows.map((row) => asInt(row.tienda_id))).size;
        let cells = '';

        for (let index = 0; index < cellCount; index += 1) {
            const day = index - leadingEmpty + 1;
            if (day < 1 || day > daysInMonth) {
                cells += '<div class="calendar-cell blank"></div>';
                continue;
            }
            const date = new Date(selected.getFullYear(), selected.getMonth(), day);
            const key = dateKey(date);
            const rowsForDay = grouped[day] || [];
            const isToday = key === todayKeyInGuayaquil();
            const hasExtraContent = typeof options.hasDayContent === 'function' && options.hasDayContent(key, rowsForDay);
            const extraClass = typeof options.cellClass === 'function' ? options.cellClass(key, rowsForDay) : '';
            cells += `
                <button class="calendar-cell ${isToday ? 'today' : ''} ${isPastDateKey(key) ? 'past' : ''} ${h(extraClass)}" onclick="${options.dayHandler}('${key}')">
                    <span class="calendar-day-number">${day}</span>
                    ${rowsForDay.length === 0 && !hasExtraContent ? '<span class="calendar-empty-mark">-</span>' : options.cellContent(rowsForDay, key)}
                    ${rowsForDay.length ? `<span class="calendar-cell-count">${rowsForDay.length}</span>` : ''}
                </button>`;
        }

        return `
            <section class="calendar-card app-card">
                <div class="calendar-card-header">
                    ${options.badge || ''}
                    <div class="flex-1 min-w-0">
                        <div class="calendar-title">${h(monthNames[selected.getMonth()].toUpperCase())}</div>
                        <div class="calendar-subtitle">${h(options.subtitle)}</div>
                    </div>
                    <div class="flex flex-col items-end gap-1">
                        ${miniChip(`${options.rows.length} ${options.countLabel}`, '#E85D75')}
                        ${miniChip(options.peopleLabel(peopleCount, storeCount), '#0E9F8F')}
                    </div>
                </div>
                <div class="calendar-week">${weekLabels.map((label) => `<div>${label}</div>`).join('')}</div>
                <div class="calendar-grid">${cells}</div>
            </section>`;
    }

    function agendaList(options) {
        const grouped = groupByDay(options.rows, options.selected);
        const daysInMonth = monthEnd(options.selected).getDate();
        const today = officialNow();
        const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const days = [];
        for (let day = 1; day <= daysInMonth; day += 1) {
            const date = new Date(options.selected.getFullYear(), options.selected.getMonth(), day);
            if (date < todayOnly) continue;
            if (options.onlyAssigned && !(grouped[day] || []).length) continue;
            days.push(date);
        }
        const title = options.title || 'Listado desde hoy';
        const summary = options.collapsible ? `
            <summary class="agenda-toggle">
                <span>
                    <strong>${h(title)}</strong>
                    <small>${days.length} ${days.length === 1 ? 'día' : 'días'}</small>
                </span>
                <span class="material-icons agenda-toggle-icon">expand_more</span>
            </summary>` : '';
        const wrap = (content) => options.collapsible
            ? `<details class="agenda-list agenda-collapsible">${summary}<div class="agenda-body">${content}</div></details>`
            : `<section class="agenda-list"><h2>${h(title)}</h2>${content}</section>`;
        if (!days.length) {
            return wrap(emptyState(options.emptyIcon, options.emptyTitle, options.emptyMessage));
        }
        return wrap(days.map((date) => {
            const dayRows = grouped[date.getDate()] || [];
            return `
                <article class="agenda-day-card app-card">
                    <div class="agenda-day-head">
                        <div class="agenda-day-box">${date.getDate()}</div>
                        <div class="flex-1 min-w-0">
                            <div class="app-list-title">${h(dayNamesFull[date.getDay()])}</div>
                            <div class="app-list-subtitle">${h(options.daySubtitle(dayRows.length))}</div>
                        </div>
                        ${options.addHandler ? `<button class="planner-icon-btn" onclick="${options.addHandler}('${dateKey(date)}')"><span class="material-icons">add_circle_outline</span></button>` : ''}
                    </div>
                    ${dayRows.length ? dayRows.map(options.row).join('') : '<p class="app-list-subtitle">Sin personal asignado.</p>'}
                </article>`;
        }).join(''));
    }

    function statCard(label, value, icon, color = '#E85D75') {
        return `<article class="stat-card-ui app-card"><span class="material-icons" style="color:${h(color)}">${h(icon)}</span><div class="stat-card-value">${h(value)}</div><div class="stat-card-label">${h(label)}</div></article>`;
    }

    function progressBar(value, color) {
        const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
        return `<div class="h-2 rounded-full bg-[#e9e2dd] overflow-hidden"><div class="h-full rounded-full" style="width:${pct}%;background:${h(color)}"></div></div>`;
    }

    const internalStoreToneShifts = [-0.28, -0.16, -0.06, 0.08, 0.18, 0.28, 0.38, -0.36, 0.48, -0.22];

    function stableToneIndex(value) {
        const text = asText(value);
        let hash = 0;
        for (let index = 0; index < text.length; index += 1) {
            hash = ((hash << 5) - hash) + text.charCodeAt(index);
            hash |= 0;
        }
        return Math.abs(hash) % internalStoreToneShifts.length;
    }

    function parseHexParts(hexColor, fallback = '#0E9F8F') {
        let hex = asText(hexColor, fallback).trim().replace('#', '');
        if (hex.length === 3) hex = hex.split('').map((char) => char + char).join('');
        if (!/^[0-9a-fA-F]{6}$/.test(hex)) return parseHexParts(fallback, '#0E9F8F');
        return {
            r: parseInt(hex.slice(0, 2), 16),
            g: parseInt(hex.slice(2, 4), 16),
            b: parseInt(hex.slice(4, 6), 16)
        };
    }

    function rgbToHex({ r, g, b }) {
        return `#${[r, g, b].map((value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0')).join('')}`;
    }

    function mixHexColor(source, target, amount) {
        const a = parseHexParts(source);
        const b = parseHexParts(target);
        const mix = Math.max(0, Math.min(1, amount));
        return rgbToHex({
            r: a.r + (b.r - a.r) * mix,
            g: a.g + (b.g - a.g) * mix,
            b: a.b + (b.b - a.b) * mix
        });
    }

    function shiftHexColor(source, shift) {
        return shift < 0
            ? mixHexColor(source, '#111827', Math.abs(shift))
            : mixHexColor(source, '#ffffff', shift);
    }

    function normalizedInternalType(type) {
        return asText(type)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .toUpperCase();
    }

    function isInternalFreeType(type) {
        const value = normalizedInternalType(type);
        return internalFreeTypes.includes(value)
            || value.includes('LIBRE')
            || value.includes('DESCANSO');
    }

    function internalPersonTone(person, row, store) {
        if (isInternalFreeType(row?.tipo)) {
            return {
                bg: '#111827',
                border: '#000000',
                avatar: '#111827',
                text: '#FFFFFF',
                avatarText: '#FFFFFF'
            };
        }
        const key = asText(person?.id || row?.personal_id || person?.nombre_completo || row?.id);
        const base = colorFromStore(store, '#0E9F8F');
        const bg = shiftHexColor(base, internalStoreToneShifts[stableToneIndex(key || 'interno')]);
        const border = shiftHexColor(bg, -0.18);
        const avatar = shiftHexColor(bg, -0.28);
        return {
            bg,
            border,
            avatar,
            text: isLightColor(bg) ? '#111827' : '#FFFFFF',
            avatarText: isLightColor(avatar) ? '#111827' : '#FFFFFF'
        };
    }

    function internalPersonInitials(person) {
        return initials(asText(person?.nombre_completo, 'P'), 2);
    }

    function internalTypeColor(type) {
        return isInternalFreeType(type) ? '#111827' : '#0E9F8F';
    }

    class BaseView {
        constructor(active) {
            this.active = active;
            this.session = session();
            this.promoterProviders = [];
        }

        async init() {
            if (!ensureAdminAuth()) return;
            window.mobileApp = this;
            this.renderLoading();
            await this.load();
            this.render();
        }

        renderLoading() {
            shell(this.active, 'Novepsa Planner', 'Cargando...', iconButton('refresh', 'mobileApp.reload()'), loadingState());
        }

        captureViewPosition() {
            const scrollingElement = document.scrollingElement;
            const horizontalScrolls = Array.from(document.querySelectorAll([
                '.date-strip',
                '.horizontal-scroll',
                '.vendor-scroll',
                '.side-schedule-scroll',
                '.desktop-table-scroll'
            ].join(','))).map((element, index) => ({
                index,
                left: element.scrollLeft,
                top: element.scrollTop
            }));
            return {
                left: scrollingElement?.scrollLeft || window.scrollX || 0,
                top: scrollingElement?.scrollTop || window.scrollY || 0,
                horizontalScrolls
            };
        }

        restoreViewPosition(position) {
            if (!position) return;
            const schedule = window.requestAnimationFrame
                ? window.requestAnimationFrame.bind(window)
                : ((callback) => setTimeout(callback, 0));
            schedule(() => {
                const scrollingElement = document.scrollingElement;
                if (scrollingElement) {
                    restoreScrollInstantly(scrollingElement, position.left, position.top);
                } else {
                    window.scrollTo(position.left, position.top);
                }
                const horizontalScrolls = document.querySelectorAll([
                    '.date-strip',
                    '.horizontal-scroll',
                    '.vendor-scroll',
                    '.side-schedule-scroll',
                    '.desktop-table-scroll'
                ].join(','));
                position.horizontalScrolls.forEach((saved) => {
                    const element = horizontalScrolls[saved.index];
                    if (!element) return;
                    restoreScrollInstantly(element, saved.left, saved.top);
                    syncScrollFrame(element.closest('.desktop-scroll-frame'));
                });
            });
        }

        async reload(options = {}) {
            const position = options.position || (options.preservePosition ? this.captureViewPosition() : null);
            await this.load();
            this.render();
            this.restoreViewPosition(position);
        }

        async saveInternalDayOff(row) {
            if (!row?.id) return;
            if (isPastDateKey(row.fecha)) {
                Swal.fire('Fecha cerrada', 'Las fechas anteriores ya no se pueden modificar.', 'info');
                return;
            }
            try {
                await rows(db.from(tables.internalSchedule).update({ tipo: internalDayOffType }).eq('id', asInt(row.id)).select());
                await this.reload();
                Swal.fire({ icon: 'success', title: 'Día libre marcado', timer: 1300, showConfirmButton: false });
            } catch (error) {
                Swal.fire('Error', window.StaffPlanner.duplicateMessage(error), 'error');
            }
        }

        async findInternalAssignmentConflict(value, existing) {
            let query = db.from(tables.internalSchedule)
                .select('id,fecha,personal_id,tienda_id,tipo')
                .eq('personal_id', value.personal_id)
                .eq('fecha', value.fecha)
                .limit(1);
            if (existing?.id) query = query.neq('id', asInt(existing.id));
            const conflicts = await rows(query);
            return conflicts[0] || null;
        }

        showInternalAssignmentConflict(value, conflict) {
            const person = byId(this.internalStaff, value.personal_id);
            const store = byId(this.stores, conflict.tienda_id);
            Swal.fire({
                icon: 'warning',
                title: 'Asignación duplicada',
                text: `${asText(person?.nombre_completo, 'Ese personal')} ya está asignado en ${asText(store?.nombre_display, 'otra tienda')} el ${asText(value.fecha)}. Modifica o elimina esa asignación antes de moverlo.`
            });
        }

        async loadBase() {
            const [stores, promoters, categories, internalStaff, promoterProviders, brandCatalog] = await Promise.all([
                rows(db.from(tables.stores).select('*').order('nombre_display')),
                rows(db.from(tables.impulsadoras).select('*')),
                rows(db.from(tables.categories).select('*')),
                rows(db.from(tables.internalStaff).select('*').order('nombre_completo')),
                rows(db.from(tables.promoterProviders).select('*')),
                rows(db.from(tables.brandCatalog).select('*').eq('activo', true).order('marca'))
            ]);
            this.stores = stores;
            this.promoterProviders = promoterProviders;
            this.brandCatalog = brandCatalog;
            this.promoters = promoters.map((person) => {
                const providerIds = this.promoterProviderIds(person, promoterProviders);
                return {
                    ...person,
                    _providerIds: providerIds,
                    _providerNames: providerIds.map((id) => this.providerNameById(id, brandCatalog))
                };
            });
            this.categories = categories;
            this.internalStaff = internalStaff;
        }

        promoterProviderIds(person, links = this.promoterProviders) {
            const personIds = promoterIds(person);
            const linked = (links || [])
                .filter((link) => personIds.includes(asInt(link.impulsadora_id)))
                .sort((a, b) => Number(b.es_principal === true) - Number(a.es_principal === true))
                .map((link) => asInt(link.id_proveedor))
                .filter(Boolean);
            const legacy = asInt(person?.idProveedor);
            return [...new Set([...linked, ...(legacy ? [legacy] : [])])];
        }

        providerNameById(providerId, catalog = this.brandCatalog) {
            const match = (catalog || []).find((brand) => asInt(brand.idProveedor) === asInt(providerId));
            return asText(match?.proveedor, `Proveedor ${asInt(providerId)}`);
        }

        async promoterAssignmentsForKey(key) {
            let query = db.from(tables.schedule).select('*').eq('fecha', key);
            if (this.shouldScopeToStore() && this.session.storeId) query = query.eq('tienda_id', this.session.storeId);
            return rows(query);
        }

        async promoterAssignments(date) {
            return this.promoterAssignmentsForKey(dateKey(date));
        }

        async attendanceForKey(key) {
            if (!tables.attendance) return [];
            try {
                let query = db.from(tables.attendance).select('*').eq('fecha', key);
                if (this.shouldScopeToStore() && this.session.storeId) query = query.eq('tienda_id', this.session.storeId);
                return await rows(query);
            } catch (error) {
                if (isMissingAttendanceTable(error)) return [];
                throw error;
            }
        }

        async internalAssignments(date) {
            let query = db.from(tables.internalSchedule).select('*').eq('fecha', dateKey(date));
            if (this.shouldScopeToStore() && this.session.storeId) query = query.eq('tienda_id', this.session.storeId);
            return rows(query);
        }

        async monthlyPromoterAssignments(date) {
            let query = db.from(tables.schedule)
                .select('*')
                .gte('fecha', dateKey(monthStart(date)))
                .lte('fecha', dateKey(monthEnd(date)))
                .order('fecha');
            if (this.shouldScopeToStore() && this.session.storeId) query = query.eq('tienda_id', this.session.storeId);
            return rows(query);
        }

        async monthlyInternalAssignments(date, options = {}) {
            let query = db.from(tables.internalSchedule)
                .select('*')
                .gte('fecha', dateKey(monthStart(date)))
                .lte('fecha', dateKey(monthEnd(date)))
                .order('fecha');
            const shouldScope = options.scopeToStore !== false && this.shouldScopeToStore();
            if (shouldScope && this.session.storeId) query = query.eq('tienda_id', this.session.storeId);
            return rows(query);
        }

        shouldScopeToStore() {
            return this.session.isStoreUser;
        }

        showProfile() {
            window.location.href = 'navegacion.html';
        }

        logout() {
            sessionStorage.clear();
            window.location.href = 'login.html';
        }

        scrollBlock(button, direction) {
            const frame = button?.closest('.desktop-scroll-frame');
            const track = frame?.querySelector('.desktop-scroll-track');
            if (!track) return;
            const distance = Math.max(260, Math.round(track.clientWidth * 0.72));
            track.scrollBy({ left: direction * distance, behavior: 'smooth' });
            setTimeout(() => syncScrollFrame(frame), 260);
        }

        async sendIncidentEmail(scheduleId, incident, insertedIncident) {
            try {
                const { error } = await db.functions.invoke('send-incidence-email', {
                    body: {
                        idHorario: asInt(scheduleId),
                        incidentId: asInt(insertedIncident?.id),
                        incidenceType: incident.asunto,
                        observation: incident.observacion,
                        reportedBy: asText(this.session.user?.email, this.session.roleName)
                    }
                });
                if (error) throw error;
                return true;
            } catch (error) {
                console.error('No se pudo enviar correo de incidencia:', error);
                return false;
            }
        }

        paintStorePicker(select) {
            if (!select) return;
            const store = byId(this.stores || [], select.value);
            const colors = storePickerColors(store);
            select.style.backgroundColor = colors.background;
            select.style.color = colors.color;
            select.style.borderColor = colors.border;
            select.style.fontWeight = store ? '900' : '700';
        }

        updateSearch(value, input) {
            const selectionStart = input?.selectionStart;
            const selectionEnd = input?.selectionEnd;
            this.search = value;
            this.render();
            restoreSearchFocus(input, selectionStart, selectionEnd);
        }
    }

    class PlannerView extends BaseView {
        constructor() {
            super('planner');
            this.selected = new Date();
            this.monthMode = false;
            this.sideMode = layoutMode === 'desktop';
            this.sideBulkMode = false;
            this.sideBulkPersonId = null;
            this.sideBulkDates = new Set();
            this.sideBulkValidationRows = [];
            this.vendorMode = false;
            this.summaryMode = false;
            this.onlyAssigned = false;
            this.filter = 'all';
            this.search = '';
            this.zoneFilter = '';
            this.vendorKind = 'impulso';
            this.selectedPromoterId = null;
            this.selectedInternalVendorId = null;
            this.focusedStoreIds = [];
            this.stores = [];
            this.promoters = [];
            this.categories = [];
            this.internalStaff = [];
            this.promoterRows = [];
            this.internalRows = [];
            this.monthlyRows = [];
            this.monthlyInternalRows = [];
            this.attendanceRows = [];
            this.incidentRows = [];
            this.brandCatalog = [];
            this.vendorDailySales = [];
            this.vendorProductSales = [];
            this.vendorSalesCacheKey = '';
            this.vendorSalesLoading = false;
            this.vendorProposals = [];
            this.vendorProposalsLoaded = false;
            this.vendorProposalsError = '';
        }

        async load() {
            await this.loadBase();
            const [promoterRows, internalRows, monthlyRows, monthlyInternalRows, attendanceRows] = await Promise.all([
                this.promoterAssignments(this.selected),
                this.internalAssignments(this.selected),
                this.monthlyPromoterAssignments(this.selected),
                this.monthlyInternalAssignments(this.selected),
                this.attendanceForKey(dateKey(this.selected))
            ]);
            this.promoterRows = promoterRows;
            this.internalRows = internalRows;
            this.monthlyRows = monthlyRows;
            this.monthlyInternalRows = monthlyInternalRows;
            this.attendanceRows = attendanceRows;
            if (this.sideMode) await this.loadVendorProposals();
            const scheduleIds = promoterRows.map((row) => asInt(row.id)).filter(Boolean);
            this.incidentRows = scheduleIds.length
                ? (await rows(db.from(tables.incidences).select('*').in('id_horario', scheduleIds).order('creado_en', { ascending: false })))
                    .filter((incident) => asText(incident.asunto).toUpperCase() !== automaticAbsenceSubject)
                : [];
            if (this.vendorMode && this.vendorKind === 'impulso') await this.loadVendorSales(true);
        }

        shouldScopeToStore() {
            return false;
        }

        canManagePlanner() {
            return this.session.isManager;
        }

        canEditVendor() {
            return this.session.isManager;
        }

        canReportFromPlanner() {
            return this.session.isManager;
        }

        render() {
            if (this.vendorMode) return this.renderVendorView();
            if (this.sideMode) return this.renderSideView();
            if (this.monthMode) return this.renderMonthly();
            const actions = this.plannerActions('daily');
            shell('planner', 'Planificador', prettyDate(this.selected), actions, this.dailyContent());
        }

        plannerActions(activeView) {
            if (layoutMode !== 'desktop') {
                return [
                    iconButton('today', 'mobileApp.showDailyMode()', 'Vista diaria', activeView === 'daily'),
                    iconButton('badge', 'mobileApp.showVendorMode()', 'Por vendedor', activeView === 'vendor'),
                    iconButton('table_chart', 'mobileApp.showMonthMode()', 'Calendario mensual', activeView === 'month'),
                    iconButton('refresh', 'mobileApp.reload()', 'Actualizar')
                ].join('');
            }
            return [
                iconButton('today', 'mobileApp.showDailyMode()', 'Vista diaria', activeView === 'daily'),
                iconButton('view_week', 'mobileApp.showSideMode()', 'Vista lateral', activeView === 'side'),
                iconButton('table_chart', 'mobileApp.showMonthMode()', 'Calendario mensual', activeView === 'month'),
                iconButton('badge', 'mobileApp.showVendorMode()', 'Por vendedor', activeView === 'vendor'),
                iconButton('refresh', 'mobileApp.reload()', 'Actualizar')
            ].join('');
        }

        dailyContent() {
            const entries = this.visibleEntries();
            const storeIds = new Set(entries.map((entry) => entry.storeId));
            const hasFocus = this.hasStoreFocus();
            const capacityStores = hasFocus ? this.visibleStores().filter((store) => this.isStoreFocused(asInt(store.id))) : this.visibleStores();
            const capacityAlerts = capacityStores.filter((store) => this.capacityFor(store).isFull).length;
            const promoterCount = entries.filter((entry) => entry.kind === 'impulso').length;
            const internalCount = entries.filter((entry) => entry.kind === 'interno').length;
            return `
                ${dateStrip(this.selected, 'mobileApp.selectDate')}
                ${this.hero(promoterCount, internalCount, storeIds.size, capacityAlerts)}
                ${this.capacityRail()}
                ${this.dailyFilters()}
                ${entries.length ? `<section class="planner-daily-list" aria-label="Personal asignado por tienda">${this.entrySections(entries)}</section>` : emptyState(hasFocus ? 'filter_alt_off' : 'event_busy', 'Sin asignaciones visibles', hasFocus ? 'Quita el filtro de tienda o asigna personal aquí.' : 'Elige una fecha o crea una asignación.')}
                ${this.canManagePlanner() ? '<button class="bottom-action" onclick="mobileApp.openAssignmentTypeSheet()">Asignar personal</button>' : ''}
            `;
        }

        hero(promoterCount, internalCount, storeCount, capacityAlerts) {
            const title = this.storeFilterLabel();
            return `
                <section class="planner-hero">
                    <div class="planner-hero-title"><span class="material-icons">route</span><span class="truncate">${h(title)}</span>${this.hasStoreFocus() ? '<button class="ml-auto" onclick="mobileApp.clearStoreFocus()"><span class="material-icons">close</span></button>' : ''}</div>
                    <div class="planner-metrics">
                        <div class="planner-metric"><div class="planner-metric-value">${promoterCount}</div><div class="planner-metric-label">Impulso</div></div>
                        <div class="planner-metric"><div class="planner-metric-value">${internalCount}</div><div class="planner-metric-label">Interno</div></div>
                        <div class="planner-metric"><div class="planner-metric-value">${storeCount}</div><div class="planner-metric-label">Tiendas</div></div>
                        <div class="planner-metric"><div class="planner-metric-value">${capacityAlerts}</div><div class="planner-metric-label">Cupos llenos</div></div>
                    </div>
                </section>`;
        }

        visibleStores() {
            const assigned = new Set([...this.promoterRows, ...this.internalRows].map((row) => asInt(row.tienda_id)));
            return this.stores
                .filter((store) => {
                    const id = asInt(store.id);
                    return store.activo !== false || assigned.has(id);
                })
                .sort((a, b) => {
                    const aFocusOrder = this.focusedStoreIds.indexOf(asInt(a.id));
                    const bFocusOrder = this.focusedStoreIds.indexOf(asInt(b.id));
                    const aSelected = aFocusOrder !== -1;
                    const bSelected = bFocusOrder !== -1;
                    if (aSelected !== bSelected) return aSelected ? -1 : 1;
                    if (aSelected && bSelected) return aFocusOrder - bFocusOrder;
                    const ca = this.capacityFor(a);
                    const cb = this.capacityFor(b);
                    if (ca.hasAny !== cb.hasAny) return ca.hasAny ? -1 : 1;
                    return asText(a.nombre_display).localeCompare(asText(b.nombre_display));
                });
        }

        capacityFor(store) {
            const storeId = asInt(store.id);
            const rowsForStore = this.promoterRows.filter((row) => asInt(row.tienda_id) === storeId);
            let zoneA = 0;
            let zoneB = 0;
            rowsForStore.forEach((row) => {
                const person = byId(this.promoters, row.impulsadora_id);
                const category = byId(this.categories, person?.idCategoria) || byId(this.categories, row.categoria_asignada_id);
                if (asInt(category?.id_zona) === 1) zoneA += 1;
                if (asInt(category?.id_zona) === 2) zoneB += 1;
            });
            const internalCount = this.internalRows.filter((row) => asInt(row.tienda_id) === storeId).length;
            const totalLimit = asInt(store.cupo_total);
            return {
                promoterCount: rowsForStore.length,
                internalCount,
                totalLimit,
                zoneA,
                zoneB,
                zoneALimit: asInt(store.cupo_zona_a),
                zoneBLimit: asInt(store.cupo_zona_b),
                hasAny: rowsForStore.length + internalCount > 0,
                isFull: totalLimit > 0 && rowsForStore.length >= totalLimit,
                isNearFull: totalLimit > 0 && rowsForStore.length >= totalLimit - 1
            };
        }

        capacityRail() {
            const stores = this.visibleStores();
            if (!stores.length) return '';
            const selectedCount = this.focusedStoreIds.length;
            return `
                <div class="section-title-row"><h2>Capacidad por tienda</h2>${selectedCount ? `<button class="mini-chip" onclick="mobileApp.clearStoreFocus()">Todas (${selectedCount})</button>` : ''}</div>
                ${scrollFrame('horizontal-scroll', stores.map((store) => this.capacityCard(store)).join(''), 'tiendas')}`;
        }

        capacityCard(store) {
            const capacity = this.capacityFor(store);
            const active = this.isStoreFocused(asInt(store.id));
            const progress = capacity.totalLimit > 0 ? capacity.promoterCount / capacity.totalLimit : 0;
            const progressColor = capacity.isFull ? '#DC2626' : capacity.isNearFull ? '#F97316' : '#0E9F8F';
            return `
                <button class="capacity-card app-card ${active ? 'active' : ''}" style="border-color:${active ? h(colorFromStore(store)) : '#e8e2dd'}" onclick="mobileApp.focusStore(${asInt(store.id)})">
                    <div class="flex items-center gap-2">
                        ${storeBadge(store, 40)}
                        <strong class="flex-1 truncate text-left">${h(asText(store.nombre_display))}</strong>
                        ${active ? '<span class="material-icons text-base">check_circle</span>' : ''}
                    </div>
                    <div class="flex items-end gap-2 mt-3"><span class="text-[22px] font-black">${capacity.totalLimit > 0 ? `${capacity.promoterCount}/${capacity.totalLimit}` : capacity.promoterCount}</span><span class="pb-1 text-sm font-bold text-[#756c65]">impulso</span></div>
                    <div class="my-2">${progressBar(progress, progressColor)}</div>
                    <div class="flex flex-wrap gap-1">
                        ${miniChip(`A ${capacity.zoneA}/${capacity.zoneALimit}`, '#E85D75')}
                        ${miniChip(`B ${capacity.zoneB}/${capacity.zoneBLimit}`, '#0E9F8F')}
                        ${miniChip(`Int ${capacity.internalCount}`, '#111827')}
                    </div>
                </button>`;
        }

        dailyFilters() {
            return `
                <section class="app-filter-stack">
                    <div class="app-segment-three">
                        <button class="${this.filter === 'all' ? 'active' : ''}" onclick="mobileApp.setFilter('all')">Todos</button>
                        <button class="${this.filter === 'impulso' ? 'active' : ''}" onclick="mobileApp.setFilter('impulso')">Impulso</button>
                        <button class="${this.filter === 'interno' ? 'active' : ''}" onclick="mobileApp.setFilter('interno')">Interno</button>
                    </div>
                    <label class="app-search"><span class="material-icons">search</span><input data-search-input="planner-daily" value="${h(this.search)}" oninput="mobileApp.setSearch(this.value, this)" placeholder="Buscar persona, marca, proveedor o tienda"></label>
                </section>`;
        }

        visibleEntries() {
            const items = [];
            if (this.filter === 'all' || this.filter === 'impulso') {
                this.promoterRows.forEach((row) => {
                    const person = byId(this.promoters, row.impulsadora_id);
                    const store = byId(this.stores, row.tienda_id);
                    const category = byId(this.categories, person?.idCategoria) || byId(this.categories, row.categoria_asignada_id);
                    items.push({ kind: 'impulso', row, person, store, category, storeId: asInt(row.tienda_id) });
                });
            }
            if (this.filter === 'all' || this.filter === 'interno') {
                this.internalRows.forEach((row) => {
                    items.push({ kind: 'interno', row, person: byId(this.internalStaff, row.personal_id), store: byId(this.stores, row.tienda_id), storeId: asInt(row.tienda_id) });
                });
            }
            const needle = this.search.trim().toLowerCase();
            return items
                .filter((entry) => {
                    if (this.hasStoreFocus() && !this.focusedStoreIds.includes(entry.storeId)) return false;
                    if (!needle) return true;
                    const haystack = `${promoterDisplayName(entry.person)} ${asText(entry.person?.Marca)} ${asText(entry.person?.Proveedor)} ${asText(entry.store?.nombre_display)} ${asText(entry.row.tipo)}`;
                    return normalizeSearch(haystack).includes(normalizeSearch(needle));
                })
                .sort((a, b) => {
                    const storeCompare = asText(a.store?.nombre_display).localeCompare(asText(b.store?.nombre_display));
                    if (storeCompare) return storeCompare;
                    if (a.kind !== b.kind) return a.kind === 'impulso' ? -1 : 1;
                    return promoterDisplayName(a.person).localeCompare(promoterDisplayName(b.person));
                });
        }

        entrySections(entries) {
            const grouped = {};
            entries.forEach((entry) => {
                if (!grouped[entry.storeId]) grouped[entry.storeId] = [];
                grouped[entry.storeId].push(entry);
            });
            return Object.keys(grouped)
                .sort((a, b) => asText(byId(this.stores, a)?.nombre_display).localeCompare(asText(byId(this.stores, b)?.nombre_display)))
                .map((storeId) => {
                    const store = byId(this.stores, storeId);
                    const group = grouped[storeId];
                    const impulse = group.filter((entry) => entry.kind === 'impulso').length;
                    const internal = group.length - impulse;
                    return `
                        <div class="store-section-header">
                            ${storeBadge(store, 34)}
                            <strong>${h(asText(store?.nombre_display, 'Tienda'))}</strong>
                            ${miniChip(`I ${impulse}`, '#E85D75')}
                            ${miniChip(`P ${internal}`, '#111827')}
                        </div>
                        ${group.map((entry) => this.entryTile(entry)).join('')}`;
                }).join('');
        }

        plannerAttendanceForSchedule(scheduleId) {
            return this.attendanceRows.find((row) => asInt(row.horario_id) === asInt(scheduleId)) || null;
        }

        plannerIncidentsForSchedule(scheduleId) {
            return this.incidentRows.filter((row) => asInt(row.id_horario) === asInt(scheduleId));
        }

        plannerAttendanceState(attendance) {
            const state = asText(attendance?.estado, '');
            if (state === 'aprobada') return { label: 'Aprobada', className: 'approved', icon: 'check_circle' };
            if (state === 'falta_generada') return { label: 'Falta generada', className: 'closed', icon: 'warning_amber' };
            if (state) return { label: 'Pendiente', className: 'pending', icon: 'schedule' };
            return { label: 'Pendiente', className: 'pending', icon: 'schedule' };
        }

        plannerStatusBadges(entry) {
            if (entry.kind !== 'impulso') return '';
            const attendance = this.plannerAttendanceForSchedule(entry.row.id);
            const attendanceState = this.plannerAttendanceState(attendance);
            const incidents = this.plannerIncidentsForSchedule(entry.row.id);
            const attendanceLabel = attendanceState
                ? `${attendanceState.label}${attendance?.aprobado_en ? ` - ${timeInGuayaquil(attendance.aprobado_en)}` : ''}`
                : '';
            const attendanceBadge = attendanceState ? `
                <button type="button" class="planner-status-badge icon-only ${attendanceState.className}" title="${h(attendanceLabel)}" aria-label="${h(attendanceLabel)}" onclick="mobileApp.showPlannerAttendance(${asInt(entry.row.id)})">
                    <span class="material-icons">${h(attendanceState.icon)}</span>
                </button>` : '';
            const incidentBadge = incidents.length ? `
                <button type="button" class="planner-status-badge incident" title="Ver incidencias reportadas" onclick="mobileApp.showPlannerIncidents(${asInt(entry.row.id)})">
                    <span class="material-icons">report_problem</span>
                    <span>${incidents.length}</span>
                </button>` : '';
            return [attendanceBadge, incidentBadge].filter(Boolean).join('');
        }

        entryTile(entry) {
            const isPromoter = entry.kind === 'impulso';
            const color = isPromoter ? colorFromStore(entry.store) : internalTypeColor(entry.row.tipo);
            const subtitle = isPromoter
                ? `${asText(entry.person?.Marca, 'Sin marca')} - ${asText(entry.category?.descripcion, 'Sin cat.')}`
                : `${asText(entry.row.tipo, 'TRABAJO')} - ${asText(entry.store?.nombre_display, 'Tienda')}`;
            const statusBadges = this.plannerStatusBadges(entry);
            if (isPromoter) {
                return `
                    <article class="app-list-card app-card daily-entry-card">
                        <button type="button" class="daily-entry-main" onclick="mobileApp.openEntryActions('${entry.kind}', ${asInt(entry.row.id)})">
                            <div class="app-list-card-row">
                                ${storeBadge(entry.store, 48)}
                                <span class="flex-1 min-w-0"><span class="app-list-title truncate block">${h(promoterDisplayName(entry.person))}</span><span class="app-list-subtitle truncate block">${h(subtitle)}</span></span>
                                ${miniChip('Impulso', color)}
                                <span class="material-icons text-slate-400">chevron_right</span>
                            </div>
                        </button>
                        ${statusBadges ? `<span class="daily-entry-badges">${statusBadges}</span>` : ''}
                    </article>`;
            }
            return `
                <button class="app-list-card app-card" onclick="mobileApp.openEntryActions('${entry.kind}', ${asInt(entry.row.id)})">
                    <div class="app-list-card-row">
                        <span class="store-badge-ui" style="width:48px;height:48px;background:${color}2e;color:${color}"><span class="material-icons">inventory_2</span></span>
                        <span class="flex-1 min-w-0"><span class="app-list-title truncate block">${h(asText(entry.person?.nombre_completo, 'Personal'))}</span><span class="app-list-subtitle truncate block">${h(subtitle)}</span></span>
                        ${miniChip('Interno', color)}
                        <span class="material-icons text-slate-400">chevron_right</span>
                    </div>
                </button>`;
        }

        showPlannerAttendance(id) {
            const row = this.promoterRows.find((item) => asInt(item.id) === asInt(id));
            const attendance = this.plannerAttendanceForSchedule(id);
            if (!row) {
                Swal.fire('Sin turno', 'No se encontró el turno seleccionado.', 'info');
                return;
            }
            const person = byId(this.promoters, row.impulsadora_id);
            const store = byId(this.stores, row.tienda_id);
            const state = this.plannerAttendanceState(attendance);
            const lunchMinutes = attendanceLunchMinutes(attendance);
            const field = (label, value) => `
                <div class="attendance-detail-field">
                    <span>${h(label)}</span>
                    <strong>${h(value || '-')}</strong>
                </div>`;
            Swal.fire({
                title: person ? promoterDisplayName(person) : 'Asistencia',
                html: `
                    <div class="attendance-detail-modal text-left">
                        <p class="app-list-subtitle mb-3">${h(asText(store?.nombre_display, 'Tienda'))} - ${h(asText(row.fecha))}</p>
                        ${field('Estado', state.label)}
                        ${field('Aprobación / llegada', timeInGuayaquil(attendance?.aprobado_en))}
                        ${field('Salida al almuerzo', timeInGuayaquil(attendance?.almuerzo_salida_en))}
                        ${field('Entrada del almuerzo', timeInGuayaquil(attendance?.almuerzo_ingreso_en))}
                        ${field('Tiempo de almuerzo', lunchMinutes === null ? '' : `${lunchMinutes} min`)}
                        ${field('Salida de jornada', timeInGuayaquil(attendance?.salida_en))}
                        ${field('Cierre', dateTimeInGuayaquil(attendance?.cerrado_en))}
                    </div>`,
                confirmButtonText: 'Ir a Tienda',
                showCloseButton: true
            }).then((result) => {
                if (result.isConfirmed) this.goToStoreFromPlanner(row);
            });
        }

        goToStoreFromPlanner(row) {
            if (this.session.isStoreUser && asInt(row?.tienda_id) !== asInt(this.session.storeId)) {
                Swal.fire('Punto no vinculado', 'Tu usuario de tienda solo puede abrir su propio punto de venta.', 'info');
                return;
            }
            window.location.href = storeViewUrl(row?.tienda_id, row?.fecha);
        }

        showPlannerIncidents(id) {
            const row = this.promoterRows.find((item) => asInt(item.id) === asInt(id));
            const incidents = this.plannerIncidentsForSchedule(id);
            if (!row || !incidents.length) {
                Swal.fire('Sin incidencias', 'No hay incidencias reportadas para este turno.', 'info');
                return;
            }
            const person = byId(this.promoters, row.impulsadora_id);
            const incidentRows = incidents.map((incident) => `
                <article class="attendance-incident-detail">
                    <strong>${h(asText(incident.asunto, 'Incidencia'))}</strong>
                    <small>${h(dateTimeInGuayaquil(incident.creado_en))}</small>
                    <p>${h(asText(incident.observacion, 'Sin observación'))}</p>
                </article>`).join('');
            Swal.fire({
                title: person ? promoterDisplayName(person) : 'Incidencias',
                html: `<div class="grid gap-2 text-left">${incidentRows}</div>`,
                showConfirmButton: false,
                showCloseButton: true
            });
        }

        renderMonthly() {
            const actions = this.plannerActions('month');
            shell('planner', 'Calendario', monthLabel(this.selected), actions, this.monthlyContent());
        }

        renderSideView() {
            const actions = this.plannerActions('side');
            shell('planner', 'Vista lateral', monthLabel(this.selected), actions, this.sideContent());
            this.refreshSideBulkCells();
        }

        renderVendorView() {
            const person = this.selectedVendor();
            const actions = this.plannerActions('vendor');
            const subtitle = person
                ? (this.vendorKind === 'interno' ? `INTERNO - ${asText(person.nombre_completo, 'Personal')}` : `${asText(person.Marca, 'Sin marca')} - ${promoterDisplayName(person)}`)
                : monthLabel(this.selected);
            shell('planner', 'Horario por vendedor', subtitle, actions, this.vendorContent());
        }

        sideContent() {
            return `
                ${monthControls(this.selected, 'mobileApp.changeMonth(-1)', 'mobileApp.changeMonth(1)')}
                <section class="app-filter-stack side-filter-stack ${this.canManagePlanner() ? 'has-bulk-toggle' : ''}">
                    <div class="app-segment-three">
                        <button class="${this.zoneFilter === '' ? 'active' : ''}" onclick="mobileApp.setZone('')">Todas</button>
                        <button class="${this.zoneFilter === '1' ? 'active' : ''}" onclick="mobileApp.setZone('1')">Zona A</button>
                        <button class="${this.zoneFilter === '2' ? 'active' : ''}" onclick="mobileApp.setZone('2')">Zona B</button>
                    </div>
                    ${this.canManagePlanner() ? `<button type="button" id="side-bulk-toggle" class="side-bulk-toggle ${this.sideBulkMode ? 'active' : ''}" onclick="mobileApp.toggleSideBulkSelection()" aria-label="${this.sideBulkMode ? 'Cancelar selección de varios días' : 'Seleccionar varios días'}" aria-pressed="${this.sideBulkMode}" title="${this.sideBulkMode ? 'Cancelar selección' : 'Seleccionar varios días'}"><span class="material-icons" aria-hidden="true">checklist</span></button>` : ''}
                    <label class="app-search"><span class="material-icons">search</span><input data-search-input="planner-side" value="${h(this.search)}" oninput="mobileApp.setSearch(this.value, this)" placeholder="Buscar persona, marca o proveedor"></label>
                    <button class="mini-chip justify-center" onclick="mobileApp.toggleOnlyAssigned()">${this.onlyAssigned ? 'Solo con turnos' : 'Todos'}</button>
                </section>
                ${this.vendorProposalsError ? `<p class="side-proposal-load-error" role="alert"><span class="material-icons" aria-hidden="true">warning</span>${h(this.vendorProposalsError)} <button type="button" onclick="mobileApp.reload({preservePosition:true})">Reintentar</button></p>` : ''}
                ${this.vendorProposals.some((proposal) => asText(proposal.date).startsWith(dateKey(this.selected).slice(0, 7))) ? '<p class="side-proposal-legend"><span class="material-icons" aria-hidden="true">pending_actions</span><span>Los turnos opacos son propuestas pendientes. Pulsa el icono para revisarlas, modificarlas o aprobarlas.</span></p>' : ''}
                <div id="side-bulk-tools">${this.sideBulkToolbar()}</div>
                <p class="sr-only" id="side-save-status" role="status" aria-live="polite"></p>
                ${this.sideTable()}
            `;
        }

        sideBulkToolbar() {
            if (!this.canManagePlanner()) return '';
            if (!this.sideBulkMode) return '';
            const person = this.sideBulkPerson();
            const count = this.sideBulkDates.size;
            return `<div class="side-bulk-tools active"><div class="side-bulk-help"><strong>${count ? `${h(promoterDisplayName(person))} · ${count} ${count === 1 ? 'día seleccionado' : 'días seleccionados'}` : 'Selecciona los días libres de una impulsadora'}</strong><span>Las fechas pasadas y los días ya asignados no se pueden seleccionar.</span></div><div class="side-bulk-actions"><button type="button" class="side-bulk-cancel" onclick="mobileApp.cancelSideBulkSelection()">Cancelar</button><button type="button" class="side-bulk-assign" onclick="mobileApp.openSideBulkAssignment()" ${count ? '' : 'disabled'}>Asignar a tienda</button></div></div>`;
        }

        refreshSideBulkToolbar() {
            const tools = document.getElementById('side-bulk-tools');
            if (tools) tools.innerHTML = this.sideBulkToolbar();
            const toggle = document.getElementById('side-bulk-toggle');
            if (!toggle) return;
            const label = this.sideBulkMode ? 'Cancelar selección de varios días' : 'Seleccionar varios días';
            toggle.classList.toggle('active', this.sideBulkMode);
            toggle.setAttribute('aria-label', label);
            toggle.setAttribute('aria-pressed', String(this.sideBulkMode));
            toggle.title = this.sideBulkMode ? 'Cancelar selección' : label;
        }

        toggleSideBulkSelection() {
            if (this.sideBulkMode) this.cancelSideBulkSelection();
            else this.beginSideBulkSelection();
        }

        sideBulkPerson() {
            if (!this.sideBulkPersonId) return null;
            return mergePromoterOptions(this.promoters, this.sideBulkPersonId)
                .find((item) => promoterIds(item).includes(this.sideBulkPersonId)) || byId(this.promoters, this.sideBulkPersonId);
        }

        refreshSideBulkCells() {
            const card = document.querySelector('.side-schedule-card');
            if (!card) return;
            const today = todayKeyInGuayaquil();
            card.classList.toggle('side-bulk-selecting', this.sideBulkMode);
            card.querySelectorAll('td[data-side-date]').forEach((cell) => {
                const button = cell.querySelector('button');
                if (!button) return;
                const key = cell.dataset.sideDate;
                const past = key < today;
                const ids = cell.dataset.sidePersonIds.split(',').map(Number);
                const empty = button.classList.contains('side-empty-cell');
                const samePerson = !this.sideBulkPersonId || ids.includes(this.sideBulkPersonId);
                const eligible = empty && !past && samePerson;
                const selected = this.sideBulkMode && samePerson && this.sideBulkDates.has(key);
                button.disabled = this.sideBulkMode && !eligible;
                button.classList.toggle('side-bulk-selected', selected);
                if (this.sideBulkMode && empty) {
                    if (!button.dataset.sideOriginalTitle) button.dataset.sideOriginalTitle = button.title;
                    button.setAttribute('aria-pressed', String(selected));
                    button.setAttribute('aria-label', past ? `Fecha ${key} cerrada` : `${selected ? 'Quitar' : 'Seleccionar'} ${key}`);
                    button.title = past ? 'Fecha pasada: solo consulta' : samePerson ? `${selected ? 'Quitar' : 'Seleccionar'} ${key}` : 'Solo una impulsadora a la vez';
                    button.innerHTML = selected ? '<span class="material-icons" aria-hidden="true">check</span>' : past ? '<span class="material-icons" aria-hidden="true">lock</span>' : '';
                } else {
                    button.removeAttribute('aria-pressed');
                    button.removeAttribute('aria-label');
                    if (empty) {
                        button.innerHTML = '';
                        if (button.dataset.sideOriginalTitle) button.title = button.dataset.sideOriginalTitle;
                        delete button.dataset.sideOriginalTitle;
                    }
                }
            });
        }

        beginSideBulkSelection() {
            if (!this.sideMode || !this.canManagePlanner()) return;
            this.sideBulkMode = true;
            this.sideBulkPersonId = null;
            this.sideBulkDates.clear();
            this.refreshSideBulkToolbar();
            this.refreshSideBulkCells();
        }

        cancelSideBulkSelection() {
            this.sideBulkMode = false;
            this.sideBulkPersonId = null;
            this.sideBulkDates.clear();
            this.sideBulkValidationRows = [];
            this.refreshSideBulkToolbar();
            this.refreshSideBulkCells();
        }

        selectSideBulkDate(ids, key) {
            if (!this.sideBulkMode || isPastDateKey(key)) return;
            const person = this.sidePeopleRows().find((item) => ids.some((id) => promoterIds(item).includes(id)));
            if (!person || (this.sideBulkPersonId && !promoterIds(person).includes(this.sideBulkPersonId))) return;
            if (this.monthlyRows.some((row) => promoterMatchesRow(person, row) && asText(row.fecha) === key)) return;
            if (this.sideBulkDates.has(key)) this.sideBulkDates.delete(key);
            else {
                this.sideBulkPersonId = asInt(person.id);
                this.sideBulkDates.add(key);
            }
            if (!this.sideBulkDates.size) this.sideBulkPersonId = null;
            this.refreshSideBulkToolbar();
            this.refreshSideBulkCells();
        }

        sidePeopleRows() {
            const visibleRows = this.visibleMonthRows();
            const rowPersonIds = new Set(visibleRows.map((row) => asInt(row.impulsadora_id)));
            const needle = this.search.trim().toLowerCase();
            const candidates = this.promoters
                .filter((person) => activePromoter(person) || rowPersonIds.has(asInt(person.id)))
                .filter((person) => {
                    const category = byId(this.categories, person?.idCategoria);
                    if (this.zoneFilter && String(asInt(category?.id_zona)) !== this.zoneFilter) return false;
                    if (this.onlyAssigned && !rowPersonIds.has(asInt(person.id))) return false;
                    if (!needle) return true;
                    return normalizeSearch(`${promoterDisplayName(person)} ${asText(person.Marca)} ${promoterProviderSearchText(person)} ${asText(category?.descripcion)}`).includes(normalizeSearch(needle));
                });
            return mergePromoterOptions(candidates).sort((a, b) => {
                const zoneA = asInt(byId(this.categories, a?.idCategoria)?.id_zona, 99);
                const zoneB = asInt(byId(this.categories, b?.idCategoria)?.id_zona, 99);
                if (zoneA !== zoneB) return zoneA - zoneB;
                const brandCompare = asText(a.Marca).localeCompare(asText(b.Marca));
                if (brandCompare) return brandCompare;
                return asText(a.nombre_completo).localeCompare(asText(b.nombre_completo));
            });
        }

        vendorProposalPromoterId(proposal) {
            return asInt(proposal?.horariosPromoterId || proposal?.vendorPromotor?.horariosPromoterId);
        }

        sideProposalsForPerson(person, key = '') {
            const ids = promoterIds(person);
            const month = dateKey(this.selected).slice(0, 7);
            return this.vendorProposals.filter((proposal) => {
                const proposalDate = asText(proposal.date).slice(0, 10);
                return ids.includes(this.vendorProposalPromoterId(proposal))
                    && proposalDate.startsWith(month)
                    && (!key || proposalDate === key);
            });
        }

        async vendorIntegrationRequest(method = 'GET', body = null) {
            const { data, error } = await db.auth.getSession();
            if (error || !data?.session?.access_token) throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.');
            const response = await fetch(vendorIntegrationApiUrl, {
                method,
                headers: {
                    Authorization: `Bearer ${data.session.access_token}`,
                    ...(body ? { 'Content-Type': 'application/json' } : {})
                },
                ...(body ? { body: JSON.stringify(body) } : {}),
                cache: 'no-store'
            });
            const result = await response.json().catch(() => null);
            if (!response.ok || !result?.success) throw new Error(result?.error || 'No se pudieron cargar las propuestas.');
            return result.data || {};
        }

        async loadVendorProposals() {
            if (!this.canManagePlanner()) return;
            this.vendorProposalsError = '';
            try {
                const data = await this.vendorIntegrationRequest();
                this.vendorProposals = Array.isArray(data.proposals) ? data.proposals : [];
                this.vendorProposalsLoaded = true;
            } catch (error) {
                this.vendorProposals = [];
                this.vendorProposalsLoaded = true;
                this.vendorProposalsError = error.message || 'No se pudieron cargar las propuestas.';
            }
        }

        sideTable() {
            const people = this.sidePeopleRows();
            if (!people.length) {
                return emptyState('table_view', 'Sin filas visibles', 'Ajusta los filtros para ver personal en la vista lateral.');
            }
            const daysInMonth = monthEnd(this.selected).getDate();
            const days = Array.from({ length: daysInMonth }, (_, index) => new Date(this.selected.getFullYear(), this.selected.getMonth(), index + 1));
            let lastZone = '';
            const rowsHtml = people.map((person) => {
                const category = byId(this.categories, person?.idCategoria);
                const zone = asInt(category?.id_zona);
                const zoneLabel = zone === 1 ? 'ZONA A' : zone === 2 ? 'ZONA B' : 'SIN ZONA';
                const zoneRow = zoneLabel !== lastZone ? `<tr class="side-zone-row"><th colspan="${daysInMonth + 2}">${h(zoneLabel)}</th></tr>` : '';
                const proposals = this.sideProposalsForPerson(person);
                const proposalButton = proposals.length ? `<button type="button" class="side-proposal-indicator" onclick="mobileApp.openSideProposalList('${promoterIds(person).join(',')}')" aria-label="Revisar ${proposals.length} ${proposals.length === 1 ? 'propuesta' : 'propuestas'} de ${h(promoterDisplayName(person))}" title="${proposals.length} ${proposals.length === 1 ? 'propuesta pendiente' : 'propuestas pendientes'}"><span class="material-icons" aria-hidden="true">pending_actions</span><span>${proposals.length}</span></button>` : '';
                lastZone = zoneLabel;
                return `${zoneRow}<tr>
                    <th class="side-sticky-col side-brand-col">${h(asText(person.Marca, 'Sin marca'))}</th>
                    <th class="side-sticky-col side-name-col"><span class="side-name-content"><span>${h(asText(person.nombre_completo, 'Sin nombre'))}</span>${proposalButton}</span></th>
                    ${days.map((date) => this.sideDayCell(person, date)).join('')}
                </tr>`;
            }).join('');
            const table = `
                <table class="side-schedule-table">
                    <thead>
                        <tr>
                            <th class="side-sticky-col side-brand-col">Marca</th>
                            <th class="side-sticky-col side-name-col">Nombre</th>
                            ${days.map((date) => `<th class="side-day-head"><strong>${date.getDate()}</strong><span>${h(weekLabels[date.getDay()].slice(0, 1))}</span></th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>`;
            return `<section class="side-schedule-card app-card">${scrollFrame('side-schedule-scroll', table, 'vista lateral')}</section>`;
        }

        sideDayCell(person, date) {
            const key = dateKey(date);
            const personIds = promoterIds(person).join(',');
            const cellAttributes = `data-side-date="${key}" data-side-person-ids="${personIds}"`;
            const rowsForCell = this.visibleMonthRows().filter((row) => promoterMatchesRow(person, row) && asText(row.fecha) === key);
            const proposals = this.sideProposalsForPerson(person, key);
            const proposal = proposals[0];
            const proposalStore = proposal ? byId(this.stores, proposal.horariosStoreId) : null;
            if (!rowsForCell.length) {
                if (proposal) {
                    const proposalColor = colorFromStore(proposalStore);
                    return `<td ${cellAttributes}><button type="button" class="side-proposal-pill" style="--proposal-color:${h(proposalColor)}" title="Propuesta: ${h(asText(proposalStore?.nombre_display, 'Tienda'))}" aria-label="Revisar propuesta para ${h(promoterDisplayName(person))} en ${h(asText(proposalStore?.nombre_display, 'tienda'))} el ${key}" onclick="mobileApp.openSideProposalById('${h(proposal.id)}')"><span class="material-icons" aria-hidden="true">pending_actions</span><b>${h(asText(proposalStore?.alias_tienda, '?'))}</b>${proposals.length > 1 ? `<em>+${proposals.length - 1}</em>` : ''}</button></td>`;
                }
                return `<td ${cellAttributes}><button class="side-empty-cell" title="Asignar ${h(promoterDisplayName(person))}" onclick="mobileApp.openSideCell('${personIds}', '${key}')"></button></td>`;
            }
            const row = rowsForCell[0];
            const store = byId(this.stores, row.tienda_id);
            const color = colorFromStore(store);
            const textColor = isLightColor(color) ? '#111827' : '#ffffff';
            const proposalMarker = proposal ? `<button type="button" class="side-proposal-cell-action ${asInt(row.tienda_id) !== asInt(proposal.horariosStoreId) ? 'conflict' : ''}" onclick="mobileApp.openSideProposalById('${h(proposal.id)}')" aria-label="Revisar propuesta para ${h(asText(proposalStore?.nombre_display, 'tienda'))}" title="Propuesta: ${h(asText(proposalStore?.nombre_display, 'Tienda'))}"><span class="material-icons" aria-hidden="true">pending_actions</span></button>` : '';
            return `<td ${cellAttributes}><span class="side-cell-stack"><button class="side-store-pill" style="background:${h(color)};color:${textColor}" title="${h(asText(store?.nombre_display, 'Tienda'))}" onclick="mobileApp.openSideCell('${personIds}', '${key}')">${h(asText(store?.alias_tienda, '?'))}${rowsForCell.length > 1 ? `<span>+${rowsForCell.length - 1}</span>` : ''}</button>${proposalMarker}</span></td>`;
        }

        async openSideProposalList(personIdsValue) {
            const ids = asText(personIdsValue).split(',').map((id) => asInt(id)).filter(Boolean);
            const person = this.sidePeopleRows().find((candidate) => ids.some((id) => promoterIds(candidate).includes(id)));
            const proposals = person ? this.sideProposalsForPerson(person) : [];
            if (!proposals.length) {
                Swal.fire('Sin propuestas', 'No quedan propuestas pendientes para esta impulsadora.', 'info');
                return;
            }
            await Swal.fire({
                title: promoterDisplayName(person),
                html: `<div class="side-proposal-list">${proposals.map((proposal) => {
                    const store = byId(this.stores, proposal.horariosStoreId);
                    const key = asText(proposal.date).slice(0, 10);
                    const current = this.monthlyRows.find((row) => asInt(row.impulsadora_id) === this.vendorProposalPromoterId(proposal) && asText(row.fecha) === key);
                    const currentStore = current ? byId(this.stores, current.tienda_id) : null;
                    const conflict = current && asInt(current.tienda_id) !== asInt(proposal.horariosStoreId);
                    return `<button type="button" class="side-proposal-list-item ${conflict ? 'conflict' : ''}" onclick="Swal.close(); mobileApp.openSideProposalById('${h(proposal.id)}')"><span class="material-icons" aria-hidden="true">${conflict ? 'swap_horiz' : 'pending_actions'}</span><span><strong>${h(prettyDate(parseDate(key)))}</strong><small>Propuesta: ${h(asText(store?.nombre_display, 'Tienda'))}${currentStore ? ` · Actual: ${h(asText(currentStore.nombre_display))}` : ''}</small></span><span class="material-icons" aria-hidden="true">chevron_right</span></button>`;
                }).join('')}</div>`,
                showConfirmButton: false,
                showCloseButton: true,
                customClass: { popup: 'side-proposal-list-popup' }
            });
        }

        refreshSideProposalPreview() {
            const popup = Swal.getPopup();
            const proposal = this.vendorProposals.find((item) => item.id === popup?.dataset.proposalId);
            const status = popup?.querySelector('#side-proposal-preview');
            if (!proposal || !status) return '';
            const targetStoreId = asInt(popup.querySelector('#side-proposal-store')?.value);
            const targetStore = byId(this.stores, targetStoreId);
            const promoterId = this.vendorProposalPromoterId(proposal);
            const key = asText(proposal.date).slice(0, 10);
            const current = this.monthlyRows.find((row) => asInt(row.impulsadora_id) === promoterId && asText(row.fecha) === key);
            const currentStore = current ? byId(this.stores, current.tienda_id) : null;
            const quota = targetStore ? this.quotaMessage(key, promoterId, targetStoreId, asInt(current?.id, null), this.monthlyRows) : 'Selecciona una tienda.';
            status.classList.toggle('error', Boolean(quota));
            status.innerHTML = quota
                ? `<span class="material-icons" aria-hidden="true">warning</span><span>${h(quota)}</span>`
                : current && asInt(current.tienda_id) !== targetStoreId
                    ? `<span class="material-icons" aria-hidden="true">swap_horiz</span><span>Se reemplazará <strong>${h(asText(currentStore?.nombre_display, 'la tienda actual'))}</strong> por <strong>${h(asText(targetStore?.nombre_display))}</strong>.</span>`
                    : `<span class="material-icons" aria-hidden="true">check_circle</span><span>Se aprobará el turno en <strong>${h(asText(targetStore?.nombre_display))}</strong>.</span>`;
            const confirm = Swal.getConfirmButton();
            if (confirm) confirm.disabled = Boolean(quota);
            return quota;
        }

        async rejectSideProposal(proposal) {
            const answer = await Swal.fire({
                title: 'Pedir modificación',
                input: 'textarea',
                inputLabel: 'Indica al proveedor qué debe corregir',
                inputPlaceholder: 'Ej. Mantener el turno en Vélez o proponer otra fecha.',
                inputValidator: (value) => !value?.trim() ? 'Escribe la corrección necesaria.' : undefined,
                showCancelButton: true,
                confirmButtonText: 'Enviar devolución',
                cancelButtonText: 'Cancelar'
            });
            if (!answer.isConfirmed) return;
            Swal.fire({ title: 'Enviando devolución…', allowOutsideClick: false, allowEscapeKey: false, didOpen: () => Swal.showLoading() });
            await this.vendorIntegrationRequest('POST', { action: 'reject', proposalId: proposal.id, reviewNote: answer.value.trim() });
            await this.reload({ preservePosition: true });
            Swal.fire({ icon: 'success', title: 'Propuesta devuelta', timer: 1500, showConfirmButton: false });
        }

        async openSideProposalById(proposalId) {
            const proposal = this.vendorProposals.find((item) => item.id === proposalId);
            if (!proposal) {
                Swal.fire('Propuesta actualizada', 'Esta propuesta ya no está pendiente. Actualiza la vista.', 'info');
                return;
            }
            const promoterId = this.vendorProposalPromoterId(proposal);
            const person = byId(this.promoters, promoterId);
            if (!person) return;
            const key = asText(proposal.date).slice(0, 10);
            const proposedStore = byId(this.stores, proposal.horariosStoreId);
            const current = this.monthlyRows.find((row) => asInt(row.impulsadora_id) === promoterId && asText(row.fecha) === key);
            const currentStore = current ? byId(this.stores, current.tienda_id) : null;
            const past = isPastDateKey(key);
            const options = this.stores.filter((store) => store.activo !== false).map((store) => `<option value="${asInt(store.id)}" ${asInt(store.id) === asInt(proposal.horariosStoreId) ? 'selected' : ''}>${h(asText(store.nombre_display))}</option>`).join('');
            const result = await Swal.fire({
                title: 'Revisar propuesta',
                html: `<div class="side-proposal-dialog"><div class="side-proposal-person"><span class="material-icons" aria-hidden="true">pending_actions</span><span><strong>${h(promoterDisplayName(person))}</strong><small>${h(asText(person.Marca, 'Sin marca'))} · ${h(prettyDate(parseDate(key)))}</small></span></div><dl><div><dt>Propuesta del proveedor</dt><dd>${h(asText(proposedStore?.nombre_display, 'Tienda'))}</dd></div><div><dt>Horario actual</dt><dd>${h(asText(currentStore?.nombre_display, 'Sin asignación'))}</dd></div></dl>${proposal.note ? `<p class="side-proposal-note"><strong>Nota:</strong> ${h(proposal.note)}</p>` : ''}<label for="side-proposal-store">Tienda que se aprobará</label><select id="side-proposal-store" onchange="mobileApp.refreshSideProposalPreview()" ${past ? 'disabled' : ''}>${options}</select><p id="side-proposal-preview" class="side-proposal-preview" role="status" aria-live="polite"></p>${past ? '<p class="side-proposal-locked"><span class="material-icons" aria-hidden="true">lock</span>La fecha ya pasó y no se puede modificar ni aprobar.</p>' : ''}</div>`,
                customClass: { popup: 'side-proposal-popup' },
                showConfirmButton: !past,
                showDenyButton: true,
                showCancelButton: true,
                confirmButtonText: 'Aprobar turno',
                denyButtonText: 'Pedir cambio',
                cancelButtonText: 'Cerrar',
                focusConfirm: false,
                didOpen: (popup) => {
                    popup.dataset.proposalId = proposal.id;
                    this.refreshSideProposalPreview();
                },
                preConfirm: () => {
                    const quota = this.refreshSideProposalPreview();
                    if (quota) {
                        Swal.showValidationMessage(quota);
                        return false;
                    }
                    return asInt(Swal.getPopup()?.querySelector('#side-proposal-store')?.value);
                }
            });
            if (result.isDenied) {
                try { await this.rejectSideProposal(proposal); }
                catch (error) { Swal.fire('No se pudo devolver', error.message, 'error'); }
                return;
            }
            if (!result.isConfirmed) return;
            const targetStoreId = asInt(result.value);
            const targetStore = byId(this.stores, targetStoreId);
            if (current && asInt(current.tienda_id) !== targetStoreId) {
                const confirmation = await Swal.fire({
                    title: '¿Cambiar el punto de venta?',
                    text: `${promoterDisplayName(person)} pasará de ${asText(currentStore?.nombre_display, 'la tienda actual')} a ${asText(targetStore?.nombre_display)} el ${key}.`,
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'Cambiar y aprobar',
                    cancelButtonText: 'Volver'
                });
                if (!confirmation.isConfirmed) return;
            }
            try {
                Swal.fire({ title: 'Aprobando turno…', text: 'Estamos validando nuevamente los cupos.', allowOutsideClick: false, allowEscapeKey: false, didOpen: () => Swal.showLoading() });
                await this.vendorIntegrationRequest('POST', {
                    action: 'approve',
                    proposalId: proposal.id,
                    horariosStoreId: targetStoreId,
                    replaceExisting: Boolean(current && asInt(current.tienda_id) !== targetStoreId),
                    reviewNote: targetStoreId !== asInt(proposal.horariosStoreId) ? `Tienda ajustada al aprobar: ${asText(targetStore?.nombre_display)}.` : ''
                });
                await this.reload({ preservePosition: true });
                Swal.fire({ icon: 'success', title: 'Turno aprobado', text: `Quedó registrado en ${asText(targetStore?.nombre_display)}.`, timer: 1800, showConfirmButton: false });
            } catch (error) {
                Swal.fire('No se pudo aprobar', error.message || 'Actualiza la vista e inténtalo otra vez.', 'error');
            }
        }

        updateSideCellAfterSave(savedRow) {
            if (!this.sideMode || !savedRow || asText(savedRow.fecha).slice(0, 7) !== dateKey(this.selected).slice(0, 7)) return false;
            const personId = asInt(savedRow.impulsadora_id);
            const person = this.sidePeopleRows().find((candidate) => promoterIds(candidate).includes(personId));
            const cell = Array.from(document.querySelectorAll(`.side-schedule-scroll td[data-side-date="${asText(savedRow.fecha)}"]`))
                .find((candidate) => candidate.dataset.sidePersonIds.split(',').map(Number).includes(personId));
            if (!person || !cell) return false;
            cell.outerHTML = this.sideDayCell(person, parseDate(savedRow.fecha));
            const status = document.getElementById('side-save-status');
            if (status) status.textContent = `Turno guardado para ${promoterDisplayName(person)} el ${savedRow.fecha}.`;
            return true;
        }

        refreshSideBulkPreview(resetOverrides = false) {
            const popup = Swal.getPopup();
            if (!popup) return { invalidCount: 1, assignments: [] };
            const primaryId = asInt(popup.querySelector('#side-bulk-store')?.value);
            const primaryStore = byId(this.stores, primaryId);
            const person = byId(this.promoters, this.sideBulkPersonId);
            const ids = promoterIds(this.sideBulkPerson());
            const assignments = [];
            let invalidCount = 0;
            let unavailableCount = 0;
            popup.querySelectorAll('[data-bulk-date]').forEach((line) => {
                const key = line.dataset.bulkDate;
                const alternative = line.querySelector('.side-bulk-alternative');
                const picker = alternative.querySelector('select');
                const status = line.querySelector('.side-bulk-date-status');
                if (resetOverrides) picker.value = '';
                const alternativeId = asInt(picker.value);
                const storeId = alternativeId || primaryId;
                const store = byId(this.stores, storeId);
                const duplicate = this.sideBulkValidationRows.some((row) => asText(row.fecha) === key && ids.includes(asInt(row.impulsadora_id)));
                const past = isPastDateKey(key);
                const reason = past ? 'Esta fecha ya pasó y no se puede modificar.'
                    : duplicate ? 'La impulsadora ya tiene un turno este día. Quita la fecha de la selección.'
                        : !primaryStore ? 'Elige primero la tienda principal.'
                            : !store ? 'Selecciona otro punto de venta.'
                                : this.quotaMessage(key, this.sideBulkPersonId, storeId, null, this.sideBulkValidationRows);
                const canChangeStore = !duplicate && !past && !!primaryStore;
                alternative.hidden = !canChangeStore || (!reason && !alternativeId);
                line.classList.toggle('side-bulk-date-error', !!reason && !!primaryStore);
                status.textContent = reason
                    ? `${store ? `${asText(store.nombre_display)}: ` : ''}${reason}`
                    : `Disponible en ${asText(store.nombre_display)}.`;
                if (reason) {
                    invalidCount += 1;
                    if (duplicate || past) unavailableCount += 1;
                }
                assignments.push({ fecha: key, impulsadora_id: this.sideBulkPersonId, tienda_id: storeId, categoria_asignada_id: person?.idCategoria || null });
            });
            const summary = popup.querySelector('#side-bulk-summary');
            if (summary) summary.textContent = !primaryId ? 'Selecciona una tienda para comprobar los cupos.'
                : unavailableCount ? `${unavailableCount} ${unavailableCount === 1 ? 'fecha ya no está disponible' : 'fechas ya no están disponibles'}. Pulsa Volver y quítalas de la selección.`
                    : invalidCount ? `${invalidCount} ${invalidCount === 1 ? 'fecha necesita' : 'fechas necesitan'} atención. Elige otro punto donde haya cupo.`
                    : `${assignments.length} ${assignments.length === 1 ? 'fecha lista' : 'fechas listas'} para guardar.`;
            const confirm = Swal.getConfirmButton();
            if (confirm) confirm.disabled = !primaryStore || invalidCount > 0 || !assignments.length;
            return { invalidCount, unavailableCount, assignments };
        }

        async sideBulkCurrentRows(dates) {
            return pagedRows((from, to) => db.from(tables.schedule)
                .select('id,fecha,impulsadora_id,tienda_id,categoria_asignada_id')
                .in('fecha', dates)
                .order('id')
                .range(from, to));
        }

        async openSideBulkAssignment() {
            if (!this.sideBulkMode || !this.sideBulkPersonId || !this.sideBulkDates.size) return;
            const person = this.sideBulkPerson();
            if (!person) return;
            const dates = [...this.sideBulkDates].sort();
            const stores = this.stores
                .filter((store) => store.activo !== false)
                .sort((a, b) => asText(a.nombre_display).localeCompare(asText(b.nombre_display)));
            if (!stores.length) {
                Swal.fire('Sin tiendas', 'No hay puntos de venta activos para asignar.', 'info');
                return;
            }
            const options = stores.map((store) => `<option value="${asInt(store.id)}">${h(asText(store.nombre_display))}</option>`).join('');
            const viewPosition = this.captureViewPosition();
            this.sideBulkValidationRows = this.monthlyRows;
            const result = await Swal.fire({
                title: `Asignar ${dates.length} ${dates.length === 1 ? 'día' : 'días'}`,
                html: `<div class="side-bulk-dialog"><p class="side-bulk-person">${h(promoterDisplayName(person))} · ${h(asText(person.Marca, 'Sin marca'))}</p><label class="side-bulk-main-label" for="side-bulk-store">Tienda principal</label><select id="side-bulk-store" class="side-bulk-store-select" onchange="mobileApp.refreshSideBulkPreview(true)"><option value="">Seleccionar tienda...</option>${options}</select><p id="side-bulk-summary" class="side-bulk-summary" role="status" aria-live="polite"></p><div class="side-bulk-date-list">${dates.map((key) => `<div class="side-bulk-date" data-bulk-date="${key}"><div class="side-bulk-date-heading"><strong>${h(prettyDate(parseDate(key)))}</strong><span>${key}</span></div><p class="side-bulk-date-status"></p><label class="side-bulk-alternative" hidden>Otro punto para este día<select onchange="mobileApp.refreshSideBulkPreview()"><option value="">Elegir otro punto...</option>${options}</select></label></div>`).join('')}</div><p class="side-bulk-footnote">Solo se guardarán días libres desde hoy. Los cupos se verificarán otra vez antes de confirmar.</p></div>`,
                customClass: { popup: 'side-bulk-popup' },
                showCancelButton: true,
                confirmButtonText: `Guardar ${dates.length} ${dates.length === 1 ? 'día' : 'días'}`,
                cancelButtonText: 'Volver',
                focusConfirm: false,
                showLoaderOnConfirm: true,
                allowOutsideClick: () => !Swal.isLoading(),
                didOpen: () => this.refreshSideBulkPreview(),
                preConfirm: async () => {
                    try {
                        this.sideBulkValidationRows = await this.sideBulkCurrentRows(dates);
                        const preview = this.refreshSideBulkPreview();
                        if (preview.invalidCount) {
                            Swal.showValidationMessage(preview.unavailableCount
                                ? 'Una fecha fue asignada o cerrada mientras preparabas el lote. Vuelve y quítala de la selección.'
                                : 'Revisa las fechas con aviso y elige otro punto de venta donde haya cupo.');
                            window.setTimeout(() => this.refreshSideBulkPreview(), 0);
                            return false;
                        }
                        return await rows(db.from(tables.schedule).insert(preview.assignments).select());
                    } catch (error) {
                        Swal.showValidationMessage(window.StaffPlanner.duplicateMessage(error));
                        return false;
                    }
                }
            });
            if (!result.isConfirmed) return;
            const savedRows = Array.isArray(result.value) ? result.value : [];
            this.cancelSideBulkSelection();
            if (savedRows.length !== dates.length) {
                await this.reload({ position: viewPosition });
                return;
            }
            this.monthlyRows.push(...savedRows);
            savedRows.forEach((row) => {
                if (asText(row.fecha) === dateKey(this.selected)) this.promoterRows.push(row);
                this.updateSideCellAfterSave(row);
            });
            const status = document.getElementById('side-save-status');
            if (status) status.textContent = `${savedRows.length} ${savedRows.length === 1 ? 'turno guardado' : 'turnos guardados'} para ${promoterDisplayName(person)}.`;
        }

        vendorContent() {
            const person = this.selectedVendor();
            const people = this.vendorPeopleRows();
            const internalMode = this.vendorKind === 'interno';
            return `
                ${monthControls(this.selected, 'mobileApp.changeMonth(-1)', 'mobileApp.changeMonth(1)')}
                <section class="app-filter-stack vendor-filter-stack">
                    <div class="app-segment">
                        <button class="${!internalMode ? 'active' : ''}" onclick="mobileApp.setVendorKind('impulso')">Impulsadoras</button>
                        <button class="${internalMode ? 'active' : ''}" onclick="mobileApp.setVendorKind('interno')">Personal interno</button>
                    </div>
                    <label class="app-search"><span class="material-icons">search</span><input data-search-input="planner-vendor" value="${h(this.search)}" oninput="mobileApp.setSearch(this.value, this)" placeholder="${internalMode ? 'Buscar personal, tienda, codigo o PIN' : 'Buscar vendedor, marca, proveedor, codigo o PIN'}"></label>
                    <button class="mini-chip justify-center" onclick="mobileApp.toggleOnlyAssigned()">${this.onlyAssigned ? 'Solo con turnos' : 'Todos'}</button>
                </section>
                ${this.vendorSelector(people)}
                ${person ? this.vendorSchedule(person) : (people.length ? emptyState('badge', internalMode ? 'Elige personal interno' : 'Elige un vendedor', 'Selecciona una persona para ver su horario mensual.') : '')}
            `;
        }

        vendorPeopleRows() {
            if (this.vendorKind === 'interno') return this.internalVendorPeopleRows();
            const rowPersonIds = new Set(this.monthlyRows.map((row) => asInt(row.impulsadora_id)));
            const selectedId = asInt(this.selectedPromoterId);
            const needle = normalizeSearch(this.search);
            const candidates = this.promoters
                .filter((person) => activePromoter(person) || rowPersonIds.has(asInt(person.id)))
                .filter((person) => {
                    const hasRows = rowPersonIds.has(asInt(person.id));
                    if (this.onlyAssigned && !hasRows) return false;
                    if (!needle) return true;
                    const category = byId(this.categories, person?.idCategoria);
                    return `${normalizeSearch(promoterDisplayName(person))} ${normalizeSearch(person.Marca)} ${normalizeSearch(promoterProviderSearchText(person))} ${normalizeSearch(person.idVendedor)} ${normalizeSearch(promoterPin(person))} ${normalizeSearch(category?.descripcion)}`.includes(needle);
                });
            return mergePromoterOptions(candidates, selectedId).sort((a, b) => {
                const aSelected = promoterIds(a).includes(selectedId);
                const bSelected = promoterIds(b).includes(selectedId);
                if (aSelected !== bSelected) return aSelected ? -1 : 1;
                const countA = this.vendorScheduleRows(a).length;
                const countB = this.vendorScheduleRows(b).length;
                if (countA !== countB) return countB - countA;
                const brandCompare = asText(a.Marca).localeCompare(asText(b.Marca));
                if (brandCompare) return brandCompare;
                return promoterDisplayName(a).localeCompare(promoterDisplayName(b));
            });
        }

        internalVendorPeopleRows() {
            const rowPersonIds = new Set(this.monthlyInternalRows.map((row) => asInt(row.personal_id)));
            const selectedId = asInt(this.selectedInternalVendorId);
            const needle = normalizeSearch(this.search);
            return this.internalStaff
                .filter((person) => activeInternal(person) || rowPersonIds.has(asInt(person.id)))
                .filter((person) => {
                    const personRows = this.internalVendorScheduleRows(person);
                    if (this.onlyAssigned && !personRows.length) return false;
                    if (!needle) return true;
                    const storeNames = personRows.map((row) => asText(byId(this.stores, row.tienda_id)?.nombre_display)).join(' ');
                    return `${normalizeSearch(person.nombre_completo)} ${normalizeSearch(person.idVendedor || person.idvendedor)} ${normalizeSearch(person.PIN || person.pin)} ${normalizeSearch(storeNames)}`.includes(needle);
                })
                .sort((a, b) => {
                    const aSelected = asInt(a.id) === selectedId;
                    const bSelected = asInt(b.id) === selectedId;
                    if (aSelected !== bSelected) return aSelected ? -1 : 1;
                    const countA = this.internalVendorScheduleRows(a).length;
                    const countB = this.internalVendorScheduleRows(b).length;
                    if (countA !== countB) return countB - countA;
                    return asText(a.nombre_completo).localeCompare(asText(b.nombre_completo));
                });
        }

        vendorSelector(people) {
            if (!people.length) {
                return emptyState('person_search', 'Sin personas visibles', 'Ajusta la busqueda o muestra tambien personas sin turnos.');
            }
            const selected = this.vendorKind === 'interno' ? this.selectedInternalVendorId : this.selectedPromoterId;
            return `
                <div class="section-title-row"><h2>${this.vendorKind === 'interno' ? 'Personal interno' : 'Vendedores'}</h2>${selected ? `<button class="mini-chip" onclick="mobileApp.clearVendorSelection()">Limpiar</button>` : ''}</div>
                ${scrollFrame('vendor-scroll', people.map((person) => this.vendorCard(person)).join(''), 'vendedores')}`;
        }

        vendorCard(person) {
            if (this.vendorKind === 'interno') return this.internalVendorCard(person);
            const selected = promoterIds(person).includes(asInt(this.selectedPromoterId));
            const rowsForPerson = this.vendorScheduleRows(person);
            const storeCount = new Set(rowsForPerson.map((row) => asInt(row.tienda_id))).size;
            return `
                <button class="vendor-card app-card ${selected ? 'active' : ''}" onclick="mobileApp.selectVendor(${asInt(person.id)})">
                    <span class="vendor-avatar">${h(initials(promoterDisplayName(person), 1))}</span>
                    <span class="vendor-card-copy">
                        <strong>${h(promoterDisplayName(person))}</strong>
                        <small>${h(promoterVendorMeta(person))}</small>
                    </span>
                    <span class="vendor-card-stats">
                        ${miniChip(`${rowsForPerson.length} días`, '#E85D75')}
                        ${miniChip(`${storeCount} puntos`, '#0E9F8F')}
                    </span>
                    ${selected ? '<span class="material-icons vendor-card-check">check_circle</span>' : ''}
                </button>`;
        }

        internalVendorCard(person) {
            const selected = asInt(person.id) === asInt(this.selectedInternalVendorId);
            const rowsForPerson = this.internalVendorScheduleRows(person);
            const storeCount = new Set(rowsForPerson.map((row) => asInt(row.tienda_id))).size;
            const primaryStore = byId(this.stores, rowsForPerson[0]?.tienda_id || person?.idBodega || person?.idbodega);
            const tone = internalPersonTone(person, rowsForPerson[0], primaryStore);
            return `
                <button class="vendor-card app-card ${selected ? 'active' : ''}" onclick="mobileApp.selectInternalVendor(${asInt(person.id)})">
                    <span class="vendor-avatar" style="background:${h(tone.avatar)};color:${h(tone.avatarText)}">${h(internalPersonInitials(person))}</span>
                    <span class="vendor-card-copy">
                        <strong>${h(asText(person.nombre_completo, 'Personal'))}</strong>
                        <small>${h(this.internalVendorMeta(person))}</small>
                    </span>
                    <span class="vendor-card-stats">
                        ${miniChip(`${rowsForPerson.length} días`, '#0E9F8F')}
                        ${miniChip(`${storeCount} tiendas`, '#111827')}
                    </span>
                    ${selected ? '<span class="material-icons vendor-card-check">check_circle</span>' : ''}
                </button>`;
        }

        selectedVendor() {
            if (this.vendorKind === 'interno') {
                const selectedId = asInt(this.selectedInternalVendorId);
                if (!selectedId) return null;
                return byId(this.internalStaff, selectedId) || null;
            }
            const selectedId = asInt(this.selectedPromoterId);
            if (!selectedId) return null;
            const direct = byId(this.promoters, selectedId);
            if (!direct) return null;
            return mergePromoterOptions(this.promoters, selectedId)
                .find((person) => promoterIds(person).includes(selectedId)) || direct;
        }

        vendorScheduleRows(person) {
            if (this.vendorKind === 'interno') return this.internalVendorScheduleRows(person);
            if (!person) return [];
            return this.monthlyRows
                .filter((row) => promoterMatchesRow(person, row))
                .sort((a, b) => asText(a.fecha).localeCompare(asText(b.fecha)) || asText(byId(this.stores, a.tienda_id)?.nombre_display).localeCompare(asText(byId(this.stores, b.tienda_id)?.nombre_display)));
        }

        async loadVendorSales(force = false) {
            const person = this.vendorKind === 'impulso' ? this.selectedVendor() : null;
            const vendorId = asInt(person?.idVendedor);
            const first = dateKey(monthStart(this.selected));
            const last = dateKey(monthEnd(this.selected));
            const cacheKey = `${vendorId}:${first}:${last}`;
            if (!this.session.isManager || !vendorId) {
                this.vendorDailySales = [];
                this.vendorProductSales = [];
                this.vendorSalesCacheKey = cacheKey;
                this.vendorSalesLoading = false;
                return;
            }
            if (!force && this.vendorSalesCacheKey === cacheKey) {
                this.vendorSalesLoading = false;
                return;
            }
            this.vendorSalesLoading = true;
            try {
                await this.ensureBrandCatalog();
                const [daily, products] = await Promise.all([
                    rows(db.from(tables.dailySales).select('*').eq('id_vendedor', vendorId).gte('fecha', first).lte('fecha', last).order('fecha')),
                    rows(db.from(tables.dailySalesProducts).select('*').eq('id_vendedor', vendorId).gte('fecha', first).lte('fecha', last).order('fecha').order('producto'))
                ]);
                this.vendorDailySales = daily;
                this.vendorProductSales = products;
                this.vendorSalesCacheKey = cacheKey;
            } catch (error) {
                console.error('No se pudo cargar el detalle de ventas del vendedor:', error);
                this.vendorDailySales = [];
                this.vendorProductSales = [];
            } finally {
                this.vendorSalesLoading = false;
            }
        }

        vendorSaleForDate(person, key) {
            const vendorId = asInt(person?.idVendedor);
            return this.vendorDailySales.find((item) => asInt(item.id_vendedor) === vendorId && asText(item.fecha) === key) || null;
        }

        vendorProductsForDate(person, key) {
            const vendorId = asInt(person?.idVendedor);
            const providerIds = this.promoterProviderIds(person);
            return this.vendorProductSales.filter((item) => asInt(item.id_vendedor) === vendorId
                && asText(item.fecha) === key
                && (!providerIds.length || providerIds.includes(asInt(item.id_proveedor))));
        }

        salesMoney(value) {
            return new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(Number(value) || 0);
        }

        salesQuantity(value) {
            return new Intl.NumberFormat('es-EC', { maximumFractionDigits: 2 }).format(Number(value) || 0);
        }

        providerSalesGroups(products) {
            const groups = new Map();
            products.forEach((item) => {
                const providerId = asInt(item.id_proveedor);
                const current = groups.get(providerId) || {
                    id: providerId,
                    name: asText(item.proveedor, this.providerNameById(providerId)),
                    sales: 0,
                    items: 0,
                    products: []
                };
                current.sales += Number(item.venta_neta || 0);
                current.items += Number(item.cantidad_neta || 0);
                current.products.push(item);
                groups.set(providerId, current);
            });
            return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
        }

        vendorSalesIndicator(person, key) {
            const sale = this.vendorSaleForDate(person, key);
            if (!sale) return '';
            const products = this.vendorProductsForDate(person, key);
            const providerSales = products.reduce((sum, item) => sum + Number(item.venta_neta || 0), 0);
            const providerItems = products.reduce((sum, item) => sum + Number(item.cantidad_neta || 0), 0);
            const tooltip = `Venta total ${this.salesMoney(sale.ventas_netas)} · Proveedores ${this.salesMoney(providerSales)} · ${this.salesQuantity(providerItems)} ítems`;
            return `<span class="vendor-sales-indicator" title="${h(tooltip)}"><span class="material-icons" aria-hidden="true">payments</span><strong>${h(this.salesMoney(sale.ventas_netas))}</strong><span class="vendor-sales-tooltip" role="tooltip"><b>Venta total: ${h(this.salesMoney(sale.ventas_netas))}</b><small>Proveedores asignados: ${h(this.salesMoney(providerSales))}</small><small>${h(this.salesQuantity(providerItems))} ítems de proveedores</small><em>Pulsa para ver el desglose</em></span></span>`;
        }

        internalVendorScheduleRows(person) {
            if (!person) return [];
            return this.monthlyInternalRows
                .filter((row) => asInt(row.personal_id) === asInt(person.id))
                .sort((a, b) => asText(a.fecha).localeCompare(asText(b.fecha)) || asText(byId(this.stores, a.tienda_id)?.nombre_display).localeCompare(asText(byId(this.stores, b.tienda_id)?.nombre_display)));
        }

        vendorSchedule(person) {
            if (this.vendorKind === 'interno') return this.internalVendorSchedule(person);
            const rowsForPerson = this.vendorScheduleRows(person);
            const storeCount = new Set(rowsForPerson.map((row) => asInt(row.tienda_id))).size;
            return `
                <section class="vendor-schedule-panel">
                    <div class="vendor-schedule-head app-card">
                        <span class="vendor-avatar large">${h(initials(promoterDisplayName(person)))}</span>
                        <span class="flex-1 min-w-0">
                            <strong>${h(promoterDisplayName(person))}</strong>
                            <small>${h(promoterVendorMeta(person))}</small>
                        </span>
                        ${this.canEditVendor() || this.canManagePlanner() ? `
                            <span class="vendor-schedule-actions">
                                ${this.canEditVendor() ? `<button class="planner-icon-btn" title="Editar vendedor" onclick="mobileApp.showVendorEditForm(${asInt(person.id)})"><span class="material-icons">manage_accounts</span></button>` : ''}
                                ${!isPastDateKey(dateKey(this.defaultVendorDate())) ? `<button class="planner-icon-btn" title="Asignar día" aria-label="Asignar un día a ${h(promoterDisplayName(person))}" onclick="mobileApp.showPromoterFormForPerson(${asInt(person.id)}, '${dateKey(this.defaultVendorDate())}')"><span class="material-icons">edit_calendar</span></button>` : ''}
                            </span>` : ''}
                    </div>
                    <div class="vendor-stat-row">
                        ${this.vendorStat('Dias asignados', rowsForPerson.length, 'event_available', '#E85D75')}
                        ${this.vendorStat('Puntos', storeCount, 'storefront', '#0E9F8F')}
                        ${this.vendorStat('Mes', monthShort[this.selected.getMonth()], 'calendar_month', '#111827')}
                        ${this.vendorStat('PIN', promoterPin(person) || '-', 'pin', '#111827')}
                    </div>
                    ${this.vendorSalesLoading ? '<div class="mx-[18px] mb-3 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800" role="status">Cargando ventas del vendedor…</div>' : ''}
                    ${calendarBoard({
                        selected: this.selected,
                        rows: rowsForPerson,
                        subtitle: `${asText(person.Marca, 'Sin marca')} - ${promoterDisplayName(person)}`,
                        countLabel: 'días',
                        personId: () => asInt(person.id),
                        peopleLabel: () => `${storeCount} puntos`,
                        dayHandler: 'mobileApp.openVendorDay',
                        hasDayContent: (key) => Boolean(this.vendorSaleForDate(person, key)),
                        cellClass: (key) => this.vendorSaleForDate(person, key) ? 'has-sales' : '',
                        cellContent: (dayRows, key) => `<div>${dayRows.slice(0, 3).map((row) => this.vendorCalendarLabel(row)).join('')}${dayRows.length > 3 ? `<div class="text-[8px] font-black text-[#756c65] mt-1">+${dayRows.length - 3} más</div>` : ''}${this.vendorSalesIndicator(person, key)}</div>`
                    })}
                </section>`;
        }

        internalVendorSchedule(person) {
            const rowsForPerson = this.internalVendorScheduleRows(person);
            const storeCount = new Set(rowsForPerson.map((row) => asInt(row.tienda_id))).size;
            const primaryStore = byId(this.stores, rowsForPerson[0]?.tienda_id || person?.idBodega || person?.idbodega);
            const tone = internalPersonTone(person, rowsForPerson[0], primaryStore);
            return `
                <section class="vendor-schedule-panel">
                    <div class="vendor-schedule-head app-card">
                        <span class="vendor-avatar large" style="background:${h(tone.avatar)};color:${h(tone.avatarText)}">${h(internalPersonInitials(person))}</span>
                        <span class="flex-1 min-w-0">
                            <strong>${h(asText(person.nombre_completo, 'Personal'))}</strong>
                            <small>${h(this.internalVendorMeta(person))}</small>
                        </span>
                        ${this.canManagePlanner() ? `
                            <span class="vendor-schedule-actions">
                                <button class="planner-icon-btn" title="Asignar día" onclick="mobileApp.showInternalFormForPerson(${asInt(person.id)}, '${dateKey(this.defaultVendorDate())}')"><span class="material-icons">edit_calendar</span></button>
                            </span>` : ''}
                    </div>
                    <div class="vendor-stat-row">
                        ${this.vendorStat('Dias asignados', rowsForPerson.length, 'event_available', '#0E9F8F')}
                        ${this.vendorStat('Tiendas', storeCount, 'storefront', '#111827')}
                        ${this.vendorStat('Mes', monthShort[this.selected.getMonth()], 'calendar_month', '#111827')}
                        ${this.vendorStat('PIN', asText(person.PIN || person.pin, '-'), 'pin', '#111827')}
                    </div>
                    ${calendarBoard({
                        selected: this.selected,
                        rows: rowsForPerson,
                        subtitle: `INTERNO - ${asText(person.nombre_completo, 'Personal')}`,
                        countLabel: 'días',
                        personId: () => asInt(person.id),
                        peopleLabel: () => `${storeCount} tiendas`,
                        dayHandler: 'mobileApp.openVendorDay',
                        cellContent: (dayRows) => `<div>${dayRows.slice(0, 3).map((row) => this.vendorCalendarLabel(row)).join('')}${dayRows.length > 3 ? `<div class="text-[8px] font-black text-[#756c65] mt-1">+${dayRows.length - 3} más</div>` : ''}</div>`
                    })}
                </section>`;
        }

        async ensureBrandCatalog() {
            if (this.brandCatalog?.length) return this.brandCatalog;
            this.brandCatalog = await rows(db.from(tables.brandCatalog).select('*').eq('activo', true).order('marca'));
            return this.brandCatalog;
        }

        usefulValue(value) {
            const text = asText(value).trim();
            return text && text !== '0' ? text : '';
        }

        emailList(value) {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const values = Array.isArray(value) ? value : asText(value).split(/[,;\n]+/);
            const seen = new Set();
            const emails = [];
            values.forEach((item) => {
                const email = asText(item).trim().toLowerCase();
                if (!email || !emailPattern.test(email) || seen.has(email)) return;
                seen.add(email);
                emails.push(email);
            });
            return emails;
        }

        emailListText(value) {
            return this.emailList(value).join(', ');
        }

        brandLabel(brand) {
            return `${asText(brand?.marca, 'Sin marca')} - ${asText(brand?.proveedor, 'Sin proveedor')} (#${asText(brand?.idMarca, '-')})`;
        }

        brandOptionsHtml() {
            return this.brandCatalog.map((brand) => `<option value="${h(this.brandLabel(brand))}"></option>`).join('');
        }

        getBrandByIdMarca(idMarca) {
            const id = asInt(idMarca);
            if (!id) return null;
            return this.brandCatalog.find((brand) => asInt(brand.idMarca) === id) || null;
        }

        getUniqueBrandByName(name) {
            const normalized = normalizeSearch(name);
            if (!normalized) return null;
            const matches = this.brandCatalog.filter((brand) => normalizeSearch(brand.marca) === normalized);
            return matches.length === 1 ? matches[0] : null;
        }

        getPersonBrand(person) {
            return this.getBrandByIdMarca(person?.idMarca) || this.getUniqueBrandByName(person?.Marca);
        }

        resolveBrandInput(value) {
            const rawValue = asText(value).trim();
            if (!rawValue) return null;
            const idMatch = rawValue.match(/#(\d+)/);
            if (idMatch) return this.getBrandByIdMarca(idMatch[1]);
            const normalizedValue = normalizeSearch(rawValue);
            return this.brandCatalog.find((brand) => normalizeSearch(this.brandLabel(brand)) === normalizedValue)
                || this.getUniqueBrandByName(rawValue);
        }

        getProviderEmails(idProveedor) {
            const providerId = asInt(idProveedor);
            if (!providerId) return [];
            const catalogEmails = this.brandCatalog
                .filter((brand) => asInt(brand.idProveedor) === providerId)
                .flatMap((brand) => [
                    ...this.emailList(brand.correos_proveedor),
                    ...this.emailList(brand.correo_proveedor),
                ]);
            const normalizedCatalogEmails = this.emailList(catalogEmails);
            if (normalizedCatalogEmails.length) return normalizedCatalogEmails;
            return this.emailList(this.promoters
                .filter((person) => asInt(person.idProveedor) === providerId)
                .flatMap((person) => this.emailList(person.Correo)));
        }

        getProviderEmail(idProveedor) {
            return this.getProviderEmails(idProveedor).join(', ');
        }

        vendorBrandFormHtml(person) {
            const brand = this.getPersonBrand(person);
            const initialBrand = brand ? this.brandLabel(brand) : '';
            const providerText = brand?.proveedor || this.usefulValue(person.Proveedor) || 'Selecciona una marca registrada';
            const emailValue = brand ? this.getProviderEmail(brand.idProveedor) : this.emailListText(person.Correo);
            this.vendorProviderDraftIds = this.promoterProviderIds(person);
            return `
                <div>
                    <label class="block text-xs font-bold text-slate-500 mb-1">Marca registrada *</label>
                    <input type="text" id="swal-brand-search" list="swal-brand-options" class="w-full p-3 border rounded-xl" value="${h(initialBrand)}" placeholder="Buscar marca o proveedor">
                    <datalist id="swal-brand-options">${this.brandOptionsHtml()}</datalist>
                    <div id="swal-brand-provider" class="mt-2 rounded-xl bg-slate-50 border border-slate-100 px-3 py-2 text-xs text-slate-500">${h(providerText)}</div>
                </div>
                <div>
                    <label class="block text-xs font-bold text-slate-500 mb-1">Correos del proveedor</label>
                    <textarea id="swal-correo" class="w-full min-h-[86px] p-3 border rounded-xl resize-none bg-slate-50 text-slate-500 cursor-not-allowed" placeholder="Se completa con el proveedor seleccionado" readonly aria-readonly="true">${h(emailValue)}</textarea>
                </div>
                <div>
                    <label for="swal-extra-provider" class="block text-xs font-bold text-slate-500 mb-1">Proveedores asignados</label>
                    <p class="text-xs text-slate-500 mb-2">La marca registrada define el proveedor principal. Puedes agregar otros proveedores sin duplicar a la impulsadora.</p>
                    <div class="vendor-provider-add-row">
                        <select id="swal-extra-provider" class="w-full p-3 border rounded-xl" aria-label="Proveedor adicional"></select>
                        <button type="button" id="swal-add-provider" class="vendor-provider-add-button">Agregar</button>
                    </div>
                    <div id="swal-provider-chips" class="vendor-provider-chips" aria-live="polite"></div>
                </div>`;
        }

        bindVendorBrandPicker() {
            const input = document.getElementById('swal-brand-search');
            const providerEl = document.getElementById('swal-brand-provider');
            const emailInput = document.getElementById('swal-correo');
            if (!input || !providerEl || !emailInput) return;

            const uniqueProviders = [...new Map(this.brandCatalog.map((brand) => [
                asInt(brand.idProveedor),
                { id: asInt(brand.idProveedor), name: asText(brand.proveedor, `Proveedor ${asInt(brand.idProveedor)}`) }
            ])).values()].filter((provider) => provider.id).sort((a, b) => a.name.localeCompare(b.name, 'es'));
            const select = document.getElementById('swal-extra-provider');
            const addButton = document.getElementById('swal-add-provider');
            const chips = document.getElementById('swal-provider-chips');

            const renderProviders = () => {
                if (!select || !chips) return;
                const primaryId = asInt(this.resolveBrandInput(input.value)?.idProveedor);
                this.vendorProviderDraftIds = [...new Set((this.vendorProviderDraftIds || []).map(asInt).filter(Boolean))];
                if (primaryId && !this.vendorProviderDraftIds.includes(primaryId)) this.vendorProviderDraftIds.push(primaryId);
                const available = uniqueProviders.filter((provider) => !this.vendorProviderDraftIds.includes(provider.id));
                select.innerHTML = `<option value="">${available.length ? 'Seleccionar proveedor…' : 'Todos los proveedores elegidos'}</option>${available.map((provider) => `<option value="${provider.id}">${h(provider.name)} · ID ${provider.id}</option>`).join('')}`;
                select.disabled = !available.length;
                if (addButton) addButton.disabled = !available.length;
                chips.innerHTML = this.vendorProviderDraftIds.map((providerId) => {
                    const principal = providerId === primaryId;
                    const providerName = this.providerNameById(providerId);
                    return `<span class="vendor-provider-chip"><span><strong>${h(providerName)}</strong><small>ID ${providerId}${principal ? ' · Principal' : ''}</small></span>${principal ? '<span class="material-icons" aria-hidden="true">verified</span>' : `<button type="button" data-remove-provider="${providerId}" aria-label="Quitar ${h(providerName)}"><span class="material-icons" aria-hidden="true">close</span></button>`}</span>`;
                }).join('');
                chips.querySelectorAll('[data-remove-provider]').forEach((button) => button.addEventListener('click', () => {
                    const providerId = asInt(button.dataset.removeProvider);
                    this.vendorProviderDraftIds = this.vendorProviderDraftIds.filter((id) => id !== providerId);
                    renderProviders();
                }));
            };

            const renderBrand = () => {
                const brand = this.resolveBrandInput(input.value);
                if (!brand) {
                    providerEl.textContent = 'Elige una marca de la lista para asociar proveedor e IDs internos.';
                    providerEl.className = 'mt-2 rounded-xl bg-amber-50 border border-amber-100 px-3 py-2 text-xs text-amber-700';
                    emailInput.value = '';
                    renderProviders();
                    return;
                }
                providerEl.innerHTML = `
                    <div class="font-bold text-slate-700">${h(asText(brand.proveedor, 'Sin proveedor'))}</div>
                    <div>ID marca ${h(asText(brand.idMarca))} · ID proveedor ${h(asText(brand.idProveedor))}</div>`;
                providerEl.className = 'mt-2 rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2 text-xs text-emerald-700';
                emailInput.value = this.getProviderEmail(brand.idProveedor);
                if (!this.vendorProviderDraftIds.includes(asInt(brand.idProveedor))) {
                    this.vendorProviderDraftIds.push(asInt(brand.idProveedor));
                }
                renderProviders();
            };

            addButton?.addEventListener('click', () => {
                const providerId = asInt(select?.value);
                if (!providerId || this.vendorProviderDraftIds.includes(providerId)) return;
                this.vendorProviderDraftIds.push(providerId);
                renderProviders();
            });

            input.addEventListener('input', renderBrand);
            renderBrand();
        }

        readVendorBrandSelection() {
            const brand = this.resolveBrandInput(document.getElementById('swal-brand-search')?.value);
            if (!brand) {
                Swal.showValidationMessage('Selecciona una marca registrada de la lista.');
                return null;
            }
            const correos = this.getProviderEmails(brand.idProveedor);
            const providerIds = [...new Set([
                asInt(brand.idProveedor),
                ...(this.vendorProviderDraftIds || []).map(asInt)
            ].filter(Boolean))];
            return { brand, correo: correos.join(', '), correos, providerIds };
        }

        promoterBrandPayload(brand, correos) {
            const emailText = this.emailListText(correos?.length ? correos : this.getProviderEmails(brand.idProveedor));
            return {
                Marca: brand.marca || null,
                idMarca: asInt(brand.idMarca) || null,
                Proveedor: brand.proveedor || null,
                idProveedor: asInt(brand.idProveedor) || null,
                Correo: emailText || this.emailListText(brand.correo_proveedor) || null
            };
        }

        async syncProviderEmail(idProveedor, correos) {
            const providerId = asInt(idProveedor);
            const emailList = this.emailList(correos);
            if (!providerId || !emailList.length) return;
            const emailText = emailList.join(', ');
            const timestamp = new Date().toISOString();
            const { error: catalogError } = await db.from(tables.brandCatalog)
                .update({ correo_proveedor: emailList[0], correos_proveedor: emailList, actualizado_en: timestamp })
                .eq('idProveedor', providerId);
            if (catalogError) console.warn('No se pudo sincronizar correo del proveedor:', catalogError);
            const { error: staffError } = await db.from(tables.impulsadoras)
                .update({ Correo: emailText })
                .eq('idProveedor', providerId);
            if (staffError) console.warn('No se pudo sincronizar correo en impulsadoras:', staffError);
        }

        internalVendorMeta(person) {
            const code = asText(person?.idVendedor || person?.idvendedor, '-');
            const pin = asText(person?.PIN || person?.pin, '-');
            return `Codigo ${code} - PIN ${pin}`;
        }

        async showVendorEditForm(personId) {
            if (!this.canEditVendor()) return;
            const person = byId(this.promoters, personId);
            if (!person) return;
            let value;
            try {
                await this.ensureBrandCatalog();
                const categoryOptions = this.categories.map((category) =>
                    `<option value="${asInt(category.id)}" ${asInt(category.id) === asInt(person.idCategoria) ? 'selected' : ''}>${h(asText(category.descripcion))}</option>`
                ).join('');
                const active = person.Habilitado !== false;
                const result = await Swal.fire({
                    title: 'Editar vendedor',
                    html: `
                        <div class="text-left space-y-3">
                            <div class="bg-slate-100 p-3 rounded-xl">
                                <label class="block text-xs font-bold text-slate-500 mb-1">PIN (no editable)</label>
                                <div class="font-mono font-bold text-slate-800">${h(promoterPin(person) || '-')}</div>
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-slate-500 mb-1">Nombre completo *</label>
                                <input type="text" id="swal-nombre" class="w-full p-3 border rounded-xl" value="${h(asText(person.nombre_completo))}">
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-slate-500 mb-1">Código de venta *</label>
                                <input type="text" id="swal-codigo" class="w-full p-3 border rounded-xl" value="${h(asText(person.idVendedor))}" inputmode="numeric">
                            </div>
                            ${this.vendorBrandFormHtml(person)}
                            <div>
                                <label class="block text-xs font-bold text-slate-500 mb-1">Categoría</label>
                                <select id="swal-categoria" class="w-full p-3 border rounded-xl">
                                    <option value="">Sin categoría</option>
                                    ${categoryOptions}
                                </select>
                            </div>
                            <label class="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-100 px-3 py-2 text-sm font-bold text-slate-600">
                                <input type="checkbox" id="swal-habilitado" ${active ? 'checked' : ''}>
                                Vendedor activo
                            </label>
                        </div>`,
                    showCancelButton: true,
                    confirmButtonText: 'Guardar',
                    cancelButtonText: 'Cancelar',
                    didOpen: () => this.bindVendorBrandPicker(),
                    preConfirm: () => {
                        const name = asText(document.getElementById('swal-nombre')?.value).trim();
                        const code = asText(document.getElementById('swal-codigo')?.value).trim();
                        const brandSelection = this.readVendorBrandSelection();
                        if (!name || !/^\d+$/.test(code) || !brandSelection) {
                            Swal.showValidationMessage('Nombre, código numérico y marca registrada son requeridos.');
                            return false;
                        }
                        return {
                            data: {
                                nombre_completo: name,
                                idVendedor: asInt(code),
                                ...this.promoterBrandPayload(brandSelection.brand, brandSelection.correos),
                                idCategoria: asInt(document.getElementById('swal-categoria')?.value) || null,
                                Habilitado: document.getElementById('swal-habilitado')?.checked === true
                            },
                            providerId: brandSelection.brand.idProveedor,
                            providerEmail: brandSelection.correos,
                            providerIds: brandSelection.providerIds
                        };
                    }
                });
                value = result.value;
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo cargar el formulario del vendedor', 'error');
                return;
            }
            if (!value) return;
            Swal.fire({
                title: 'Guardando vendedor…',
                text: 'Actualizando sus proveedores asignados.',
                allowOutsideClick: false,
                allowEscapeKey: false,
                didOpen: () => Swal.showLoading()
            });
            try {
                await rows(db.from(tables.impulsadoras).update(value.data).eq('id', asInt(person.id)).select());
                const { error: providerError } = await db.rpc('establecer_impulsadora_proveedores', {
                    p_impulsadora_id: asInt(person.id),
                    p_provider_ids: value.providerIds,
                    p_primary_provider_id: asInt(value.providerId)
                });
                if (providerError) throw providerError;
                await this.syncProviderEmail(value.providerId, value.providerEmail);
                this.selectedPromoterId = asInt(person.id);
                await this.reload();
                Swal.fire({ icon: 'success', title: 'Vendedor actualizado', timer: 1400, showConfirmButton: false });
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo guardar el vendedor', 'error');
            }
        }

        vendorStat(label, value, icon, color) {
            return `<article class="vendor-stat"><span class="material-icons" style="color:${h(color)}">${h(icon)}</span><strong>${h(value)}</strong><small>${h(label)}</small></article>`;
        }

        vendorCalendarLabel(row) {
            const store = byId(this.stores, row.tienda_id);
            const color = colorFromStore(store, '#e8e2dd');
            const foreground = isLightColor(color) ? '#111827' : '#ffffff';
            return `<span class="vendor-calendar-label" style="background:${h(color)};color:${foreground}">${h(asText(store?.alias_tienda, 'T'))}</span>`;
        }

        defaultVendorDate() {
            const today = new Date();
            if (today.getFullYear() === this.selected.getFullYear() && today.getMonth() === this.selected.getMonth()) {
                return new Date(today.getFullYear(), today.getMonth(), today.getDate());
            }
            const person = this.selectedVendor();
            const firstRow = this.vendorScheduleRows(person)[0];
            return parseDate(firstRow?.fecha) || monthStart(this.selected);
        }

        monthlyContent() {
            const visible = this.visibleMonthRows();
            return `
                ${monthControls(this.selected, 'mobileApp.changeMonth(-1)', 'mobileApp.changeMonth(1)')}
                <section class="app-filter-stack">
                    <div class="app-segment">
                        <button class="${!this.summaryMode ? 'active' : ''}" onclick="mobileApp.setSummary(false)">Detalle</button>
                        <button class="${this.summaryMode ? 'active' : ''}" onclick="mobileApp.setSummary(true)">Resumen</button>
                    </div>
                    <div class="app-segment-three">
                        <button class="${this.zoneFilter === '' ? 'active' : ''}" onclick="mobileApp.setZone('')">Todas</button>
                        <button class="${this.zoneFilter === '1' ? 'active' : ''}" onclick="mobileApp.setZone('1')">Zona A</button>
                        <button class="${this.zoneFilter === '2' ? 'active' : ''}" onclick="mobileApp.setZone('2')">Zona B</button>
                    </div>
                    <label class="app-search"><span class="material-icons">search</span><input data-search-input="planner-monthly" value="${h(this.search)}" oninput="mobileApp.setSearch(this.value, this)" placeholder="Buscar nombre, marca o proveedor"></label>
                    <button class="mini-chip justify-center" onclick="mobileApp.toggleOnlyAssigned()">${this.onlyAssigned ? 'Solo asignadas' : 'Mostrar vacías'}</button>
                </section>
                ${this.summaryMode ? this.monthlySummary() : calendarBoard({
                    selected: this.selected,
                    rows: visible,
                    subtitle: `${this.selected.getFullYear()} - Calendario mensual`,
                    countLabel: 'turnos',
                    personId: (row) => promoterCanonicalKey(byId(this.promoters, row.impulsadora_id) || { id: row.impulsadora_id }),
                    peopleLabel: (people, stores) => `${people} personas / ${stores} puntos`,
                    dayHandler: 'mobileApp.openMonthDay',
                    cellContent: (dayRows) => `<div class="store-dot-wrap">${dayRows.slice(0, 30).map((row) => `<span class="store-dot" style="background:${h(colorFromStore(byId(this.stores, row.tienda_id)))}"></span>`).join('')}${dayRows.length > 30 ? `<span class="text-[8px] font-black">+${dayRows.length - 30}</span>` : ''}</div>`
                })}
                ${!this.summaryMode ? agendaList({
                    selected: this.selected,
                    rows: visible,
                    onlyAssigned: this.onlyAssigned,
                    collapsible: true,
                    emptyIcon: 'calendar_month',
                    emptyTitle: 'Sin fechas pendientes',
                    emptyMessage: 'No hay días desde hoy que coincidan con los filtros.',
                    daySubtitle: (count) => `${count} ${count === 1 ? 'asignación' : 'asignaciones'}`,
                    addHandler: this.canManagePlanner() ? 'mobileApp.openPromoterSheetForDate' : '',
                    row: (row) => this.promoterAgendaRow(row)
                }) : ''}
            `;
        }

        visibleMonthRows() {
            const needle = this.search.trim().toLowerCase();
            return this.monthlyRows
                .filter((row) => {
                    const person = byId(this.promoters, row.impulsadora_id);
                    const store = byId(this.stores, row.tienda_id);
                    const category = byId(this.categories, person?.idCategoria) || byId(this.categories, row.categoria_asignada_id);
                    if (!person) return false;
                    if (this.zoneFilter && String(asInt(category?.id_zona)) !== this.zoneFilter) return false;
                    if (!needle) return true;
                    return normalizeSearch(`${promoterDisplayName(person)} ${asText(person.Marca)} ${promoterProviderSearchText(person)} ${asText(store?.nombre_display)} ${asText(store?.alias_tienda)} ${asText(category?.descripcion)}`).includes(normalizeSearch(needle));
                })
                .sort((a, b) => asText(a.fecha).localeCompare(asText(b.fecha)) || asText(byId(this.stores, a.tienda_id)?.nombre_display).localeCompare(asText(byId(this.stores, b.tienda_id)?.nombre_display)));
        }

        monthlySummary() {
            const daysInMonth = monthEnd(this.selected).getDate();
            const visibleStores = this.stores.filter((store) => store.activo !== false || this.monthlyRows.some((row) => asInt(row.tienda_id) === asInt(store.id)));
            const table = `
                <table class="min-w-max text-sm">
                    <thead><tr><th class="p-2 text-left">Tienda</th>${Array.from({ length: daysInMonth }, (_, i) => `<th class="p-2">${i + 1}</th>`).join('')}</tr></thead>
                    <tbody>
                        ${visibleStores.map((store) => `
                            <tr>
                                <td class="p-2 min-w-[190px]"><div class="flex items-center gap-2">${storeBadge(store, 30)}<span class="font-bold truncate">${h(asText(store.nombre_display))}</span></div></td>
                                ${Array.from({ length: daysInMonth }, (_, i) => this.summaryCell(store, i + 1)).join('')}
                            </tr>`).join('')}
                    </tbody>
                </table>`;
            if (layoutMode === 'desktop') {
                return `<section class="calendar-card app-card desktop-summary-card">${scrollFrame('desktop-table-scroll', table, 'resumen mensual')}</section>`;
            }
            return `<section class="calendar-card app-card overflow-x-auto">${table}</section>`;
        }

        summaryCell(store, day) {
            const key = dateKey(new Date(this.selected.getFullYear(), this.selected.getMonth(), day));
            const rowsForCell = this.monthlyRows.filter((row) => asInt(row.tienda_id) === asInt(store.id) && asText(row.fecha) === key);
            const total = asInt(store.cupo_total);
            const full = total > 0 && rowsForCell.length >= total;
            return `<td class="p-1"><span class="inline-flex w-[42px] h-[30px] items-center justify-center rounded-lg text-[11px] font-black ${full ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'}">${total > 0 ? `${rowsForCell.length}/${total}` : rowsForCell.length}</span></td>`;
        }

        promoterAgendaRow(row) {
            const person = byId(this.promoters, row.impulsadora_id);
            const store = byId(this.stores, row.tienda_id);
            const category = byId(this.categories, person?.idCategoria) || byId(this.categories, row.categoria_asignada_id);
            return `
                <button class="agenda-row w-full text-left" onclick="mobileApp.openEntryActions('impulso', ${asInt(row.id)})">
                    ${storeBadge(store, 38)}
                    <span class="flex-1 min-w-0"><span class="app-list-title block truncate text-[#e85d75]">${h(asText(person?.Marca, 'Sin marca'))}</span><span class="app-list-title block truncate">${h(person ? promoterDisplayName(person) : 'Personal')}</span><span class="app-list-subtitle block truncate">${h(asText(store?.nombre_display, 'Punto de venta'))}</span></span>
                    ${category ? miniChip(asText(category.descripcion), '#111827') : ''}
                </button>`;
        }

        openMonthDay(key) {
            const dayRows = this.visibleMonthRows().filter((row) => asText(row.fecha) === key);
            const date = parseDate(key);
            Swal.fire({
                title: prettyDate(date),
                html: `<p class="text-slate-500 mb-3">${dayRows.length} ${dayRows.length === 1 ? 'asignación' : 'asignaciones'}</p>${isPastDateKey(key) ? '<div class="vendor-locked-note mb-3"><span class="material-icons">lock</span><span><strong>Fecha cerrada</strong><small>Disponible solo para consulta.</small></span></div>' : ''}${dayRows.length ? dayRows.map((row) => this.promoterAgendaRow(row)).join('') : emptyState('event_available', 'Día libre', 'No hay personal asignado en esta fecha.')}${this.canManagePlanner() && !isPastDateKey(key) ? `<button class="bottom-action mt-3" onclick="Swal.close(); mobileApp.openPromoterSheetForDate('${key}')">Asignar este día</button>` : ''}`,
                showConfirmButton: false,
                showCloseButton: true,
                width: 420
            });
        }

        openSideCell(personIdsValue, key) {
            const ids = asText(personIdsValue).split(',').map((id) => asInt(id)).filter(Boolean);
            if (this.sideBulkMode) {
                this.selectSideBulkDate(ids, key);
                return;
            }
            const rowsForCell = this.visibleMonthRows().filter((row) => ids.includes(asInt(row.impulsadora_id)) && asText(row.fecha) === key);
            if (rowsForCell.length) {
                this.openEntryActions('impulso', asInt(rowsForCell[0].id));
                return;
            }
            if (!this.canManagePlanner()) return;
            if (isPastDateKey(key)) {
                Swal.fire('Fecha cerrada', 'Las fechas anteriores están disponibles solo para consulta.', 'info');
                return;
            }
            const date = parseDate(key);
            const person = byId(this.promoters, ids[0]);
            Swal.fire({
                title: person ? promoterDisplayName(person) : 'Asignar turno',
                html: `<p class="text-slate-500 mb-4">${h(prettyDate(date))}</p><button class="bottom-action full" onclick="Swal.close(); mobileApp.showPromoterFormForPerson(${asInt(ids[0])}, '${key}')">Asignar este día</button>`,
                showConfirmButton: false,
                showCloseButton: true
            });
        }

        showPromoterFormForPerson(personId, key) {
            this.showPromoterForm(null, parseDate(key) || this.selected, this.assignmentStoreHint(), personId);
        }

        openEntryActions(kind, id) {
            if (kind === 'interno') {
                const row = this.internalRows.find((item) => asInt(item.id) === id);
                if (row) {
                    if (this.canManagePlanner()) {
                        this.openInternalSheet(row);
                        return;
                    }
                    const person = byId(this.internalStaff, row.personal_id);
                    const store = byId(this.stores, row.tienda_id);
                    Swal.fire({
                        title: asText(person?.nombre_completo, 'Personal interno'),
                        html: `<p class="text-slate-500 mb-2">${h(asText(store?.nombre_display, 'Bodega/Tienda'))}</p><p class="font-bold">${h(asText(row.tipo, 'TRABAJO'))} - ${h(asText(row.fecha))}</p>`,
                        showConfirmButton: false,
                        showCloseButton: true
                    });
                }
                return;
            }
            const row = [...this.promoterRows, ...this.monthlyRows].find((item) => asInt(item.id) === id);
            if (!row) return;
            const person = byId(this.promoters, row.impulsadora_id);
            const store = byId(this.stores, row.tienda_id);
            const locked = isPastDateKey(row.fecha);
            Swal.fire({
                title: person ? promoterDisplayName(person) : 'Turno',
                html: `
                    <p class="text-slate-500 mb-4 text-sm">${h(asText(store?.nombre_display, 'Tienda'))} - ${h(asText(row.fecha))}</p>
                    <div class="grid gap-2">
                        ${person ? `<button class="bottom-action neutral full" onclick="Swal.close(); mobileApp.openVendorScheduleForPerson(${asInt(person.id)}, '${h(asText(row.fecha))}')">Ver horario</button>` : ''}
                        ${locked ? '<div class="vendor-locked-note"><span class="material-icons">lock</span><span><strong>Fecha cerrada</strong><small>La asignación ya no se puede modificar.</small></span></div>' : this.canManagePlanner() ? `<button class="bottom-action full" onclick="Swal.close(); mobileApp.openPromoterSheet(${asInt(row.id)})">Modificar asignación</button><button class="bottom-action ink full" onclick="Swal.close(); mobileApp.deletePromoter(${asInt(row.id)})">Eliminar</button>` : ''}
                        ${this.canReportFromPlanner() ? `<button class="bottom-action teal full" onclick="Swal.close(); mobileApp.reportIncident(${asInt(row.id)})">Reportar incidencia</button>` : ''}
                    </div>`,
                showConfirmButton: false,
                showCloseButton: true
            });
        }

        async selectDate(value) {
            if (value === '__picker__') {
                const { value: picked } = await Swal.fire({
                    title: 'Seleccionar fecha',
                    html: `<input type="date" id="picked-date" class="w-full p-3 border rounded-xl" value="${dateKey(this.selected)}">`,
                    preConfirm: () => document.getElementById('picked-date').value,
                    showCancelButton: true,
                    confirmButtonText: 'Seleccionar'
                });
                if (!picked) return;
                value = picked;
            }
            this.selected = parseDate(value) || this.selected;
            await this.reload();
        }

        async changeMonth(delta) {
            if (this.sideBulkMode) this.cancelSideBulkSelection();
            this.selected = new Date(this.selected.getFullYear(), this.selected.getMonth() + delta, 1);
            await this.reload();
        }

        async openVendorScheduleForPerson(personId, value) {
            const date = parseDate(value) || this.selected;
            this.vendorKind = 'impulso';
            this.selectedPromoterId = asInt(personId) || null;
            this.vendorMode = true;
            this.sideMode = false;
            this.monthMode = false;
            this.selected = monthStart(date);
            await this.reload();
        }

        toggleMonthMode() {
            this.monthMode = !this.monthMode;
            this.sideMode = false;
            this.vendorMode = false;
            this.selected = this.monthMode ? monthStart(this.selected) : this.selected;
            this.render();
        }

        toggleSideMode() {
            this.sideMode = !this.sideMode;
            this.monthMode = false;
            this.vendorMode = false;
            this.selected = this.sideMode ? monthStart(this.selected) : this.selected;
            this.render();
        }

        closeSideMode() {
            this.sideMode = false;
            this.monthMode = false;
            this.vendorMode = false;
            this.render();
        }

        showDailyMode() {
            if (this.sideBulkMode) this.cancelSideBulkSelection();
            this.vendorMode = false;
            this.sideMode = false;
            this.monthMode = false;
            this.render();
        }

        showMonthMode() {
            if (this.sideBulkMode) this.cancelSideBulkSelection();
            this.vendorMode = false;
            this.sideMode = false;
            this.monthMode = true;
            this.selected = monthStart(this.selected);
            this.render();
        }

        async showSideMode() {
            if (layoutMode !== 'desktop') return;
            if (!this.sideMode && this.sideBulkMode) this.cancelSideBulkSelection();
            this.vendorMode = false;
            this.sideMode = true;
            this.monthMode = false;
            this.selected = monthStart(this.selected);
            await this.loadVendorProposals();
            this.render();
        }

        async showVendorMode() {
            if (this.sideBulkMode) this.cancelSideBulkSelection();
            this.vendorMode = true;
            this.sideMode = false;
            this.monthMode = false;
            this.selected = monthStart(this.selected);
            await this.loadVendorSales();
            this.render();
        }

        setVendorKind(kind) {
            this.vendorKind = kind === 'interno' ? 'interno' : 'impulso';
            this.render();
        }

        async selectVendor(id) {
            this.vendorKind = 'impulso';
            this.selectedPromoterId = asInt(id) || null;
            this.vendorSalesCacheKey = '';
            this.vendorDailySales = [];
            this.vendorProductSales = [];
            this.vendorSalesLoading = true;
            this.render();
            await this.loadVendorSales();
            this.render();
        }

        selectInternalVendor(id) {
            this.vendorKind = 'interno';
            this.selectedInternalVendorId = asInt(id) || null;
            this.render();
        }

        clearVendorSelection() {
            this.selectedPromoterId = null;
            this.selectedInternalVendorId = null;
            this.render();
        }

        openVendorDay(key) {
            const person = this.selectedVendor();
            if (!person) return;
            if (this.vendorKind === 'interno') {
                const rowsForDay = this.internalVendorScheduleRows(person).filter((row) => asText(row.fecha) === key);
                if (rowsForDay.length) {
                    if (isPastDateKey(key)) {
                        const row = rowsForDay[0];
                        const store = byId(this.stores, row.tienda_id);
                        Swal.fire({
                            title: prettyDate(parseDate(key)),
                            html: `<div class="vendor-locked-note"><span class="material-icons">lock</span><span><strong>Fecha cerrada</strong><small>Las fechas anteriores ya no se pueden modificar.</small></span></div><div class="mt-3 text-left"><strong>${h(asText(person.nombre_completo, 'Personal'))}</strong><p class="text-sm text-slate-500">${h(asText(store?.nombre_display, 'Tienda'))} · ${h(asText(row.tipo, 'TRABAJO'))}</p></div>`,
                            showConfirmButton: false,
                            showCloseButton: true
                        });
                        return;
                    }
                    this.showInternalForm(rowsForDay[0], parseDate(rowsForDay[0].fecha), rowsForDay[0].tienda_id, asInt(person.id));
                    return;
                }
                if (this.canManagePlanner() && !isPastDateKey(key)) this.showInternalFormForPerson(asInt(person.id), key);
                return;
            }
            const rowsForDay = this.vendorScheduleRows(person).filter((row) => asText(row.fecha) === key);
            const sale = this.vendorSaleForDate(person, key);
            const products = this.vendorProductsForDate(person, key);
            const providerGroups = this.providerSalesGroups(products);
            const providerSales = products.reduce((sum, item) => sum + Number(item.venta_neta || 0), 0);
            const providerItems = products.reduce((sum, item) => sum + Number(item.cantidad_neta || 0), 0);
            const providerNames = this.promoterProviderIds(person).map((id) => this.providerNameById(id));
            const locked = isPastDateKey(key);
            const scheduleHtml = rowsForDay.length
                ? rowsForDay.map((row) => `<div class="vendor-day-schedule"><span class="material-icons">storefront</span><span><strong>${h(asText(byId(this.stores, row.tienda_id)?.nombre_display, 'Tienda'))}</strong><small>Asignación registrada</small></span></div>`).join('')
                : '<p class="vendor-day-empty">Sin asignación registrada en Horarios.</p>';
            const productsHtml = providerGroups.length
                ? providerGroups.map((group) => `<div class="vendor-sales-products"><div class="vendor-sales-products-head"><strong>${h(group.name)}</strong><span>${h(this.salesQuantity(group.items))} ítems · ${h(this.salesMoney(group.sales))}</span></div>${group.products.map((item) => `<div class="vendor-sales-product"><span><strong>${h(asText(item.producto, 'Producto'))}</strong><small>${h(asText(item.codigo_producto, '-'))}</small></span><span><b>${h(this.salesQuantity(item.cantidad_neta))} ítems</b><small>${h(this.salesMoney(item.venta_neta))}</small></span></div>`).join('')}</div>`).join('')
                : '<p class="vendor-day-empty">No hay productos de los proveedores asignados vendidos este día.</p>';
            const editActions = !locked && this.canManagePlanner() && rowsForDay.length
                ? `<button class="bottom-action full" onclick="Swal.close(); mobileApp.openPromoterSheet(${asInt(rowsForDay[0].id)})">Modificar asignación</button><button class="bottom-action ink full" onclick="Swal.close(); mobileApp.deletePromoter(${asInt(rowsForDay[0].id)})">Eliminar</button>`
                : !locked && this.canManagePlanner() && !rowsForDay.length
                    ? `<button class="bottom-action full" onclick="Swal.close(); mobileApp.showPromoterFormForPerson(${asInt(person.id)}, '${key}')">Asignar este día</button>`
                    : '';
            Swal.fire({
                title: prettyDate(parseDate(key)),
                html: `
                    <div class="vendor-sales-dialog-body">
                        ${locked ? '<div class="vendor-locked-note"><span class="material-icons">lock</span><span><strong>Fecha cerrada</strong><small>Disponible solo para consulta.</small></span></div>' : ''}
                        <div class="vendor-sales-kpis">
                            <article><small>Venta total</small><strong>${h(this.salesMoney(sale?.ventas_netas))}</strong><span>${asInt(sale?.facturas)} facturas · ${asInt(sale?.notas_credito)} NC</span></article>
                            <article><small>Venta proveedores</small><strong>${h(this.salesMoney(providerSales))}</strong><span>${h(providerNames.join(' · ') || asText(person.Proveedor, 'Proveedor asignado'))}</span></article>
                            <article><small>Ítems totales</small><strong>${h(this.salesQuantity(sale?.items_netos))}</strong><span>Sin OBSEQUIO</span></article>
                            <article><small>Ítems proveedores</small><strong>${h(this.salesQuantity(providerItems))}</strong><span>${products.length} productos</span></article>
                        </div>
                        ${scheduleHtml}
                        ${productsHtml}
                        <div class="grid gap-2 mt-3">${editActions}${rowsForDay.length && this.canReportFromPlanner() ? `<button class="bottom-action teal full" onclick="Swal.close(); mobileApp.reportIncident(${asInt(rowsForDay[0].id)})">Reportar incidencia</button>` : ''}</div>
                    </div>`,
                showConfirmButton: false,
                showCloseButton: true,
                width: 680,
                customClass: { popup: 'vendor-sales-dialog' }
            });
        }

        setSummary(value) {
            this.summaryMode = value;
            this.render();
        }

        setZone(value) {
            this.zoneFilter = value;
            this.render();
        }

        toggleOnlyAssigned() {
            this.onlyAssigned = !this.onlyAssigned;
            this.render();
        }

        setFilter(value) {
            this.filter = value;
            this.render();
        }

        setSearch(value, input) {
            this.updateSearch(value, input);
        }

        hasStoreFocus() {
            return this.focusedStoreIds.length > 0;
        }

        isStoreFocused(id) {
            return this.focusedStoreIds.includes(asInt(id));
        }

        storeFilterLabel() {
            if (!this.hasStoreFocus()) return 'Operación del día';
            if (this.focusedStoreIds.length === 1) {
                return asText(byId(this.stores, this.focusedStoreIds[0])?.nombre_display, 'Tienda filtrada');
            }
            return `${this.focusedStoreIds.length} tiendas filtradas`;
        }

        assignmentStoreHint() {
            return this.focusedStoreIds.length === 1 ? this.focusedStoreIds[0] : null;
        }

        focusStore(id) {
            const storeId = asInt(id);
            this.focusedStoreIds = this.isStoreFocused(storeId)
                ? this.focusedStoreIds.filter((item) => item !== storeId)
                : [...this.focusedStoreIds, storeId];
            this.render();
        }

        clearStoreFocus() {
            this.focusedStoreIds = [];
            this.render();
        }

        openAssignmentTypeSheet() {
            Swal.fire({
                title: 'Nueva asignación',
                html: `
                    <p class="text-slate-500 mb-4">${h(prettyDate(this.selected))}</p>
                    <div class="grid gap-3">
                        <button class="navigation-tile compact app-card" onclick="Swal.close(); mobileApp.openPromoterSheet()"><span class="navigation-icon" style="background:rgba(232,93,117,.16);color:#E85D75"><span class="material-icons">campaign</span></span><span><strong class="block">Personal de impulso</strong><span class="text-sm text-slate-500">Valida cupos por tienda y zona.</span></span></button>
                        <button class="navigation-tile compact app-card" onclick="Swal.close(); mobileApp.openInternalSheet()"><span class="navigation-icon" style="background:rgba(14,159,143,.16);color:#0E9F8F"><span class="material-icons">inventory_2</span></span><span><strong class="block">Personal interno</strong><span class="text-sm text-slate-500">Trabajo, vacaciones, permisos o licencia.</span></span></button>
                    </div>`,
                showConfirmButton: false,
                showCloseButton: true
            });
        }

        openPromoterSheet(id) {
            const existing = id ? [...this.promoterRows, ...this.monthlyRows].find((row) => asInt(row.id) === id) : null;
            this.showPromoterForm(existing, existing ? parseDate(existing.fecha) : this.selected, this.assignmentStoreHint());
        }

        openPromoterSheetForDate(key) {
            this.showPromoterForm(null, parseDate(key) || this.selected, this.assignmentStoreHint());
        }

        async showPromoterForm(existing, date, forcedStoreId, forcedPromoterId) {
            const viewPosition = this.captureViewPosition();
            const requestedDate = asText(existing?.fecha) || dateKey(date || this.selected);
            if (isPastDateKey(requestedDate)) {
                Swal.fire('Fecha cerrada', 'Las fechas anteriores ya no se pueden modificar.', 'info');
                return;
            }
            const currentPromoter = asInt(existing?.impulsadora_id || forcedPromoterId || '', '');
            const activePromoters = mergePromoterOptions(this.promoters
                .filter((person) => activePromoter(person) || asInt(person.id) === currentPromoter), currentPromoter);
            const activeStores = this.stores
                .filter((store) => store.activo !== false || asInt(store.id) === asInt(existing?.tienda_id))
                .filter((store) => !this.session.isStoreUser || asInt(store.id) === this.session.storeId);
            const currentDate = dateKey(date || this.selected);
            const currentPromoterPerson = byId(activePromoters, currentPromoter);
            const currentPromoterLabel = currentPromoterPerson ? promoterSearchLabel(currentPromoterPerson) : '';
            const currentStore = asInt(existing?.tienda_id || forcedStoreId || this.session.storeId || '', '');
            const { value } = await Swal.fire({
                title: existing ? 'Modificar impulso' : 'Asignar impulso',
                html: `
                    <div class="grid gap-3 text-left">
                        <label class="text-xs font-bold text-slate-500">Fecha<input id="mw-date" type="date" min="${h(todayKeyInGuayaquil())}" class="w-full p-3 border rounded-xl mt-1" value="${currentDate}"></label>
                        <label class="text-xs font-bold text-slate-500">Impulsadora<input id="mw-person-search" list="mw-person-options" class="mw-search-input w-full p-3 border rounded-xl mt-1" value="${h(currentPromoterLabel)}" placeholder="Escribe nombre o marca"><datalist id="mw-person-options">${activePromoters.map((person) => `<option value="${h(promoterSearchLabel(person))}" data-id="${asInt(person.id)}"></option>`).join('')}</datalist></label>
                        <label class="text-xs font-bold text-slate-500">Tienda<select id="mw-store" class="mw-store-color-select w-full p-3 border rounded-xl mt-1" style="${storePickerStyle(byId(activeStores, currentStore))}" onchange="mobileApp.paintStorePicker(this)" ${this.session.isStoreUser ? 'disabled' : ''}><option value="">Seleccionar</option>${activeStores.map((store) => `<option value="${asInt(store.id)}" ${asInt(store.id) === currentStore ? 'selected' : ''}>${h(asText(store.nombre_display))}</option>`).join('')}</select></label>
                    </div>`,
                showCancelButton: true,
                confirmButtonText: 'Guardar',
                didOpen: () => this.paintStorePicker(document.getElementById('mw-store')),
                preConfirm: () => {
                    const selectedDate = document.getElementById('mw-date').value;
                    if (isPastDateKey(selectedDate)) {
                        Swal.showValidationMessage('Las fechas anteriores ya no se pueden modificar.');
                        return false;
                    }
                    const resolved = resolvePromoterSearch(document.getElementById('mw-person-search').value, activePromoters);
                    if (resolved.state === 'ambiguous') {
                        Swal.showValidationMessage('Hay varias coincidencias. Elige una impulsadora de la lista.');
                        return false;
                    }
                    if (!resolved.id) {
                        Swal.showValidationMessage('Escribe y elige una impulsadora valida.');
                        return false;
                    }
                    return {
                        fecha: selectedDate,
                        impulsadora_id: resolved.id,
                        tienda_id: asInt(document.getElementById('mw-store').value || currentStore)
                    };
                }
            });
            if (!value) return;
            if (!value.fecha || !value.impulsadora_id || !value.tienda_id) {
                Swal.fire('Faltan datos', 'Selecciona fecha, impulsadora y tienda.', 'warning');
                return;
            }
            if (isPastDateKey(value.fecha)) {
                Swal.fire('Fecha cerrada', 'Las fechas anteriores ya no se pueden modificar.', 'info');
                return;
            }
            let dayRows;
            try {
                dayRows = await rows(db.from(tables.schedule).select('id,fecha,impulsadora_id,tienda_id,categoria_asignada_id').eq('fecha', value.fecha));
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo validar el horario actual.', 'error');
                return;
            }
            const duplicate = dayRows.some((row) => asInt(row.impulsadora_id) === value.impulsadora_id && asInt(row.id) !== asInt(existing?.id));
            if (duplicate) {
                Swal.fire('Modificar horario', 'Esa impulsadora ya tiene turno ese día en otra asignación. Modifica el horario existente antes de guardar.', 'warning');
                return;
            }
            const quota = this.quotaMessage(value.fecha, value.impulsadora_id, value.tienda_id, asInt(existing?.id, null), dayRows);
            if (quota) {
                Swal.fire('Cupo lleno', quota, 'warning');
                return;
            }
            if (existing && asInt(existing.impulsadora_id) !== value.impulsadora_id) {
                const previous = byId(this.promoters, existing.impulsadora_id);
                const replacement = byId(this.promoters, value.impulsadora_id);
                const confirmation = await Swal.fire({
                    title: 'Vas a sobrescribir la impulsadora',
                    text: `${promoterDisplayName(previous)} será reemplazada por ${promoterDisplayName(replacement)} en este turno.`,
                    icon: 'warning', showCancelButton: true,
                    confirmButtonText: 'Sí, reemplazar', cancelButtonText: 'Modificar horario'
                });
                if (!confirmation.isConfirmed) return;
            }
            const payload = {
                fecha: value.fecha,
                impulsadora_id: value.impulsadora_id,
                tienda_id: value.tienda_id,
                categoria_asignada_id: byId(this.promoters, value.impulsadora_id)?.idCategoria || null
            };
            try {
                let savedRows;
                if (existing) {
                    savedRows = await rows(db.from(tables.schedule).update(payload).eq('id', asInt(existing.id)).select());
                } else {
                    savedRows = await rows(db.from(tables.schedule).insert(payload).select());
                }
                if (this.vendorMode) this.selectedPromoterId = value.impulsadora_id;
                if (!existing && this.sideMode && savedRows[0]) {
                    this.monthlyRows.push(savedRows[0]);
                    if (asText(savedRows[0].fecha) === dateKey(this.selected)) this.promoterRows.push(savedRows[0]);
                    if (this.updateSideCellAfterSave(savedRows[0])) return;
                }
                await this.reload({ position: viewPosition });
            } catch (error) {
                Swal.fire('Error', window.StaffPlanner.duplicateMessage(error), 'error');
            }
        }

        quotaMessage(date, promoterId, storeId, existingId, dayRows = this.monthlyRows) {
            const person = byId(this.promoters, promoterId);
            const store = byId(this.stores, storeId);
            const category = byId(this.categories, person?.idCategoria);
            if (!person || !store || !category) return '';
            const zoneId = asInt(category.id_zona);
            const rowsForStore = dayRows.filter((row) => asText(row.fecha) === date && asInt(row.tienda_id) === storeId && asInt(row.id) !== existingId);
            let zoneCount = 0;
            rowsForStore.forEach((row) => {
                const rowPerson = byId(this.promoters, row.impulsadora_id);
                const rowCategory = byId(this.categories, rowPerson?.idCategoria);
                if (asInt(rowCategory?.id_zona) === zoneId) zoneCount += 1;
            });
            const zoneLimit = zoneId === 1 ? asInt(store.cupo_zona_a) : asInt(store.cupo_zona_b);
            const totalLimit = asInt(store.cupo_total);
            if (zoneLimit > 0 && zoneCount >= zoneLimit) return `Cupo lleno para ${zoneId === 1 ? 'Zona A' : 'Zona B'} (${zoneCount}/${zoneLimit}).`;
            if (totalLimit > 0 && rowsForStore.length >= totalLimit) return `Cupo total de tienda lleno (${rowsForStore.length}/${totalLimit}).`;
            return '';
        }

        async deletePromoter(id) {
            const existing = [...(this.promoterRows || []), ...(this.monthlyRows || [])].find((row) => asInt(row.id) === asInt(id));
            if (existing && isPastDateKey(existing.fecha)) {
                Swal.fire('Fecha cerrada', 'Las asignaciones de fechas anteriores no se pueden eliminar.', 'info');
                return;
            }
            const ok = await Swal.fire({ title: 'Eliminar asignación', text: 'Esta acción no se puede deshacer.', icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', cancelButtonText: 'Cancelar' });
            if (!ok.isConfirmed) return;
            try {
                await rows(db.from(tables.schedule).delete().eq('id', id).select());
                await this.reload();
            } catch (error) {
                Swal.fire('Error', error.message, 'error');
            }
        }

        async reportIncident(id, options = {}) {
            const incidentOptions = options.incidentOptions || plannerIncidentOptions;
            const notePlaceholder = options.notePlaceholder || 'Observación';
            const { value } = await Swal.fire({
                title: options.title || 'Reportar incidencia',
                html: `
                    <div class="grid gap-3 text-left">
                        <select id="mw-subject" class="w-full p-3 border rounded-xl">
                            ${incidentOptions.map(([value, label]) => `<option value="${h(value)}">${h(label)}</option>`).join('')}
                        </select>
                        <textarea id="mw-note" rows="3" class="w-full p-3 border rounded-xl resize-none" placeholder="${h(notePlaceholder)}"></textarea>
                    </div>`,
                showCancelButton: true,
                confirmButtonText: 'Enviar',
                preConfirm: () => ({ asunto: document.getElementById('mw-subject').value, observacion: document.getElementById('mw-note').value || null })
            });
            if (!value) return;
            try {
                const insertedRows = await rows(db.from(tables.incidences).insert({ id_horario: id, asunto: value.asunto, observacion: value.observacion }).select());
                const mailSent = await this.sendIncidentEmail(id, value, insertedRows[0]);
                Swal.fire({
                    icon: mailSent ? 'success' : 'warning',
                    title: mailSent ? 'Reporte enviado' : 'Reporte guardado',
                    text: mailSent ? 'La notificación por correo fue enviada.' : 'No se pudo enviar el correo automático.',
                    timer: mailSent ? 1600 : undefined,
                    showConfirmButton: !mailSent
                });
            } catch (error) {
                Swal.fire('Error', error.message, 'error');
            }
        }

        openInternalSheet(existing) {
            this.showInternalForm(existing, existing ? parseDate(existing.fecha) : this.selected, this.assignmentStoreHint());
        }

        async showInternalForm(existing, date, forcedStoreId, forcedPersonId = null) {
            const requestedDate = asText(existing?.fecha) || dateKey(date || this.selected);
            if (isPastDateKey(requestedDate)) {
                Swal.fire('Fecha cerrada', 'Las fechas anteriores ya no se pueden modificar.', 'info');
                return;
            }
            const activeStaff = this.internalStaff
                .filter((person) => activeInternal(person) || asInt(person.id) === asInt(existing?.personal_id) || asInt(person.id) === asInt(forcedPersonId))
                .sort((a, b) => asText(a.nombre_completo).localeCompare(asText(b.nombre_completo)));
            const activeStores = this.stores
                .filter((store) => store.activo !== false || asInt(store.id) === asInt(existing?.tienda_id))
                .filter((store) => !this.session.isStoreUser || asInt(store.id) === this.session.storeId);
            const currentDate = dateKey(date || this.selected);
            const currentPerson = asInt(existing?.personal_id || forcedPersonId, '');
            const currentStore = asInt(existing?.tienda_id || forcedStoreId || this.session.storeId || '', '');
            const currentType = asText(existing?.tipo, 'TRABAJO');
            const canDeleteExisting = Boolean(existing?.id)
                && !isPastDateKey(existing?.fecha)
                && typeof this.deleteInternalAssignment === 'function'
                && (this.session.isManager || (this.session.isStoreUser && asInt(existing.tienda_id) === asInt(this.session.storeId)));
            const result = await Swal.fire({
                title: existing ? 'Modificar asignación' : 'Nueva asignación',
                html: `
                    <div class="grid gap-3 text-left">
                        <label class="text-xs font-bold text-slate-500">Fecha<input id="mw-date" type="date" min="${h(todayKeyInGuayaquil())}" class="w-full p-3 border rounded-xl mt-1" value="${currentDate}"></label>
                        <label class="text-xs font-bold text-slate-500">Personal<select id="mw-person" class="w-full p-3 border rounded-xl mt-1"><option value="">Seleccionar</option>${activeStaff.map((person) => `<option value="${asInt(person.id)}" ${asInt(person.id) === currentPerson ? 'selected' : ''}>${h(asText(person.nombre_completo))}</option>`).join('')}</select></label>
                        <label class="text-xs font-bold text-slate-500">Bodega/Tienda<select id="mw-store" class="mw-store-color-select w-full p-3 border rounded-xl mt-1" style="${storePickerStyle(byId(activeStores, currentStore))}" onchange="mobileApp.paintStorePicker(this)" ${this.session.isStoreUser ? 'disabled' : ''}><option value="">Seleccionar</option>${activeStores.map((store) => `<option value="${asInt(store.id)}" ${asInt(store.id) === currentStore ? 'selected' : ''}>${h(asText(store.nombre_display))}</option>`).join('')}</select></label>
                        <label class="text-xs font-bold text-slate-500">Tipo<select id="mw-type" class="w-full p-3 border rounded-xl mt-1">${internalAssignmentTypes.map((type) => `<option value="${type}" ${type === currentType ? 'selected' : ''}>${type}</option>`).join('')}</select></label>
                    </div>`,
                showCancelButton: true,
                showDenyButton: canDeleteExisting,
                confirmButtonText: 'Guardar',
                denyButtonText: 'Eliminar asignación',
                denyButtonColor: '#111827',
                didOpen: () => this.paintStorePicker(document.getElementById('mw-store')),
                preConfirm: () => {
                    const selectedDate = document.getElementById('mw-date').value;
                    if (isPastDateKey(selectedDate)) {
                        Swal.showValidationMessage('Las fechas anteriores ya no se pueden modificar.');
                        return false;
                    }
                    return {
                        fecha: selectedDate,
                        personal_id: asInt(document.getElementById('mw-person').value),
                        tienda_id: asInt(document.getElementById('mw-store').value || currentStore),
                        tipo: document.getElementById('mw-type').value
                    };
                }
            });
            if (result.isDenied) {
                await this.deleteInternalAssignment(asInt(existing.id));
                return;
            }
            const value = result.value;
            if (!value) return;
            if (!value.fecha || !value.personal_id || !value.tienda_id) {
                Swal.fire('Faltan datos', 'Selecciona fecha, personal y tienda.', 'warning');
                return;
            }
            if (isPastDateKey(value.fecha)) {
                Swal.fire('Fecha cerrada', 'Las fechas anteriores ya no se pueden modificar.', 'info');
                return;
            }
            const localConflict = this.internalRows.find((row) => asInt(row.personal_id) === value.personal_id && asText(row.fecha) === value.fecha && asInt(row.id) !== asInt(existing?.id));
            const remoteConflict = localConflict || await this.findInternalAssignmentConflict(value, existing);
            if (remoteConflict) {
                this.showInternalAssignmentConflict(value, remoteConflict);
                return;
            }
            try {
                if (existing) {
                    await rows(db.from(tables.internalSchedule).update(value).eq('id', asInt(existing.id)).select());
                } else {
                    await rows(db.from(tables.internalSchedule).insert(value).select());
                }
                await this.reload();
            } catch (error) {
                Swal.fire('Error', window.StaffPlanner.duplicateMessage(error), 'error');
            }
        }

        showInternalFormForPerson(personId, key) {
            this.showInternalForm(null, parseDate(key) || this.defaultVendorDate(), this.assignmentStoreHint(), asInt(personId));
        }
    }

    class StoreMonthView extends BaseView {
        constructor() {
            super('store');
            const params = pageParams();
            const linkedDate = parseDate(params.get('date'));
            this.selected = monthStart(linkedDate || new Date());
            this.selectedStoreId = asInt(params.get('store'), null);
            this.search = '';
            this.onlyAssigned = true;
            this.stores = [];
            this.promoters = [];
            this.categories = [];
            this.monthlyRows = [];
            this.monthlyInternalRows = [];
            this.internalRows = [];
            this.todayRows = [];
            this.attendanceRows = [];
            this.messageRows = [];
            this.messageStates = [];
            this.assignmentFilter = 'all';
            this.exitFeatureAvailable = false;
        }

        async load() {
            await this.loadBase();
            const todayKey = todayKeyInGuayaquil();
            const [monthlyRows, monthlyInternalRows, todayRows, attendanceRows, exitFeatureAvailable, inboxRows] = await Promise.all([
                this.monthlyPromoterAssignments(this.selected),
                this.monthlyInternalAssignments(this.selected),
                this.promoterAssignmentsForKey(todayKey),
                this.attendanceForKey(todayKey),
                this.checkExitFeature(),
                this.session.isStoreUser ? this.loadInboxRows() : Promise.resolve([[], []])
            ]);
            this.monthlyRows = monthlyRows;
            this.monthlyInternalRows = monthlyInternalRows;
            this.internalRows = monthlyInternalRows;
            this.todayRows = todayRows;
            this.attendanceRows = attendanceRows;
            this.exitFeatureAvailable = exitFeatureAvailable;
            this.messageRows = inboxRows[0] || [];
            this.messageStates = inboxRows[1] || [];
            if (this.selectedStoreId && !byId(this.stores, this.selectedStoreId)) this.selectedStoreId = null;
            if (this.session.isStoreUser) this.selectedStoreId = this.session.storeId;
            if (!this.selectedStoreId && this.stores.length) this.selectedStoreId = asInt(this.stores[0].id);
        }

        async loadInboxRows() {
            const userId = asInt(sessionStorage.getItem('staffPlannerUserId'));
            return Promise.all([
                messageRows(db.from(tables.messages).select('*').eq('activo', true).order('creado_en', { ascending: false })),
                userId ? messageRows(db.from(tables.messageStates).select('*').eq('usuario_id', userId)) : Promise.resolve([])
            ]);
        }

        async checkExitFeature() {
            try {
                const { error } = await db.from(tables.attendance).select('salida_en').limit(1);
                if (error) return false;
                const response = await fetch(`${window.StaffPlanner.supabaseUrl}/functions/v1/mark-store-exit`, {
                    method: 'OPTIONS',
                    headers: { apikey: window.StaffPlanner.supabaseKey }
                });
                return response.ok;
            } catch (error) {
                return false;
            }
        }

        render() {
            const store = byId(this.stores, this.selectedStoreId);
            shell('store', 'Tienda', this.selectedStoreId ? `${asText(store?.nombre_display, 'Punto de venta')} - ${monthLabel(this.selected)}` : 'Selecciona un punto de venta', iconButton('refresh', 'mobileApp.reload()', 'Actualizar'), this.content());
        }

        content() {
            const rowsForStore = this.visibleRows();
            const attendanceSection = this.selectedStoreId ? this.todayDashboardSection() : '';
            return `
                ${attendanceSection}
                ${monthControls(this.selected, 'mobileApp.changeMonth(-1)', 'mobileApp.changeMonth(1)')}
                ${this.filters()}
                ${this.selectedStoreId ? calendarBoard({
                    selected: this.selected,
                    rows: rowsForStore,
                    badge: storeBadge(byId(this.stores, this.selectedStoreId), 48),
                    subtitle: asText(byId(this.stores, this.selectedStoreId)?.nombre_display, 'Tienda'),
                    countLabel: this.storeCountLabel(),
                    personId: (row) => this.rowPersonKey(row),
                    peopleLabel: (people) => `${people} personas`,
                    dayHandler: 'mobileApp.openDaySheet',
                    cellContent: (dayRows) => this.calendarCellContent(dayRows)
                }) + agendaList({
                    selected: this.selected,
                    rows: rowsForStore,
                    onlyAssigned: this.onlyAssigned,
                    collapsible: true,
                    emptyIcon: 'person_off',
                    emptyTitle: this.storeEmptyTitle(),
                    emptyMessage: this.storeEmptyMessage(),
                    daySubtitle: (count) => this.storeDaySubtitle(count),
                    addHandler: this.storePrimaryAddHandler(),
                    row: (row) => this.assignmentRow(row)
                }) : emptyState('storefront', 'Elige una tienda', 'Verás el calendario mensual de personal asignado.')}
            `;
        }

        todayDashboardSection() {
            const attendance = this.attendanceTodaySection();
            if (!this.session.isStoreUser) return attendance;
            return `
                <section class="store-today-layout">
                    ${this.messageInboxPanel()}
                    ${attendance}
                </section>`;
        }

        pendingMessageEntries() {
            return messageOccurrenceEntries(this.messageRows, this.messageStates, false);
        }

        messageEntryByKey(messageId, occurrenceKey, archived = false) {
            return messageOccurrenceEntries(this.messageRows, this.messageStates, archived)
                .find((entry) => asInt(entry.message.id) === asInt(messageId) && asText(entry.occurrenceKey) === asText(occurrenceKey));
        }

        messageInboxPanel() {
            const entries = this.pendingMessageEntries();
            const visible = entries.slice(0, 4);
            return `
                <section class="message-panel app-card">
                    <div class="message-panel-head">
                        <span class="material-icons">inbox</span>
                        <span class="min-w-0">
                            <strong>Buzón de Mensajes</strong>
                            <small>${entries.length ? `${entries.length} pendiente${entries.length === 1 ? '' : 's'}` : 'Sin pendientes'}</small>
                        </span>
                        <a class="message-panel-link" href="mensajes.html" title="Abrir buzón"><span class="material-icons">open_in_new</span></a>
                    </div>
                    ${visible.length ? visible.map((entry) => this.messageInboxItem(entry)).join('') : emptyState('mark_email_read', 'Buzón al día', 'No tienes mensajes pendientes.')}
                    ${entries.length > visible.length ? `<a class="message-more-link" href="mensajes.html">+${entries.length - visible.length} pendientes más</a>` : ''}
                </section>`;
        }

        messageInboxItem(entry) {
            const action = messageActionLabel(entry.message);
            return `
                <article class="message-inbox-item" onclick="mobileApp.openStoreMessage(${asInt(entry.message.id)}, '${h(entry.occurrenceKey)}')">
                    <span class="message-item-icon"><span class="material-icons">${messageKindIcon(entry.message)}</span></span>
                    <span class="min-w-0">
                        <strong>${h(messageEntryTitle(entry))}</strong>
                        <small>${h(messageEntryPreview(entry))}</small>
                        ${messageDueBadge(entry)}
                    </span>
                    <button type="button" class="message-check-btn" title="${h(action)}" aria-label="${h(action)}" onclick="event.stopPropagation(); mobileApp.markStoreMessage(${asInt(entry.message.id)}, '${h(entry.occurrenceKey)}')">
                        <span class="material-icons">${messageActionIcon(entry.message)}</span>
                    </button>
                </article>`;
        }

        async openStoreMessage(messageId, occurrenceKey) {
            const entry = this.messageEntryByKey(messageId, occurrenceKey, false)
                || this.messageEntryByKey(messageId, occurrenceKey, true);
            if (!entry) return;
            const archived = isMessageArchived(entry.message, entry.state);
            const result = await Swal.fire({
                title: messageEntryTitle(entry),
                html: messageDetailHtml(entry),
                showCloseButton: true,
                showCancelButton: !archived,
                showConfirmButton: !archived,
                confirmButtonText: messageActionLabel(entry.message),
                cancelButtonText: 'Cerrar'
            });
            if (result.isConfirmed) await this.markStoreMessage(messageId, occurrenceKey);
        }

        async markStoreMessage(messageId, occurrenceKey) {
            const entry = this.messageEntryByKey(messageId, occurrenceKey, false);
            if (!entry) return;
            try {
                await archiveMessageEntry(entry);
                await this.reload();
                Swal.fire({ icon: 'success', title: messageAction(entry.message) === 'completado' ? 'Tarea completada' : 'Mensaje archivado', timer: 1300, showConfirmButton: false });
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo actualizar el mensaje', 'error');
            }
        }

        attendanceTodaySection() {
            const store = byId(this.stores, this.selectedStoreId);
            const todayKey = todayKeyInGuayaquil();
            const rowsForToday = this.todayRows
                .filter((row) => asInt(row.tienda_id) === this.selectedStoreId)
                .sort((a, b) => asText(byId(this.promoters, a.impulsadora_id)?.Marca).localeCompare(asText(byId(this.promoters, b.impulsadora_id)?.Marca)));
            const approved = rowsForToday.filter((row) => asText(this.attendanceForSchedule(row.id)?.estado) === 'aprobada').length;
            return `
                <section class="attendance-panel app-card">
                    <div class="attendance-panel-head">
                        <span class="material-icons">how_to_reg</span>
                        <span class="min-w-0">
                            <strong>Asistencia de hoy</strong>
                            <small>${h(asText(store?.nombre_display, 'Tienda'))} - ${h(todayKey)} - ${approved}/${rowsForToday.length} aprobadas</small>
                        </span>
                    </div>
                    ${rowsForToday.length ? rowsForToday.map((row) => this.attendanceRow(row)).join('') : emptyState('event_busy', 'Sin impulsadoras hoy', 'No hay turnos asignados para este punto en la fecha actual.')}
                </section>`;
        }

        attendanceForSchedule(scheduleId) {
            return this.attendanceRows.find((row) => asInt(row.horario_id) === asInt(scheduleId)) || null;
        }

        attendanceState(attendance) {
            const state = asText(attendance?.estado, 'pendiente');
            if (state === 'aprobada') return { label: 'Aprobada', className: 'approved', icon: 'check_circle' };
            if (state === 'falta_generada') return { label: 'Falta generada', className: 'closed', icon: 'warning_amber' };
            return { label: 'Pendiente', className: 'pending', icon: 'schedule' };
        }

        lunchDuration(attendance) {
            return attendanceLunchMinutes(attendance);
        }

        lunchBadge(attendance) {
            const out = timeInGuayaquil(attendance?.almuerzo_salida_en);
            const back = timeInGuayaquil(attendance?.almuerzo_ingreso_en);
            if (!out) return '';
            if (!back) {
                const startedAt = h(attendance?.almuerzo_salida_en);
                const startedMs = Date.parse(attendance?.almuerzo_salida_en || '');
                const elapsed = Number.isFinite(startedMs) ? Math.max(0, Math.floor((officialNow().getTime() - startedMs) / 60000)) : 0;
                return `<span class="attendance-lunch-pill active" data-lunch-start="${startedAt}" title="Almuerzo en curso"><span class="material-icons">timer</span><span data-lunch-elapsed>${h(`${elapsed} min`)}</span></span>`;
            }
            const minutes = this.lunchDuration(attendance);
            const label = minutes === null ? '-' : `${minutes} min`;
            return `<span class="attendance-lunch-pill complete" title="Tiempo de almuerzo"><span class="material-icons">timer</span>${h(label)}</span>`;
        }

        exitBadge(attendance) {
            const out = timeInGuayaquil(attendance?.salida_en);
            if (!out) return '';
            return `<span class="attendance-exit-pill"><span class="material-icons">logout</span>Salida ${h(out)}</span>`;
        }

        lunchButton(row, attendance, state) {
            if (state.className !== 'approved') return '';
            if (!attendance?.almuerzo_salida_en) {
                return `<button class="attendance-lunch-btn" onclick="mobileApp.markLunch(${asInt(row.id)}, 'salida')">Marcar salida al almuerzo</button>`;
            }
            if (!attendance?.almuerzo_ingreso_en) {
                return `<button class="attendance-lunch-btn return" onclick="mobileApp.markLunch(${asInt(row.id)}, 'ingreso')">Marcar entrada del almuerzo</button>`;
            }
            return '';
        }

        exitButton(row, attendance, state) {
            if (!this.exitFeatureAvailable || state.className !== 'approved' || !attendance?.almuerzo_ingreso_en || attendance?.salida_en) return '';
            return `<button class="attendance-exit-btn" onclick="mobileApp.markExit(${asInt(row.id)})">Marcar salida</button>`;
        }

        attendancePrimaryButton(row, attendance, state) {
            if (state.className === 'pending') {
                return `<button class="attendance-approve-btn" onclick="mobileApp.approveAttendance(${asInt(row.id)})">Registrar ingreso</button>`;
            }
            return this.lunchButton(row, attendance, state) || this.exitButton(row, attendance, state);
        }

        incidentButton(row) {
            return `
                <button class="attendance-incident-btn" title="Reportar incidencia/observación" aria-label="Reportar incidencia u observación" onclick="mobileApp.reportAttendanceIncident(${asInt(row.id)})">
                    <span class="material-icons">assignment_late</span>
                </button>`;
        }

        attendanceDetailIcon(attendance, state) {
            if (attendance?.almuerzo_salida_en && !attendance?.almuerzo_ingreso_en) return 'lunch_dining';
            if (attendance?.salida_en) return 'logout';
            if (state.className === 'closed') return 'warning_amber';
            return 'visibility';
        }

        attendanceDetailClass(attendance, state) {
            if (attendance?.almuerzo_salida_en && !attendance?.almuerzo_ingreso_en) return 'lunch';
            if (attendance?.salida_en) return 'exited';
            return state.className;
        }

        attendanceDetailButton(row, attendance, state) {
            const icon = this.attendanceDetailIcon(attendance, state);
            const className = this.attendanceDetailClass(attendance, state);
            return `
                <button type="button" class="attendance-detail-btn ${className}" title="Ver desglose de asistencia" aria-label="Ver desglose de asistencia" onclick="mobileApp.showAttendanceDetail(${asInt(row.id)})">
                    <span class="material-icons">${icon}</span>
                </button>`;
        }

        attendanceRow(row) {
            const person = byId(this.promoters, row.impulsadora_id);
            const category = byId(this.categories, person?.idCategoria) || byId(this.categories, row.categoria_asignada_id);
            const attendance = this.attendanceForSchedule(row.id);
            const state = this.attendanceState(attendance);
            const statusTitle = state.label;
            const statusCopy = state.className === 'approved' ? '' : h(state.label);
            const primaryAction = this.attendancePrimaryButton(row, attendance, state);
            const actions = [
                primaryAction,
                this.attendanceDetailButton(row, attendance, state),
                this.incidentButton(row)
            ].filter(Boolean).join('');
            return `
                <article class="attendance-row">
                    ${storeBadge(byId(this.stores, this.selectedStoreId), 38)}
                    <span class="flex-1 min-w-0">
                        <span class="app-list-title block truncate text-[#e85d75]">${h(asText(person?.Marca, 'Sin marca'))}</span>
                        <span class="app-list-title block truncate">${h(person ? promoterDisplayName(person) : 'Personal')}</span>
                        <span class="app-list-subtitle block truncate">${category ? h(asText(category.descripcion)) : 'Sin categoria'}</span>
                    </span>
                    <span class="attendance-meta">
                        <span class="attendance-status ${state.className}" title="${h(statusTitle)}" aria-label="${h(statusTitle)}"><span class="material-icons">${state.icon}</span>${statusCopy}</span>
                        ${this.lunchBadge(attendance)}
                        ${this.exitBadge(attendance)}
                    </span>
                    ${actions ? `<span class="attendance-actions">${actions}</span>` : ''}
                </article>`;
        }

        reportAttendanceIncident(id) {
            return PlannerView.prototype.reportIncident.call(this, id, {
                title: 'Reportar incidencia/observación',
                incidentOptions: storeIncidentOptions,
                notePlaceholder: 'Observación del punto de venta'
            });
        }

        async incidentsForSchedule(id) {
            if (!tables.incidences) return [];
            try {
                return await rows(db.from(tables.incidences).select('*').eq('id_horario', asInt(id)).order('creado_en', { ascending: false }));
            } catch (error) {
                console.error('No se pudieron cargar incidencias del turno:', error);
                return [];
            }
        }

        attendanceCurrentLabel(attendance, state) {
            const lunchOut = timeInGuayaquil(attendance?.almuerzo_salida_en);
            const lunchBack = timeInGuayaquil(attendance?.almuerzo_ingreso_en);
            const exit = timeInGuayaquil(attendance?.salida_en);
            if (state.className === 'approved' && lunchOut && !lunchBack) return `En almuerzo desde ${lunchOut}`;
            if (state.className === 'approved' && exit) return `Salida marcada - ${exit}`;
            if (state.className === 'approved' && lunchBack) return `Regresó del almuerzo - ${lunchBack}`;
            return state.label;
        }

        attendanceDetailHtml(row, attendance, incidents) {
            const person = byId(this.promoters, row.impulsadora_id);
            const store = byId(this.stores, row.tienda_id || this.selectedStoreId);
            const category = byId(this.categories, person?.idCategoria) || byId(this.categories, row.categoria_asignada_id);
            const state = this.attendanceState(attendance);
            const lunchMinutes = attendanceLunchMinutes(attendance);
            const field = (label, value) => `
                <div class="attendance-detail-field">
                    <span>${h(label)}</span>
                    <strong>${h(value || '-')}</strong>
                </div>`;
            const timeline = [
                ['Ingreso', timeInGuayaquil(attendance?.aprobado_en), 'how_to_reg'],
                ['Salida al almuerzo', timeInGuayaquil(attendance?.almuerzo_salida_en), 'lunch_dining'],
                ['Ingreso del almuerzo', timeInGuayaquil(attendance?.almuerzo_ingreso_en), 'restaurant'],
                ['Salida', timeInGuayaquil(attendance?.salida_en), 'logout']
            ].map(([label, value, icon]) => `
                <div class="attendance-timeline-item ${value ? 'done' : ''}">
                    <span class="material-icons">${icon}</span>
                    <span>
                        <strong>${h(label)}</strong>
                        <small>${h(value || 'Pendiente')}</small>
                    </span>
                </div>`).join('');
            const incidentHtml = incidents.length
                ? incidents.map((incident) => `
                    <article class="attendance-incident-detail">
                        <strong>${h(asText(incident.asunto, 'Incidencia'))}</strong>
                        <small>${h(dateTimeInGuayaquil(incident.creado_en))}</small>
                        <p>${h(asText(incident.observacion, 'Sin observación'))}</p>
                    </article>`).join('')
                : `<div class="attendance-detail-empty"><span class="material-icons">task_alt</span><strong>Sin incidencias reportadas</strong></div>`;
            return `
                <div class="attendance-detail-modal text-left">
                    <p class="app-list-subtitle mb-3">${h(asText(store?.nombre_display, 'Tienda'))} - ${h(asText(row.fecha))}</p>
                    <div class="attendance-detail-person">
                        ${storeBadge(store, 42)}
                        <span class="min-w-0">
                            <strong>${h(person ? promoterDisplayName(person) : 'Personal')}</strong>
                            <small>${h(asText(person?.Marca, 'Sin marca'))} - ${h(category ? asText(category.descripcion) : 'Sin categoria')}</small>
                        </span>
                    </div>
                    <div class="attendance-timeline">${timeline}</div>
                    ${field('Estado actual', this.attendanceCurrentLabel(attendance, state))}
                    ${field('Tiempo de almuerzo', lunchMinutes === null ? '' : `${lunchMinutes} min`)}
                    ${field('Aprobado por', attendance?.aprobado_por ? `Usuario #${attendance.aprobado_por}` : '')}
                    ${field('Cierre', dateTimeInGuayaquil(attendance?.cerrado_en))}
                    ${field('Ultima actualización', dateTimeInGuayaquil(attendance?.actualizado_en))}
                    <div class="attendance-detail-section">
                        <h4>Incidencias y observaciones</h4>
                        <div class="grid gap-2">${incidentHtml}</div>
                    </div>
                </div>`;
        }

        async showAttendanceDetail(id) {
            const row = this.todayRows.find((item) => asInt(item.id) === asInt(id));
            if (!row) {
                Swal.fire('Sin turno', 'No se encontró el turno seleccionado.', 'info');
                return;
            }
            const attendance = this.attendanceForSchedule(id);
            Swal.fire({
                title: 'Cargando desglose',
                allowOutsideClick: false,
                didOpen: () => Swal.showLoading()
            });
            const incidents = await this.incidentsForSchedule(id);
            const person = byId(this.promoters, row.impulsadora_id);
            Swal.fire({
                title: person ? promoterDisplayName(person) : 'Desglose de asistencia',
                html: this.attendanceDetailHtml(row, attendance, incidents),
                width: 620,
                confirmButtonText: 'Cerrar',
                showCloseButton: true
            });
        }

        filters() {
            const options = this.stores
                .filter((store) => (store.activo !== false || asInt(store.id) === this.selectedStoreId) && (!this.session.isStoreUser || asInt(store.id) === this.session.storeId))
                .sort((a, b) => asText(a.nombre_display).localeCompare(asText(b.nombre_display)));
            return `
                <section class="app-filter-stack store-filter-stack">
                    <div class="app-segment-three store-type-segment" aria-label="Filtro de personal">
                        <button class="${this.assignmentFilter === 'all' ? 'active' : ''}" title="Todos: personal interno e impulsadoras" onclick="mobileApp.setAssignmentFilter('all')">Todos</button>
                        <button class="${this.assignmentFilter === 'impulso' ? 'active' : ''}" title="Solo impulsadoras" onclick="mobileApp.setAssignmentFilter('impulso')">Impulsadoras</button>
                        <button class="${this.assignmentFilter === 'interno' ? 'active' : ''}" title="Solo personal interno" onclick="mobileApp.setAssignmentFilter('interno')">Personal interno</button>
                    </div>
                    <select class="w-full p-3 border rounded-xl font-bold" onchange="mobileApp.selectStore(this.value)" ${this.session.isStoreUser ? 'disabled' : ''}>
                        ${options.map((store) => `<option value="${asInt(store.id)}" ${asInt(store.id) === this.selectedStoreId ? 'selected' : ''}>${h(asText(store.nombre_display))}</option>`).join('')}
                    </select>
                    <label class="app-search"><span class="material-icons">search</span><input data-search-input="${this.active === 'internal' ? 'internal-monthly' : 'store-monthly'}" value="${h(this.search)}" oninput="mobileApp.setSearch(this.value, this)" placeholder="Buscar persona, marca, proveedor o tipo"></label>
                    <button class="mini-chip justify-center" onclick="mobileApp.toggleOnlyAssigned()">${this.onlyAssigned ? 'Solo asignadas' : 'Mostrar vacías'}</button>
                </section>`;
        }

        rowKind(row) {
            return asText(row?._kind, 'impulso');
        }

        isInternalRow(row) {
            return this.rowKind(row) === 'interno';
        }

        rowPersonKey(row) {
            if (this.isInternalRow(row)) return `interno:${asInt(row.personal_id)}`;
            return `impulso:${promoterCanonicalKey(byId(this.promoters, row.impulsadora_id) || { id: row.impulsadora_id })}`;
        }

        storeCountLabel() {
            if (this.assignmentFilter === 'impulso') return 'turnos';
            if (this.assignmentFilter === 'interno') return 'internos';
            return 'registros';
        }

        storeDaySubtitle(count) {
            if (this.assignmentFilter === 'impulso') return `${count} persona${count === 1 ? '' : 's'} asignada${count === 1 ? '' : 's'}`;
            if (this.assignmentFilter === 'interno') return `${count} registro${count === 1 ? '' : 's'} interno${count === 1 ? '' : 's'}`;
            return `${count} registro${count === 1 ? '' : 's'} visible${count === 1 ? '' : 's'}`;
        }

        storeEmptyTitle() {
            if (this.assignmentFilter === 'impulso') return 'Sin impulsadoras visibles';
            if (this.assignmentFilter === 'interno') return 'Sin personal interno visible';
            return 'Sin registros visibles';
        }

        storeEmptyMessage() {
            if (this.assignmentFilter === 'impulso') return 'No hay impulsadoras desde hoy para este punto.';
            if (this.assignmentFilter === 'interno') return 'No hay personal interno desde hoy para este punto.';
            return 'No hay personal visible desde hoy para este punto.';
        }

        storePrimaryAddHandler() {
            if (this.assignmentFilter === 'interno') return this.canManageInternal() ? 'mobileApp.openInternalAssignmentForDate' : '';
            if (this.assignmentFilter === 'impulso') return this.session.isManager ? 'mobileApp.openPromoterAssignmentForDate' : '';
            if (this.session.isManager) return 'mobileApp.openPromoterAssignmentForDate';
            return this.canManageInternal() ? 'mobileApp.openInternalAssignmentForDate' : '';
        }

        visibleRows() {
            const needle = normalizeSearch(this.search);
            const rowsForStore = [];

            if (this.assignmentFilter === 'all' || this.assignmentFilter === 'impulso') {
                this.monthlyRows
                    .filter((row) => asInt(row.tienda_id) === this.selectedStoreId)
                    .forEach((row) => rowsForStore.push({ ...row, _kind: 'impulso' }));
            }

            if (this.assignmentFilter === 'all' || this.assignmentFilter === 'interno') {
                this.monthlyInternalRows
                    .filter((row) => asInt(row.tienda_id) === this.selectedStoreId)
                    .forEach((row) => rowsForStore.push({ ...row, _kind: 'interno' }));
            }

            return rowsForStore
                .filter((row) => {
                    const haystack = this.isInternalRow(row)
                        ? this.internalSearchText(row)
                        : this.promoterSearchText(row);
                    return haystack && (!needle || normalizeSearch(haystack).includes(needle));
                })
                .sort((a, b) => {
                    const dateCompare = asText(a.fecha).localeCompare(asText(b.fecha));
                    if (dateCompare) return dateCompare;
                    if (this.rowKind(a) !== this.rowKind(b)) return this.isInternalRow(a) ? 1 : -1;
                    if (this.isInternalRow(a)) return asText(a.tipo).localeCompare(asText(b.tipo)) || asText(byId(this.internalStaff, a.personal_id)?.nombre_completo).localeCompare(asText(byId(this.internalStaff, b.personal_id)?.nombre_completo));
                    return asText(byId(this.promoters, a.impulsadora_id)?.Marca).localeCompare(asText(byId(this.promoters, b.impulsadora_id)?.Marca));
                });
        }

        promoterSearchText(row) {
            const person = byId(this.promoters, row.impulsadora_id);
            if (!person) return '';
            const category = byId(this.categories, person?.idCategoria) || byId(this.categories, row.categoria_asignada_id);
            return `${promoterDisplayName(person)} ${asText(person.Marca)} ${promoterProviderSearchText(person)} ${asText(category?.descripcion)} Impulsadora Impulso`;
        }

        internalSearchText(row) {
            const person = byId(this.internalStaff, row.personal_id);
            if (!person) return '';
            return `${asText(person.nombre_completo)} ${asText(person.idVendedor || person.idvendedor)} ${asText(row.tipo)} Personal Interno`;
        }

        calendarPersonLabel(row) {
            if (this.isInternalRow(row)) return this.internalCalendarLabel(row);
            const person = byId(this.promoters, row.impulsadora_id);
            return `<div class="calendar-label"><strong>${h(asText(person?.Marca, 'Sin marca'))}</strong><span>${h(person ? promoterDisplayName(person) : 'Personal')}</span></div>`;
        }

        calendarCellContent(dayRows) {
            if (dayRows.every((row) => this.isInternalRow(row))) {
                return `<div class="internal-calendar-list">${dayRows.map((row) => this.calendarPersonLabel(row)).join('')}</div>`;
            }
            return `<div>${dayRows.slice(0, 2).map((row) => this.calendarPersonLabel(row)).join('')}${dayRows.length > 2 ? `<div class="text-[8px] font-black text-[#756c65] mt-1">+${dayRows.length - 2} más</div>` : ''}</div>`;
        }

        internalCalendarLabel(row) {
            const person = byId(this.internalStaff, row.personal_id);
            const store = byId(this.stores, row.tienda_id);
            const tone = internalPersonTone(person, row, store);
            return `
                <div class="calendar-label internal-calendar-label" title="${h(asText(person?.nombre_completo, 'Personal'))}" style="--internal-bg:${h(tone.bg)};--internal-border:${h(tone.border)};--internal-avatar:${h(tone.avatar)};--internal-text:${h(tone.text)};--internal-avatar-text:${h(tone.avatarText)}">
                    <span class="internal-calendar-avatar">${h(internalPersonInitials(person))}</span>
                    <span class="internal-calendar-copy">
                        <span>${h(asText(person?.nombre_completo, 'Personal'))}</span>
                    </span>
                </div>`;
        }

        assignmentRow(row) {
            if (this.isInternalRow(row)) return this.internalAssignmentRow(row);
            const person = byId(this.promoters, row.impulsadora_id);
            const category = byId(this.categories, person?.idCategoria) || byId(this.categories, row.categoria_asignada_id);
            return `
                <button class="agenda-row w-full text-left" onclick="mobileApp.openActions(${asInt(row.id)})">
                    ${storeBadge(byId(this.stores, this.selectedStoreId), 38)}
                    <span class="flex-1 min-w-0"><span class="app-list-title block truncate text-[#e85d75]">${h(asText(person?.Marca, 'Sin marca'))}</span><span class="app-list-title block truncate">${h(person ? promoterDisplayName(person) : 'Personal')}</span></span>
                    ${category ? miniChip(asText(category.descripcion), '#111827') : ''}
                    <span class="material-icons text-slate-400">chevron_right</span>
                </button>`;
        }

        internalAssignmentRow(row) {
            const person = byId(this.internalStaff, row.personal_id);
            const color = internalTypeColor(row.tipo);
            return `
                <button class="agenda-row w-full text-left" onclick="mobileApp.openInternalActions(${asInt(row.id)})">
                    ${storeBadge(byId(this.stores, this.selectedStoreId), 38)}
                    <span class="flex-1 min-w-0"><span class="app-list-title block truncate" style="color:${color}">${h(asText(row.tipo, 'TRABAJO'))}</span><span class="app-list-title block truncate">${h(asText(person?.nombre_completo, 'Personal interno'))}</span></span>
                    ${miniChip('Interno', color)}
                    <span class="material-icons text-slate-400">chevron_right</span>
                </button>`;
        }

        selectStore(value) {
            this.selectedStoreId = asInt(value) || null;
            this.render();
        }

        setAssignmentFilter(value) {
            this.assignmentFilter = ['all', 'impulso', 'interno'].includes(value) ? value : 'all';
            this.render();
        }

        setSearch(value, input) {
            this.updateSearch(value, input);
        }

        toggleOnlyAssigned() {
            this.onlyAssigned = !this.onlyAssigned;
            this.render();
        }

        async changeMonth(delta) {
            this.selected = new Date(this.selected.getFullYear(), this.selected.getMonth() + delta, 1);
            await this.reload();
        }

        async approveAttendance(id) {
            try {
                Swal.fire({
                    title: 'Aprobando asistencia',
                    allowOutsideClick: false,
                    didOpen: () => Swal.showLoading()
                });
                const { data, error } = await db.functions.invoke('approve-store-attendance', {
                    body: { horarioId: asInt(id) }
                });
                if (error) throw error;
                if (data?.error) throw new Error(data.error);
                await this.reload();
                Swal.fire({ icon: 'success', title: 'Asistencia aprobada', timer: 1400, showConfirmButton: false });
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo aprobar la asistencia', 'error');
            }
        }

        async markLunch(id, action) {
            const isReturn = action === 'ingreso';
            try {
                Swal.fire({
                    title: isReturn ? 'Marcando entrada del almuerzo' : 'Marcando salida al almuerzo',
                    allowOutsideClick: false,
                    didOpen: () => Swal.showLoading()
                });
                const { data, error } = await db.functions.invoke('mark-store-lunch', {
                    body: { horarioId: asInt(id), action }
                });
                if (error) throw error;
                if (data?.error) throw new Error(data.error);
                await this.reload();
                const attendance = data?.attendance || {};
                const minutes = this.lunchDuration(attendance);
                Swal.fire({
                    icon: 'success',
                    title: isReturn ? 'Entrada del almuerzo marcada' : 'Salida al almuerzo marcada',
                    text: isReturn && minutes !== null ? `Almuerzo: ${minutes} min` : 'Hora guardada con reloj central.',
                    timer: 1600,
                    showConfirmButton: false
                });
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo marcar el almuerzo', 'error');
            }
        }

        async markExit(id) {
            try {
                Swal.fire({
                    title: 'Marcando salida',
                    allowOutsideClick: false,
                    didOpen: () => Swal.showLoading()
                });
                const { data, error } = await db.functions.invoke('mark-store-exit', {
                    body: { horarioId: asInt(id) }
                });
                if (error) throw error;
                if (data?.error) throw new Error(data.error);
                await this.reload();
                const out = timeInGuayaquil(data?.attendance?.salida_en);
                Swal.fire({
                    icon: 'success',
                    title: 'Salida marcada',
                    text: out ? `Hora: ${out}` : 'Hora guardada con reloj central.',
                    timer: 1600,
                    showConfirmButton: false
                });
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo marcar la salida', 'error');
            }
        }

        openDaySheet(key) {
            const rowsForDay = this.visibleRows().filter((row) => asText(row.fecha) === key);
            const date = parseDate(key);
            Swal.fire({
                title: prettyDate(date),
                html: `<p class="text-slate-500 mb-3">${h(asText(byId(this.stores, this.selectedStoreId)?.nombre_display, 'Tienda'))}</p>${rowsForDay.length ? rowsForDay.map((row) => this.assignmentRow(row)).join('') : emptyState('person_off', this.storeEmptyTitle(), 'No hay personal visible para esta fecha.')}${this.assignmentButtonsForDay(key)}`,
                showConfirmButton: false,
                showCloseButton: true
            });
        }

        openAssignmentForDate(key) {
            if (this.assignmentFilter === 'interno') {
                this.openInternalAssignmentForDate(key);
                return;
            }
            this.openPromoterAssignmentForDate(key);
        }

        openPromoterAssignmentForDate(key) {
            this.showPromoterForm(null, parseDate(key) || this.selected, this.selectedStoreId);
        }

        openInternalAssignmentForDate(key) {
            this.showInternalForm(null, parseDate(key) || this.defaultAssignmentDate(), this.selectedStoreId);
        }

        assignmentButtonsForDay(key) {
            if (isPastDateKey(key)) {
                return '<div class="vendor-locked-note mt-3"><span class="material-icons">lock</span><span><strong>Fecha cerrada</strong><small>Disponible solo para consulta.</small></span></div>';
            }
            const buttons = [];
            if (this.assignmentFilter !== 'interno' && this.session.isManager) {
                buttons.push(`<button class="bottom-action mt-3" onclick="Swal.close(); mobileApp.openPromoterAssignmentForDate('${key}')">Asignar impulso</button>`);
            }
            if (this.assignmentFilter !== 'impulso' && this.canManageInternal()) {
                buttons.push(`<button class="bottom-action teal mt-3" onclick="Swal.close(); mobileApp.openInternalAssignmentForDate('${key}')">Nueva asignación interna</button>`);
            }
            return buttons.join('');
        }

        openActions(id) {
            const row = this.monthlyRows.find((item) => asInt(item.id) === id);
            if (!row) return;
            const person = byId(this.promoters, row.impulsadora_id);
            const store = byId(this.stores, row.tienda_id);
            const canReport = this.canReportIncidentForRow(row);
            const locked = isPastDateKey(row.fecha);
            Swal.fire({
                title: person ? promoterDisplayName(person) : 'Turno',
                html: `
                    <p class="text-slate-500 mb-4 text-sm">${h(asText(store?.nombre_display, 'Tienda'))} - ${h(asText(row.fecha))}</p>
                    <div class="grid gap-2">
                        ${locked ? '<div class="vendor-locked-note"><span class="material-icons">lock</span><span><strong>Fecha cerrada</strong><small>Disponible solo para consulta.</small></span></div>' : this.session.isManager ? `<button class="bottom-action full" onclick="Swal.close(); mobileApp.showPromoterFormById(${asInt(row.id)})">Modificar asignación</button><button class="bottom-action ink full" onclick="Swal.close(); mobileApp.deletePromoter(${asInt(row.id)})">Eliminar</button>` : ''}
                        ${canReport ? `<button class="bottom-action teal full" onclick="Swal.close(); mobileApp.reportIncident(${asInt(row.id)})">Reportar incidencia</button>` : '<p class="app-list-subtitle text-center">Las incidencias futuras se habilitan el día del turno.</p>'}
                    </div>`,
                showConfirmButton: false,
                showCloseButton: true
            });
        }

        canReportIncidentForRow(row) {
            if (this.session.isManager) return true;
            return asText(row?.fecha) <= todayKeyInGuayaquil();
        }

        showPromoterFormById(id) {
            const row = this.monthlyRows.find((item) => asInt(item.id) === id);
            if (row) this.showPromoterForm(row, parseDate(row.fecha), this.selectedStoreId);
        }

        showPromoterForm(existing, date, forcedStoreId) {
            return PlannerView.prototype.showPromoterForm.call(this, existing, date, forcedStoreId);
        }

        quotaMessage(date, promoterId, storeId, existingId) {
            return PlannerView.prototype.quotaMessage.call(this, date, promoterId, storeId, existingId);
        }

        deletePromoter(id) {
            return PlannerView.prototype.deletePromoter.call(this, id);
        }

        reportIncident(id) {
            const row = this.monthlyRows.find((item) => asInt(item.id) === asInt(id));
            if (row && !this.canReportIncidentForRow(row)) {
                Swal.fire('Turno futuro', 'Solo puedes reportar incidencias de hoy o de fechas anteriores.', 'warning');
                return Promise.resolve(false);
            }
            return PlannerView.prototype.reportIncident.call(this, id);
        }

        canManageInternal() {
            if (this.session.isManager) return true;
            return this.session.isStoreUser && asInt(this.selectedStoreId) === asInt(this.session.storeId);
        }

        defaultAssignmentDate() {
            const today = new Date();
            if (today.getFullYear() === this.selected.getFullYear() && today.getMonth() === this.selected.getMonth()) {
                return new Date(today.getFullYear(), today.getMonth(), today.getDate());
            }
            return this.selected;
        }

        openInternalActions(id) {
            const row = this.monthlyInternalRows.find((item) => asInt(item.id) === asInt(id));
            if (!row || asInt(row.tienda_id) !== asInt(this.selectedStoreId)) return;
            const person = byId(this.internalStaff, row.personal_id);
            const store = byId(this.stores, row.tienda_id);
            const locked = isPastDateKey(row.fecha);
            Swal.fire({
                title: asText(person?.nombre_completo, 'Personal interno'),
                html: `
                    <p class="text-slate-500 mb-4 text-sm">${h(asText(store?.nombre_display, 'Bodega/Tienda'))} - ${h(asText(row.fecha))}</p>
                    <div class="grid gap-2">
                        ${locked ? '<div class="vendor-locked-note"><span class="material-icons">lock</span><span><strong>Fecha cerrada</strong><small>Disponible solo para consulta.</small></span></div>' : this.canManageInternal() ? `<button class="bottom-action full" onclick="Swal.close(); mobileApp.editInternalAssignment(${asInt(row.id)})">Modificar asignación</button><button class="bottom-action teal full" onclick="Swal.close(); mobileApp.markInternalDayOff(${asInt(row.id)})">Marcar día libre</button><button class="bottom-action ink full" onclick="Swal.close(); mobileApp.deleteInternalAssignment(${asInt(row.id)})">Eliminar asignación</button>` : `<p class="font-bold">${h(asText(row.tipo, 'TRABAJO'))}</p>`}
                    </div>`,
                showConfirmButton: false,
                showCloseButton: true
            });
        }

        editInternalAssignment(id) {
            const row = this.monthlyInternalRows.find((item) => asInt(item.id) === asInt(id));
            if (!row || isPastDateKey(row.fecha) || !this.canManageInternal() || asInt(row.tienda_id) !== asInt(this.selectedStoreId)) return;
            this.showInternalForm(row, parseDate(row.fecha), this.selectedStoreId);
        }

        async markInternalDayOff(id) {
            const row = this.monthlyInternalRows.find((item) => asInt(item.id) === asInt(id));
            if (!row || isPastDateKey(row.fecha) || !this.canManageInternal() || asInt(row.tienda_id) !== asInt(this.selectedStoreId)) return;
            await this.saveInternalDayOff(row);
        }

        async deleteInternalAssignment(id) {
            const row = this.monthlyInternalRows.find((item) => asInt(item.id) === asInt(id));
            if (!row || !this.canManageInternal() || asInt(row.tienda_id) !== asInt(this.selectedStoreId)) return;
            if (isPastDateKey(row.fecha)) {
                Swal.fire('Fecha cerrada', 'Las asignaciones anteriores no se pueden eliminar.', 'info');
                return;
            }
            const ok = await Swal.fire({
                title: 'Eliminar asignación',
                text: 'Se eliminará este registro del horario interno.',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Eliminar',
                cancelButtonText: 'Cancelar'
            });
            if (!ok.isConfirmed) return;
            try {
                await rows(db.from(tables.internalSchedule).delete().eq('id', asInt(id)).select());
                await this.reload();
                Swal.fire({ icon: 'success', title: 'Asignación eliminada', timer: 1300, showConfirmButton: false });
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo eliminar la asignación', 'error');
            }
        }

        showInternalForm(existing, date, forcedStoreId, forcedPersonId = null) {
            this.internalRows = this.monthlyInternalRows;
            return PlannerView.prototype.showInternalForm.call(this, existing, date, forcedStoreId, forcedPersonId);
        }
    }

    class InternalMonthView extends StoreMonthView {
        constructor() {
            super();
            this.active = 'internal';
            this.staff = [];
            this.personMode = false;
            this.selectedInternalPersonId = null;
            this.showCrossStoreInternal = true;
        }

        async load() {
            await this.loadBase();
            this.staff = this.internalStaff;
            this.monthlyRows = await this.monthlyInternalAssignments(this.selected, { scopeToStore: false });
            this.monthlyInternalRows = this.monthlyRows;
            if (this.session.isStoreUser) this.selectedStoreId = this.session.storeId;
            if (!this.selectedStoreId && this.stores.length) this.selectedStoreId = asInt(this.stores[0].id);
        }

        render() {
            const store = byId(this.stores, this.selectedStoreId);
            const modeSwitch = `
                <span class="topbar-mode-switch" role="group" aria-label="Modo de vista interna">
                    ${iconButton('table_chart', 'mobileApp.showInternalCalendarMode()', 'Calendario mensual', !this.personMode, '', true)}
                    ${iconButton('badge', 'mobileApp.showInternalPersonMode()', 'Por vendedor', this.personMode, '', true)}
                </span>`;
            const actions = [
                this.canManageInternal() && this.selectedStoreId ? iconButton('add_circle', 'mobileApp.openAssignmentForDate()', 'Nueva asignación', false, 'primary') : '',
                this.canManageInternal() && this.selectedStoreId && !this.personMode ? iconButton('event_repeat', 'mobileApp.openMonthlyInternalFill()', 'Llenar mes') : '',
                modeSwitch,
                iconButton('refresh', 'mobileApp.reload()', 'Actualizar')
            ].join('');
            const selectedPerson = this.selectedInternalPerson();
            let subtitle = this.selectedStoreId ? `${asText(store?.nombre_display, 'Bodega/Tienda')} - ${monthLabel(this.selected)}` : 'Selecciona bodega o tienda';
            if (this.personMode) {
                subtitle = selectedPerson
                    ? `${this.internalPersonStoreSummary(selectedPerson)} - ${asText(selectedPerson.nombre_completo, 'Personal')}`
                    : `Todas las tiendas - ${monthLabel(this.selected)}`;
            }
            shell('internal', this.personMode ? 'Interno por vendedor' : 'Interno', subtitle, actions, this.personMode ? this.personContent() : this.content());
        }

        canManageInternal() {
            if (this.session.isManager) return true;
            return this.session.isStoreUser && asInt(this.selectedStoreId) === asInt(this.session.storeId);
        }

        filters() {
            const options = this.stores
                .filter((store) => (store.activo !== false || asInt(store.id) === this.selectedStoreId) && (!this.session.isStoreUser || asInt(store.id) === this.session.storeId))
                .sort((a, b) => asText(a.nombre_display).localeCompare(asText(b.nombre_display)));
            return `
                <section class="app-filter-stack internal-filter-stack">
                    <select class="w-full p-3 border rounded-xl font-bold" onchange="mobileApp.selectStore(this.value)" ${this.session.isStoreUser ? 'disabled' : ''}>
                        ${options.map((store) => `<option value="${asInt(store.id)}" ${asInt(store.id) === this.selectedStoreId ? 'selected' : ''}>${h(asText(store.nombre_display))}</option>`).join('')}
                    </select>
                    <label class="app-search"><span class="material-icons">search</span><input data-search-input="internal-monthly" value="${h(this.search)}" oninput="mobileApp.setSearch(this.value, this)" placeholder="Buscar personal, tienda o tipo"></label>
                    <label class="mini-chip justify-center internal-cross-store-toggle" title="Mostrar el horario completo de las personas que están en el local filtrado">
                        <input type="checkbox" ${this.showCrossStoreInternal ? 'checked' : ''} onchange="mobileApp.toggleInternalCrossStore()">
                        Todos los puntos
                    </label>
                    <button class="mini-chip justify-center" onclick="mobileApp.toggleOnlyAssigned()">${this.onlyAssigned ? 'Solo asignadas' : 'Mostrar vacías'}</button>
                </section>`;
        }

        visibleRows() {
            const needle = normalizeSearch(this.search);
            const sourceRows = this.internalRowsForCurrentScope(this.showCrossStoreInternal);
            return sourceRows
                .filter((row) => {
                    const person = byId(this.staff, row.personal_id);
                    const store = byId(this.stores, row.tienda_id);
                    if (!person) return false;
                    if (!needle) return true;
                    return normalizeSearch(`${asText(person.nombre_completo)} ${asText(person.idVendedor || person.idvendedor)} ${asText(row.tipo)} ${asText(store?.nombre_display)} ${asText(store?.alias_tienda)}`).includes(needle);
                })
                .sort((a, b) => {
                    const dateCompare = asText(a.fecha).localeCompare(asText(b.fecha));
                    if (dateCompare) return dateCompare;
                    const storeCompare = asText(byId(this.stores, a.tienda_id)?.nombre_display).localeCompare(asText(byId(this.stores, b.tienda_id)?.nombre_display));
                    if (storeCompare) return storeCompare;
                    return asText(a.tipo).localeCompare(asText(b.tipo)) || asText(byId(this.staff, a.personal_id)?.nombre_completo).localeCompare(asText(byId(this.staff, b.personal_id)?.nombre_completo));
                });
        }

        internalBaseStoreRows() {
            return this.monthlyRows.filter((row) => asInt(row.tienda_id) === asInt(this.selectedStoreId));
        }

        internalVisiblePersonIds() {
            return new Set(this.internalBaseStoreRows().map((row) => asInt(row.personal_id)).filter(Boolean));
        }

        internalRowsForCurrentScope(includeOtherStores = true) {
            const storeRows = this.internalBaseStoreRows();
            if (!includeOtherStores) return storeRows;
            const visiblePersonIds = this.internalVisiblePersonIds();
            return this.monthlyRows.filter((row) => visiblePersonIds.has(asInt(row.personal_id)));
        }

        toggleInternalCrossStore() {
            this.showCrossStoreInternal = !this.showCrossStoreInternal;
            this.render();
        }

        personModeRows() {
            const rows = this.session.isStoreUser
                ? this.internalRowsForCurrentScope(true)
                : this.monthlyRows;
            return rows.slice()
                .sort((a, b) => asText(a.fecha).localeCompare(asText(b.fecha)) || asText(byId(this.stores, a.tienda_id)?.nombre_display).localeCompare(asText(byId(this.stores, b.tienda_id)?.nombre_display)));
        }

        content() {
            const rowsForStore = this.visibleRows();
            return `
                ${monthControls(this.selected, 'mobileApp.changeMonth(-1)', 'mobileApp.changeMonth(1)')}
                ${this.filters()}
                ${this.selectedStoreId ? calendarBoard({
                    selected: this.selected,
                    rows: rowsForStore,
                    badge: storeBadge(byId(this.stores, this.selectedStoreId), 48),
                    subtitle: this.showCrossStoreInternal
                        ? `${asText(byId(this.stores, this.selectedStoreId)?.nombre_display, 'Bodega/Tienda')} + otros puntos`
                        : asText(byId(this.stores, this.selectedStoreId)?.nombre_display, 'Bodega/Tienda'),
                    countLabel: 'registros',
                    personId: (row) => asInt(row.personal_id),
                    peopleLabel: (people, stores) => this.showCrossStoreInternal ? `${people} personas / ${stores} puntos` : `${people} personas`,
                    dayHandler: 'mobileApp.openDaySheet',
                    cellContent: (dayRows) => `<div class="internal-calendar-grid">${dayRows.map((row) => this.calendarPersonLabel(row)).join('')}</div>`
                }) + agendaList({
                    selected: this.selected,
                    rows: rowsForStore,
                    onlyAssigned: this.onlyAssigned,
                    emptyIcon: 'person_off',
                    emptyTitle: 'Sin registros visibles',
                    emptyMessage: 'No hay días desde hoy para esta bodega.',
                    daySubtitle: (count) => `${count} registro${count === 1 ? '' : 's'} interno${count === 1 ? '' : 's'}`,
                    addHandler: this.canManageInternal() ? 'mobileApp.openAssignmentForDate' : '',
                    row: (row) => this.assignmentRow(row)
                }) : emptyState('warehouse', 'Elige una bodega', 'Verás el calendario mensual del personal interno.')}
            `;
        }

        showInternalPersonMode() {
            this.personMode = true;
            this.render();
        }

        showInternalCalendarMode() {
            this.personMode = false;
            this.render();
        }

        personFilters() {
            return `
                <section class="app-filter-stack">
                    <label class="app-search"><span class="material-icons">search</span><input data-search-input="internal-monthly" value="${h(this.search)}" oninput="mobileApp.setSearch(this.value, this)" placeholder="Buscar personal, tienda o tipo"></label>
                    <button class="mini-chip justify-center" onclick="mobileApp.toggleOnlyAssigned()">${this.onlyAssigned ? 'Solo asignadas' : 'Mostrar vacías'}</button>
                </section>`;
        }

        internalPeopleRows() {
            const allRows = this.personModeRows();
            const rowPersonIds = new Set(allRows.map((row) => asInt(row.personal_id)));
            const selectedId = asInt(this.selectedInternalPersonId);
            const needle = normalizeSearch(this.search);
            return this.staff
                .filter((person) => this.session.isStoreUser ? rowPersonIds.has(asInt(person.id)) : (activeInternal(person) || rowPersonIds.has(asInt(person.id))))
                .filter((person) => {
                    const personRows = allRows.filter((row) => asInt(row.personal_id) === asInt(person.id));
                    if (asInt(person.id) === selectedId) return true;
                    if (this.onlyAssigned && !personRows.length) return false;
                    if (!needle) return true;
                    const storeNames = personRows.map((row) => asText(byId(this.stores, row.tienda_id)?.nombre_display)).join(' ');
                    return `${normalizeSearch(person.nombre_completo)} ${normalizeSearch(person.idVendedor || person.idvendedor)} ${normalizeSearch(person.PIN || person.pin)} ${normalizeSearch(storeNames)} ${normalizeSearch(personRows.map((row) => row.tipo).join(' '))}`.includes(needle);
                })
                .sort((a, b) => {
                    const aSelected = asInt(a.id) === selectedId;
                    const bSelected = asInt(b.id) === selectedId;
                    if (aSelected !== bSelected) return aSelected ? -1 : 1;
                    const countA = allRows.filter((row) => asInt(row.personal_id) === asInt(a.id)).length;
                    const countB = allRows.filter((row) => asInt(row.personal_id) === asInt(b.id)).length;
                    if (countA !== countB) return countB - countA;
                    return asText(a.nombre_completo).localeCompare(asText(b.nombre_completo));
                });
        }

        personContent() {
            const people = this.internalPeopleRows();
            const person = this.selectedInternalPerson();
            return `
                ${monthControls(this.selected, 'mobileApp.changeMonth(-1)', 'mobileApp.changeMonth(1)')}
                ${this.personFilters()}
                ${this.internalPersonSelector(people)}
                ${person ? this.internalPersonSchedule(person) : (people.length ? emptyState('badge', 'Elige personal interno', 'Selecciona una persona para ver su horario mensual.') : '')}
            `;
        }

        internalPersonSelector(people) {
            if (!people.length) {
                return emptyState('person_search', 'Sin personal visible', 'Ajusta la búsqueda o muestra también personas sin registros.');
            }
            return `
                <div class="section-title-row"><h2>Personal interno</h2>${this.selectedInternalPersonId ? `<button class="mini-chip" onclick="mobileApp.clearInternalPersonSelection()">Limpiar</button>` : ''}</div>
                ${scrollFrame('vendor-scroll', people.map((person) => this.internalPersonCard(person)).join(''), 'personal interno')}`;
        }

        internalVendorMeta(person) {
            const code = asText(person?.idVendedor || person?.idvendedor, '-');
            const pin = asText(person?.PIN || person?.pin, '-');
            return `Codigo ${code} - PIN ${pin}`;
        }

        vendorStat(label, value, icon, color) {
            return `<article class="vendor-stat"><span class="material-icons" style="color:${h(color)}">${h(icon)}</span><strong>${h(value)}</strong><small>${h(label)}</small></article>`;
        }

        internalPersonCard(person) {
            const selected = asInt(person.id) === asInt(this.selectedInternalPersonId);
            const rowsForPerson = this.internalPersonScheduleRows(person);
            const storesForPerson = this.internalPersonStores(person);
            const store = storesForPerson[0] || byId(this.stores, this.selectedStoreId);
            const tone = internalPersonTone(person, rowsForPerson[0], store);
            return `
                <button class="vendor-card app-card ${selected ? 'active' : ''}" onclick="mobileApp.selectInternalPerson(${asInt(person.id)})">
                    <span class="vendor-avatar" style="background:${h(tone.avatar)};color:${h(tone.avatarText)}">${h(internalPersonInitials(person))}</span>
                    <span class="vendor-card-copy">
                        <strong>${h(asText(person.nombre_completo, 'Personal'))}</strong>
                        <small>${h(this.internalVendorMeta(person))}</small>
                    </span>
                    <span class="vendor-card-stats">
                        ${miniChip(`${rowsForPerson.length} días`, '#0E9F8F')}
                        ${storesForPerson.length ? miniChip(storesForPerson.length === 1 ? asText(storesForPerson[0]?.alias_tienda, '1 tienda') : `${storesForPerson.length} tiendas`, colorFromStore(storesForPerson[0])) : ''}
                    </span>
                    ${selected ? '<span class="material-icons vendor-card-check">check_circle</span>' : ''}
                </button>`;
        }

        selectInternalPerson(id) {
            this.selectedInternalPersonId = asInt(id) || null;
            this.render();
        }

        clearInternalPersonSelection() {
            this.selectedInternalPersonId = null;
            this.render();
        }

        selectedInternalPerson() {
            const selectedId = asInt(this.selectedInternalPersonId);
            if (!selectedId) return null;
            return byId(this.staff, selectedId) || null;
        }

        internalPersonScheduleRows(person) {
            if (!person) return [];
            return this.personModeRows().filter((row) => asInt(row.personal_id) === asInt(person.id));
        }

        internalPersonStores(person) {
            const seen = new Set();
            return this.internalPersonScheduleRows(person)
                .map((row) => byId(this.stores, row.tienda_id))
                .filter((store) => {
                    const id = asInt(store?.id);
                    if (!id || seen.has(id)) return false;
                    seen.add(id);
                    return true;
                });
        }

        internalPersonStoreSummary(person) {
            const stores = this.internalPersonStores(person);
            if (!stores.length) return 'Sin tiendas';
            if (stores.length === 1) return asText(stores[0]?.nombre_display, 'Tienda');
            return `${stores.length} tiendas`;
        }

        internalPersonCalendarBadge(stores) {
            if (stores.length === 1) return storeBadge(stores[0], 48);
            return `<span class="store-badge-ui" style="width:48px;height:48px;background:#111827;color:#fff;font-size:18px"><span class="material-icons">storefront</span></span>`;
        }

        internalPersonSchedule(person) {
            const rowsForPerson = this.internalPersonScheduleRows(person);
            const storesForPerson = this.internalPersonStores(person);
            const store = storesForPerson[0] || byId(this.stores, this.selectedStoreId);
            const tone = internalPersonTone(person, rowsForPerson[0], store);
            const storeCount = storesForPerson.length;
            return `
                <section class="vendor-schedule-panel">
                    <div class="vendor-schedule-head app-card">
                        <span class="vendor-avatar large" style="background:${h(tone.avatar)};color:${h(tone.avatarText)}">${h(internalPersonInitials(person))}</span>
                        <span class="flex-1 min-w-0">
                            <strong>${h(asText(person.nombre_completo, 'Personal'))}</strong>
                            <small>${h(this.internalVendorMeta(person))}</small>
                        </span>
                        ${this.canManageInternal() ? `
                            <span class="vendor-schedule-actions">
                                <button class="planner-icon-btn" title="Asignar día" onclick="mobileApp.showInternalForm(null, mobileApp.defaultAssignmentDate(), mobileApp.selectedStoreId, ${asInt(person.id)})"><span class="material-icons">edit_calendar</span></button>
                            </span>` : ''}
                    </div>
                    <div class="vendor-stat-row">
                        ${this.vendorStat('Dias asignados', rowsForPerson.length, 'event_available', '#0E9F8F')}
                        ${this.vendorStat('Tiendas', storeCount || '-', 'storefront', '#111827')}
                        ${this.vendorStat('Mes', monthShort[this.selected.getMonth()], 'calendar_month', '#111827')}
                        ${this.vendorStat('PIN', asText(person.PIN || person.pin, '-'), 'pin', '#111827')}
                    </div>
                    ${calendarBoard({
                        selected: this.selected,
                        rows: rowsForPerson,
                        badge: this.internalPersonCalendarBadge(storesForPerson),
                        subtitle: `${this.internalPersonStoreSummary(person)} - ${asText(person.nombre_completo, 'Personal')}`,
                        countLabel: 'días',
                        personId: () => asInt(person.id),
                        peopleLabel: () => `${storeCount || 0} tienda${storeCount === 1 ? '' : 's'}`,
                        dayHandler: 'mobileApp.openInternalPersonDay',
                        cellContent: (dayRows) => `<div>${dayRows.slice(0, 3).map((row) => this.internalPersonCalendarLabel(row)).join('')}${dayRows.length > 3 ? `<div class="text-[8px] font-black text-[#756c65] mt-1">+${dayRows.length - 3} más</div>` : ''}</div>`
                    })}
                </section>`;
        }

        internalPersonCalendarLabel(row) {
            const store = byId(this.stores, row.tienda_id || this.selectedStoreId);
            const color = isInternalFreeType(row.tipo) ? '#111827' : colorFromStore(store);
            const foreground = isLightColor(color) ? '#111827' : '#ffffff';
            return `<span class="vendor-calendar-label" title="${h(asText(store?.nombre_display, 'Tienda'))} - ${h(asText(row.tipo, 'TRABAJO'))}" style="background:${h(color)};color:${foreground}">${h(asText(store?.alias_tienda, 'T'))}</span>`;
        }

        openInternalPersonDay(key) {
            const person = this.selectedInternalPerson();
            if (!person) return;
            const rowsForDay = this.internalPersonScheduleRows(person).filter((row) => asText(row.fecha) === key);
            if (rowsForDay.length) {
                this.openActions(asInt(rowsForDay[0].id));
                return;
            }
            if (this.canManageInternal()) {
                this.showInternalForm(null, parseDate(key) || this.defaultAssignmentDate(), this.selectedStoreId, asInt(person.id));
            }
        }

        calendarPersonLabel(row) {
            const person = byId(this.staff, row.personal_id);
            const store = byId(this.stores, row.tienda_id || this.selectedStoreId);
            const tone = internalPersonTone(person, row, store);
            return `
                <div class="calendar-label internal-calendar-label initials-only" title="${h(asText(person?.nombre_completo, 'Personal'))} - ${h(asText(store?.nombre_display, 'Tienda'))}" style="--internal-bg:${h(tone.bg)};--internal-border:${h(tone.border)};--internal-avatar:${h(tone.avatar)};--internal-text:${h(tone.text)};--internal-avatar-text:${h(tone.avatarText)}">
                    <span class="internal-calendar-avatar">${h(internalPersonInitials(person))}</span>
                </div>`;
        }

        assignmentRow(row) {
            const person = byId(this.staff, row.personal_id);
            const store = byId(this.stores, row.tienda_id || this.selectedStoreId);
            const color = internalTypeColor(row.tipo);
            return `
                <button class="agenda-row w-full text-left" onclick="mobileApp.openActions(${asInt(row.id)})">
                    ${storeBadge(store, 38)}
                    <span class="flex-1 min-w-0"><span class="app-list-title block truncate" style="color:${color}">${h(asText(row.tipo, 'TRABAJO'))}</span><span class="app-list-title block truncate">${h(asText(person?.nombre_completo, 'Personal'))}</span><span class="app-list-subtitle block truncate">${h(asText(store?.nombre_display, 'Bodega/Tienda'))}</span></span>
                    <span class="material-icons text-slate-400">chevron_right</span>
                </button>`;
        }

        openAssignmentForDate(key) {
            this.showInternalForm(null, parseDate(key) || this.defaultAssignmentDate(), this.selectedStoreId);
        }

        openDaySheet(key) {
            const rowsForDay = this.visibleRows().filter((row) => asText(row.fecha) === key);
            const date = parseDate(key);
            Swal.fire({
                title: prettyDate(date),
                html: `<p class="text-slate-500 mb-3">${h(this.showCrossStoreInternal ? `${asText(byId(this.stores, this.selectedStoreId)?.nombre_display, 'Bodega/Tienda')} + otros puntos` : asText(byId(this.stores, this.selectedStoreId)?.nombre_display, 'Bodega/Tienda'))}</p>${isPastDateKey(key) ? '<div class="vendor-locked-note mb-3"><span class="material-icons">lock</span><span><strong>Fecha cerrada</strong><small>Disponible solo para consulta.</small></span></div>' : ''}${rowsForDay.length ? rowsForDay.map((row) => this.assignmentRow(row)).join('') : emptyState('person_off', 'Sin registros', 'No hay personal interno en esta fecha.')}${this.canManageInternal() && !isPastDateKey(key) ? `<button class="bottom-action mt-3" onclick="Swal.close(); mobileApp.openAssignmentForDate('${key}')">Nueva asignación interna</button>` : ''}`,
                showConfirmButton: false,
                showCloseButton: true
            });
        }

        defaultAssignmentDate() {
            const today = new Date();
            if (today.getFullYear() === this.selected.getFullYear() && today.getMonth() === this.selected.getMonth()) {
                return new Date(today.getFullYear(), today.getMonth(), today.getDate());
            }
            return this.selected;
        }

        openActions(id) {
            const row = this.monthlyRows.find((item) => asInt(item.id) === id);
            if (!row) return;
            const isVisibleCrossStoreRow = this.showCrossStoreInternal && this.visibleRows().some((item) => asInt(item.id) === asInt(row.id));
            if (!this.personMode && asInt(row.tienda_id) !== asInt(this.selectedStoreId) && !isVisibleCrossStoreRow) return;
            const person = byId(this.staff, row.personal_id);
            const store = byId(this.stores, row.tienda_id);
            const locked = isPastDateKey(row.fecha);
            const canEditRow = this.canManageInternalRow(row) && !locked;
            Swal.fire({
                title: asText(person?.nombre_completo, 'Personal interno'),
                html: `
                    <p class="text-slate-500 mb-4 text-sm">${h(asText(store?.nombre_display, 'Bodega/Tienda'))} - ${h(asText(row.fecha))}</p>
                    ${locked ? '<div class="vendor-locked-note"><span class="material-icons">lock</span><span><strong>Fecha cerrada</strong><small>Disponible solo para consulta.</small></span></div>' : canEditRow ? `<div class="grid gap-2">
                        <button class="bottom-action full" onclick="Swal.close(); mobileApp.editInternalAssignment(${asInt(row.id)})">Modificar asignación</button>
                        <button class="bottom-action teal full" onclick="Swal.close(); mobileApp.markInternalDayOff(${asInt(row.id)})">Marcar día libre</button>
                        <button class="bottom-action ink full" onclick="Swal.close(); mobileApp.deleteInternalAssignment(${asInt(row.id)})">Eliminar asignación</button>
                    </div>` : `<p class="font-bold">${h(asText(row.tipo, 'TRABAJO'))}</p>`}`,
                showConfirmButton: false,
                showCloseButton: true
            });
        }

        canManageInternalRow(row) {
            if (this.session.isManager) return true;
            return this.session.isStoreUser && asInt(row?.tienda_id) === asInt(this.session.storeId);
        }

        editInternalAssignment(id) {
            const row = this.monthlyRows.find((item) => asInt(item.id) === asInt(id));
            if (!row || isPastDateKey(row.fecha) || !this.canManageInternalRow(row)) return;
            this.showInternalForm(row, parseDate(row.fecha), row.tienda_id || this.selectedStoreId);
        }

        async markInternalDayOff(id) {
            const row = this.monthlyRows.find((item) => asInt(item.id) === asInt(id));
            if (!row || isPastDateKey(row.fecha) || !this.canManageInternalRow(row)) return;
            await this.saveInternalDayOff(row);
        }

        async deleteInternalAssignment(id) {
            const row = this.monthlyRows.find((item) => asInt(item.id) === asInt(id));
            if (!row || !this.canManageInternalRow(row)) return;
            if (isPastDateKey(row.fecha)) {
                Swal.fire('Fecha cerrada', 'Las asignaciones anteriores no se pueden eliminar.', 'info');
                return;
            }
            const ok = await Swal.fire({
                title: 'Eliminar asignación',
                text: 'Se eliminará este registro del horario interno.',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Eliminar',
                cancelButtonText: 'Cancelar'
            });
            if (!ok.isConfirmed) return;
            try {
                await rows(db.from(tables.internalSchedule).delete().eq('id', asInt(id)).select());
                await this.reload();
                Swal.fire({ icon: 'success', title: 'Asignación eliminada', timer: 1300, showConfirmButton: false });
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo eliminar la asignación', 'error');
            }
        }

        async openMonthlyInternalFill() {
            if (!this.canManageInternal() || !this.selectedStoreId) return;
            const activeStaff = this.staff
                .filter((person) => activeInternal(person))
                .sort((a, b) => asText(a.nombre_completo).localeCompare(asText(b.nombre_completo)));
            const currentStore = byId(this.stores, this.selectedStoreId);
            const { value } = await Swal.fire({
                title: 'Llenar mes',
                html: `
                    <div class="grid gap-3 text-left">
                        <p class="text-sm font-bold text-slate-500">Se crearán registros de ${h(monthLabel(this.selected))} para ${h(asText(currentStore?.nombre_display, 'esta tienda'))}. Los días ya asignados se omiten.</p>
                        <label class="text-xs font-bold text-slate-500">Personal<select id="mw-fill-person" class="w-full p-3 border rounded-xl mt-1"><option value="">Seleccionar</option>${activeStaff.map((person) => `<option value="${asInt(person.id)}">${h(asText(person.nombre_completo))}</option>`).join('')}</select></label>
                        <label class="text-xs font-bold text-slate-500">Tipo<select id="mw-fill-type" class="w-full p-3 border rounded-xl mt-1">${internalAssignmentTypes.map((type) => `<option value="${type}" ${type === 'TRABAJO' ? 'selected' : ''}>${type}</option>`).join('')}</select></label>
                    </div>`,
                showCancelButton: true,
                confirmButtonText: 'Llenar mes',
                preConfirm: () => ({
                    personal_id: asInt(document.getElementById('mw-fill-person').value),
                    tipo: document.getElementById('mw-fill-type').value
                })
            });
            if (!value) return;
            if (!value.personal_id) {
                Swal.fire('Faltan datos', 'Selecciona el personal interno.', 'warning');
                return;
            }

            const first = dateKey(monthStart(this.selected));
            const last = dateKey(monthEnd(this.selected));
            try {
                const existingRows = await rows(db.from(tables.internalSchedule)
                    .select('id,fecha,personal_id,tienda_id')
                    .eq('personal_id', value.personal_id)
                    .gte('fecha', first)
                    .lte('fecha', last));
                const assignedDates = new Set(existingRows.map((row) => asText(row.fecha)));
                const payload = [];
                const daysInMonth = monthEnd(this.selected).getDate();
                for (let day = 1; day <= daysInMonth; day += 1) {
                    const key = dateKey(new Date(this.selected.getFullYear(), this.selected.getMonth(), day));
                    if (isPastDateKey(key)) continue;
                    if (assignedDates.has(key)) continue;
                    payload.push({
                        fecha: key,
                        personal_id: value.personal_id,
                        tienda_id: asInt(this.selectedStoreId),
                        tipo: value.tipo
                    });
                }
                if (!payload.length) {
                    Swal.fire('Mes completo', 'Ese personal ya tiene registros para todos los días del mes.', 'info');
                    return;
                }
                await rows(db.from(tables.internalSchedule).insert(payload).select());
                await this.reload();
                Swal.fire({
                    icon: 'success',
                    title: 'Mes llenado',
                    text: `${payload.length} días agregados. ${assignedDates.size ? `${assignedDates.size} días ya estaban asignados.` : ''}`,
                    timer: 1800,
                    showConfirmButton: false
                });
            } catch (error) {
                Swal.fire('Error', window.StaffPlanner.duplicateMessage(error), 'error');
            }
        }

        showInternalForm(existing, date, forcedStoreId, forcedPersonId = null) {
            this.internalRows = this.monthlyRows;
            this.internalStaff = this.staff;
            return PlannerView.prototype.showInternalForm.call(this, existing, date, forcedStoreId, forcedPersonId);
        }
    }

    class ReportsView extends BaseView {
        constructor() {
            super('reports');
            this.incidents = [];
            this.schedules = [];
            this.promoters = [];
            this.stores = [];
            this.personFilter = '';
            this.subjectFilter = '';
            this.from = '';
            this.to = '';
        }

        async load() {
            const incidents = await pagedRows((from, to) => db.from(tables.incidences)
                .select('*')
                .order('creado_en', { ascending: false })
                .order('id', { ascending: false })
                .range(from, to));
            const schedules = await rowsByIds(tables.schedule, incidents.map((incident) => incident.id_horario));
            const [promoters, stores] = await Promise.all([
                rowsByIds(tables.impulsadoras, schedules.map((schedule) => schedule.impulsadora_id)),
                rowsByIds(tables.stores, schedules.map((schedule) => schedule.tienda_id))
            ]);
            this.incidents = incidents;
            this.promoters = promoters;
            this.stores = stores;
            this.schedules = schedules;
        }

        enriched() {
            return this.incidents.map((incident) => {
                const schedule = byId(this.schedules, incident.id_horario);
                const person = byId(this.promoters, schedule?.impulsadora_id);
                const store = byId(this.stores, schedule?.tienda_id);
                return {
                    raw: incident,
                    schedule,
                    personName: person ? promoterDisplayName(person) : 'Desconocido',
                    brand: asText(person?.Marca, '-'),
                    storeName: asText(store?.nombre_display, 'Desconocida'),
                    storeColor: colorFromStore(store, '#6366f1'),
                    shiftDate: asText(schedule?.fecha, '-'),
                    created: parseDate(asText(incident.creado_en).slice(0, 10))
                };
            }).filter((item) => {
                if (isPrematureAutomaticAbsence(item.raw, item.schedule)) return false;
                if (this.personFilter && item.personName !== this.personFilter) return false;
                if (this.subjectFilter && asText(item.raw.asunto) !== this.subjectFilter) return false;
                if (this.from && item.created && item.created < parseDate(this.from)) return false;
                if (this.to && item.created && item.created > parseDate(this.to)) return false;
                return true;
            });
        }

        render() {
            const filtered = this.enriched();
            const total = filtered.length;
            const absences = filtered.filter((item) => this.isAbsenceSubject(item.raw.asunto)).length;
            const late = filtered.filter((item) => asText(item.raw.asunto).toUpperCase().includes('IMPUNTUALIDAD')).length;
            const actions = iconButton('file_download', 'mobileApp.copyCsv()', 'Copiar CSV') + iconButton('refresh', 'mobileApp.reload()', 'Actualizar');
            shell('reports', 'Reportes', `${total} incidencias filtradas`, actions, `
                <section class="stat-row three">
                    ${statCard('Total', total, 'list_alt')}
                    ${statCard('Faltas', absences, 'warning_amber', '#DC2626')}
                    ${statCard('Tardes', late, 'timer', '#F97316')}
                </section>
                ${this.filters()}
                ${filtered.length ? filtered.map((item, index) => this.reportTile(item, index)).join('') : emptyState('check_circle', 'No hay incidencias', 'Los filtros actuales no devuelven registros.')}
            `);
        }

        filters() {
            const filteredPeople = [...new Set(this.incidents.map((incident) => {
                const schedule = byId(this.schedules, incident.id_horario);
                if (isPrematureAutomaticAbsence(incident, schedule)) return '';
                const person = byId(this.promoters, schedule?.impulsadora_id);
                return person ? promoterDisplayName(person) : 'Desconocido';
            }).filter(Boolean))].sort();
            const subjects = ['FALTA NO APROBADA', 'FALTA INJUSTIFICADA', 'FALTA JUSTIFICADA', 'IMPUNTUALIDAD', 'PRESENTACION', 'ACTITUD', 'QUEJA DE CLIENTE', 'OTROS'];
            return `
                <section class="calendar-card app-card mb-3">
                    <div class="grid gap-3">
                        <select class="w-full p-3 border rounded-xl" onchange="mobileApp.setReportFilter('personFilter', this.value)"><option value="">Vendedora</option>${filteredPeople.map((person) => `<option value="${h(person)}" ${person === this.personFilter ? 'selected' : ''}>${h(person)}</option>`).join('')}</select>
                        <select class="w-full p-3 border rounded-xl" onchange="mobileApp.setReportFilter('subjectFilter', this.value)"><option value="">Asunto</option>${subjects.map((subject) => `<option value="${subject}" ${subject === this.subjectFilter ? 'selected' : ''}>${subject}</option>`).join('')}</select>
                        <div class="grid grid-cols-2 gap-2">
                            <input type="date" value="${h(this.from)}" onchange="mobileApp.setReportFilter('from', this.value)" class="p-3 border rounded-xl">
                            <input type="date" value="${h(this.to)}" onchange="mobileApp.setReportFilter('to', this.value)" class="p-3 border rounded-xl">
                        </div>
                        <button class="mini-chip justify-center" onclick="mobileApp.clearFilters()">Limpiar</button>
                    </div>
                </section>`;
        }

        reportTile(item, index) {
            return `
                <button class="app-list-card app-card" onclick="mobileApp.showReport(${index})">
                    <div class="app-list-card-row">
                        <span class="block w-[5px] h-[58px] rounded-full" style="background:${h(item.storeColor)}"></span>
                        <span class="flex-1 min-w-0"><span class="app-list-title truncate block">${h(item.personName)}</span><span class="app-list-subtitle truncate block">${h(item.storeName)} - Turno ${h(item.shiftDate)}</span></span>
                        ${miniChip(asText(item.raw.asunto), this.incidentColor(item.raw.asunto))}
                    </div>
                </button>`;
        }

        isAbsenceSubject(subject) {
            const upper = asText(subject).toUpperCase();
            return upper.includes('FALTA') || upper.includes('INJUSTIFICADA');
        }

        canRemoveAbsence(item) {
            return this.session.isAdmin && this.isAbsenceSubject(item?.raw?.asunto);
        }

        incidentColor(subject) {
            const upper = asText(subject).toUpperCase();
            if (upper.includes('NO APROBADA')) return '#B91C1C';
            if (upper.includes('INJUSTIFICADA')) return '#DC2626';
            if (upper.includes('JUSTIFICADA')) return '#F59E0B';
            if (upper.includes('IMPUNTUALIDAD')) return '#F97316';
            if (upper.includes('QUEJA')) return '#7C3AED';
            return '#2563EB';
        }

        setReportFilter(key, value) {
            this[key] = value;
            this.render();
        }

        clearFilters() {
            this.personFilter = '';
            this.subjectFilter = '';
            this.from = '';
            this.to = '';
            this.render();
        }

        async copyCsv() {
            const rowsForCsv = [
                ['Fecha Reporte', 'Vendedora', 'Marca', 'Tienda', 'Fecha Turno', 'Tipo Incidencia', 'Observación'],
                ...this.enriched().map((item) => [
                    asText(item.raw.creado_en),
                    item.personName,
                    item.brand,
                    item.storeName,
                    item.shiftDate,
                    asText(item.raw.asunto),
                    asText(item.raw.observacion)
                ])
            ];
            await copyText(rowsForCsv.map((row) => row.map((cell) => `"${asText(cell).replace(/"/g, '""')}"`).join(',')).join('\n'));
            Swal.fire({ icon: 'success', title: 'CSV copiado', timer: 1300, showConfirmButton: false });
        }

        showReport(index) {
            const item = this.enriched()[index];
            if (!item) return;
            const removeAction = this.canRemoveAbsence(item)
                ? `<button class="bottom-action ink full mt-3" onclick="Swal.close(); mobileApp.removeAbsence(${asInt(item.raw.id)})"><span class="material-icons text-base">delete_forever</span> Remover falta</button>`
                : '';
            Swal.fire({
                title: item.personName,
                html: `
                    <div class="grid gap-2 text-left">
                        <div><strong>Tienda</strong><p>${h(item.storeName)}</p></div>
                        <div><strong>Turno</strong><p>${h(item.shiftDate)}</p></div>
                        <div><strong>Asunto</strong><p>${h(asText(item.raw.asunto))}</p></div>
                        <div><strong>Observación</strong><p>${h(asText(item.raw.observacion, '-'))}</p></div>
                    </div>
                    ${removeAction}`,
                showCloseButton: true,
                showConfirmButton: false
            });
        }

        async removeAbsence(incidentId) {
            const item = this.enriched().find((entry) => asInt(entry.raw.id) === asInt(incidentId));
            if (!item || !this.canRemoveAbsence(item)) {
                Swal.fire('Sin permiso', 'Solo el Administrador puede remover faltas.', 'warning');
                return;
            }

            const { value: reason } = await Swal.fire({
                title: 'Remover falta',
                html: `
                    <div class="text-left text-sm text-slate-600">
                        <p><strong>${h(item.personName)}</strong></p>
                        <p>${h(item.storeName)} - Turno ${h(item.shiftDate)}</p>
                        <p class="mt-2">Escribe el motivo por el cual esta falta se remueve del reporte.</p>
                    </div>`,
                input: 'textarea',
                inputPlaceholder: 'Ej. La impulsadora sí asistió al punto y se verificó con el administrador.',
                inputAttributes: {
                    'aria-label': 'Motivo de remoción'
                },
                showCancelButton: true,
                confirmButtonText: 'Remover falta',
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#DC2626',
                preConfirm: (value) => {
                    const text = asText(value).trim();
                    if (text.length < 5) {
                        Swal.showValidationMessage('El motivo es obligatorio.');
                        return false;
                    }
                    return text;
                }
            });

            if (!reason) return;

            try {
                Swal.fire({
                    title: 'Removiendo falta',
                    allowOutsideClick: false,
                    didOpen: () => Swal.showLoading()
                });
                const { data, error } = await db.functions.invoke('remove-absence', {
                    body: {
                        incidentId: asInt(incidentId),
                        reason
                    }
                });
                if (data?.error) throw new Error(data.error);
                if (error) throw error;
                await this.reload();
                Swal.fire({ icon: 'success', title: 'Falta removida', timer: 1500, showConfirmButton: false });
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo remover la falta', 'error');
            }
        }
    }

    class MessagesView extends BaseView {
        constructor() {
            super('messages');
            this.messages = [];
            this.destinations = [];
            this.messageStates = [];
            this.stores = [];
            this.mailboxFilter = 'pending';
            this.search = '';
        }

        async load() {
            const userId = asInt(sessionStorage.getItem('staffPlannerUserId'));
            if (this.session.isManager) {
                const [stores, messages, destinations, states] = await Promise.all([
                    rows(db.from(tables.stores).select('*').order('nombre_display')),
                    messageRows(db.from(tables.messages).select('*').order('creado_en', { ascending: false })),
                    messageRows(db.from(tables.messageDestinations).select('*')),
                    messageRows(db.from(tables.messageStates).select('*'))
                ]);
                this.stores = stores;
                this.messages = messages;
                this.destinations = destinations;
                this.messageStates = states;
                return;
            }

            const [messages, states] = await Promise.all([
                messageRows(db.from(tables.messages).select('*').eq('activo', true).order('creado_en', { ascending: false })),
                userId ? messageRows(db.from(tables.messageStates).select('*').eq('usuario_id', userId)) : Promise.resolve([])
            ]);
            this.messages = messages;
            this.messageStates = states;
        }

        render() {
            if (this.session.isManager) {
                this.renderManager();
                return;
            }
            this.renderMailbox();
        }

        renderMailbox() {
            const pending = this.filteredMailboxEntries(false);
            const archived = this.filteredMailboxEntries(true);
            const visible = this.mailboxFilter === 'archived' ? archived : pending;
            const actions = iconButton('refresh', 'mobileApp.reload()', 'Actualizar');
            shell('messages', 'Buzón de Mensajes', `${pending.length} pendientes - ${archived.length} archivados`, actions, `
                ${this.mailboxToolbar(pending.length, archived.length)}
                ${visible.length ? visible.map((entry) => this.mailboxCard(entry, this.mailboxFilter === 'archived')).join('') : emptyState(this.mailboxFilter === 'archived' ? 'inventory_2' : 'mark_email_read', this.mailboxFilter === 'archived' ? 'Sin archivados' : 'Buzón al día', this.mailboxFilter === 'archived' ? 'Los mensajes vistos o completados aparecerán aquí.' : 'No tienes mensajes pendientes.')}
            `);
        }

        mailboxToolbar(pendingCount, archivedCount) {
            return `
                <section class="message-toolbar app-card">
                    <div class="app-segment">
                        <button class="${this.mailboxFilter === 'pending' ? 'active' : ''}" onclick="mobileApp.setMailboxFilter('pending')">Pendientes (${pendingCount})</button>
                        <button class="${this.mailboxFilter === 'archived' ? 'active' : ''}" onclick="mobileApp.setMailboxFilter('archived')">Archivados (${archivedCount})</button>
                    </div>
                    <label class="app-search"><span class="material-icons">search</span><input value="${h(this.search)}" oninput="mobileApp.setMessageSearch(this.value)" placeholder="Buscar mensajes o tareas"></label>
                </section>`;
        }

        filteredMailboxEntries(archived) {
            const needle = normalizeSearch(this.search);
            return messageOccurrenceEntries(this.messages, this.messageStates, archived)
                .filter((entry) => {
                    if (!needle) return true;
                    return normalizeSearch(`${messageEntryTitle(entry)} ${messageEntryPreview(entry)} ${messageTextForEntry(entry, entry.message.detalle)}`).includes(needle);
                });
        }

        mailboxEntryByKey(messageId, occurrenceKey, archived = false) {
            return messageOccurrenceEntries(this.messages, this.messageStates, archived)
                .find((entry) => asInt(entry.message.id) === asInt(messageId) && asText(entry.occurrenceKey) === asText(occurrenceKey));
        }

        mailboxCard(entry, archived) {
            const title = messageEntryTitle(entry);
            const action = messageActionLabel(entry.message);
            const archivedLabel = archived && entry.state
                ? `<span class="message-archive-label">Archivado ${h(dateTimeInGuayaquil(entry.state.archivado_en || entry.state.completado_en || entry.state.visto_en))}</span>`
                : '';
            return `
                <article class="message-mail-card app-card" onclick="mobileApp.openMailboxMessage(${asInt(entry.message.id)}, '${h(entry.occurrenceKey)}', ${archived ? 'true' : 'false'})">
                    <span class="message-mail-icon"><span class="material-icons">${messageKindIcon(entry.message)}</span></span>
                    <span class="min-w-0">
                        <strong>${h(title)}</strong>
                        <small>${h(messageEntryPreview(entry))}</small>
                        <span class="message-card-meta">
                            ${messageDueBadge(entry)}
                            ${archivedLabel}
                        </span>
                    </span>
                    ${archived ? '<span class="material-icons text-slate-400">chevron_right</span>' : `<button type="button" class="message-check-btn large" title="${h(action)}" aria-label="${h(action)}" onclick="event.stopPropagation(); mobileApp.markMailboxMessage(${asInt(entry.message.id)}, '${h(entry.occurrenceKey)}')"><span class="material-icons">${messageActionIcon(entry.message)}</span></button>`}
                </article>`;
        }

        setMailboxFilter(filter) {
            this.mailboxFilter = filter === 'archived' ? 'archived' : 'pending';
            this.render();
        }

        setMessageSearch(value) {
            this.search = value;
            this.render();
        }

        async openMailboxMessage(messageId, occurrenceKey, archived = false) {
            const entry = this.mailboxEntryByKey(messageId, occurrenceKey, archived)
                || this.mailboxEntryByKey(messageId, occurrenceKey, !archived);
            if (!entry) return;
            const isArchived = isMessageArchived(entry.message, entry.state);
            const result = await Swal.fire({
                title: messageEntryTitle(entry),
                html: messageDetailHtml(entry),
                showCloseButton: true,
                showCancelButton: !isArchived,
                showConfirmButton: !isArchived,
                confirmButtonText: messageActionLabel(entry.message),
                cancelButtonText: 'Cerrar'
            });
            if (result.isConfirmed) await this.markMailboxMessage(messageId, occurrenceKey);
        }

        async markMailboxMessage(messageId, occurrenceKey) {
            const entry = this.mailboxEntryByKey(messageId, occurrenceKey, false);
            if (!entry) return;
            try {
                await archiveMessageEntry(entry);
                await this.reload();
                Swal.fire({ icon: 'success', title: messageAction(entry.message) === 'completado' ? 'Tarea completada' : 'Mensaje archivado', timer: 1300, showConfirmButton: false });
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo actualizar el mensaje', 'error');
            }
        }

        renderManager() {
            const total = this.messages.length;
            const active = this.messages.filter((message) => message.activo !== false).length;
            const monthly = this.messages.filter((message) => asText(message.recurrencia) === 'mensual').length;
            const actions = iconButton('add_circle', 'mobileApp.openMessageForm()', 'Nuevo mensaje', false, 'primary')
                + iconButton('refresh', 'mobileApp.reload()', 'Actualizar');
            shell('messages', 'Planificar mensajes', `${active}/${total} activos`, actions, `
                <section class="stat-row three">
                    ${statCard('Mensajes', total, 'inbox')}
                    ${statCard('Activos', active, 'notifications_active', '#0E9F8F')}
                    ${statCard('Mensuales', monthly, 'event_repeat', '#2563EB')}
                </section>
                ${this.messages.length ? this.messages.map((message) => this.adminMessageCard(message)).join('') : emptyState('inbox', 'Sin mensajes', 'Crea el primer aviso o tarea para los locales.')}
            `);
        }

        adminMessageCard(message) {
            const targets = this.targetLabel(message);
            const status = message.activo === false ? miniChip('Inactivo', '#94a3b8') : miniChip('Activo', '#0E9F8F');
            const recurrence = asText(message.recurrencia) === 'mensual'
                ? `Mensual: día ${asInt(message.dia_publicacion_mensual, 1)}${message.dia_vencimiento_mensual ? `, vence día ${asInt(message.dia_vencimiento_mensual)}` : ''}`
                : `Desde ${shortDateLabel(asText(message.publicar_en).slice(0, 10))}${message.vence_en ? `, vence ${shortDateLabel(asText(message.vence_en).slice(0, 10))}` : ''}`;
            return `
                <article class="message-admin-card app-card">
                    <span class="message-mail-icon"><span class="material-icons">${messageKindIcon(message)}</span></span>
                    <span class="min-w-0">
                        <strong>${h(asText(message.titulo, 'Mensaje'))}</strong>
                        <small>${h(messagePreview(message))}</small>
                        <span class="message-card-meta">${status}${miniChip(asText(message.tipo) === 'tarea' ? 'Tarea' : 'Aviso', asText(message.tipo) === 'tarea' ? '#2563EB' : '#E85D75')}<span class="message-archive-label">${h(recurrence)}</span><span class="message-archive-label">${h(targets)}</span></span>
                    </span>
                    <span class="message-admin-actions">
                        <button type="button" class="planner-icon-btn" title="Editar" onclick="mobileApp.openMessageForm(${asInt(message.id)})"><span class="material-icons">edit</span></button>
                        <button type="button" class="planner-icon-btn" title="${message.activo === false ? 'Activar' : 'Desactivar'}" onclick="mobileApp.toggleMessageActive(${asInt(message.id)})"><span class="material-icons">${message.activo === false ? 'toggle_off' : 'toggle_on'}</span></button>
                    </span>
                </article>`;
        }

        destinationsFor(messageId) {
            return this.destinations.filter((destination) => asInt(destination.mensaje_id) === asInt(messageId));
        }

        targetLabel(message) {
            const destinations = this.destinationsFor(message.id);
            if (!destinations.length || destinations.some((destination) => asText(destination.alcance) === 'todos')) return 'Todos los locales';
            return destinations
                .map((destination) => asText(byId(this.stores, destination.tienda_id)?.nombre_display, `Tienda ${asInt(destination.tienda_id)}`))
                .join(', ');
        }

        messageById(messageId) {
            return this.messages.find((message) => asInt(message.id) === asInt(messageId)) || null;
        }

        async openMessageForm(messageId = null) {
            if (!this.session.isManager) return;
            const message = this.messageById(messageId) || null;
            const destinations = message ? this.destinationsFor(message.id) : [];
            const result = await Swal.fire({
                title: message ? 'Editar mensaje' : 'Nuevo mensaje',
                html: this.messageFormHtml(message, destinations),
                width: 760,
                showCancelButton: true,
                confirmButtonText: 'Guardar',
                cancelButtonText: 'Cancelar',
                didOpen: () => this.syncMessageFormMode(),
                preConfirm: () => this.collectMessageForm()
            });
            if (!result.value) return;
            await this.saveMessageForm(message, result.value);
        }

        messageFormHtml(message, destinations) {
            const hasStoreTargets = destinations.some((destination) => asText(destination.alcance) === 'tienda');
            const selectedStores = new Set(destinations.map((destination) => asInt(destination.tienda_id)).filter(Boolean));
            const target = hasStoreTargets ? 'tienda' : 'todos';
            const type = asText(message?.tipo, 'aviso');
            const recurrence = asText(message?.recurrencia, 'ninguna');
            const publish = asText(message?.publicar_en).slice(0, 10) || todayKeyInGuayaquil();
            const due = asText(message?.vence_en).slice(0, 10);
            return `
                <div class="message-form-grid text-left">
                    <label>Título<input id="msg-title" class="w-full p-3 border rounded-xl mt-1" value="${h(asText(message?.titulo))}" placeholder="Ej. Enviar Lista de Ingresos/Egresos"></label>
                    <label>Resumen<input id="msg-summary" class="w-full p-3 border rounded-xl mt-1" value="${h(asText(message?.resumen))}" placeholder="Texto corto para el buzón"></label>
                    <label class="message-form-wide">Detalle<textarea id="msg-detail" class="w-full p-3 border rounded-xl mt-1" rows="4" placeholder="Información completa, promociones o instrucciones">${h(asText(message?.detalle))}</textarea></label>
                    <label>Tipo<select id="msg-type" class="w-full p-3 border rounded-xl mt-1" onchange="mobileApp.syncMessageFormMode()"><option value="aviso" ${type === 'aviso' ? 'selected' : ''}>Aviso</option><option value="tarea" ${type === 'tarea' ? 'selected' : ''}>Tarea</option></select></label>
                    <label>Acción<select id="msg-action" class="w-full p-3 border rounded-xl mt-1"><option value="visto" ${messageAction(message || { tipo: type }) === 'visto' ? 'selected' : ''}>Visto</option><option value="completado" ${messageAction(message || { tipo: type }) === 'completado' ? 'selected' : ''}>Completado</option></select></label>
                    <label>Destino<select id="msg-target" class="w-full p-3 border rounded-xl mt-1" onchange="mobileApp.syncMessageFormMode()"><option value="todos" ${target === 'todos' ? 'selected' : ''}>Todos los locales</option><option value="tienda" ${target === 'tienda' ? 'selected' : ''}>Locales específicos</option></select></label>
                    <label>Recurrencia<select id="msg-recurrence" class="w-full p-3 border rounded-xl mt-1" onchange="mobileApp.syncMessageFormMode()"><option value="ninguna" ${recurrence === 'ninguna' ? 'selected' : ''}>Sin recurrencia</option><option value="mensual" ${recurrence === 'mensual' ? 'selected' : ''}>Mensual</option></select></label>
                    <label>Publicar desde<input id="msg-publish" type="date" class="w-full p-3 border rounded-xl mt-1" value="${h(publish)}"></label>
                    <label id="msg-due-wrap">Fecha límite<input id="msg-due" type="date" class="w-full p-3 border rounded-xl mt-1" value="${h(due)}"></label>
                    <div id="msg-monthly-wrap" class="message-form-wide message-monthly-row">
                        <label>Día de publicación mensual<input id="msg-monthly-publish" type="number" min="1" max="28" class="w-full p-3 border rounded-xl mt-1" value="${asInt(message?.dia_publicacion_mensual, 1)}"></label>
                        <label>Día límite mensual<input id="msg-monthly-due" type="number" min="1" max="31" class="w-full p-3 border rounded-xl mt-1" value="${asInt(message?.dia_vencimiento_mensual, 5)}"></label>
                    </div>
                    <div id="msg-store-wrap" class="message-form-wide message-store-picker">
                        ${this.stores.map((store) => `
                            <label><input type="checkbox" value="${asInt(store.id)}" ${selectedStores.has(asInt(store.id)) ? 'checked' : ''}>${h(asText(store.nombre_display, 'Tienda'))}</label>
                        `).join('')}
                    </div>
                    <label class="message-form-wide message-active-row"><input id="msg-active" type="checkbox" ${message?.activo === false ? '' : 'checked'}> Activo</label>
                </div>`;
        }

        syncMessageFormMode() {
            const type = document.getElementById('msg-type')?.value || 'aviso';
            const action = document.getElementById('msg-action');
            if (action) action.value = type === 'tarea' ? 'completado' : 'visto';
            const target = document.getElementById('msg-target')?.value || 'todos';
            const storeWrap = document.getElementById('msg-store-wrap');
            if (storeWrap) storeWrap.hidden = target !== 'tienda';
            const recurrence = document.getElementById('msg-recurrence')?.value || 'ninguna';
            const monthlyWrap = document.getElementById('msg-monthly-wrap');
            const dueWrap = document.getElementById('msg-due-wrap');
            if (monthlyWrap) monthlyWrap.hidden = recurrence !== 'mensual';
            if (dueWrap) dueWrap.hidden = recurrence === 'mensual';
        }

        collectMessageForm() {
            const title = asText(document.getElementById('msg-title')?.value).trim();
            if (!title) {
                Swal.showValidationMessage('El título es obligatorio.');
                return false;
            }
            const target = document.getElementById('msg-target')?.value || 'todos';
            const storeIds = [...document.querySelectorAll('#msg-store-wrap input[type="checkbox"]:checked')]
                .map((input) => asInt(input.value))
                .filter(Boolean);
            if (target === 'tienda' && !storeIds.length) {
                Swal.showValidationMessage('Selecciona al menos un local.');
                return false;
            }
            const recurrence = document.getElementById('msg-recurrence')?.value || 'ninguna';
            const publish = document.getElementById('msg-publish')?.value || todayKeyInGuayaquil();
            const monthlyPublish = asInt(document.getElementById('msg-monthly-publish')?.value, 1);
            const monthlyDue = asInt(document.getElementById('msg-monthly-due')?.value, monthlyPublish);
            if (recurrence === 'mensual' && (monthlyPublish < 1 || monthlyPublish > 28 || monthlyDue < 1 || monthlyDue > 31)) {
                Swal.showValidationMessage('Los días mensuales deben estar en rangos válidos.');
                return false;
            }
            return {
                message: {
                    titulo: title,
                    resumen: asText(document.getElementById('msg-summary')?.value).trim() || null,
                    detalle: asText(document.getElementById('msg-detail')?.value).trim() || null,
                    tipo: document.getElementById('msg-type')?.value || 'aviso',
                    accion_requerida: document.getElementById('msg-action')?.value || 'visto',
                    publicar_en: publish,
                    vence_en: recurrence === 'mensual' ? null : (document.getElementById('msg-due')?.value || null),
                    recurrencia: recurrence,
                    dia_publicacion_mensual: recurrence === 'mensual' ? monthlyPublish : null,
                    dia_vencimiento_mensual: recurrence === 'mensual' ? monthlyDue : null,
                    activo: document.getElementById('msg-active')?.checked !== false,
                    actualizado_en: new Date().toISOString()
                },
                target,
                storeIds
            };
        }

        async saveMessageForm(existing, value) {
            try {
                const userId = asInt(sessionStorage.getItem('staffPlannerUserId')) || null;
                let messageId = asInt(existing?.id);
                if (existing) {
                    await rows(db.from(tables.messages).update(value.message).eq('id', messageId).select());
                } else {
                    const inserted = await rows(db.from(tables.messages).insert({ ...value.message, creado_por: userId }).select());
                    messageId = asInt(inserted[0]?.id);
                }
                if (!messageId) throw new Error('No se pudo identificar el mensaje guardado.');

                if (existing) {
                    await rows(db.from(tables.messageDestinations).delete().eq('mensaje_id', messageId).select());
                }
                const destinations = value.target === 'todos'
                    ? [{ mensaje_id: messageId, alcance: 'todos', tienda_id: null }]
                    : value.storeIds.map((storeId) => ({ mensaje_id: messageId, alcance: 'tienda', tienda_id: storeId }));
                await rows(db.from(tables.messageDestinations).insert(destinations).select());
                await this.reload();
                Swal.fire({ icon: 'success', title: 'Mensaje guardado', timer: 1300, showConfirmButton: false });
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo guardar el mensaje', 'error');
            }
        }

        async toggleMessageActive(messageId) {
            const message = this.messageById(messageId);
            if (!message) return;
            try {
                await rows(db.from(tables.messages).update({ activo: message.activo === false, actualizado_en: new Date().toISOString() }).eq('id', asInt(messageId)).select());
                await this.reload();
            } catch (error) {
                Swal.fire('Error', error.message || 'No se pudo actualizar el mensaje', 'error');
            }
        }
    }

    class PickupsView extends BaseView {
        constructor() {
            super('pickups');
            // The local static server proxies this path to the local Web Peluquero API.
            this.apiUrl = ['localhost', '127.0.0.1'].includes(window.location.hostname)
                ? `${window.location.origin}/api/horarios/pickups`
                : 'https://elpeluquero.ec/api/horarios/pickups';
            this.success = '';
            this.pending = [];
            this.pendingTotal = 0;
            this.pendingPage = 1;
            this.pendingPageSize = 20;
            this.pendingLocations = [];
            this.pendingLocationId = null;
            this.canChoosePickupStore = false;
            this.pendingError = '';
            this.pendingBusy = false;
            this.readyBusyId = null;
            this.readyMessage = '';
            this.shipments = [];
            this.shipmentTotal = 0;
            this.shipmentPage = 1;
            this.shipmentPageSize = 20;
            this.showShipments = false;
            this.shippingBusyId = null;
            this.shippingMessage = '';
            this.pickupClockOffsetMs = null;
            this.nextDeadlineRefreshAt = Date.now() + 60_000;
            this.extensionBusyId = null;
        }

        async load() {
            await this.loadPending();
        }

        renderPickupItems(items, selectQuantities = false, uber = false) {
            return items.map((line, index) => {
                const imageUrl = pickupImageUrl(line.imageUrl);
                const thumbnail = imageUrl
                    ? `<button type="button" class="pickup-item-thumb" data-image-url="${h(imageUrl)}" data-image-title="${h(line.title)}" aria-label="Ampliar foto de ${h(line.title)}"><img src="${h(pickupThumbnailUrl(imageUrl))}" alt="" loading="lazy" width="48" height="48"></button>`
                    : '<span class="pickup-item-thumb pickup-item-thumb--empty" aria-label="Foto no disponible"><span class="material-icons" aria-hidden="true">image_not_supported</span></span>';
                if (uber) {
                    const labels = [line.variantTitle, line.presentacionLabel].filter(v => v && !/^default( title)?$/i.test(v));
                    if (line.packFactor > 1) labels.push(line.packFactor * line.quantity + ' unidades');
                    if (line.sku) labels.push('SKU ' + line.sku);
                    const net = line.netPaidTotal ?? line.totalPrice;
                    const perUnit = line.quantity > 1 && Number.isFinite(net) && Math.round(net * 100) % line.quantity === 0;
                    return `<li class="pickup-item pickup-uber-product">${thumbnail}
                        <span class="pickup-item-info"><strong>${h(line.title)}</strong>
                            <small>${h([...new Set(labels)].join(' · '))}</small>
                            ${!line.isGift && perUnit ? `<small>${this.uberMoney(net / line.quantity)} c/u</small>` : ''}
                        </span>
                        <span class="pickup-uber-price"><b>× ${h(line.quantity)}</b>
                            ${line.isGift ? '<small class="is-gift">Obsequio</small>' : `<small>${this.uberMoney(net)}</small>`}
                        </span></li>`;
                }
                return `<li class="pickup-item">${thumbnail}<span class="pickup-item-info"><strong>${h(line.title)}</strong>${line.variantTitle ? `<small>${h(line.variantTitle)}</small>` : ''}<small>SKU ${h(line.sku || '—')}${Number.isFinite(line.totalPrice) ? ' · $' + line.totalPrice.toFixed(2) : ''}</small>${Number.isInteger(line.deliveredQuantity) ? `<small>Entregado: ${h(line.deliveredQuantity)} · Pendiente: ${h(line.quantity)}</small>` : ''}</span>${selectQuantities ? `<label class="pickup-quantity" for="pickup-quantity-${index}"><span>Retirar hoy</span><input id="pickup-quantity-${index}" data-pickup-line="${h(line.id)}" type="number" inputmode="numeric" min="0" max="${h(line.quantity)}" step="1" value="${h(line.quantity)}" aria-label="Cantidad de ${h(line.title)} a retirar hoy" ${line.quantity === 0 ? 'disabled' : ''}></label>` : `<b>× ${h(line.quantity)}</b>`}</li>`;
            }).join('');
        }

        pickupSelection(popup, items) {
            const selected = [];
            for (const input of popup.querySelectorAll('[data-pickup-line]')) {
                const line = items.find((item) => item.id === input.dataset.pickupLine);
                const quantity = Number(input.value);
                if (!line || !/^\d+$/.test(input.value) || !Number.isSafeInteger(quantity) || quantity < 0 || quantity > line.quantity) {
                    throw new Error('Revisa las cantidades: usa números enteros entre 0 y lo pendiente de cada producto.');
                }
                if (quantity > 0) selected.push({ lineItemId: line.id, quantity });
            }
            if (!selected.length) throw new Error('Selecciona al menos una unidad para entregar.');
            return selected;
        }

        updatePickupSelection(popup, items) {
            const summary = popup.querySelector('[data-pickup-selection-summary]');
            if (!summary) return;
            try {
                const selected = this.pickupSelection(popup, items);
                const quantity = selected.reduce((sum, item) => sum + item.quantity, 0);
                const remaining = items.reduce((sum, item) => sum + item.quantity, 0) - quantity;
                summary.textContent = `Entregarás ${quantity} unidad${quantity === 1 ? '' : 'es'} · Quedarán ${remaining} pendientes. ${remaining ? 'El pedido seguirá abierto con el mismo código.' : 'Se completará el pedido.'}`;
                summary.classList.remove('is-error');
            } catch (error) {
                summary.textContent = error.message;
                summary.classList.add('is-error');
            }
        }

        bindPickupImages(popup) {
            popup.querySelectorAll('.pickup-item-thumb[data-image-url]').forEach((button) => {
                button.addEventListener('click', () => this.openPickupImage(button.dataset.imageUrl, button.dataset.imageTitle));
                const image = button.querySelector('img');
                const markUnavailable = () => {
                    button.removeAttribute('data-image-url');
                    button.disabled = true;
                    button.classList.add('pickup-item-thumb--empty');
                    button.setAttribute('aria-label', 'Foto no disponible');
                    button.innerHTML = '<span class="material-icons" aria-hidden="true">image_not_supported</span>';
                };
                const handleImageError = () => {
                    if (image && !image.dataset.fullImageAttempted && image.src !== button.dataset.imageUrl) {
                        image.dataset.fullImageAttempted = 'true';
                        image.src = button.dataset.imageUrl;
                        return;
                    }
                    markUnavailable();
                };
                image?.addEventListener('error', handleImageError);
                if (image?.complete && !image.naturalWidth) handleImageError();
            });
        }

        openPickupImage(imageUrl, title) {
            const safeImageUrl = pickupImageUrl(imageUrl);
            if (!safeImageUrl) return;
            const viewer = document.createElement('dialog');
            viewer.className = 'pickup-image-viewer';
            viewer.setAttribute('aria-label', `Foto de ${title || 'producto'}`);
            viewer.innerHTML = `<div class="pickup-image-viewer-content"><button type="button" class="pickup-image-viewer-close" aria-label="Cerrar foto"><span class="material-icons" aria-hidden="true">close</span></button><img src="${h(safeImageUrl)}" alt="${h(title || 'Producto')}" /><p>${h(title || 'Producto')}</p></div>`;
            const handleEscape = (event) => {
                if (event.key !== 'Escape') return;
                event.preventDefault();
                event.stopImmediatePropagation();
                viewer.close();
            };
            viewer.querySelector('.pickup-image-viewer-close').addEventListener('click', () => viewer.close());
            viewer.addEventListener('click', (event) => { if (event.target === viewer) viewer.close(); });
            viewer.addEventListener('close', () => {
                document.removeEventListener('keydown', handleEscape, true);
                viewer.remove();
            }, { once: true });
            document.body.appendChild(viewer);
            document.addEventListener('keydown', handleEscape, true);
            viewer.showModal();
            viewer.querySelector('.pickup-image-viewer-close').focus();
        }

        async accessToken() {
            const { data, error } = await db.auth.getSession();
            if (error || !data?.session?.access_token) throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.');
            return data.session.access_token;
        }

        async loadPending() {
            this.pendingBusy = true;
            this.pendingError = '';
            this.pending = [];
            this.shipments = [];
            try {
                const url = new URL(this.apiUrl);
                url.searchParams.set('page', String(this.pendingPage));
                url.searchParams.set('shipmentPage', String(this.shipmentPage));
                if (this.pendingLocationId) url.searchParams.set('locationId', this.pendingLocationId);
                const requestStartedAt = Date.now();
                const response = await fetch(url, {
                    headers: { Authorization: `Bearer ${await this.accessToken()}` },
                    cache: 'no-store'
                });
                const result = await response.json().catch(() => null);
                if (!response.ok || !result?.success) throw new Error(result?.error || 'No se pudieron cargar los retiros.');
                const serverTime = Date.parse(result.data.serverTime);
                if (Number.isFinite(serverTime)) this.pickupClockOffsetMs = serverTime - (requestStartedAt + Date.now()) / 2;
                this.nextDeadlineRefreshAt = Date.now() + 60_000;
                this.pending = (result.data.orders || []).map(item => ({
                    ...item, receivedAt: Number.isFinite(serverTime) ? serverTime : Date.now(),
                }));
                this.shipments = result.data.shipments || [];
                this.shipmentTotal = result.data.shipmentTotal || 0;
                this.shipmentPage = result.data.shipmentPage || 1;
                this.shipmentPageSize = result.data.shipmentPageSize || 20;
                this.showShipments = result.data.showShipments === true;
                this.pendingTotal = result.data.total || 0;
                this.pendingPage = result.data.page || 1;
                this.pendingPageSize = result.data.pageSize || 20;
                this.pendingLocations = result.data.locations || [];
                this.pendingLocationId = result.data.selectedLocationId;
                this.canChoosePickupStore = result.data.canChooseStore === true;
                window.PickupBadge?.set(this.pendingTotal);
            } catch (error) {
                this.pendingError = error.message || 'No se pudieron cargar los retiros.';
                this.pending = [];
                this.pendingTotal = 0;
                this.shipments = [];
                this.shipmentTotal = 0;
                this.showShipments = false;
                window.PickupBadge?.clear();
            } finally {
                this.pendingBusy = false;
            }
        }

        async changePickupStore(value) {
            if (!this.canChoosePickupStore || this.pendingBusy) return;
            window.PickupBadge?.clear();
            this.pendingLocationId = value;
            this.pendingPage = 1;
            this.shipmentPage = 1;
            this.shippingMessage = '';
            this.pending = [];
            this.shipments = [];
            this.showShipments = false;
            this.pendingBusy = true;
            this.render();
            await this.loadPending();
            this.render();
        }

        async changePickupPage(delta) {
            if (this.pendingBusy) return;
            const next = this.pendingPage + delta;
            if (next < 1 || (next - 1) * this.pendingPageSize >= this.pendingTotal) return;
            this.pendingPage = next;
            this.pending = [];
            this.pendingBusy = true;
            this.render();
            await this.loadPending();
            this.render();
            document.getElementById('pickup-pending-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        async changeShipmentPage(delta) {
            if (this.pendingBusy || this.shippingBusyId) return;
            const next = this.shipmentPage + delta;
            if (next < 1 || (next - 1) * this.shipmentPageSize >= this.shipmentTotal) return;
            this.shipmentPage = next;
            this.pendingBusy = true;
            this.render();
            await this.loadPending();
            this.render();
            document.getElementById('shipment-pending-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        renderShipments() {
            if (!this.showShipments) return '';
            const cards = this.shipments.map((item, index) => `<li class="pickup-list-item">
                <button type="button" class="pickup-list-button" onclick="mobileApp.openShipment(${index})" ${this.pendingBusy || this.shippingBusyId ? 'disabled' : ''} aria-label="Ver detalles del envío de la orden ${h(item.orderNumber)}">
                    <span class="pickup-list-main"><strong>Orden #${h(item.orderNumber)}</strong><span>${h(item.customerName)}</span><small>${h(new Date(item.createdAt).toLocaleDateString('es-EC'))}${item.trackingNumber ? ' · Guía guardada' : ''}</small></span>
                    <span class="pickup-list-end"><span class="pickup-state waiting">Pendiente de envío</span><span class="material-icons" aria-hidden="true">chevron_right</span></span>
                </button>
            </li>`).join('');
            return `<section class="app-card pickup-pending" aria-labelledby="shipment-pending-heading">
                <div class="pickup-pending-head"><div><h2 id="shipment-pending-heading">Envíos pendientes · Rumichaca</h2><p>${this.pendingBusy ? 'Actualizando…' : `${h(this.shipmentTotal)} pedido${this.shipmentTotal === 1 ? '' : 's'} pendiente${this.shipmentTotal === 1 ? '' : 's'}`}</p></div>
                    <button type="button" class="pickup-secondary" onclick="mobileApp.reload()" ${this.pendingBusy ? 'disabled' : ''}><span class="material-icons" aria-hidden="true">refresh</span> Actualizar</button></div>
                ${this.shippingMessage ? `<p class="pickup-alert success" role="status">${h(this.shippingMessage)}</p>` : ''}
                ${!this.pendingBusy && !this.pendingError && !this.shipments.length ? '<p class="pickup-empty">No hay envíos pendientes.</p>' : ''}
                <ul class="pickup-compact-list" aria-live="polite">${cards}</ul>
                ${this.shipmentTotal > this.shipmentPageSize ? `<nav class="pickup-pages" aria-label="Páginas de envíos"><button type="button" class="pickup-secondary" onclick="mobileApp.changeShipmentPage(-1)" ${this.shipmentPage <= 1 || this.pendingBusy ? 'disabled' : ''}>Anterior</button><span>Página ${h(this.shipmentPage)} de ${h(Math.ceil(this.shipmentTotal / this.shipmentPageSize))}</span><button type="button" class="pickup-secondary" onclick="mobileApp.changeShipmentPage(1)" ${this.shipmentPage * this.shipmentPageSize >= this.shipmentTotal || this.pendingBusy ? 'disabled' : ''}>Siguiente</button></nav>` : ''}
            </section>`;
        }

        isPickupDateBlocked(item) {
            const availableAt = Date.parse(item.fulfillmentNotBefore);
            const now = Date.now() + (this.pickupClockOffsetMs ?? officialClock.offsetMs);
            return item.pickupDateBlocked === true || (Number.isFinite(availableAt) && availableAt > now);
        }

        isPickupPreorder(item) {
            return item.isPreorder === true || Number.isFinite(Date.parse(item.fulfillmentNotBefore));
        }

        pickupPreorderDate(item) {
            const date = Date.parse(item.fulfillmentNotBefore);
            if (!Number.isFinite(date)) return 'Fecha de retiro por confirmar';
            return new Date(date).toLocaleString('es-EC', {
                timeZone: 'America/Guayaquil', day: '2-digit', month: 'short', year: 'numeric',
                hour: '2-digit', minute: '2-digit', hour12: false
            });
        }

        pickupPreorderBadge(item) {
            return this.isPickupPreorder(item) ? '<span class="pickup-preorder-badge"><span class="material-icons" aria-hidden="true">event</span>Precompra</span>' : '';
        }

        pickupPreorderNotice(item) {
            if (!this.isPickupPreorder(item)) return '';
            const blocked = this.isPickupDateBlocked(item);
            return `<div class="pickup-preorder-notice" role="note">${this.pickupPreorderBadge(item)}
                <strong>Retiro desde: ${h(this.pickupPreorderDate(item))} (Ecuador)</strong>
                <p>${blocked ? 'Puedes revisar y separar estos productos. El ingreso del código, la confirmación y la entrega permanecerán bloqueados hasta la fecha de retiro.' : 'La fecha de retiro ya está habilitada. Confirma que el pedido esté listo y verifica el código del cliente antes de entregarlo.'}</p>
            </div>`;
        }

        uberMoney(value) {
            return Number.isFinite(value) ? '$' + value.toFixed(2).replace('.', ',') : '—';
        }

        renderUberBilling(item) {
            const pay = item.paymentDetails;
            const discount = Number(item.totalDiscount || 0) + Number(item.paymentDiscountAmount || 0);
            const field = (title, value, wide = false) => `<div${wide ? ' class="pickup-dialog-wide"' : ''}><dt>${h(title)}</dt><dd>${h(value || 'No registrado')}</dd></div>`;
            const amountRow = (title, value) => `<div><dt>${h(title)}</dt><dd>${this.uberMoney(value)}</dd></div>`;
            const reference = value => value ? '#' + value : 'No disponible';
            const receipt = source => source === 'Comprobante' ? ' (comprobante)' : source === 'Banco' ? ' (banco)' : '';
            const references = [];
            if (pay?.method === 'payphone' || pay?.authorizationCode) {
                references.push(field('Autorización', reference(pay.authorizationCode)));
            }
            if (pay?.method === 'paypal') references.push(field('Captura', reference(pay.captureId)));
            if (pay?.method === 'bank_transfer') {
                references.push(field('Depósito' + receipt(pay.numberSource), reference(pay.depositNumber)),
                    field('Fecha de depósito' + receipt(pay.dateSource), pay.depositDate || 'No disponible'));
            }
            return `<dl class="pickup-uber-totals">
                ${discount > 0 ? amountRow('Descuentos incluidos', discount) : ''}
                ${Number.isFinite(item.totalTax) ? amountRow('IVA incluido', item.totalTax) : ''}
                ${amountRow('Total cobrado', item.totalPrice)}
            </dl>
            ${item.refunded > 0 ? `<p class="pickup-pending-note">Devolución a saldo de ${this.uberMoney(item.refunded)}. Revisa el ajuste en PCGN.</p>` : ''}
            <section class="pickup-uber-section">
                <h3>Pago aprobado</h3>
                <dl class="pickup-uber-fields pickup-uber-payment">
                    ${pay?.walletApplied > 0 ? field('Saldo a favor', this.uberMoney(pay.walletApplied)) : ''}
                    ${pay?.method === 'wallet' ? '' : field(pay?.label || 'Método de pago', pay ? this.uberMoney(pay.amount) : item.paymentMethod)}
                    ${references.join('')}
                </dl>
            </section>
            ${item.customerDetailsPending
                ? '<p class="pickup-pending-note">Faltan datos para facturar. Actualiza la lista cuando el cliente los complete.</p>'
                : `<details class="pickup-uber-section"${item.readyToDeliver ? '' : ' open'}>
                    <summary>Datos para facturar</summary>
                    <dl class="pickup-uber-fields">
                        ${field('Nombre o razón social', item.billingName || item.customerName)}
                        ${field('CI, RUC o pasaporte', item.billingDocument || item.idNumber)}
                        ${field('Teléfono', item.phone)}
                        ${field('Correo', item.email)}
                        ${field('Dirección fiscal', item.billingAddress || 'No registrada', true)}
                    </dl>
                </details>`}`;
        }

        renderUberPickupCard(item, index) {
            const ready = item.readyToDeliver;
            const title = ready ? 'Listo para el retiro' : item.customerDetailsPending ? 'Faltan datos del cliente' : 'Preparar y facturar';
            const instruction = ready ? 'Verifica el código del motorizado.' : item.customerDetailsPending
                ? 'Separa los productos. Factura al recibir los datos.' : 'Factura en PCGN y marca el pedido listo.';
            return `<li class="pickup-list-item">
                <button type="button" class="pickup-uber-card" onclick="mobileApp.openPickup(${index})" ${this.pendingBusy || this.readyBusyId ? 'disabled' : ''}>
                    <span class="pickup-uber-heading"><strong>Uber</strong><span>Orden #${h(item.orderNumber)}</span></span>
                    <span class="pickup-uber-meta">${h(item.customerName)} · ${h(item.pickupLocation?.name || 'Tienda sin asignar')}</span>
                    ${item.paymentDetails ? `<span class="pickup-uber-paid">${h(item.paymentDetails.label)}${item.paymentDetails.walletApplied && item.paymentDetails.method !== 'wallet' ? ' + saldo' : ''} · ${this.uberMoney(item.totalPrice)}</span>` : ''}
                    <span class="pickup-uber-task${ready ? ' is-ready' : ''}">${title}<span class="material-icons" aria-hidden="true">chevron_right</span></span>
                    <span class="pickup-uber-meta">${instruction}</span>
                    ${this.pickupDeadlineMarkup(item)}
                </button>
            </li>`;
        }

        pickupDeadlineMarkup(item) {
            if (item.autoReadyConfirmedAt) return '<span class="pickup-auto-confirmed"><span class="material-icons" aria-hidden="true">task_alt</span>Confirmado automáticamente</span>';
            const deadline = Date.parse(item.autoReadyAt);
            if (!Number.isFinite(deadline)) return '';
            const date = new Date(deadline).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
            if (item.deliveryMethod === 'uber') {
                return `<span class="pickup-deadline" data-pickup-deadline="${h(new Date(deadline).toISOString())}" data-uber-remaining="${Number(item.uberRemainingMs)}" data-loaded="${Number(item.receivedAt)}" data-end="${item.uberOpen ? Date.parse(item.uberShiftEnd) : 0}" data-waiting-details="${Boolean(item.customerDetailsPending)}">
                    <span class="pickup-deadline-time"><span class="material-icons" aria-hidden="true">schedule</span><span data-countdown-label>Autoconfirmación en</span> <strong data-countdown-value></strong></span>
                    <small>Plazo Uber · ${h(date)} (Ecuador)</small></span>`;
            }
            return `<span class="pickup-deadline" data-pickup-deadline="${h(new Date(deadline).toISOString())}"><span class="pickup-deadline-time"><span class="material-icons" aria-hidden="true">schedule</span><span data-countdown-label>Auto-confirmación en</span> <strong data-countdown-value>Calculando…</strong></span><small>Listo para Retiro: ${h(date)} · Ecuador</small></span>`;
        }

        updatePickupDeadlines() {
            const now = Date.now() + (this.pickupClockOffsetMs ?? officialClock.offsetMs);
            const offset = -5 * 3_600_000;
            document.querySelectorAll('[data-pickup-deadline]').forEach((node) => {
                const deadline = Date.parse(node.dataset.pickupDeadline);
                if (!Number.isFinite(deadline)) return;
                if (node.dataset.uberRemaining !== undefined) {
                    const end = Number(node.dataset.end);
                    const elapsed = Math.max(0, Math.min(end, now) - Number(node.dataset.loaded));
                    const seconds = Math.max(0, Math.ceil((Number(node.dataset.uberRemaining) - elapsed) / 1000));
                    const missingDetails = node.dataset.waitingDetails === 'true';
                    const due = now >= deadline;
                    node.querySelector('[data-countdown-label]').textContent = due
                        ? missingDetails ? 'En espera de datos del cliente' : 'Plazo cumplido · Actualizando'
                        : now >= end ? 'En pausa · Fuera de horario Uber' : 'Autoconfirmación en';
                    node.querySelector('[data-countdown-value]').textContent = due ? '' : `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
                    node.classList.toggle('is-due', due || seconds <= 300);
                    return;
                }
                let cursor = now;
                let remaining = 0;
                while (cursor < deadline) {
                    const local = new Date(cursor + offset);
                    const boundary = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 1) - offset;
                    const end = Math.min(boundary, deadline);
                    if (![0, 6].includes(local.getUTCDay())) remaining += end - cursor;
                    cursor = end;
                }
                const due = now >= deadline;
                const paused = [0, 6].includes(new Date(now + offset).getUTCDay());
                const seconds = Math.ceil(remaining / 1000);
                const display = `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds / 60) % 60).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
                node.querySelector('[data-countdown-value]').textContent = due ? '' : display;
                node.querySelector('[data-countdown-label]').textContent = due ? 'Plazo cumplido · esperando confirmación' : paused ? 'Pausado por fin de semana' : 'Auto-confirmación en';
                node.classList.toggle('is-due', due);
            });
            if (Date.now() >= this.nextDeadlineRefreshAt && !document.hidden
                && !this.pendingBusy && !this.readyBusyId && !this.extensionBusyId && !Swal.isVisible()) {
                this.nextDeadlineRefreshAt = Date.now() + 60_000;
                this.reload({ preservePosition: true });
            }
        }

        async extendPickupTime(index) {
            const item = this.pending[index];
            if (!item?.canExtendAutoReady || this.pendingBusy || this.readyBusyId || this.extensionBusyId) return;
            const result = await Swal.fire({
                title: `Añadir tiempo · Orden #${h(item.orderNumber)}`,
                html: `<div class="pickup-dialog-content"><p class="pickup-deadline-help">Se añadirán horas al plazo actual, sin contar sábados ni domingos. Si ya venció, el nuevo plazo empieza desde ahora. La auto-confirmación se programa de lunes a viernes, de 10:00 a 17:30; fuera de ese horario, pasa a la siguiente apertura a las 10:00.</p>
                    ${this.pickupDeadlineMarkup(item)}
                    <label class="pickup-label" for="pickup-extension-hours">Horas adicionales</label>
                    <input id="pickup-extension-hours" class="pickup-store-select" type="number" min="1" max="240" step="1" value="24" inputmode="numeric" aria-describedby="pickup-extension-hint">
                    <p id="pickup-extension-hint" class="pickup-deadline-help">Entre 1 y 240 horas de lunes a viernes.</p>
                    <label class="pickup-label" for="pickup-extension-reason">Motivo de la ampliación</label>
                    <textarea id="pickup-extension-reason" class="pickup-store-select" rows="3" maxlength="500" placeholder="Ej. Productos en traslado a esta tienda"></textarea></div>`,
                customClass: { popup: 'pickup-order-dialog' },
                showCancelButton: true, showCloseButton: true, confirmButtonText: 'Guardar ampliación', cancelButtonText: 'Cancelar',
                showLoaderOnConfirm: true, focusConfirm: false,
                allowOutsideClick: () => !Swal.isLoading(), allowEscapeKey: () => !Swal.isLoading(),
                didOpen: () => this.updatePickupDeadlines(),
                preConfirm: async () => {
                    const hours = Number(document.getElementById('pickup-extension-hours').value);
                    const reason = document.getElementById('pickup-extension-reason').value.trim();
                    if (!Number.isInteger(hours) || hours < 1 || hours > 240 || !reason) {
                        Swal.showValidationMessage('Indica entre 1 y 240 horas y el motivo de la ampliación.');
                        return false;
                    }
                    this.extensionBusyId = item.id;
                    try {
                        const response = await fetch(this.apiUrl, {
                            method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await this.accessToken()}` },
                            body: JSON.stringify({ action: 'extend-ready', orderId: item.id, hours, reason, expectedDeadline: item.autoReadyAt }), cache: 'no-store'
                        });
                        const payload = await response.json().catch(() => null);
                        if (!response.ok || !payload?.success) throw new Error(payload?.error || 'No se pudo ampliar el plazo.');
                        return payload.data;
                    } catch (error) {
                        Swal.showValidationMessage(error.message || 'No se pudo ampliar el plazo.');
                        return false;
                    } finally { this.extensionBusyId = null; }
                }
            });
            if (!result.isConfirmed) return;
            const deadline = new Date(result.value.autoReadyAt).toLocaleString('es-EC', { timeZone: 'America/Guayaquil' });
            this.readyMessage = `Plazo ampliado para la orden #${item.orderNumber}. Nueva auto-confirmación: ${deadline} (Ecuador).`;
            await this.reload({ preservePosition: true });
        }

        render() {
            const storeName = this.pendingLocations.find((item) => item.id === this.pendingLocationId)?.name || 'Todas las tiendas';
            shell('pickups', 'Retiros', 'Pedidos pendientes del local y verificación de entregas', '', `
                <section class="app-card pickup-pending" aria-labelledby="pickup-pending-heading">
                    <div class="pickup-pending-head"><div><h2 id="pickup-pending-heading">Retiros pendientes</h2><p>${this.pendingBusy ? 'Actualizando…' : `${h(this.pendingTotal)} pedido${this.pendingTotal === 1 ? '' : 's'} pendiente${this.pendingTotal === 1 ? '' : 's'}`}</p></div><button type="button" class="pickup-secondary" onclick="mobileApp.reload()" ${this.pendingBusy ? 'disabled' : ''}><span class="material-icons" aria-hidden="true">refresh</span> Actualizar</button></div>
                    ${this.success ? `<p class="pickup-alert success" role="status">${h(this.success)}</p>` : ''}
                    <button type="button" class="pickup-secondary" onclick="mobileApp.visitHistory()">Historial por pedido</button>
                    <label class="pickup-label" for="pickup-store">Tienda de retiro</label>
                    ${this.canChoosePickupStore ? `<select id="pickup-store" class="pickup-store-select" onchange="mobileApp.changePickupStore(this.value)" ${this.pendingBusy ? 'disabled' : ''}><option value="all" ${this.pendingLocationId === 'all' ? 'selected' : ''}>Todas las tiendas</option>${this.pendingLocations.map((location) => `<option value="${h(location.id)}" ${location.id === this.pendingLocationId ? 'selected' : ''}>${h(location.name)}</option>`).join('')}</select>` : `<div id="pickup-store" class="pickup-store-fixed">${h(storeName)}</div>`}
                    ${this.pendingError ? `<p class="pickup-alert error" role="alert">${h(this.pendingError)} <button type="button" class="pickup-retry" onclick="mobileApp.reload()">Reintentar</button></p>` : ''}
                    ${this.readyMessage ? `<p class="pickup-alert success" role="status">${h(this.readyMessage)}</p>` : ''}
                    <p class="pickup-deadline-help">Uber Express · La tienda prepara y factura en 30 minutos de atención. Retiros regulares · 48 horas de lunes a viernes.</p>
                    ${!this.pendingBusy && !this.pendingError && !this.pending.length ? '<p class="pickup-empty">No hay retiros pendientes en esta tienda.</p>' : ''}
                    <ul class="pickup-compact-list" aria-live="polite">${this.pending.map((item, index) => item.deliveryMethod === 'uber' ? this.renderUberPickupCard(item, index) : `<li class="pickup-list-item">
                        <button type="button" class="pickup-list-button" onclick="mobileApp.openPickup(${index})" ${this.pendingBusy || this.readyBusyId ? 'disabled' : ''} aria-label="Ver detalles del retiro de la orden ${h(item.orderNumber)}">
                            <span class="pickup-list-main"><strong>Orden #${h(item.orderNumber)}</strong><span>${h(item.customerName)}</span><small>${h(item.pickupLocation?.name || 'Tienda sin asignar')} · ${h(new Date(item.createdAt).toLocaleDateString('es-EC'))}</small>${this.isPickupPreorder(item) ? `<small class="pickup-preorder-date">Retiro desde: ${h(this.pickupPreorderDate(item))} (Ecuador)</small>` : ''}</span>
                            <span class="pickup-list-end"><span class="pickup-order-tags">${this.pickupPreorderBadge(item)}${item.deliveredQuantity > 0 ? `<span class="pickup-partial-badge">Retiro parcial · ${h(item.remainingQuantity)} pendientes</span>` : ''}<span class="pickup-state ${this.isPickupDateBlocked(item) ? 'waiting' : item.readyToDeliver ? 'ready' : 'waiting'}">${this.isPickupDateBlocked(item) ? 'Retiro bloqueado' : item.operations?.some(op => op.state === 'ACTIVE' && op.kind === 'PARTIAL') ? 'Retiro parcial listo' : item.readyToDeliver ? 'Listo para Retiro' : item.customerDetailsPending ? 'Faltan datos' : 'En preparación'}</span></span><span class="material-icons" aria-hidden="true">chevron_right</span></span>
                        </button>
                        ${item.autoReadyAt || item.autoReadyConfirmedAt ? `<div class="pickup-deadline-row">${this.pickupDeadlineMarkup(item)}${item.canExtendAutoReady ? `<button type="button" class="pickup-secondary" onclick="mobileApp.extendPickupTime(${index})" ${this.pendingBusy || this.readyBusyId || this.extensionBusyId ? 'disabled' : ''} aria-label="Añadir más tiempo a la orden ${h(item.orderNumber)}"><span class="material-icons" aria-hidden="true">more_time</span>Añadir más tiempo</button>` : ''}</div>` : ''}
                    </li>`).join('')}</ul>
                    ${this.pendingTotal > this.pendingPageSize ? `<nav class="pickup-pages" aria-label="Páginas de retiros"><button type="button" class="pickup-secondary" onclick="mobileApp.changePickupPage(-1)" ${this.pendingPage <= 1 || this.pendingBusy ? 'disabled' : ''}>Anterior</button><span>Página ${h(this.pendingPage)} de ${h(Math.ceil(this.pendingTotal / this.pendingPageSize))}</span><button type="button" class="pickup-secondary" onclick="mobileApp.changePickupPage(1)" ${this.pendingPage * this.pendingPageSize >= this.pendingTotal || this.pendingBusy ? 'disabled' : ''}>Siguiente</button></nav>` : ''}
                </section>
                ${this.renderShipments()}
            `);
            this.updatePickupDeadlines();
        }

        async visitHistory() {
            if (window.PickupVisits) await window.PickupVisits.lookup(this.requestPickup.bind(this), h);
        }

        async openPickup(index) {
            const item = this.pending[index];
            if (!item || this.pendingBusy || this.readyBusyId) return;
            const pickupDateBlocked = this.isPickupDateBlocked(item);
            const uber = item.deliveryMethod === 'uber';
            if (!uber && Array.isArray(item.operations) && !pickupDateBlocked) {
                if (!window.PickupVisits) return Swal.fire('Actualiza la página para gestionar este retiro.');
                const result = await window.PickupVisits.open(item, this.requestPickup.bind(this), h);
                if (result) {
                    this.success = result;
                    await this.reload({ preservePosition: true });
                }
                return;
            }
            const action = pickupDateBlocked || (uber && item.customerDetailsPending) ? null : item.readyToDeliver && item.hasPickupCode ? 'code' : item.canMarkReady ? 'ready' : null;
            const fullUber = uber && action === 'code';
            const selectQuantities = !uber && action === 'code' && Number.isSafeInteger(item.pickupDeliveryVersion);
            const requestId = selectQuantities || fullUber ? window.crypto.randomUUID() : null;
            const result = await Swal.fire({
                title: `Retiro · Orden #${h(item.orderNumber)}`,
                html: `<div class="pickup-dialog-content">
                    <p class="pickup-dialog-customer">${h(item.customerName)}</p>
                    <p class="pickup-dialog-meta">${h(item.pickupLocation?.name || 'Tienda sin asignar')} · ${h(new Date(item.createdAt).toLocaleDateString('es-EC'))}</p>
                    <p><span class="pickup-state ${pickupDateBlocked ? 'waiting' : item.readyToDeliver ? 'ready' : 'waiting'}">${pickupDateBlocked ? 'Retiro bloqueado hasta la fecha de precompra' : item.readyToDeliver ? 'Lista para entregar' : 'En preparación'}</span></p>
                    ${uber ? `<div class="pickup-uber-instructions"><strong>Uber Express · Motorizado Uber</strong>
                        <span>${item.readyToDeliver ? 'Pide el código al motorizado y entrega el pedido completo.' : item.customerDetailsPending ? 'Separa los productos mientras el cliente completa sus datos.' : 'Prepara todo y factura en PCGN. Al marcar «Listo para el retiro» confirmas la facturación y avisamos al cliente.'}</span>
                        ${item.storeWhatsAppMissing ? '<strong>Falta configurar el WhatsApp del local.</strong>' : ''}
                    </div>` : ''}
                    ${this.pickupPreorderNotice(item)}
                    ${this.pickupDeadlineMarkup(item)}
                    ${action === 'code' ? `<div class="pickup-dialog-code"><label class="pickup-label" for="pickup-dialog-code-input">${uber ? 'Código que presenta el motorizado' : 'Código de retiro del cliente'}</label>
                        <input id="pickup-dialog-code-input" type="text" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text" placeholder="Ej. QGC7" aria-describedby="pickup-dialog-code-hint" oninput="this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4)">
                        <p id="pickup-dialog-code-hint">Ingresa el código de este pedido solo cuando lo vayas a entregar.</p>
                    </div>` : ''}
                    ${uber ? '' : `<dl class="pickup-details"><div><dt>Documento</dt><dd>${h(item.idNumber || 'No registrado')}</dd></div><div><dt>Teléfono</dt><dd>${h(item.phone || 'No registrado')}</dd></div><div class="pickup-detail-email"><dt>Correo</dt><dd>${h(item.email || 'No registrado')}</dd></div><div><dt>Pago</dt><dd>${h(item.financialStatus === 'PAID' ? 'Pagado' : item.paymentMethod === 'cash_on_delivery' ? 'Cobrar al entregar' : 'Pendiente')}</dd></div>${item.authorizedPerson ? `<div class="pickup-dialog-wide"><dt>Persona autorizada</dt><dd>${h(item.authorizedPerson)}</dd></div>` : ''}</dl>`}
                    <h3 class="pickup-items-title">${pickupDateBlocked || (uber && !item.readyToDeliver) ? 'Productos para separar' : 'Productos a entregar'}</h3>${selectQuantities ? '<p class="pickup-quantity-hint">Ajusta las cantidades a retirar hoy. Usa 0 para dejar un producto pendiente.</p>' : ''}<ul class="pickup-items">${this.renderPickupItems(item.items, selectQuantities, uber)}</ul>${selectQuantities ? '<p class="pickup-selection-summary" data-pickup-selection-summary role="status" aria-live="polite"></p>' : ''}
                    ${uber ? this.renderUberBilling(item) : ''}
                    ${action === 'code' ? `<label class="pickup-check"><input id="pickup-dialog-verified" type="checkbox"><span>${uber ? 'Verifiqué al motorizado y todos los productos del pedido.' : 'Verifiqué la identidad de quien retira y los productos del pedido.'}</span></label>` : pickupDateBlocked || action || (uber && item.customerDetailsPending) ? '' : !item.readyToDeliver ? `<p class="pickup-pending-note">${h(item.blockReason || 'El pedido todavía no está listo para retiro.')}</p>` : '<p class="pickup-pending-note">Este pedido no tiene código de retiro emitido.</p>'}
                </div>`,
                customClass: { popup: 'pickup-order-dialog' },
                showCloseButton: true, showCancelButton: true, showConfirmButton: Boolean(action),
                confirmButtonText: action === 'ready' ? 'Listo para el retiro' : selectQuantities ? 'Verificar y registrar retiro' : 'Verificar y entregar',
                cancelButtonText: 'Cerrar', focusConfirm: false,
                showLoaderOnConfirm: action === 'code',
                allowOutsideClick: () => !Swal.isLoading(),
                allowEscapeKey: () => !Swal.isLoading(),
                didOpen: (popup) => {
                    this.updatePickupDeadlines();
                    this.bindPickupImages(popup);
                    if (selectQuantities) {
                        this.updatePickupSelection(popup, item.items);
                        popup.querySelectorAll('[data-pickup-line]').forEach((input) => input.addEventListener('input', () => {
                            const verified = popup.querySelector('#pickup-dialog-verified');
                            if (verified) verified.checked = false;
                            this.updatePickupSelection(popup, item.items);
                        }));
                    }
                    const check = popup.querySelector('.pickup-check');
                    const actions = popup.querySelector('.swal2-actions');
                    if (check && actions) actions.before(check);
                },
                ...(action === 'code' ? { preConfirm: async () => {
                    const popup = Swal.getPopup();
                    const code = (popup?.querySelector('#pickup-dialog-code-input')?.value || '').trim().toUpperCase();
                    if (!/^[23456789ABCDEFGHJKMNPQRSTVWXYZ]{4}$/.test(code) || new Set(code).size !== 4) {
                        Swal.showValidationMessage('Ingresa los 4 caracteres válidos del código de retiro.');
                        popup?.querySelector('#pickup-dialog-code-input')?.focus();
                        return false;
                    }
                    if (!popup?.querySelector('#pickup-dialog-verified')?.checked) {
                        Swal.showValidationMessage('Confirma que verificaste la identidad y los productos.');
                        popup?.querySelector('#pickup-dialog-verified')?.focus();
                        return false;
                    }
                    try {
                        const selection = selectQuantities || fullUber ? {
                            items: fullUber ? item.items.filter(line => line.quantity > 0).map(line => ({ lineItemId: line.id, quantity: line.quantity }))
                                : this.pickupSelection(popup, item.items),
                            requestId, expectedVersion: item.pickupDeliveryVersion,
                        } : undefined;
                        return await this.requestPickup('confirm', item.id, code, selection);
                    } catch (error) {
                        Swal.showValidationMessage(error.message || 'No se pudo confirmar la entrega.');
                        return false;
                    }
                } } : {})
            });
            if (!result.isConfirmed) return;
            if (action === 'ready') await this.markPickupReady(index);
            if (action === 'code') {
                this.success = result.value?.partialDelivery
                    ? `Retiro parcial registrado para la orden #${item.orderNumber}: ${result.value.deliveredQuantity} unidad${result.value.deliveredQuantity === 1 ? ' entregada' : 'es entregadas'}, ${result.value.remainingQuantity} pendientes. Conserva el mismo código para el próximo retiro.`
                    : `La orden #${item.orderNumber} quedó marcada como entregada.`;
                await this.loadPending();
                this.render();
            }
        }

        async openShipment(index) {
            const item = this.shipments[index];
            if (!item || this.pendingBusy || this.shippingBusyId) return;
            const result = await Swal.fire({
                title: `Envío · Orden #${h(item.orderNumber)}`,
                html: `<div class="pickup-dialog-content">
                    <p class="pickup-dialog-customer">${h(item.customerName)}</p>
                    <p class="pickup-dialog-meta">${h(new Date(item.createdAt).toLocaleDateString('es-EC'))}</p>
                    <dl class="pickup-details"><div><dt>Teléfono</dt><dd>${h(item.phone || 'No registrado')}</dd></div><div class="pickup-detail-email"><dt>Correo</dt><dd>${h(item.email || 'No registrado')}</dd></div><div class="pickup-dialog-wide"><dt>Destino</dt><dd>${h(item.shippingAddress || 'No registrado')}</dd></div></dl>
                    <h3 class="pickup-items-title">Productos a enviar</h3><ul class="pickup-items">${this.renderPickupItems(item.items)}</ul>
                    ${item.canMarkShipped ? `<div class="pickup-shipping-form">
                        ${item.trackingNumber ? '<p class="pickup-saved-guide">Esta orden ya tiene una guía guardada. Confirma que corresponda a este envío antes de registrarlo.</p>' : ''}
                        <div><label class="pickup-label" for="shipment-carrier">Cooperativa / transportista</label><input id="shipment-carrier" class="pickup-store-select" type="text" list="shipment-carriers" maxlength="120" value="${h(item.shippingCarrier || '')}" placeholder="Selecciona o escribe la cooperativa"></div>
                        <div><label class="pickup-label" for="shipment-guide">Número de guía</label><input id="shipment-guide" class="pickup-store-select" type="text" maxlength="120" value="${h(item.trackingNumber || '')}" placeholder="Escribe el número de guía"></div>
                        <datalist id="shipment-carriers"><option value="ServiEntrega"><option value="Urbano"><option value="Tramaco"></datalist>
                        <p class="pickup-shipping-hint">Al registrar ambos datos, la orden pasará a «Enviado» en Gestión de Órdenes.</p>
                    </div>` : '<p class="pickup-pending-note">Aún no se puede enviar esta orden por su fecha de disponibilidad.</p>'}
                </div>`,
                customClass: { popup: 'pickup-order-dialog' },
                showCloseButton: true, showCancelButton: true, showConfirmButton: item.canMarkShipped,
                confirmButtonText: 'Registrar envío', cancelButtonText: 'Cerrar', focusConfirm: false,
                showLoaderOnConfirm: true,
                didOpen: (popup) => this.bindPickupImages(popup),
                preConfirm: async () => {
                    const shippingCarrier = (Swal.getPopup()?.querySelector('#shipment-carrier')?.value || '').trim();
                    const trackingNumber = (Swal.getPopup()?.querySelector('#shipment-guide')?.value || '').trim();
                    if (!shippingCarrier || !trackingNumber) {
                        Swal.showValidationMessage('Ingresa la cooperativa y el número de guía.');
                        return false;
                    }
                    this.shippingBusyId = item.id;
                    try {
                        const response = await fetch(this.apiUrl, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await this.accessToken()}` },
                            body: JSON.stringify({ action: 'ship', orderId: item.id, shippingCarrier, trackingNumber }),
                            cache: 'no-store'
                        });
                        const data = await response.json().catch(() => null);
                        if (!response.ok || !data?.success) throw new Error(data?.error || 'No se pudo registrar el envío.');
                        return data.data;
                    } catch (error) {
                        Swal.showValidationMessage(error.message || 'No se pudo registrar el envío. Intenta de nuevo.');
                        return false;
                    } finally {
                        this.shippingBusyId = null;
                    }
                }
            });
            if (!result.isConfirmed) return;
            this.shippingMessage = `La orden #${item.orderNumber} quedó marcada como Enviada.`;
            await this.loadPending();
            this.render();
        }

        async requestPickup(action, orderId, code, selection) {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await this.accessToken()}` },
                body: JSON.stringify({ action, code, orderId, ...selection }),
                cache: 'no-store'
            });
            const result = await response.json().catch(() => null);
            if (!response.ok || !result?.success) throw new Error(result?.error || 'No se pudo confirmar la entrega. Intenta de nuevo.');
            return result.data;
        }

        async markPickupReady(index) {
            const item = this.pending[index];
            if (!item?.canMarkReady || this.isPickupDateBlocked(item) || this.readyBusyId || this.pendingBusy) return;
            // Uber already states the billing responsibility on the order itself.
            const answer = item.deliveryMethod === 'uber' ? { isConfirmed: true } : await Swal.fire({
                title: `¿La orden #${item.orderNumber} está lista?`,
                text: 'Se actualizará el estado en la web y se enviará un aviso por WhatsApp al cliente. La entrega todavía requerirá su código.',
                icon: 'question', showCancelButton: true,
                confirmButtonText: 'Sí, lista para retiro', cancelButtonText: 'Cancelar'
            });
            if (!answer.isConfirmed) return;
            this.readyBusyId = item.id;
            this.readyMessage = '';
            this.pendingError = '';
            this.render();
            try {
                const response = await fetch(this.apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await this.accessToken()}` },
                    body: JSON.stringify({ action: item.deliveryMethod === 'uber' ? 'uber-ready' : 'ready', orderId: item.id }),
                    cache: 'no-store'
                });
                const result = await response.json().catch(() => null);
                if (!response.ok || !result?.success) throw new Error(result?.error || 'No se pudo actualizar el pedido.');
                this.readyMessage = result.data.alreadyReady
                    ? `La orden #${item.orderNumber} ya estaba lista para retiro.`
                    : result.data.notificationQueued
                        ? `La orden #${item.orderNumber} quedó lista para retiro; el aviso al cliente está en cola.`
                        : `La orden #${item.orderNumber} quedó lista para retiro; el aviso ya estaba registrado.`;
                await this.loadPending();
            } catch (error) {
                this.pendingError = error.message || 'No se pudo marcar el pedido como listo.';
            } finally {
                this.readyBusyId = null;
                this.render();
            }
        }

    }

    class SalesView extends BaseView {
        constructor() {
            super('sales');
            this.selectedMonth = monthStart(parseDate(todayKeyInGuayaquil()) || new Date());
            this.selectedProviderId = 0;
            this.search = '';
            this.products = [];
            this.promoters = [];
            this.brandCatalog = [];
            this.syncs = [];
            this.didResolveLatestMonth = false;
        }

        async load() {
            if (!this.session.isManager && !this.session.isScheduleReader) {
                window.location.href = 'index.html';
                return;
            }
            const [promoters, promoterProviders, brandCatalog] = await Promise.all([
                rows(db.from(tables.impulsadoras).select('*')),
                rows(db.from(tables.promoterProviders).select('*')),
                rows(db.from(tables.brandCatalog).select('*').eq('activo', true).order('marca'))
            ]);
            this.promoterProviders = promoterProviders;
            this.brandCatalog = brandCatalog;
            this.promoters = promoters.map((person) => ({
                ...person,
                _providerIds: this.promoterProviderIds(person, promoterProviders)
            }));
            const sellerIds = [...new Set(this.promoters.map((person) => asInt(person.idVendedor)).filter(Boolean))];
            if (!this.didResolveLatestMonth && sellerIds.length) {
                const latest = await rows(db.from(tables.dailySalesProducts)
                    .select('fecha').in('id_vendedor', sellerIds)
                    .order('fecha', { ascending: false }).limit(1));
                const latestDate = parseDate(latest[0]?.fecha);
                if (latestDate) this.selectedMonth = monthStart(latestDate);
            }
            this.didResolveLatestMonth = true;
            const first = dateKey(monthStart(this.selectedMonth));
            const last = dateKey(monthEnd(this.selectedMonth));
            const [products, syncs] = await Promise.all([
                sellerIds.length
                    ? this.monthRows(tables.dailySalesProducts, first, last, ['fecha', 'id_vendedor', 'id_proveedor', 'codigo_producto'], sellerIds)
                    : Promise.resolve([]),
                this.monthRows(tables.salesSyncs, first, last, ['fecha'])
            ]);
            this.products = products;
            this.syncs = syncs;
            const providerIds = this.availableProviders().map((item) => item.id);
            if (!providerIds.includes(this.selectedProviderId)) {
                this.selectedProviderId = providerIds[0] || 0;
            }
        }

        async monthRows(table, first, last, orderColumns, sellerIds = null) {
            const pageSize = 1000;
            const output = [];
            for (let offset = 0; ; offset += pageSize) {
                let query = db.from(table)
                    .select('*')
                    .gte('fecha', first)
                    .lte('fecha', last);
                if (sellerIds) query = query.in('id_vendedor', sellerIds);
                orderColumns.forEach((column) => { query = query.order(column); });
                const { data, error } = await query.range(offset, offset + pageSize - 1);
                if (error) throw error;
                output.push(...(data || []));
                if (!data || data.length < pageSize) return output;
            }
        }

        money(value) {
            return new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(Number(value) || 0);
        }

        quantity(value) {
            return new Intl.NumberFormat('es-EC', { maximumFractionDigits: 2 }).format(Number(value) || 0);
        }

        promoterMatches(vendorId, providerId = this.selectedProviderId) {
            return this.promoters.filter((person) => asInt(person.idVendedor) === asInt(vendorId)
                && this.promoterProviderIds(person).includes(providerId));
        }

        sellerLabel(seller) {
            const matches = this.promoterMatches(seller.id_vendedor);
            if (matches.length === 1) return promoterDisplayName(matches[0]);
            if (matches.length > 1) return `${matches.map(promoterDisplayName).join(' / ')} · ID duplicado`;
            return `Impulsadora ID ${seller.id_vendedor}`;
        }

        providerSellerIds() {
            const byProvider = new Map();
            this.promoters.forEach((person) => {
                const sellerId = asInt(person.idVendedor);
                if (!sellerId) return;
                this.promoterProviderIds(person).forEach((providerId) => {
                    if (!byProvider.has(providerId)) byProvider.set(providerId, new Set());
                    byProvider.get(providerId).add(sellerId);
                });
            });
            return byProvider;
        }

        availableProviders() {
            const sellerIdsByProvider = this.providerSellerIds();
            const byId = new Map([...sellerIdsByProvider.keys()].map((id) => [id, {
                id, name: this.providerNameById(id), sales: 0, items: 0
            }]));
            this.products.forEach((item) => {
                const id = asInt(item.id_proveedor);
                if (!sellerIdsByProvider.get(id)?.has(asInt(item.id_vendedor))) return;
                const current = byId.get(id);
                current.sales += Number(item.venta_neta || 0);
                current.items += Number(item.cantidad_neta || 0);
            });
            return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
        }

        selectedProvider() {
            return this.availableProviders().find((item) => item.id === this.selectedProviderId) || null;
        }

        selectedProducts() {
            const linkedSellerIds = this.providerSellerIds().get(this.selectedProviderId);
            return this.products.filter((item) => asInt(item.id_proveedor) === this.selectedProviderId
                && linkedSellerIds?.has(asInt(item.id_vendedor)));
        }

        providerSearchStatus(count, selectedOutsideSearch = false) {
            if (!count) return 'No hay coincidencias. Prueba otro nombre o ID.';
            return `${count} ${count === 1 ? 'proveedor encontrado' : 'proveedores encontrados'}${selectedOutsideSearch ? ' · Selecciona uno para cambiar' : ''}`;
        }

        sellerSummary(products) {
            const bySeller = new Map();
            products.forEach((item) => {
                const id = asInt(item.id_vendedor);
                const current = bySeller.get(id) || {
                    id_vendedor: id,
                    sales: 0,
                    items: 0,
                    days: new Set()
                };
                current.sales += Number(item.venta_neta || 0);
                current.items += Number(item.cantidad_neta || 0);
                current.days.add(asText(item.fecha));
                bySeller.set(id, current);
            });
            return [...bySeller.values()].sort((a, b) => b.sales - a.sales);
        }

        productSummary(products) {
            const byProduct = new Map();
            products.forEach((item) => {
                const key = `${asText(item.codigo_producto)}\u0000${asText(item.producto)}`;
                const current = byProduct.get(key) || {
                    code: asText(item.codigo_producto, '-'),
                    name: asText(item.producto, 'Producto'),
                    sales: 0,
                    items: 0,
                    days: new Set(),
                    sellers: new Set()
                };
                current.sales += Number(item.venta_neta || 0);
                current.items += Number(item.cantidad_neta || 0);
                current.days.add(asText(item.fecha));
                current.sellers.add(asInt(item.id_vendedor));
                byProduct.set(key, current);
            });
            return [...byProduct.values()].sort((a, b) => b.sales - a.sales);
        }

        duplicateWarnings() {
            const byCode = new Map();
            this.promoters.filter((person) => this.promoterProviderIds(person).includes(this.selectedProviderId)).forEach((person) => {
                const code = asInt(person.idVendedor);
                if (!code) return;
                const people = byCode.get(code) || [];
                people.push(person);
                byCode.set(code, people);
            });
            return [...byCode.entries()].filter(([, people]) => people.length > 1);
        }

        render() {
            const provider = this.selectedProvider();
            const providerProducts = this.selectedProducts();
            const sellers = this.sellerSummary(providerProducts);
            const products = this.productSummary(providerProducts);
            const providerSales = providerProducts.reduce((sum, item) => sum + Number(item.venta_neta || 0), 0);
            const providerItems = providerProducts.reduce((sum, item) => sum + Number(item.cantidad_neta || 0), 0);
            const salesDays = new Set(providerProducts.map((item) => asText(item.fecha))).size;
            const needle = normalizeSearch(this.search);
            const providers = this.availableProviders().filter((item) => normalizeSearch(`${item.name} ${item.id}`).includes(needle));
            const duplicates = this.duplicateWarnings();
            const latestSync = [...this.syncs].sort((a, b) => new Date(b.sincronizado_en) - new Date(a.sincronizado_en))[0];
            const completedDays = this.syncs.filter((item) => item.estado === 'completado').length;
            const syncStatus = latestSync
                ? `${completedDays} días sincronizados · Última actualización ${new Date(latestSync.sincronizado_en).toLocaleString('es-EC')}`
                : 'Sin sincronizaciones registradas para este mes';
            const cards = [
                ['Venta mensual', this.money(providerSales), provider?.name || 'Selecciona un proveedor', 'payments', '#E85D75'],
                ['Ítems netos', this.quantity(providerItems), 'Sin productos OBSEQUIO', 'shopping_bag', '#0E9F8F'],
                ['Impulsadoras', this.quantity(sellers.length), 'Enlazadas con ventas del proveedor', 'badge', '#111827'],
                ['Días con ventas', this.quantity(salesDays), `${products.length} productos distintos`, 'calendar_month', '#D97706']
            ];
            shell('sales', 'Ventas', monthLabel(this.selectedMonth), iconButton('refresh', 'mobileApp.reload()', 'Actualizar'), `
                ${monthControls(this.selectedMonth, 'mobileApp.changeMonth(-1)', 'mobileApp.changeMonth(1)')}
                <section class="app-card p-4 md:p-5 mb-4">
                    <div class="grid gap-3 md:grid-cols-[minmax(240px,1fr)_minmax(280px,1.5fr)] md:items-end">
                        <label class="text-xs font-bold text-slate-500">Buscar proveedor<span class="app-search mt-1"><span class="material-icons" aria-hidden="true">search</span><input type="search" value="${h(this.search)}" oninput="mobileApp.setSearch(this.value)" placeholder="Nombre o ID del proveedor"></span></label>
                        <label class="text-xs font-bold text-slate-500">Proveedor<select id="sales-provider-select" onchange="mobileApp.setProvider(this.value)" class="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white p-3 text-base font-bold"><option value="">${providers.length ? 'Seleccionar…' : 'Sin proveedores enlazados'}</option>${providers.map((item) => `<option value="${item.id}" ${item.id === this.selectedProviderId ? 'selected' : ''}>${h(item.name)} · ID ${item.id} · ${h(this.money(item.sales))}</option>`).join('')}</select></label>
                    </div>
                    <p id="sales-provider-search-status" class="mt-2 text-xs font-semibold text-slate-500" aria-live="polite">${this.search ? h(this.providerSearchStatus(providers.length)) : ''}</p>
                    <p class="mt-3 flex items-center gap-2 text-sm font-semibold ${latestSync ? 'text-emerald-700' : 'text-amber-700'}"><span class="material-icons text-base" aria-hidden="true">${latestSync ? 'check_circle' : 'schedule'}</span>${h(syncStatus)}</p>
                </section>
                ${duplicates.length ? `<section class="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><strong class="flex items-center gap-2"><span class="material-icons">warning_amber</span>Códigos de vendedor duplicados en Horarios</strong><p class="mt-1">${h(duplicates.map(([code, people]) => `ID ${code}: ${people.map(promoterDisplayName).join(', ')}`).join(' · '))}. Estas personas compartirían las mismas ventas hasta corregir sus códigos.</p></section>` : ''}
                <section class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 mb-4">${cards.map(([label, value, detail, icon, color]) => `<article class="app-card p-4"><span class="flex h-10 w-10 items-center justify-center rounded-xl" style="background:${color}18;color:${color}"><span class="material-icons">${icon}</span></span><p class="mt-3 text-xs font-bold uppercase tracking-wide text-slate-500">${h(label)}</p><strong class="mt-1 block text-2xl font-black text-slate-900">${h(value)}</strong><span class="mt-1 block text-xs text-slate-500">${h(detail)}</span></article>`).join('')}</section>
                <section class="app-card overflow-hidden mb-4">
                    <div class="border-b border-slate-100 p-4 md:p-5"><h2 class="text-lg font-black">Desglose por impulsadora</h2><p class="mt-1 text-sm text-slate-500">Venta mensual atribuida a ${h(provider?.name || 'este proveedor')}.</p></div>
                    ${sellers.length ? `<div class="overflow-x-auto"><table class="w-full min-w-[640px] text-left"><thead class="bg-slate-50 text-xs uppercase text-slate-500"><tr><th class="p-4">Impulsadora</th><th class="p-4">ID vendedor</th><th class="p-4 text-right">Días</th><th class="p-4 text-right">Ítems</th><th class="p-4 text-right">Venta neta</th></tr></thead><tbody>${sellers.map((item) => `<tr class="border-t border-slate-100"><td class="p-4 font-bold">${h(this.sellerLabel(item))}</td><td class="p-4 font-mono text-sm">${item.id_vendedor}</td><td class="p-4 text-right font-bold">${item.days.size}</td><td class="p-4 text-right font-bold">${h(this.quantity(item.items))}</td><td class="p-4 text-right font-black">${h(this.money(item.sales))}</td></tr>`).join('')}</tbody></table></div>` : `<div class="p-8 text-center text-slate-500"><span class="material-icons text-4xl">badge</span><p class="mt-2 font-bold">No hay ventas de impulsadoras enlazadas en este mes.</p></div>`}
                </section>
                <section class="app-card overflow-hidden">
                    <div class="border-b border-slate-100 p-4 md:p-5"><h2 class="text-lg font-black">Productos del proveedor</h2><p class="mt-1 text-sm text-slate-500">Consolidado de todo el mes, sin líneas marcadas como OBSEQUIO.</p></div>
                    ${products.length ? `<div class="overflow-x-auto"><table class="w-full min-w-[760px] text-left"><thead class="bg-slate-50 text-xs uppercase text-slate-500"><tr><th class="p-4">Código</th><th class="p-4">Producto</th><th class="p-4 text-right">Impulsadoras</th><th class="p-4 text-right">Días</th><th class="p-4 text-right">Ítems</th><th class="p-4 text-right">Venta neta</th></tr></thead><tbody>${products.map((item) => `<tr class="border-t border-slate-100"><td class="p-4 font-mono text-sm">${h(item.code)}</td><td class="p-4 font-semibold">${h(item.name)}</td><td class="p-4 text-right font-bold">${item.sellers.size}</td><td class="p-4 text-right font-bold">${item.days.size}</td><td class="p-4 text-right font-bold">${h(this.quantity(item.items))}</td><td class="p-4 text-right font-black">${h(this.money(item.sales))}</td></tr>`).join('')}</tbody></table></div>` : `<div class="p-8 text-center text-slate-500"><span class="material-icons text-4xl">inventory_2</span><p class="mt-2 font-bold">No hay productos para el proveedor y mes seleccionados.</p></div>`}
                </section>
            `);
        }

        async changeMonth(delta) {
            this.selectedMonth = new Date(this.selectedMonth.getFullYear(), this.selectedMonth.getMonth() + delta, 1);
            this.selectedProviderId = 0;
            this.search = '';
            await this.reload();
        }

        setProvider(value) {
            this.selectedProviderId = asInt(value);
            this.search = '';
            this.render();
        }

        setSearch(value) {
            this.search = value;
            const select = document.getElementById('sales-provider-select');
            if (!select) return;
            const needle = normalizeSearch(value);
            const matches = this.availableProviders().filter((item) => normalizeSearch(`${item.name} ${item.id}`).includes(needle));
            const selected = this.selectedProvider();
            const selectedOutsideSearch = Boolean(value && selected && !matches.some((item) => item.id === selected.id));
            const visible = selectedOutsideSearch ? [selected, ...matches] : matches;
            const placeholder = new Option(matches.length ? 'Seleccionar…' : 'No hay coincidencias', '');
            select.replaceChildren(placeholder, ...visible.map((item) => new Option(
                `${selectedOutsideSearch && item.id === selected.id ? 'Actual: ' : ''}${item.name} · ID ${item.id} · ${this.money(item.sales)}`,
                String(item.id)
            )));
            select.value = selected ? String(selected.id) : '';
            const status = document.getElementById('sales-provider-search-status');
            if (status) status.textContent = value ? this.providerSearchStatus(matches.length, selectedOutsideSearch) : '';
        }
    }

    class SalonActivationsView extends BaseView {
        constructor() {
            super('activations');
            const params = new URLSearchParams(window.location.search);
            this.day = /^\d{4}-\d{2}-\d{2}$/.test(params.get('fecha') || '') ? params.get('fecha') : null;
            this.data = null;
            this.error = '';
            this.requestId = 0;
            this.upcoming = [];
            this.upcomingError = '';
            this.upcomingRequestId = 0;
            this.dateLabel = new Intl.DateTimeFormat('es-EC', {
                timeZone: 'America/Guayaquil', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
            });
        }

        async api(payload, params = this.day ? { fecha: this.day } : {}) {
            const { data, error } = await db.auth.getSession();
            if (error || !data?.session?.access_token) throw new Error('Vuelve a iniciar sesión en Horarios.');
            const local = ['localhost', '127.0.0.1'].includes(window.location.hostname);
            const base = local ? window.location.origin : 'https://elpeluquero.ec';
            const url = new URL('/api/horarios/activations', base);
            for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
            const response = await fetch(url, {
                method: payload ? 'POST' : 'GET',
                headers: { Authorization: `Bearer ${data.session.access_token}`, ...(payload ? { 'Content-Type': 'application/json' } : {}) },
                ...(payload ? { body: JSON.stringify(payload) } : {}),
                cache: 'no-store'
            }).catch(() => {
                throw new Error('No pudimos conectar con la agenda. Pulsa Actualizar para reintentar.');
            });
            const result = await response.json().catch(() => null);
            if (!response.ok || !result?.success) throw new Error(result?.error || 'No se pudo actualizar la agenda.');
            return result.data;
        }

        async loadDay() {
            const id = ++this.requestId;
            try {
                const data = await this.api();
                if (id === this.requestId) { this.data = data; this.error = ''; }
            } catch (error) {
                if (id === this.requestId) { this.error = error.message; this.data = null; }
            }
            return id === this.requestId;
        }

        async loadUpcoming() {
            const id = ++this.upcomingRequestId;
            try {
                const data = await this.api(null, { vista: 'proximas' });
                if (!Array.isArray(data?.days)) throw new Error('No se pudo consultar las próximas actividades.');
                if (id === this.upcomingRequestId) { this.upcoming = data.days; this.upcomingError = ''; }
            } catch (error) {
                if (id === this.upcomingRequestId) this.upcomingError = error.message;
            }
        }

        async load() {
            await Promise.all([this.day ? this.loadDay() : null, this.loadUpcoming()]);
        }

        async selectDay(value, showTurns = false) {
            if (!value) return;
            if (value !== this.day || !this.data) {
                this.day = value;
                this.data = null;
                this.error = '';
                this.render();
                if (!await this.loadDay()) return;
                this.render();
            }
            if (showTurns) document.getElementById('salon-selected-day')?.focus();
        }

        async programActivity() {
            if (!this.session.isManager) return;
            const today = todayKeyInGuayaquil();
            const initial = this.day && this.day >= today ? this.day : today;
            const result = await Swal.fire({
                title: 'Fecha de la nueva actividad',
                html: `<label class="grid gap-1 text-left text-sm font-bold">Fecha de la actividad
                    <input type="date" min="${h(today)}" value="${h(initial)}"
                        id="salon-new-activity-day" class="rounded-xl border border-slate-200 px-3 py-2">
                </label>`,
                showCancelButton: true, confirmButtonText: 'Continuar', cancelButtonText: 'Cancelar',
                preConfirm: () => {
                    const field = Swal.getPopup().querySelector('#salon-new-activity-day');
                    if (field.value && field.checkValidity()) return field.value;
                    Swal.showValidationMessage('Elige una fecha de hoy en adelante.');
                    return false;
                }
            });
            if (!result.isConfirmed) return;
            await this.selectDay(result.value);
            if (this.day === result.value && this.data) await this.configure();
        }

        formatDay(day) {
            const date = new Date(`${day}T12:00:00-05:00`);
            return Number.isNaN(date.getTime()) ? day : this.dateLabel.format(date);
        }

        renderUpcoming() {
            const today = todayKeyInGuayaquil();
            const dates = this.upcoming.map(({ day, bookingOpensOn, activities }) => {
                const selected = day === this.day;
                return `<li><button type="button" aria-pressed="${selected}"${this.day ? ' aria-controls="salon-selected-day"' : ''}
                    onclick='mobileApp.selectDay(${h(JSON.stringify(day))}, true)'
                    class="flex h-full w-full flex-col gap-1 rounded-xl border px-3 py-2.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-700 ${selected ? 'border-rose-400 bg-rose-50' : 'border-slate-200 bg-white hover:bg-rose-50'}">
                    <time datetime="${h(day)}" class="font-bold first-letter:uppercase">${h(this.formatDay(day))}</time>
                    ${activities.map(({ locationName, services }) => `<span class="text-sm text-slate-700">
                        <strong>${h(locationName)}</strong> · ${services.map(h).join(' · ')}
                    </span>`).join('')}
                    ${bookingOpensOn > today ? `<span class="text-xs text-slate-600">Reservas desde el ${h(this.formatDay(bookingOpensOn))}</span>` : ''}
                </button></li>`;
            }).join('');
            return `<section aria-labelledby="salon-upcoming-heading" class="app-card grid gap-3 p-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <h2 id="salon-upcoming-heading" class="font-black">Próximas actividades</h2>
                    ${this.session.isManager ? '<button type="button" onclick="mobileApp.programActivity()" class="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white">Programar actividad</button>' : ''}
                </div>
                ${this.upcomingError ? `<p role="alert" class="text-sm text-red-800">${h(this.upcomingError)}</p>` : ''}
                ${dates ? `<ul class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">${dates}</ul>`
                    : this.upcomingError ? '' : '<p class="text-sm text-slate-600">No hay próximas actividades programadas.</p>'}
            </section>`;
        }

        render() {
            const body = this.error ? `<p role="alert" class="app-card p-4 text-red-800">${h(this.error)}</p>`
                : this.data ? this.renderAgenda(this.data) : '<p role="status" class="app-card p-4">Cargando turnos…</p>';
            const detail = this.day ? `<section id="salon-selected-day" aria-labelledby="salon-selected-day-heading" tabindex="-1" class="grid gap-3">
                <h2 id="salon-selected-day-heading" class="font-bold">Turnos del ${h(this.formatDay(this.day))}</h2>
                ${body}
            </section>` : '';
            shell('activations', 'Agendar', 'Agenda de servicios por punto de venta',
                iconButton('refresh', 'mobileApp.reload()', 'Actualizar'),
                `<div class="grid gap-4">${this.renderUpcoming()}${detail}</div>`);
        }

        renderAgenda(data) {
            const clock = new Intl.DateTimeFormat('es-EC', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil' });
            const labels = { HELD: 'Pendiente de pago', CONFIRMED: 'Pagado · Confirmado', IN_STORE: 'Reservado en tienda',
                ATTENDED: 'Atendido', NEEDS_SLOT: 'Requiere otro horario', INELIGIBLE: 'Compra fuera de la promoción' };
            if (!data.assignments.length) return '<p class="app-card p-4 text-slate-600">Ese día todavía no hay actividades programadas.</p>';
            return data.assignments.map(assignment => {
                const keys = assignment.serviceKeys || [assignment.serviceKey];
                const names = data.services.filter(service => keys.includes(service.key)).map(service => service.name);
                const slots = assignment.slots.map(slot => {
                    const records = slot.bookings.map(booking => {
                        const reference = booking.orderNumber ? `Pedido #${booking.orderNumber}`
                            : booking.invoice ? `Factura #${booking.invoice}` : 'Reserva de tienda';
                        const tone = booking.selectedTone == null ? '' : ` · Tono deseado ${booking.selectedTone}`;
                        const service = data.services.find(item => item.key === booking.serviceKey);
                        const end = service && new Date(new Date(slot.startsAt).getTime() + service.durationMinutes * 60_000);
                        const activity = service && end ? `${service.name} · Hasta ${clock.format(end)}` : '';
                        const items = [];
                        if (['IN_STORE', 'CONFIRMED'].includes(booking.status)) items.push(['ATTENDED', 'Marcar atendido']);
                        if (booking.status === 'IN_STORE') items.push(['CANCELLED', 'Cancelar reserva']);
                        return `<div class="grid gap-1 rounded-lg bg-white p-2 text-sm">
                            <strong>${h(booking.name || 'Cliente')}</strong>
                            ${activity ? `<span>${h(activity)}</span>` : ''}
                            <span>${h(reference)} · ${h(labels[booking.status] || booking.status)}${h(tone)}</span>
                            ${booking.phone ? `<span>${h(booking.phone)}</span>` : ''}
                            <div class="flex flex-wrap gap-3">
                              ${items.map(([status, text]) => `<button type="button" class="text-sm font-bold text-rose-700 underline"
                                onclick='mobileApp.setBookingStatus(${h(JSON.stringify(booking.id))}, ${h(JSON.stringify(status))})'>${text}</button>`).join('')}
                            </div>
                        </div>`;
                    }).join('');
                    return `<div class="space-y-2 rounded-xl bg-slate-50 p-3">
                      <div class="flex flex-wrap items-center justify-between gap-2"><strong class="text-sm">${clock.format(new Date(slot.startsAt))}</strong>
                      ${slot.open ? `<button type="button" class="rounded-lg bg-rose-100 px-3 py-1.5 text-sm font-bold text-rose-800"
                        onclick='mobileApp.book(${h(JSON.stringify(slot.id))})'>Agendar</button>` : ''}
                      </div>${records}</div>`;
                }).join('');
                return `<section class="app-card space-y-3 p-4">
                    <div class="flex flex-wrap items-start justify-between gap-3"><div>
                      <h2 class="font-black">${h(names.length === 1 ? names[0] : 'Agenda de actividades capilares')}</h2>
                      ${names.length > 1 ? `<p class="text-sm text-slate-700">${h(names.join(' · '))}</p>` : ''}
                      <p class="text-sm text-slate-600">${h(assignment.person)} · ${h(assignment.location)}</p>
                    </div>
                    ${data.canConfigure && assignment.shiftAvailable ? `<button type="button" class="text-sm font-bold text-rose-700 underline" onclick="mobileApp.configure(${Number(assignment.id)})">Editar horario</button>` : ''}
                    </div>
                    ${assignment.unavailable?.length ? `<p class="text-sm text-slate-700">No disponible · ${assignment.unavailable.map(pause => h(pause.starts + '–' + pause.ends)).join(' · ')}</p>` : ''}
                    ${!assignment.shiftAvailable ? '<p class="text-sm font-semibold text-amber-800">Cambió la asignación de Horarios. Revisa las reservas y contacta a los clientes afectados.</p>' : ''}
                    <div class="grid gap-2 md:grid-cols-2 xl:grid-cols-3">${slots}</div>
                </section>`;
            }).join('');
        }

        async configure(shiftId) {
            const data = this.data;
            if (!data?.canConfigure || !data.available.length) {
                await Swal.fire('Sin asignaciones disponibles', 'Primero asigna una impulsadora activa al punto de venta para esa fecha.', 'info');
                return;
            }
            const previous = data.assignments.find(item => item.id === shiftId);
            const enabled = previous ? (previous.serviceKeys || [previous.serviceKey])
                : data.services.filter(item => item.defaultForShift !== false).map(item => item.key);
            const select = 'class="w-full rounded-lg border border-slate-200 px-3 py-2"';
            const selected = (chosen, current) => chosen === current ? 'selected' : '';
            const pauseRow = (pause = {}) => `<div data-salon-pause class="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                <label>Desde<input data-start type="time" value="${h(pause.starts || '')}" ${select}></label>
                <label>Hasta<input data-end type="time" value="${h(pause.ends || '')}" ${select}></label>
                <button type="button" class="min-h-11 px-2 font-semibold text-rose-800" aria-label="Quitar bloque de no disponibilidad" data-remove>Quitar</button>
            </div>`;
            const result = await Swal.fire({
                title: 'Programar agenda',
                html: `<div class="grid gap-3 text-left text-sm">
                    <label>Impulsadora y punto de venta<select id="salon-shift" ${select}>
                      <option value="">Selecciona la asignación</option>
                      ${data.available.map(item => `<option value="${Number(item.id)}" ${selected(item.id, shiftId)}>${h(item.person)} · ${h(item.locationName)}</option>`).join('')}
                    </select></label>
                    <fieldset class="grid gap-2">
                      <legend class="mb-1 font-bold">Servicios en esta agenda</legend>
                      ${data.services.map(item => `<label class="flex items-center gap-2"><input type="checkbox" name="salon-services"
                        value="${h(item.key)}" ${enabled.includes(item.key) ? 'checked' : ''}> ${h(item.name)}</label>`).join('')}
                    </fieldset>
                    <label>Desde<input id="salon-from" type="time" value="${h(previous?.startTime || '10:00')}" ${select}></label>
                    <label>Hasta<input id="salon-to" type="time" value="${h(previous?.endTime || '19:00')}" ${select}></label>
                    <fieldset class="grid gap-2">
                      <legend class="mb-1 font-bold">Horarios de no disponibilidad</legend>
                      <div id="salon-pauses" class="grid gap-2">${(previous?.unavailable || []).map(pauseRow).join('')}</div>
                      <button id="salon-add-pause" type="button" class="min-h-11 justify-self-start font-bold text-rose-800 underline">Agregar bloque de comida o pausa</button>
                    </fieldset>
                    <p class="text-slate-600">Las citas empiezan como máximo a las 17:00 y deben terminar dentro del horario disponible.</p>
                </div>`,
                didOpen: popup => {
                    const list = popup.querySelector('#salon-pauses');
                    const add = popup.querySelector('#salon-add-pause');
                    add.disabled = list.children.length >= 6;
                    add.addEventListener('click', () => {
                        list.insertAdjacentHTML('beforeend', pauseRow());
                        list.lastElementChild.querySelector('[data-start]').focus();
                        add.disabled = list.children.length >= 6;
                    });
                    list.addEventListener('click', event => {
                        if (!event.target.closest('[data-remove]')) return;
                        event.target.closest('[data-salon-pause]').remove();
                        add.disabled = false;
                        add.focus();
                    });
                },
                showCancelButton: true, confirmButtonText: 'Guardar actividad', cancelButtonText: 'Cancelar', showLoaderOnConfirm: true,
                allowOutsideClick: () => !Swal.isLoading(),
                preConfirm: async () => {
                    const field = id => Swal.getPopup().querySelector(id).value;
                    try {
                        const keys = [...Swal.getPopup().querySelectorAll('input[name="salon-services"]:checked')].map(item => item.value);
                        if (!keys.length) throw new Error('Activa al menos un servicio.');
                        const unavailable = [...Swal.getPopup().querySelectorAll('[data-salon-pause]')].map(row => ({
                            starts: row.querySelector('[data-start]').value, ends: row.querySelector('[data-end]').value
                        }));
                        if (unavailable.some(pause => !pause.starts || !pause.ends)) throw new Error('Completa el inicio y fin de cada bloque.');
                        return await this.api({ action: 'assign', shiftId: Number(field('#salon-shift')),
                            day: this.day, keys, starts: field('#salon-from'), ends: field('#salon-to'), unavailable });
                    } catch (error) { Swal.showValidationMessage(error.message); }
                }
            });
            if (result.isConfirmed) await this.reload();
        }

        async book(slotId) {
            const assignment = this.data?.assignments.find(entry => entry.slots.some(slot => slot.id === slotId));
            const slot = assignment?.slots.find(item => item.id === slotId);
            const keys = slot?.availableServices ?? (slot?.open ? [assignment.serviceKey] : []);
            const choices = this.data?.services.filter(item => keys.includes(item.key)) || [];
            if (!choices.length) return;
            const policy = this.data.bookingPolicy;
            if (!policy) {
                await Swal.fire('Agenda desactualizada', 'Recarga la agenda para consultar las condiciones vigentes.', 'info');
                return;
            }
            const money = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' });
            const input = 'class="block w-full rounded-lg border border-slate-200 px-3 py-2"';
            const selectedService = popup => choices.find(item => item.key === popup.querySelector('#salon-book-service').value);
            const includesColor = service => service.needsTone ?? service.key !== 'hidratacion';
            const result = await Swal.fire({
                title: 'Agendar cita en tienda',
                html: `<div class="grid gap-3 text-left text-sm">
                    <label>Servicio<select id="salon-book-service" ${input}>
                      ${choices.map(item => `<option value="${h(item.key)}">${h(item.name)}</option>`).join('')}
                    </select></label>
                    <label>Nombre del cliente<input id="salon-name" maxlength="100" ${input}></label>
                    <label>Teléfono<input id="salon-phone" type="tel" maxlength="20" ${input}></label>
                    <label>Número de factura<input id="salon-invoice" type="text" maxlength="24" ${input}>
                      <span class="text-slate-600">Escribe la factura completa o al menos los últimos 4 dígitos.</span>
                    </label>
                    <p id="salon-minimum" class="font-bold"></p>
                    <details class="rounded-lg border border-slate-200 px-3 py-2">
                      <summary class="cursor-pointer font-semibold">Condiciones de la actividad</summary>
                      ${(policy.sections || []).map((section, index) => `<div class="mt-3" ${index === 4 ? 'id="salon-color-terms" hidden' : ''}>
                        <p class="font-bold">${h(section.title)}</p>
                        <ul class="list-disc pl-5">${section.items.map(item => `<li>${h(item)}</li>`).join('')}</ul>
                      </div>`).join('')}
                    </details>
                    <label class="flex items-start gap-2"><input id="salon-consent" type="checkbox"> El cliente aceptó estas condiciones.</label>
                </div>`,
                didOpen: popup => {
                    const update = () => {
                        const service = selectedService(popup);
                        const colorTerms = popup.querySelector('#salon-color-terms');
                        if (colorTerms) colorTerms.hidden = !includesColor(service);
                        popup.querySelector('#salon-consent').checked = false;
                        popup.querySelector('#salon-minimum').textContent = service.minimumCents > 0
                            ? `Compra mínima de ${money.format(service.minimumCents / 100)} en productos de ${service.brands.join(' o ')} antes de la atención.`
                            : 'Tinturación gratis con la compra del kit Andrerio. El tono se define en tienda.';
                    };
                    update();
                    popup.querySelector('#salon-book-service').addEventListener('change', update);
                },
                showCancelButton: true, confirmButtonText: 'Reservar', cancelButtonText: 'Cancelar', showLoaderOnConfirm: true,
                allowOutsideClick: () => !Swal.isLoading(),
                preConfirm: async () => {
                    const popup = Swal.getPopup();
                    try {
                        const service = selectedService(popup);
                        const invoice = popup.querySelector('#salon-invoice').value.trim();
                        if (!/^(?:\d{4,18}|\d{3}-\d{3}-\d{4,12})$/.test(invoice)) throw new Error('Ingresa el número de factura o al menos sus últimos cuatro dígitos.');
                        if (!popup.querySelector('#salon-consent').checked) throw new Error('Registra la aceptación del cliente.');
                        return await this.api({ action: 'book', slotId, serviceKey: service.key, invoice,
                            name: popup.querySelector('#salon-name').value, phone: popup.querySelector('#salon-phone').value,
                            termsVersion: policy.version,
                        });
                    } catch (error) { Swal.showValidationMessage(error.message); }
                }
            });
            if (result.isConfirmed) await this.reload();
        }

        async setBookingStatus(id, status) {
            const result = await Swal.fire({
                title: status === 'CANCELLED' ? 'Cancelar turno' : 'Confirmar atención',
                text: status === 'CANCELLED' ? 'El horario se libera para otra cita.' : 'Confirma que se verificó la compra requerida y se realizó el servicio en el punto de venta.',
                showCancelButton: true, confirmButtonText: 'Confirmar', cancelButtonText: 'Volver',
                showLoaderOnConfirm: true, allowOutsideClick: () => !Swal.isLoading(),
                preConfirm: async () => {
                    try { return await this.api({ action: 'booking-status', id, status }); }
                    catch (error) { Swal.showValidationMessage(error.message); }
                }
            });
            if (result.isConfirmed) await this.reload();
        }
    }

    class ShippingGuidesView extends BaseView {
        constructor() {
            super('nav');
            this.guideState = window.ShippingGuides.createState();
        }

        async load() {}

        render() {
            shell('nav', 'Crear Guías de Envío', 'Completa los datos y descarga tu guía en PDF.',
                '<a class="planner-icon-btn" href="navegacion.html" aria-label="Volver a Navegación"><span class="material-icons" aria-hidden="true">arrow_back</span></a>',
                window.ShippingGuides.markup(this.guideState));
            window.ShippingGuides.mount(this.guideState);
        }
    }

    class NavigationView extends BaseView {
        constructor() {
            super('nav');
        }

        async load() {}

        render() {
            const email = asText(this.session.user?.email, 'Usuario');
            shell('nav', 'Navegación', 'Datos, usuario e integraciones', iconButton('logout', 'mobileApp.logout()', 'Salir'), `
                <a class="navigation-tile app-card" href="guias-envio.html"><span class="navigation-icon" style="background:rgba(14,159,143,.16);color:#0E9F8F"><span class="material-icons" aria-hidden="true">local_shipping</span></span><span class="flex-1 min-w-0"><strong class="app-list-title block">Crear Guías de Envío</strong><span class="app-list-subtitle block">Formulario, vista previa y descarga en PDF</span></span><span class="material-icons text-slate-400" aria-hidden="true">chevron_right</span></a>
                ${this.session.isManager ? `<a class="navigation-tile app-card" href="retiros.html"><span class="navigation-icon" style="background:rgba(232,93,117,.16);color:#bc3452"><span class="material-icons">qr_code_scanner</span></span><span class="flex-1 min-w-0"><strong class="app-list-title block">Retiros</strong><span class="app-list-subtitle block">Verificar códigos y confirmar entregas</span></span><span class="pickup-nav-badge" data-pickup-badge hidden aria-hidden="true"></span><span class="material-icons text-slate-400">chevron_right</span></a>` : ''}
                ${this.session.isStoreUser ? `<a class="navigation-tile app-card" href="personal.html"><span class="navigation-icon" style="background:rgba(14,159,143,.16);color:#0E9F8F"><span class="material-icons">work_outline</span></span><span class="flex-1 min-w-0"><strong class="app-list-title block">Interno</strong><span class="app-list-subtitle block">Horario del personal interno</span></span><span class="material-icons text-slate-400">chevron_right</span></a>` : ''}
                ${this.session.isManager || this.session.isStoreUser ? '<a class="navigation-tile app-card" href="activaciones.html"><span class="navigation-icon"><span class="material-icons">event_available</span></span><span><strong class="app-list-title block">Agendar</strong><span class="app-list-subtitle block">Activaciones y reservas en tienda</span></span></a>' : ''}
                <button class="navigation-tile app-card" onclick="mobileApp.openData()">
                    <span class="navigation-icon" style="background:rgba(232,93,117,.16);color:#E85D75"><span class="material-icons">dataset</span></span>
                    <span class="flex-1 min-w-0"><strong class="app-list-title block">Datos</strong><span class="app-list-subtitle block">Personal, tiendas, categorías e interno</span></span>
                    <span class="material-icons text-slate-400">chevron_right</span>
                </button>
                <button class="navigation-tile app-card" onclick="mobileApp.profile()">
                    <span class="navigation-icon" style="background:rgba(17,24,39,.12);color:#111827"><span class="material-icons">account_circle</span></span>
                    <span class="flex-1 min-w-0"><strong class="app-list-title block">Usuario</strong><span class="app-list-subtitle block">${h(email)} - ${h(this.session.roleName)}</span></span>
                    <span class="material-icons text-slate-400">chevron_right</span>
                </button>
                ${this.session.isManager ? `<a class="navigation-tile app-card" href="proveedores-web.html"><span class="navigation-icon" style="background:rgba(14,159,143,.16);color:#0E9F8F"><span class="material-icons">link</span></span><span class="flex-1 min-w-0"><strong class="app-list-title block">Proveedores web</strong><span class="app-list-subtitle block">Enlaces y propuestas de horario</span></span><span class="material-icons text-slate-400">chevron_right</span></a>` : ''}
                ${this.session.isManager ? `<a class="navigation-tile app-card" href="ventas.html"><span class="navigation-icon" style="background:rgba(217,119,6,.15);color:#D97706"><span class="material-icons">point_of_sale</span></span><span class="flex-1 min-w-0"><strong class="app-list-title block">Ventas</strong><span class="app-list-subtitle block">Consolidado mensual de productos e impulsadoras</span></span><span class="material-icons text-slate-400">chevron_right</span></a>` : ''}
            `);
        }

        openData() {
            const staffHref = layoutMode === 'desktop' ? 'staff-list-mobile.html' : 'staff-list-mobile.html';
            const storeHref = layoutMode === 'desktop' ? 'store-list-mobile.html' : 'store-list-mobile.html';
            Swal.fire({
                title: 'Datos',
                html: `
                    <div class="grid gap-3">
                        <a class="navigation-tile compact app-card" href="${staffHref}"><span class="navigation-icon" style="background:rgba(232,93,117,.16);color:#E85D75"><span class="material-icons">campaign</span></span><span><strong class="block">Impulsadoras</strong><span class="text-sm text-slate-500">Personal de impulso y marcas</span></span></a>
                        <a class="navigation-tile compact app-card" href="${storeHref}"><span class="navigation-icon" style="background:rgba(14,159,143,.16);color:#0E9F8F"><span class="material-icons">storefront</span></span><span><strong class="block">Tiendas</strong><span class="text-sm text-slate-500">Locales, cupos y estado</span></span></a>
                    </div>`,
                showConfirmButton: false,
                showCloseButton: true
            });
        }

        profile() {
            Swal.fire({
                title: 'Usuario',
                html: `<p class="text-slate-500">${h(asText(this.session.user?.email, 'Usuario'))}</p><p class="font-bold">${h(this.session.roleName)}</p>`,
                showCancelButton: true,
                confirmButtonText: 'Cerrar sesión',
                cancelButtonText: 'Volver'
            }).then((result) => {
                if (result.isConfirmed) this.logout();
            });
        }
    }

    function start(view, options = {}) {
        setLayoutPreference(options.layout);
        if (window.StaffPlanner.getRoleId() === 5 && !['planner', 'store', 'internal', 'reports', 'sales', 'nav', 'shipping'].includes(view)) {
            window.location.href = 'index.html';
            return Promise.resolve(null);
        }
        if (window.StaffPlanner.getRoleId() === 3 && !['store', 'messages', 'planner', 'internal', 'pickups', 'nav', 'shipping', 'activations'].includes(view)) {
            window.location.href = 'calendario-tienda.html';
            return Promise.resolve(null);
        }
        const map = {
            planner: PlannerView,
            store: StoreMonthView,
            internal: InternalMonthView,
            messages: MessagesView,
            reports: ReportsView,
            sales: SalesView,
            pickups: PickupsView,
            activations: SalonActivationsView,
            shipping: ShippingGuidesView,
            nav: NavigationView
        };
        const Klass = map[view] || PlannerView;
        const instance = new Klass();
        return instance.init().catch((error) => {
            console.error(error);
            Swal.fire('Error', error.message || 'No se pudo cargar la vista', 'error');
        });
    }

    window.addEventListener('resize', refreshResponsiveLayout);

    window.MobileWeb = {
        start,
        helpers: { h, asText, asInt, dateKey, parseDate, prettyDate, monthLabel, storeBadge, miniChip }
    };
})(window);
