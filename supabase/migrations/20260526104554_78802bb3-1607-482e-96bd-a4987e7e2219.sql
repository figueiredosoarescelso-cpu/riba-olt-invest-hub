UPDATE public.site_content
SET value = jsonb_set(
  value,
  '{cards}',
  (value->'cards')::jsonb #- '{2}' || jsonb_build_array((value->'cards'->2)) #- '{2}' 
)
WHERE key='project';