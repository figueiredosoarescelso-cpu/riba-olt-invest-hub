
-- 1. Lead input validation via CHECK constraints (immutable - char_length is fine)
ALTER TABLE public.leads
  ADD CONSTRAINT leads_nome_len CHECK (char_length(nome) BETWEEN 1 AND 200),
  ADD CONSTRAINT leads_email_len CHECK (char_length(email) BETWEEN 3 AND 255),
  ADD CONSTRAINT leads_email_fmt CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  ADD CONSTRAINT leads_telefone_len CHECK (char_length(telefone) BETWEEN 3 AND 40),
  ADD CONSTRAINT leads_mensagem_len CHECK (mensagem IS NULL OR char_length(mensagem) <= 2000),
  ADD CONSTRAINT leads_valor_len CHECK (valor IS NULL OR char_length(valor) <= 100);

-- Tighten the public INSERT policy to include validation (defense in depth)
DROP POLICY IF EXISTS "Anyone can submit a lead" ON public.leads;
CREATE POLICY "Anyone can submit a lead"
  ON public.leads
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(nome) BETWEEN 1 AND 200
    AND char_length(email) BETWEEN 3 AND 255
    AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    AND char_length(telefone) BETWEEN 3 AND 40
    AND (mensagem IS NULL OR char_length(mensagem) <= 2000)
  );

-- 2. Remove the auto-admin trigger on first signup (privilege escalation risk)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS handle_first_user_admin_trigger ON auth.users;
DROP FUNCTION IF EXISTS public.handle_first_user_admin() CASCADE;

-- 3. Prevent deletion of the last admin
CREATE OR REPLACE FUNCTION public.prevent_last_admin_removal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (TG_OP = 'DELETE' AND OLD.role = 'admin') THEN
    IF (SELECT count(*) FROM public.user_roles WHERE role = 'admin') <= 1 THEN
      RAISE EXCEPTION 'Cannot remove the last admin';
    END IF;
  ELSIF (TG_OP = 'UPDATE' AND OLD.role = 'admin' AND NEW.role <> 'admin') THEN
    IF (SELECT count(*) FROM public.user_roles WHERE role = 'admin') <= 1 THEN
      RAISE EXCEPTION 'Cannot demote the last admin';
    END IF;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS prevent_last_admin_removal_trg ON public.user_roles;
CREATE TRIGGER prevent_last_admin_removal_trg
  BEFORE DELETE OR UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_last_admin_removal();

-- 4. Restrict EXECUTE on has_role to roles that actually need it (used in RLS as authenticated)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
