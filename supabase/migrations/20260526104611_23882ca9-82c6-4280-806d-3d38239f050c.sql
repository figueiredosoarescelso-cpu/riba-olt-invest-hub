UPDATE public.site_content
SET value = jsonb_set(value, '{cards}', jsonb_build_array(
  value->'cards'->0,
  value->'cards'->1,
  jsonb_build_object(
    'title','Planta de Loteamento',
    'body','Lotes com dimensão variada, entre 320 a 507 m2',
    'image','https://idmwiscdeqljjpavaybz.supabase.co/storage/v1/object/public/site-images/project-3-1779792061256.png'
  ),
  jsonb_build_object(
    'title','Exemplos do que pode fazer com o seu terreno',
    'body','Prédios de Habitação e Comércio até 4 pisos',
    'image','https://idmwiscdeqljjpavaybz.supabase.co/storage/v1/object/public/site-images/project-2-1779716512464.png'
  )
))
WHERE key='project';