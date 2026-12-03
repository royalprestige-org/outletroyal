import {db,requireAdmin,responseError} from '@/lib/catalog-db';
import {getOutletSettings} from '@/lib/outlet-settings';

export async function GET(){
 if(!await requireAdmin())return Response.json({error:'Acceso administrativo requerido.'},{status:401});
 try{return Response.json({settings:await getOutletSettings()},{headers:{'Cache-Control':'private,no-store'}})}
 catch(error){return responseError(error)}
}

function dateOrNull(value:unknown):string|null|undefined{
 if(value===null||value==='')return null;
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return undefined;
 const parsed=new Date(value+'T12:00:00.000Z');
 return !Number.isNaN(parsed.getTime())&&parsed.toISOString().slice(0,10)===value?value:undefined;
}

export async function PUT(request:Request){
 if(!await requireAdmin())return Response.json({error:'Acceso administrativo requerido.'},{status:401});
 try{
  const origin=request.headers.get('origin');
  if(origin){
   const host=new URL(request.url).host,forwarded=request.headers.get('x-forwarded-host');
   if(![host,forwarded].includes(new URL(origin).host))
    return Response.json({error:'Origen no permitido.'},{status:403});
  }
  const input=await request.json() as Record<string,unknown>;
  const enabled=input.enabled;
  const standard=Number(input.standardDiscount),appliance=Number(input.applianceDiscount);
  const startsOn=dateOrNull(input.startsOn),endsOn=dateOrNull(input.endsOn);
  if(typeof enabled!=='boolean'||!Number.isInteger(standard)||standard<1||standard>80||
     !Number.isInteger(appliance)||appliance<1||appliance>80||
     startsOn===undefined||endsOn===undefined||
     startsOn!==null&&endsOn!==null&&startsOn>endsOn)
   return Response.json({error:'Revisa los porcentajes (1–80%) y la vigencia.'},{status:400});
  await db().prepare(`
    UPDATE public.outlet_settings
       SET enabled=?,standard_discount=?,appliance_discount=?,
           starts_on=?::date,ends_on=?::date,updated_at=now()
     WHERE id=1
  `).bind(enabled,standard,appliance,startsOn,endsOn).run();
  return Response.json({ok:true,settings:await getOutletSettings()},{headers:{'Cache-Control':'private,no-store'}});
 }catch(error){
  if(error instanceof SyntaxError)return Response.json({error:'Solicitud inválida.'},{status:400});
  return responseError(error);
 }
}
