import {cartBase, quote, type Payment, type PriceItem} from './pricing';

/** A permanent Outlet mode with a separately controlled promotion. */
export type OutletSettings = {
 enabled:boolean;
 active:boolean;
 standardDiscount:number;
 applianceDiscount:number;
 startsOn:string|null;
 endsOn:string|null;
};
export const DEFAULT_OUTLET_SETTINGS:OutletSettings={
 enabled:true,active:true,standardDiscount:40,applianceDiscount:30,startsOn:null,endsOn:null
};
export const OUTLET_NOTICE = 'Los precios Outlet no son acumulables con regalos ni otras promociones';

// Clasificación por SKU: la familia de bebidas también contiene utensilios de estufa y repuestos.
const electricAppliances = new Set([52,56,57,66,67,69,73,74,75,140]);
const electronicAccessories = new Set([78,96]);
export function outletActive(settings:OutletSettings) { return settings.active; }
export function outletRate(id:string, settings:OutletSettings) {
 const match = /^RP-(\d{3})$/.exec(id);
 const sku = match ? Number(match[1]) : 0;
 if (!settings.active || sku < 1 || sku > 140 || electronicAccessories.has(sku)) return 0;
 return electricAppliances.has(sku) ? settings.applianceDiscount : settings.standardDiscount;
}
export const roundMoney = (value: number) => Math.round(value * 100) / 100;
export const outletPrice = (list: number, rate: number) => roundMoney(list * (100 - rate) / 100);
export function partitionCart(lines: PriceItem[], settings:OutletSettings) {
 const normal = lines.filter(line => !outletRate(line.id, settings));
 const outlet = lines.filter(line => outletRate(line.id, settings)).map(line => ({...line,basePrice:outletPrice(line.basePrice,outletRate(line.id,settings))}));
 return {normal,outlet};
}
export function checkoutQuote(normal: PriceItem[], outlet: PriceItem[], additional: number, payment: Payment, months: number) {
 if (!outlet.length) return quote(normal,additional,payment,months);
 const normalTotal = payment === 'cash' ? quote(normal,0,'cash',0).total : cartBase(normal);
 return {total:roundMoney(normalTotal+cartBase(outlet)),monthly:0,down:0};
}
