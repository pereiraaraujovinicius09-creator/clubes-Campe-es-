import { useState } from 'react';
import { User, ShieldCheck, Dumbbell, Hand, BarChart3, Search, Stethoscope, GraduationCap, Briefcase } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { money, type CareerV2 } from '@/lib/game/career';
import {
  assistantRecommendation, fitnessRecoveryBonus, medicalInjuryReduction, marketEvaluationBonus, tacticsAnalysisBonus,
  staffMonthlyCost, STAFF_LABELS, type StaffMember,
} from '@/lib/game/staff';

const ROLE_ICON: Record<string, any> = {
  'Auxiliar Técnico': User,
  'Diretor Esportivo': Briefcase,
  'Preparador Físico': Dumbbell,
  'Treinador de Goleiros': Hand,
  'Analista de Desempenho': BarChart3,
  Olheiro: Search,
  Fisioterapeuta: Stethoscope,
  'Departamento Médico': Stethoscope,
  'Treinador de Base': GraduationCap,
};

type Props = { career: CareerV2; update: (c: CareerV2) => void };

export function StaffTab({ career, update }: Props) {
  const staff = career.staff ?? [];
  const [sub, setSub] = useState<'resumo' | 'detalhes'>('resumo');
  const cost = staffMonthlyCost(staff);

  const Icon = ROLE_ICON;

  return (
    <div className="g-stack g-staff-screen">
      <section className="g-card">
        <h3 className="g-h"><Briefcase /> COMISSÃO TÉCNICA E FUNCIONÁRIOS</h3>
        <div className="g-facts">
          <div><span>Funcionários</span><b>{staff.length}</b></div>
          <div><span>Custo mensal</span><b className="g-neg-v">-{money(cost)}/mês</b></div>
          <div><span>Influência média</span><b>{staff.length ? Math.round(staff.reduce((s, m) => s + m.influence, 0) / staff.length) : 0}</b></div>
        </div>
        <p className="g-mini">Cada profissional afeta uma área do clube: tática, condicionamento, médico, mercado, base e muito mais.</p>
      </section>

      <div className="g-seg g-seg-icons">
        {([['resumo', ShieldCheck, 'Resumo'], ['detalhes', User, 'Funcionários']] as const).map(([k, Icon, l]) => (
          <button key={k} className={sub === k ? 'on' : ''} onClick={() => setSub(k)}><Icon size={18} />{l}</button>
        ))}
      </div>

      {sub === 'resumo' && (
        <>
          <section className="g-card">
            <h3 className="g-h"><ShieldCheck /> RECOMENDAÇÃO DO AUXILIAR TÉCNICO</h3>
            {(() => {
              const nextFixture = career.fixtures.find(f => f.hg == null && (f.home === career.clubId || f.away === career.clubId));
              return <p>{assistantRecommendation(career, nextFixture ? { home: nextFixture.home, away: nextFixture.away, competition: nextFixture.competition ?? 'league' } : null)}</p>;
            })()}
          </section>

          <section className="g-card">
            <h3 className="g-h"><Dumbbell /> IMPACTO NOS RESULTADOS</h3>
            <div className="g-facts">
              <div><span>Bônus de recuperação física</span><b className="g-pos-v">+{fitnessRecoveryBonus(staff)}%</b></div>
              <div><span>Redução de lesões (médico)</span><b className="g-pos-v">-{medicalInjuryReduction(staff)}%</b></div>
              <div><span>Avaliação de mercado (dir. esportivo)</span><b className="g-pos-v">+{marketEvaluationBonus(staff)}%</b></div>
              <div><span>Análise tática (analista)</span><b className="g-pos-v">+{tacticsAnalysisBonus(staff)}%</b></div>
            </div>
            <p className="g-mini">Valores simulados aplicados ao motor de partida, mercado e departamentos do clube.</p>
          </section>
        </>
      )}

      {sub === 'detalhes' && (
        <>
          <h3 className="g-h"><User /> FUNCIONÁRIOS CONTRATADOS</h3>
          {staff.length === 0 && <p className="g-mini">Nenhum funcionário contratado.</p>}
          <ul className="g-players">
            {staff.map((m) => {
              const Icon = ROLE_ICON[m.role] || User;
              return (
                <li key={m.id} className="border-b border-border py-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <Icon size={16} className="text-muted-foreground" />
                      <div>
                        <b>{m.name}</b>
                        <p className="g-mini">{STAFF_LABELS[m.role]} · {m.specialty} · {m.age} anos</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="g-ovr g-ovr-sm">{m.rating}</span>
                      <p className="g-mini">{money(m.salary)}/mês</p>
                    </div>
                  </div>
                  <div className="g-attrs">
                    {[
                      { label: 'Tática', value: m.attributes.tactics },
                      { label: 'Motivação', value: m.attributes.motivation },
                      { label: 'Físico', value: m.attributes.fitness },
                      { label: 'Médico', value: m.attributes.medical },
                      { label: 'Olheiro', value: m.attributes.scouting },
                      { label: 'Mercado', value: m.attributes.market },
                      { label: 'Base', value: m.attributes.youth },
                    ].map((a) => (
                      <div key={a.label} className="text-xs">
                        <span className="text-muted-foreground">{a.label}</span>
                        <div className="g-progress"><i style={{ width: `${a.value}%` }} /></div>
                        <b>{a.value}</b>
                      </div>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
