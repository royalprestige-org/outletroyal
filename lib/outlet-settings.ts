import 'server-only';
import {db} from '@/lib/catalog-db';
import type {OutletSettings} from '@/lib/outlet';

type OutletRow={
 enabled:boolean;active:boolean;
 standard_discount:number;appliance_discount:number;
 starts_on:string|null;ends_on:string|null;
};
export async function getOutletSettings():Promise<OutletSettings>{
 const row=await db().prepare(`
  SELECT enabled,standard_discount,appliance_discount,
    starts_on::text AS starts_on,ends_on::text AS ends_on,
    (enabled
      AND (starts_on IS NULL OR starts_on<=(now() AT TIME ZONE 'America/Mazatlan')::date)
      AND (ends_on IS NULL OR ends_on>=(now() AT TIME ZONE 'America/Mazatlan')::date)
    ) AS active
  FROM public.outlet_settings WHERE id=1
 `).first<OutletRow>();
 if(!row)throw new Error('Falta la configuración Outlet en el administrador.');
 return {
  enabled:row.enabled,active:row.active,
  standardDiscount:Number(row.standard_discount),
  applianceDiscount:Number(row.appliance_discount),
  startsOn:row.starts_on,endsOn:row.ends_on
 };
}
