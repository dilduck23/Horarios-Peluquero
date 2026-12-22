import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { randomUUID } from 'node:crypto';

const script = readFileSync(new URL('../js/pickup-visits.js', import.meta.url), 'utf8');
const order = { id:'o1', orderNumber:4321, pickupLocation:{id:'store', name:'Local de prueba'},
    customerName:'Cliente', remainingQuantity:2, deliveredQuantity:1, pickupDeliveryVersion:1,
    items:[{id:'l1',title:'Champú',quantity:2,deliveredQuantity:0,orderedQuantity:2},
           {id:'l2',title:'Plancha',quantity:0,deliveredQuantity:1,orderedQuantity:1}], operations:[] };

async function fixture(ops=[], edit=false) {
    const calls=[], fields={'[data-verified]':{},'[data-code]':{focus() {},value:' p2x8 '},'[data-edit]':{},'[data-void]':{},
        '[data-rest]':{},'[data-prepared]':{valueAsNumber:1},'[data-now]':{valueAsNumber:0},'.pv-summary':{}};
    const popup={querySelector:k=>fields[k],querySelectorAll:()=>[{dataset:{index:'0'},querySelector:k=>fields[k]}],addEventListener(){}};
    let opts;
    const Swal={getPopup:()=>popup,showValidationMessage:()=>{},fire:async o=>{opts=o;o.didOpen(popup);return {isConfirmed:false};}};
    const window={crypto:{randomUUID}};
    runInNewContext(script,{window,Swal});
    await window.PickupVisits.open({...order,operations:ops},async(...args)=>{calls.push(args);return true;},String,edit);
    return {opts,calls,fields};
}

test('Las unidades ya entregadas se muestran sin selector, el resto inicia en cero',async()=>{
    const {opts,fields}=await fixture();
    assert.equal(opts.html.match(/data-now/g).length,1);
    assert.match(opts.html,/Plancha/);
    assert.match(opts.html,/value="0" data-now/);
    assert.match(fields['.pv-summary'].textContent,/Selecciona/);
});
test('Selección válida, verificación del local y límites físicos',async()=>{
    const {opts,calls,fields}=await fixture();
    fields['[data-verified]'].checked=true;
    for(const n of [0,-1,0.5,2,NaN]) {
        fields['[data-now]'].valueAsNumber=n;
        assert.equal(await opts.preConfirm(),false);
    }
    fields['[data-now]'].valueAsNumber=1;
    fields['[data-verified]'].checked=false;
    assert.equal(await opts.preConfirm(),false);
    fields['[data-verified]'].checked=true;
    await opts.preConfirm();
    assert.equal(calls.length,1);
    assert.equal(calls[0][0],'authorize');
    assert.equal(calls[0][3].items[0].prepared,1);
    assert.equal(calls[0][3].items[0].lineItemId,'l1');
    assert.equal(calls[0][3].operationId,null);
});
const op={id:'visit',storeId:'store',issuedBy:'test',state:'ACTIVE',kind:'PARTIAL',createdAt:new Date().toISOString(),
    items:[{lineItemId:'l1',title:'Champú',quantity:1,prepared:2}]};
test('Al confirmar, únicamente se trasladan las cantidades de la autorización',async()=>{
    const {opts,calls,fields}=await fixture([op]);
    assert.doesNotMatch(opts.html,/data-now/);
    assert.match(opts.html,/Quedarán 1/);
    fields['[data-verified]'].checked=true;
    await opts.preConfirm();
    assert.equal(calls[0][0],'confirm');
    assert.equal(calls[0][2],'P2X8');
    assert.equal(calls[0][3].expectedVersion,1);
    assert.equal(calls[0][3].items[0].quantity,1);
    assert.equal(calls[0][3].items[0].prepared,undefined);
});
test('Al corregir, pide invalidar específicamente la operación vigente',async()=>{
    const {opts,calls,fields}=await fixture([op],true);
    assert.match(opts.html,/invalidará/);
    fields['[data-verified]'].checked=true;
    fields['[data-now]'].valueAsNumber=1;
    await opts.preConfirm();
    assert.equal(calls[0][3].operationId,op.id);
    assert.equal(calls[0][3].expectedVersion,1);
});
