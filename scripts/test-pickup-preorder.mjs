import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

function view() {
    const source = readFileSync(new URL('../js/mobile-web-app.js', import.meta.url), 'utf8');
    const start = source.indexOf('class PickupsView extends BaseView');
    const end = source.indexOf('class SalesView extends BaseView', start);
    let modal;
    let popup;
    let markup;
    let calls = 0;
    const FixedDate = class extends Date {
        constructor(...args) { super(...(args.length ? args : ['2026-11-24T15:00:00Z'])); }
        static now() { return Date.parse('2026-11-24T15:00:00Z'); }
    };
    const Class = runInNewContext(`${source.slice(start, end)}\nPickupsView`, {
        BaseView: class { constructor() { this.session = { isManager: true }; } },
        window: { location: { hostname: 'localhost', origin: 'http://localhost:3001' }, crypto: { randomUUID: () => 'request_0000000001' } },
        document: { querySelectorAll: () => [] },
        Date: FixedDate,
        officialClock: { offsetMs: 0 },
        h: (value) => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'),
        pickupImageUrl: () => '',
        shell: (_active, _title, _subtitle, _actions, content) => { markup = content; },
        Swal: { isVisible: () => false, getPopup: () => popup, fire: async (options) => { modal = options; calls++; return { isConfirmed: false }; } },
    });
    const app = new Class();
    app.pending = [{ id: 'preorder', orderNumber: 99, customerName: 'Prueba',
        createdAt: '2026-11-24T15:00Z', pickupLocation: { name: 'Tienda' },
        isPreorder: true, fulfillmentNotBefore: '2026-11-26T15:00Z', pickupDateBlocked: true,
        readyToDeliver: true, canMarkReady: true, hasPickupCode: true,
        items: [{ title: 'Shampoo Black Friday', sku: 'BF01', quantity: 3 }],
    }];
    return { app, modal: () => modal, markup: () => markup, calls: () => calls, setPopup: (value) => { popup = value; } };
}

test('future preorders show products for separation without any code input or confirmation', async () => {
    const f = view();
    await f.app.openPickup(0);
    assert.equal(f.modal().showConfirmButton, false);
    assert.match(f.modal().html, /Precompra/);
    assert.match(f.modal().html, /Productos para separar/);
    assert.match(f.modal().html, /Shampoo Black Friday/);
    assert.match(f.modal().html, /BF01/);
    assert.match(f.modal().html, /26 nov 2026/);
    assert.doesNotMatch(f.modal().html, /id="pickup-dialog-code-input"|id="pickup-dialog-verified"/);
});

test('preorder list remains clickable and shows its tag, release date and locked state', () => {
    const f = view();
    f.app.render();
    assert.match(f.markup(), /Precompra/);
    assert.match(f.markup(), /Retiro desde:/);
    assert.match(f.markup(), /Retiro bloqueado/);
    assert.match(f.markup(), /mobileApp.openPickup\(0\)/);
});

test('the frontend blocks early readiness even when a stale API claims it is ready', async () => {
    const f = view();
    await f.app.markPickupReady(0);
    assert.equal(f.calls(), 0);
    delete f.app.pending[0].pickupDateBlocked;
    await f.app.openPickup(0);
    assert.equal(f.modal().showConfirmButton, false);
});

test('released preorders retain the tag and enable normal code verification', async () => {
    const f = view();
    Object.assign(f.app.pending[0], { pickupDateBlocked: false, fulfillmentNotBefore: '2026-11-23T15:00Z' });
    await f.app.openPickup(0);
    assert.equal(f.modal().showConfirmButton, true);
    assert.match(f.modal().html, /Precompra/);
    assert.match(f.modal().html, /Productos a entregar/);
    assert.match(f.modal().html, /id="pickup-dialog-code-input"/);
    assert.match(f.modal().html, /id="pickup-dialog-verified"/);
});

test('regular paid pickups preserve their existing ready and delivery actions', async () => {
    const f = view();
    Object.assign(f.app.pending[0], { isPreorder: false, pickupDateBlocked: false, fulfillmentNotBefore: null });
    await f.app.openPickup(0);
    assert.equal(f.modal().showConfirmButton, true);
    assert.doesNotMatch(f.modal().html, /pickup-preorder-notice/);
    assert.match(f.modal().html, /id="pickup-dialog-code-input"/);
});

test('partial collection shows remaining quantities and keeps previously delivered lines visible', async () => {
    const f = view();
    Object.assign(f.app.pending[0], { pickupDateBlocked: false, fulfillmentNotBefore: null,
        pickupDeliveryVersion: 1, deliveredQuantity: 1, remainingQuantity: 2,
        items: [{ id: 'line', title: 'Shampoo', quantity: 2, deliveredQuantity: 1 }, { id: 'done', title: 'Mascarilla', quantity: 0, deliveredQuantity: 1 }] });
    await f.app.openPickup(0);
    assert.match(f.modal().html, /Retirar hoy/);
    assert.match(f.modal().html, /Entregado: 1 · Pendiente: 2/);
    assert.match(f.modal().html, /max="2"/);
    assert.match(f.modal().html, /max="0"[^>]*disabled/);
    f.app.render();
    assert.match(f.markup(), /Retiro parcial · 2 pendientes/);
});

test('selection summary states what is delivered today and what stays pending', () => {
    const f = view();
    const summary = { textContent: '', classList: { add() {}, remove() {} } };
    const inputs = [{ dataset: { pickupLine: 'line' }, value: '1' }, { dataset: { pickupLine: 'mask' }, value: '0' }];
    const popup = { querySelectorAll: () => inputs, querySelector: () => summary };
    f.app.updatePickupSelection(popup, [{ id: 'line', quantity: 3 }, { id: 'mask', quantity: 1 }]);
    assert.match(summary.textContent, /Entregarás 1 unidad · Quedarán 3 pendientes/);
    assert.match(summary.textContent, /mismo código/);
    for (const value of ['-1', '1.5', '4', '', '0']) {
        inputs[0].value = value;
        assert.throws(() => f.app.pickupSelection(popup, [{ id: 'line', quantity: 3 }, { id: 'mask', quantity: 1 }]));
    }
});

test('verification submits selected quantities, the snapshot version and a stable retry key', async () => {
    const f = view();
    Object.assign(f.app.pending[0], { pickupDateBlocked: false, fulfillmentNotBefore: null,
        pickupDeliveryVersion: 0, items: [{ id: 'line', title: 'Shampoo', quantity: 3 }] });
    await f.app.openPickup(0);
    f.setPopup({ querySelectorAll: () => [{ dataset: { pickupLine: 'line' }, value: '1' }],
        querySelector: (selector) => selector === '#pickup-dialog-code-input' ? { value: 'B3S2' } : { checked: true } });
    const requests = [];
    f.app.requestPickup = async (...args) => { requests.push(JSON.parse(JSON.stringify(args))); return { partialDelivery: true }; };
    await f.modal().preConfirm();
    await f.modal().preConfirm();
    assert.deepEqual(requests[0], ['confirm', 'preorder', 'B3S2', {
        items: [{ lineItemId: 'line', quantity: 1 }], requestId: 'request_0000000001', expectedVersion: 0
    }]);
    assert.deepEqual(requests[1], requests[0]);
    assert.equal(f.app.pending[0].items[0].quantity, 3);
});

function uberView(extra={}) {
    const f = view();
    Object.assign(f.app.pending[0], {
        deliveryMethod: 'uber', authorizedPerson: 'Motorizado Uber', pickupDeliveryVersion: 0,
        pickupDateBlocked: false, isPreorder: false, fulfillmentNotBefore: null, totalPrice: 10,
        canMarkReady: true, readyToDeliver: false,
        autoReadyAt: '2026-11-24T15:30Z', uberOpen: true, uberRemainingMs: 1800000,
        receivedAt: Date.parse('2026-11-24T15:00Z'), uberShiftEnd: '2026-11-24T22:30Z',
        items: [{id:'a',title:'Champú',quantity:2,totalPrice:10},{id:'b',title:'Obsequio',quantity:1,totalPrice:0}],
        ...extra,
    });
    return f;
}

test('Uber usa tarjeta negra y una sola acción para confirmar preparación y facturación', async () => {
    const f=uberView({ billingName: 'Tienda <prueba>', storeWhatsAppMissing: true });
    f.app.render();
    assert.match(f.markup(),/Uber Express/);
    assert.match(f.markup(),/pickup-uber-card/);
    assert.match(f.markup(),/Preparar y facturar/);
    assert.match(f.markup(),/Factura en PCGN/);
    assert.doesNotMatch(f.markup(),/Por facturar|Falta factura/);
    assert.match(f.markup(),/data-uber-remaining="1800000"/);
    assert.doesNotMatch(f.markup(),/Añadir más tiempo/);
    await f.app.openPickup(0);
    assert.equal(f.modal().confirmButtonText,'Listo para el retiro');
    assert.match(f.modal().html,/confirmas la facturación/);
    assert.doesNotMatch(f.modal().html,/Registrar factura|Factura pendiente/);
    assert.match(f.modal().html,/Motorizado Uber/);
    assert.match(f.modal().html,/Falta configurar el WhatsApp/);
    assert.match(f.modal().html,/Tienda &lt;prueba&gt;/);
    assert.doesNotMatch(f.modal().html,/data-pickup-line|id="pickup-dialog-code-input"/);
});

test('Uber solo permite marcar listo con datos completos dentro del horario', async () => {
    const f=uberView();
    await f.app.openPickup(0);
    assert.equal(f.modal().confirmButtonText,'Listo para el retiro');
    Object.assign(f.app.pending[0],{canMarkReady:false,customerDetailsPending:true});
    await f.app.openPickup(0);
    assert.equal(f.modal().showConfirmButton,false);
    assert.match(f.modal().html,/Separa los productos/);
    Object.assign(f.app.pending[0],{customerDetailsPending:false,uberOpen:false});
    await f.app.openPickup(0);
    assert.equal(f.modal().showConfirmButton,false);
    assert.match(f.modal().html,/data-end="0"/);
});

test('El código de Uber confirma solo el pedido completo con obsequios', async () => {
    const f=uberView({ canMarkReady:false, readyToDeliver:true, hasPickupCode:true, autoReadyAt:null });
    f.app.render();
    assert.match(f.markup(),/Verifica el código del motorizado/);
    assert.doesNotMatch(f.markup(),/Factura en PCGN/);
    await f.app.openPickup(0);
    assert.match(f.modal().html,/Código que presenta el motorizado/);
    assert.doesNotMatch(f.modal().html,/data-pickup-line|Retirar hoy/);
    f.setPopup({ querySelector: selector => selector === '#pickup-dialog-code-input' ? {value:'B3S2'} : {checked:true} });
    let payload;
    f.app.requestPickup = async (...args) => {payload=JSON.parse(JSON.stringify(args));};
    await f.modal().preConfirm();
    assert.deepEqual(payload[3].items,[{lineItemId:'a',quantity:2},{lineItemId:'b',quantity:1}]);
});

test('Uber muestra el método y el total en la tarjeta y reserva el detalle para la tienda al abrir', async () => {
    const f = uberView({
        billingName:'Salón <Ejemplo>', billingDocument:'0012345678001', idNumber:'OTRO-DOCUMENTO',
        phone:'0900000000', email:'sala@example.invalid', billingAddress:'Av. Ejemplo 123',
        paymentDetails:{method:'payphone',label:'PayPhone',amount:10,authorizationCode:'000719'},
        totalTax:1.3, totalDiscount:1.5, paymentDiscountAmount:0.5,
        items:[{title:'Tinte',sku:'P1',quantity:2,variantTitle:'Caja x6',presentacionLabel:'Caja x6',packFactor:6,netPaidTotal:10,totalPrice:12},
            {title:'Oxigenta',sku:'G1',quantity:2,isGift:true,netPaidTotal:0}],
    });
    f.app.render();
    assert.match(f.markup(),/PayPhone · \$10,00/);
    assert.doesNotMatch(f.markup(),/000719|0012345678001|Salón|OTRO-DOCUMENTO/);
    await f.app.openPickup(0);
    const {html} = f.modal();
    assert.match(html,/Caja x6 · 12 unidades · SKU P1/);
    assert.match(html,/\$5,00 c\/u/);
    assert.match(html,/Obsequio/);
    assert.match(html,/Descuentos incluidos<\/dt><dd>\$2,00/);
    assert.match(html,/IVA incluido<\/dt><dd>\$1,30/);
    assert.match(html,/Autorización<\/dt><dd>#000719/);
    assert.match(html,/Salón &lt;Ejemplo&gt;/);
    assert.match(html,/0012345678001/);
    assert.match(html,/sala@example.invalid/);
    assert.match(html,/Av. Ejemplo 123/);
    assert.doesNotMatch(html,/OTRO-DOCUMENTO|\$12,00|<Ejemplo>/);
    assert.equal(f.modal().confirmButtonText,'Listo para el retiro');
});

test('Uber distingue el saldo, la captura PayPal y la referencia del depósito sin inventar una autorización', async () => {
    const f=uberView({ paymentDetails:{method:'paypal',label:'PayPal',amount:8,walletApplied:2,captureId:'CAP-012'},
        readyToDeliver:true,canMarkReady:false,hasPickupCode:true });
    await f.app.openPickup(0);
    assert.match(f.modal().html,/Captura<\/dt><dd>#CAP-012/);
    assert.match(f.modal().html,/Saldo a favor<\/dt><dd>\$2,00/);
    assert.doesNotMatch(f.modal().html,/Autorización|<details [^>]+ open>/);
    f.app.pending[0].paymentDetails={method:'bank_transfer',label:'Transferencia bancaria',amount:10,
        depositNumber:'001234',depositDate:'23/12/2026',numberSource:'Banco',dateSource:'Comprobante'};
    await f.app.openPickup(0);
    assert.match(f.modal().html,/Depósito \(banco\)<\/dt><dd>#001234/);
    assert.match(f.modal().html,/Fecha de depósito \(comprobante\)<\/dt><dd>23\/12\/2026/);
    assert.match(f.modal().html,/Dirección fiscal<\/dt><dd>No registrada/);
});

test('Con datos pendientes muestra productos y pago sin habilitar la entrega ni revelar datos provisionales', async () => {
    const f=uberView({customerDetailsPending:true,canMarkReady:true,billingName:'PROVISIONAL',idNumber:'PROVISIONAL',
        paymentDetails:{method:'payphone',label:'PayPhone',amount:10,authorizationCode:null}});
    await f.app.openPickup(0);
    assert.equal(f.modal().showConfirmButton,false);
    assert.match(f.modal().html,/Faltan datos para facturar/);
    assert.match(f.modal().html,/No disponible/);
    assert.match(f.modal().html,/Champú/);
    assert.doesNotMatch(f.modal().html,/PROVISIONAL|<summary>Datos para facturar/);
});
