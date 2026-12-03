-- Permanent Outlet purchase mode; its promotions are independently managed.
-- Optional dates are inclusive calendar dates in Baja California Sur.
CREATE TABLE IF NOT EXISTS public.outlet_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id=1),
  enabled boolean NOT NULL DEFAULT true,
  standard_discount smallint NOT NULL DEFAULT 40 CHECK (standard_discount BETWEEN 0 AND 80),
  appliance_discount smallint NOT NULL DEFAULT 30 CHECK (appliance_discount BETWEEN 0 AND 80),
  starts_on date,
  ends_on date,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT outlet_dates_ordered CHECK (starts_on IS NULL OR ends_on IS NULL OR starts_on <= ends_on)
);
ALTER TABLE public.outlet_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.outlet_settings FROM public,anon,authenticated;
GRANT ALL ON public.outlet_settings TO service_role;
INSERT INTO public.outlet_settings(id,enabled,standard_discount,appliance_discount,starts_on,ends_on)
VALUES (1,true,40,30,NULL,NULL) ON CONFLICT (id) DO NOTHING;
