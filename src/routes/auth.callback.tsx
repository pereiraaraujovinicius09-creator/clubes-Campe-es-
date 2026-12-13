import { createFileRoute, useNavigate, Link } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';

export const Route = createFileRoute('/auth/callback')({
  head: () => ({ meta: [
    { title: 'Confirmar acesso | Clube Campeão World' },
    { name: 'description', content: 'Confirmação segura do seu acesso ao Clube Campeão World.' },
    { property: 'og:title', content: 'Confirmar acesso | Clube Campeão World' },
    { property: 'og:description', content: 'Confirme seu acesso e continue sua jornada.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: AuthCallback,
});
export function AuthCallback() {
  const { ready, user, error, recovery } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (ready && user && !error) void navigate({ to: recovery ? '/reset-password' : '/', replace: true }); }, [ready, user, error, recovery, navigate]);
  return <main className="tc-entry"><h1>{!ready?"Confirmando acesso…":error||!user?"Acesso não concluído":"Acesso confirmado"}</h1>{ready&&(!user||error)&&<><p>{error??"Link expirado ou já utilizado."}</p><Link to="/auth">Voltar para entrar</Link></>}</main>;
}
