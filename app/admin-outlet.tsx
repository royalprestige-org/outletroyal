'use client';
import {useCallback,useEffect,useState} from 'react';
import {CalendarDays,CheckCircle2,Percent,Save,Settings2} from 'lucide-react';
import type {OutletSettings} from '@/lib/outlet';

type Editable=Pick<OutletSettings,'enabled'|'standardDiscount'|'applianceDiscount'|'startsOn'|'endsOn'>;
const dateText=(value:string|null)=>value||'';
const rangeLabel=(s:OutletSettings)=>{
 if(!s.enabled)return 'Promoción pausada';
 if(!s.active)return 'Fuera de vigencia';
 return 'Descuentos activos';
};
export default function AdminOutlet(){
 const [saved,setSaved]=useState<OutletSettings|null>(null);
 const [draft,setDraft]=useState<Editable|null>(null);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const [error,setError]=useState(''),[message,setMessage]=useState('');
 const load=useCallback(async()=>{
  const response=await fetch('/api/admin/outlet',{cache:'no-store'});
  const data=await response.json() as {settings?:OutletSettings;error?:string};
  if(!response.ok||!data.settings)throw new Error(data.error||'No se pudo cargar la configuración Outlet.');
  setSaved(data.settings);
  setDraft({
   enabled:data.settings.enabled,standardDiscount:data.settings.standardDiscount,
   applianceDiscount:data.settings.applianceDiscount,startsOn:data.settings.startsOn,
   endsOn:data.settings.endsOn
  });
 },[]);
 useEffect(()=>{void load().catch(e=>setError((e as Error).message)).finally(()=>setLoading(false))},[load]);
 const update=<K extends keyof Editable>(key:K,value:Editable[K])=>{
  setDraft(current=>current?{...current,[key]:value}:current);
  setError('');setMessage('');
 };
 const changed=draft&&saved&&(
  draft.enabled!==saved.enabled||draft.standardDiscount!==saved.standardDiscount||
  draft.applianceDiscount!==saved.applianceDiscount||draft.startsOn!==saved.startsOn||
  draft.endsOn!==saved.endsOn);
 const valid=draft&&Number.isInteger(draft.standardDiscount)&&draft.standardDiscount>=1&&draft.standardDiscount<=80&&
  Number.isInteger(draft.applianceDiscount)&&draft.applianceDiscount>=1&&draft.applianceDiscount<=80&&
  (!draft.startsOn||!draft.endsOn||draft.startsOn<=draft.endsOn);
 async function save(){
  if(!draft||!valid||busy)return;
  setBusy(true);setError('');setMessage('');
  try{
   const response=await fetch('/api/admin/outlet',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft)});
   const data=await response.json() as {settings?:OutletSettings;error?:string};
   if(!response.ok||!data.settings)throw new Error(data.error||'No se pudieron guardar los cambios.');
   setSaved(data.settings);setDraft({
    enabled:data.settings.enabled,standardDiscount:data.settings.standardDiscount,
    applianceDiscount:data.settings.applianceDiscount,startsOn:data.settings.startsOn,endsOn:data.settings.endsOn
   });
   setMessage('Configuración guardada. La vitrina y el cotizador utilizan estos valores desde ahora.');
  }catch(e){setError((e as Error).message)}finally{setBusy(false)}
 }
 return <section className="outlet-settings-panel">
  <header className="outlet-settings-intro"><div><h2>Promociones Outlet</h2><p>Elige cuándo ofrecer descuentos. La modalidad de compra seguirá visible en la vitrina.</p></div>{saved&&<span className={saved.active?'outlet-status active':'outlet-status'}>{rangeLabel(saved)}</span>}</header>
  {loading?<div className="outlet-settings-card">Cargando configuración…</div>:!draft?<p className="outlet-settings-error">{error||'Sin configuración disponible.'}</p>:<>
   <div className="outlet-settings-card">
    <label className="outlet-settings-toggle">
     <span className="outlet-settings-copy"><strong>Descuentos Outlet</strong><small>Activa o pausa la promoción sin cambiar código ni publicar otra versión.</small></span>
     <input type="checkbox" checked={draft.enabled} onChange={e=>update('enabled',e.target.checked)} disabled={busy} aria-label="Activar descuentos Outlet"/>
     <span className="outlet-toggle-track" aria-hidden="true"/>
    </label>
    <div className="outlet-settings-divider"/>
    <div className="outlet-settings-rates">
     <label><span>Artículos participantes</span><div className="outlet-percent-field"><input type="number" min={1} max={80} step={1} value={draft.standardDiscount} disabled={busy} onChange={e=>update('standardDiscount',Number(e.target.value))}/><Percent size={17}/></div><small>Descuento general</small></label>
     <label><span>Equipos eléctricos</span><div className="outlet-percent-field"><input type="number" min={1} max={80} step={1} value={draft.applianceDiscount} disabled={busy} onChange={e=>update('applianceDiscount',Number(e.target.value))}/><Percent size={17}/></div><small>Descuento específico</small></label>
    </div>
    <p className="outlet-settings-note">Se respetan los artículos participantes y las exclusiones actuales. Outlet es para pago de contado o tarjeta en una exhibición, sin MSI ni regalos.</p>
    <details className="outlet-dates">
     <summary><CalendarDays size={18}/> Programar vigencia <span>Opcional</span></summary>
     <div className="outlet-dates-fields">
      <label>Desde<input type="date" disabled={busy} value={dateText(draft.startsOn)} onChange={e=>update('startsOn',e.target.value||null)}/></label>
      <label>Hasta<input type="date" disabled={busy} min={dateText(draft.startsOn)||undefined} value={dateText(draft.endsOn)} onChange={e=>update('endsOn',e.target.value||null)}/></label>
     </div>
     <p>Deja las fechas vacías para mantener la promoción activa indefinidamente. Los días se calculan en horario de Baja California Sur y el último día es inclusivo.</p>
     <button type="button" className="outlet-clear-dates" disabled={busy||(!draft.startsOn&&!draft.endsOn)} onClick={()=>setDraft(d=>d?{...d,startsOn:null,endsOn:null}:d)}>Quitar vigencia</button>
    </details>
    {error&&<p className="outlet-settings-error" role="alert">{error}</p>}
    {message&&<p className="outlet-settings-success" role="status"><CheckCircle2 size={17}/>{message}</p>}
    <div className="outlet-settings-actions"><button type="button" disabled={busy||!changed||!valid} onClick={()=>void save()}><Save size={17}/>{busy?'Guardando…':'Guardar configuración'}</button><small>Las condiciones y porcentajes se validan también al calcular la cotización.</small></div>
   </div>
   <div className="outlet-settings-footer"><Settings2 size={16}/><span>La vitrina mantiene visibles Compra Tradicional y Compra Outlet. Si pausas la promoción o vence su plazo, Outlet mostrará su estado sin ofrecer descuentos expirados.</span></div>
  </>}
 </section>;
}
