-- ==============================================================================
-- DESACTIVAR VERIFICACIÓN DE CUENTA EN SUPABASE
-- ==============================================================================
-- Instrucciones:
-- 1. Ve a tu Dashboard de Supabase: https://supabase.com/dashboard/project/wqjfviyurfllyfqyecss
-- 2. Entra a SQL Editor en el menú lateral izquierdo.
-- 3. Pega este script completo y haz clic en RUN.
--
-- Opcional (Recomendado):
-- En tu Dashboard ve a: Authentication -> Providers -> Email
-- Desactiva la casilla "Confirm email" y pulsa "Save".
-- ==============================================================================

-- 1. Confirmar inmediatamente todas las cuentas creadas hasta ahora
UPDATE auth.users 
SET email_confirmed_at = NOW() 
WHERE email_confirmed_at IS NULL;

-- 2. Crear función para auto-confirmar toda nueva cuenta creada
CREATE OR REPLACE FUNCTION public.auto_confirm_new_users()
RETURNS TRIGGER AS $$
BEGIN
    NEW.email_confirmed_at := COALESCE(NEW.email_confirmed_at, NOW());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Aplicar trigger en auth.users antes de insertar cada usuario
DROP TRIGGER IF EXISTS tr_auto_confirm_new_users ON auth.users;

CREATE TRIGGER tr_auto_confirm_new_users
    BEFORE INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_confirm_new_users();
