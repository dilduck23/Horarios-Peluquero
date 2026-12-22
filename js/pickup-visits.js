/* Horarios · autorizaciones por visita. La lista nunca recibe el código. */
window.PickupVisits = (() => {
    const names = { PARTIAL: 'Retiro parcial', TOTAL: 'Retiro completo', FINAL: 'Retiro final' };
    const states = { ACTIVE: 'Código vigente', VOID: 'Anulado', CONSUMED: 'Entregado' };
    const date = value => new Date(value).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'short', timeStyle: 'short' });
    const quantity = items => items.reduce((sum, line) => sum + line.quantity, 0);
    const title = (line, h) => h([line.title, line.variantTitle === 'Default Title' ? '' : line.variantTitle].filter(Boolean).join(' · '));
    function lines(items, h) {
        return items.map(line => '<div class="pv-line"><span>' + title(line, h) + '</span><b>× ' + h(line.quantity) + '</b></div>').join('');
    }
    function history(order, h) {
        if (!order.operations.length) return '';
        return '<details class="pv-history"><summary>Historial de retiros (' + order.operations.length + ')</summary>' +
            order.operations.map(op => '<article><strong>' + names[op.kind] + ' · ' + states[op.state] + '</strong>' +
                '<small>' + h(op.storeId === order.pickupLocation.id ? order.pickupLocation.name : op.storeId) + ' · ' + h(date(op.createdAt)) + ' · ' + h(op.issuedBy) + '</small>' +
                lines(op.items, h) + (op.closedAt ? '<small>' + h(date(op.closedAt)) + ' · ' + h(op.closedBy) + '</small>' : '') +
                (op.balance ? '<small>Pendientes al entregar · ' + quantity(op.balance) + '</small>' +
                    lines(op.balance.filter(line => line.quantity > 0), h) : '') + '</article>').join('') + '</details>';
    }
    function selector(order, h) {
        return order.items.map((line, index) => '<article><b>' + title(line, h) + '</b><small>SKU ' + h(line.sku || '—') +
            ' · Pedido ' + h(line.orderedQuantity) + ' · Entregado ' + h(line.deliveredQuantity) + ' · Pendiente ' + h(line.quantity) +
            (line.refundedQuantity ? ' · Reembolsado ' + h(line.refundedQuantity) : '') + '</small>' +
            (line.quantity ? '<div class="pv-counts" data-index="' + index + '"><label>Preparado en tienda<input type="number" inputmode="numeric" min="0" step="1" max="' +
                h(line.quantity) + '" value="0" data-prepared></label><label>Retirar ahora<input type="number" inputmode="numeric" min="0" step="1" max="0" value="0" data-now></label></div>' : '') + '</article>').join('');
    }
    function selection(popup, order) {
        const items = [];
        for (const row of popup.querySelectorAll('.pv-counts')) {
            const line = order.items[Number(row.dataset.index)];
            const prepared = row.querySelector('[data-prepared]').valueAsNumber;
            const field = row.querySelector('[data-now]');
            field.max = Number.isInteger(prepared) ? Math.min(line.quantity, prepared) : 0;
            const take = field.valueAsNumber;
            if (![prepared, take].every(n => Number.isInteger(n) && n >= 0) || prepared > line.quantity || take > prepared) {
                throw new Error('Revisa las cantidades de ' + line.title + '. El retiro no puede superar lo preparado ni lo pendiente.');
            }
            if (take) items.push({ lineItemId: line.id, quantity: take, prepared });
        }
        return items;
    }
    async function open(order, request, h, edit = false) {
        const active = order.operations.find(op => op.state === 'ACTIVE');
        const verify = !!active && !edit;
        const requestId = window.crypto.randomUUID();
        const version = { expectedVersion: order.operations.length, operationId: active?.id || null };
        let intent;
        const answer = await Swal.fire({
            title: (verify ? names[active.kind] : 'Retiro parcial o completo') + ' · #' + order.orderNumber,
            customClass: { popup: 'pickup-order-dialog' }, showCloseButton: true, showCancelButton: true,
            cancelButtonText: 'Volver', showLoaderOnConfirm: true, allowOutsideClick: () => !Swal.isLoading(),
            confirmButtonText: verify ? 'Confirmar entrega' : active ? 'Reemplazar código' : 'Generar código',
            html: '<div class="pv"><b>' + h(order.customerName) + '</b><small>' + h(order.pickupLocation.name) +
                ' · ' + h(order.remainingQuantity) + ' pendientes</small>' +
                (order.idNumber ? '<small>Identificación del titular · ' + h(order.idNumber) + '</small>' : '') +
                (order.authorizedPerson ? '<p>Retira ' + h(order.authorizedPerson) + '</p>' : '') +
                (verify ? '<article><b>Entrega autorizada</b>' + lines(active.items, h) +
                    '<small>Quedarán ' + (order.remainingQuantity - quantity(active.items)) + ' pendientes</small></article>' +
                    '<label class="pv-code">Código del cliente<input data-code maxlength="4" autocomplete="off" autocapitalize="characters"></label>' +
                    '<div class="pv-actions"><button type="button" data-edit>Modificar selección</button><button type="button" data-void>Anular retiro</button></div>' :
                    (active ? '<p>Al generar el nuevo código se invalidará el anterior.</p>' : '') + selector(order, h) +
                    '<button type="button" class="pv-rest" data-rest>Marcar todo el saldo listo para retirar</button>' +
                    '<div class="pv-summary" aria-live="polite"></div>') +
                '<label class="pickup-check"><input type="checkbox" data-verified><span>' +
                (verify ? 'Verifiqué la identidad y estoy entregando exactamente estos productos.' : 'Verifiqué las unidades preparadas en este local.') +
                '</span></label>' + history(order, h) + '</div>',
            didOpen(popup) {
                if (verify) {
                    for (const action of ['edit','void']) popup.querySelector('[data-' + action + ']').onclick = () => {
                        if (Swal.isLoading()) return;
                        intent = action;
                        Swal.close();
                    };
                    popup.querySelector('[data-code]').focus();
                } else {
                    const update = event => {
                        if (event?.target.matches('[data-now],[data-prepared]')) popup.querySelector('[data-verified]').checked = false;
                        const summary = popup.querySelector('.pv-summary');
                        try {
                            const count = quantity(selection(popup, order));
                            const left = order.remainingQuantity - count;
                            summary.textContent = count ? (left ? 'Retiro parcial' : order.deliveredQuantity ? 'Retiro final' : 'Retiro completo') +
                                ' · ' + count + ' ahora · ' + left + ' pendientes' : 'Selecciona las unidades a retirar.';
                        } catch (error) { summary.textContent = error.message; }
                    };
                    popup.querySelector('[data-rest]').onclick = () => {
                        for (const row of popup.querySelectorAll('.pv-counts')) {
                            const qty = order.items[Number(row.dataset.index)].quantity;
                            row.querySelector('[data-prepared]').value = qty;
                            row.querySelector('[data-now]').value = qty;
                        }
                        popup.querySelector('[data-verified]').checked = false;
                        update();
                    };
                    popup.addEventListener('input', update);
                    update();
                }
            },
            async preConfirm() {
                const popup = Swal.getPopup();
                try {
                    if (!popup.querySelector('[data-verified]').checked) throw new Error('Confirma la verificación del retiro.');
                    if (verify) {
                        const code = popup.querySelector('[data-code]').value.trim().toUpperCase();
                        if (code.length !== 4) throw new Error('Ingresa el código de cuatro caracteres.');
                        return await request('confirm', order.id, code, {
                            requestId, expectedVersion: order.pickupDeliveryVersion,
                            items: active.items.map(({ lineItemId, quantity }) => ({ lineItemId, quantity })),
                        });
                    }
                    const items = selection(popup, order);
                    if (!items.length) throw new Error('Selecciona al menos una unidad.');
                    return await request('authorize', order.id, undefined, { ...version, requestId, items, preparedVerified: true });
                } catch (error) { Swal.showValidationMessage(h(error.message)); return false; }
            },
        });
        if (intent === 'edit') return open(order, request, h, true);
        if (intent === 'void') {
            const cancel = await Swal.fire({ title: '¿Anular este retiro?', text: 'Se invalidará el código. Las unidades ya entregadas se conservan.',
                showCancelButton: true, cancelButtonText: 'Volver', confirmButtonText: 'Anular retiro', showLoaderOnConfirm: true,
                preConfirm: async () => {
                    try { return await request('void', order.id, undefined, version); }
                    catch (error) { Swal.showValidationMessage(h(error.message)); return false; }
                } });
            return cancel.isConfirmed ? 'Retiro anulado. El saldo se conserva.' : null;
        }
        if (!answer.isConfirmed) return null;
        if (!verify) return names[answer.value.kind] + ' autorizado. Aviso en cola para el cliente.';
        return answer.value.partialDelivery ? 'Retiro registrado. Pendientes: ' + answer.value.remainingQuantity + '.' : 'Pedido entregado.';
    }
    async function lookup(request, h) {
        const result = await Swal.fire({title: 'Historial de retiros', input: 'text', inputLabel: 'Número de pedido',
            inputAttributes: {inputmode:'numeric'}, showCancelButton:true, cancelButtonText:'Cancelar',
            confirmButtonText:'Consultar', showLoaderOnConfirm:true,
            preConfirm: async number => {
                const orderNumber = Number(number.trim().replace(/^#/, ''));
                if (!Number.isSafeInteger(orderNumber) || orderNumber<=0) return Swal.showValidationMessage('Ingresa un número de pedido válido.');
                try { return await request('history', undefined, undefined, {orderNumber}); }
                catch (error) { Swal.showValidationMessage(h(error.message)); return false; }
            }});
        if (result.isConfirmed) await Swal.fire({ title: 'Retiros del pedido',
            html:'<div class="pv">'+(history(result.value,h).replace('<details ', '<details open ') || 'Aún no hay retiros.')+'</div>',
            confirmButtonText:'Cerrar' });
    }
    return { open, selection, lookup };
})();
