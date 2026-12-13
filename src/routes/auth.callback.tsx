import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { ProgressLoading } from '@/components/ui/progress-loading';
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
  if(!ready||user&&!error)return <ProgressLoading title="CONFIRMANDO ACESSO" description="Validando a sessão da sua conta." stage="Autenticação"/>;
  return <main className="reboot-auth reboot-auth-single"><section className="reboot-auth-form"><h1 className="auth-title">{!ready ? 'Confirmando acesso…' : error || !user ? 'Acesso não concluído' : 'Acesso confirmado'}</h1>{ready && (!user || error) && <><p className="auth-msg" role="alert">{error ?? 'Este link expirou ou já foi utilizado. Entre novamente para continuar.'}</p><Link to="/auth" className="auth-link">Voltar para entrar</Link></>}</section></main>;
}