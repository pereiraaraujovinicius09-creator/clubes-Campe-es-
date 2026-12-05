import { useState } from 'react';
import { Swords, Shield, BarChart3, Users, Play } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { money, type CareerV2 } from '@/lib/game/career';
import {
  DEFAULT_TACTICS, ensureTactics, instructionFor, type TeamTactics, type MarkingStyle, type BuildUpStyle,
  type DefensiveLine, type PressingStyle, type Width, type Depth,
  MENTALITY_LABEL, PRESSING_LABEL, MARKING_LABEL, BUILDUP_LABEL, DEFENSIVELINE_LABEL,
  WIDTH_LABEL, DEPTH_LABEL, PLAYER_ROLES, ROLE_LABEL, applyTacticsToMatch, tacticalMatchup,
} from '@/lib/game/tactics';

const POS_LABEL: Record<string, string> = { GOL: 'Goleiro', DEF: 'Zagueiro', MEI: 'Meia', ATA: 'Atacante' };

type Props = { career: CareerV2; update: (c: CareerV2) => void };

export function TacticsTab({ career, update }: Props) {
  const tactics = ensureTactics(career).teamTactics!;
  const [tab, setTab] = useState<'geral' | 'jogadores'>('geral');
  const [edited, setEdited] = useState<TeamTactics>(tactics);

  const setField = <K extends keyof TeamTactics>(k: K, v: TeamTactics[K]) => {
    setEdited({ ...edited, [k]: v });
  };

  const apply = () => {
    const next = structuredClone(career);
    next.teamTactics = edited;
    next.formation = edited.formation;
    update(next);
    toast.success('Táticas atualizadas');
  };

  const xi = career.squad.filter((p, i) => i < 11);

  return (
    <div className="g-stack g-tactics-screen">
      <section className="g-card">
        <h3 className="g-h"><Swords /> SISTEMA TÁTICO</h3>
        <p className="g-mini">Defina a identidade do time: postura, marcação, saída de bola, linhas e estilo de jogo. Instruções individuais por jogador.</p>
      </section>

      <div className="g-seg g-seg-icons">
        {([['geral', Swords, 'Tática Geral'], ['jogadores', Users, 'Instruções por Jogador']] as const).map(([k, Icon, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Icon size={18} />{l}</button>
        ))}
      </div>

      {tab === 'geral' && (
        <>
          <section className="g-card">
            <h3 className="g-h">FORMAÇÃO E POSTURA</h3>
            <div className="g-seg">
              {(['4-3-3', '4-4-2', '3-5-2', '5-3-2'] as const).map((f) => (
                <button key={f} className={edited.formation === f ? 'on' : ''} onClick={() => setField('formation', f)}>{f}</button>
              ))}
            </div>
            <div className="g-seg">
              {(['defensiva', 'equilibrada', 'ofensiva'] as const).map((v) => (
                <button key={v} className={edited.mentality === v ? 'on' : ''} onClick={() => setField('mentality', v)}>{MENTALITY_LABEL[v]}</button>
              ))}
            </div>
          </section>

          <section className="g-card">
            <h3 className="g-h">MARCAÇÃO E PRESSÃO</h3>
            <div className="g-seg">
              {(['zona', 'individual'] as MarkingStyle[]).map((v) => (
                <button key={v} className={edited.marking === v ? 'on' : ''} onClick={() => setField('marking', v)}>{MARKING_LABEL[v]}</button>
              ))}
            </div>
            <div className="g-seg">
              {(['alta', 'media', 'baixa'] as PressingStyle[]).map((v) => (
                <button key={v} className={edited.pressing === v ? 'on' : ''} onClick={() => setField('pressing', v)}>{PRESSING_LABEL[v]}</button>
              ))}
            </div>
          </section>

          <section className="g-card">
            <h3 className="g-h">LINHAS E LARGURA</h3>
            <div className="g-seg">
              {(['alta', 'media', 'baixa'] as DefensiveLine[]).map((v) => (
                <button key={v} className={edited.defensiveLine === v ? 'on' : ''} onClick={() => setField('defensiveLine', v)}>{DEFENSIVELINE_LABEL[v]}</button>
              ))}
            </div>
            <div className="g-seg">
              {(['estreita', 'equilibrada', 'ampla'] as Width[]).map((v) => (
                <button key={v} className={edited.width === v ? 'on' : ''} onClick={() => setField('width', v)}>{WIDTH_LABEL[v]}</button>
              ))}
            </div>
            <div className="g-seg">
              {(['alta', 'media', 'baixa'] as Depth[]).map((v) => (
                <button key={v} className={edited.depth === v ? 'on' : ''} onClick={() => setField('depth', v)}>{DEPTH_LABEL[v]}</button>
              ))}
            </div>
          </section>

          <section className="g-card">
            <h3 className="g-h">ESTILO DE JOGO</h3>
            <div className="g-seg">
              <button className={edited.possession ? 'on' : ''} onClick={() => setField('possession', !edited.possession)}>
                {edited.possession ? '✔' : ''} Posse de bola
              </button>
              <button className={edited.counterAttack ? 'on' : ''} onClick={() => setField('counterAttack', !edited.counterAttack)}>
                {edited.counterAttack ? '✔' : ''} Contra-ataque
              </button>
            </div>
            <div className="g-seg">
              {(['curto', 'longo', 'misto'] as BuildUpStyle[]).map((v) => (
                <button key={v} className={edited.buildUp === v ? 'on' : ''} onClick={() => setField('buildUp', v)}>{BUILDUP_LABEL[v]}</button>
              ))}
            </div>
            <p className="g-mini">Contra-ataque funciona melhor contra times com linha defensiva alta. Posse de bola sofre contra pressão alta.</p>
          </section>

          <div className="g-row3">
            <Button variant="outline" onClick={() => { setEdited(DEFAULT_TACTICS); toast.success('Táticas resetadas') }}>RESETAR</Button>
            <Button variant="ghost" className="g-btn g-btn-big" onClick={apply}>APLICAR TÁTICAS</Button>
          </div>
        </>
      )}

      {tab === 'jogadores' && (
        <>
          <h3 className="g-h"><Users /> INSTRUÇÕES POR JOGADOR</h3>
          <p className="g-mini">Cada titular tem função e instruções individuais de marcação, subida, cobertura, finalização e pressão.</p>
          <div className="g-stack">
            {xi.map((p) => {
              const ins = instructionFor(p, edited);
              return (
                <article key={p.id} className="border border-border rounded-lg p-3 mb-2 bg-panel-2">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div>
                      <b>{p.name}</b>
                      <p className="g-mini">{POS_LABEL[p.pos]} · {ins.role}</p>
                    </div>
                    <span className="g-ovr g-ovr-sm">{p.rating}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-muted-foreground block">Marcação</span>
                      <select className="w-full text-xs rounded border border-line bg-background p-1" value={ins.marking} onChange={(e) => {
                        const ni = { ...ins, marking: e.target.value as MarkingStyle };
                        setEdited({ ...edited, playerInstructions: { ...edited.playerInstructions, [p.id]: ni } });
                      }}>
                        <option value="zona">Por zona</option><option value="individual">Individual</option>
                      </select>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Subida ao ataque</span>
                      <select className="w-full text-xs rounded border border-line bg-background p-1" value={ins.attackSupport} onChange={(e) => {
                        const ni = { ...ins, attackSupport: e.target.value as 'baixa' | 'media' | 'alta' };
                        setEdited({ ...edited, playerInstructions: { ...edited.playerInstructions, [p.id]: ni } });
                      }}>
                        <option value="baixa">Baixa</option><option value="media">Média</option><option value="alta">Alta</option>
                      </select>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Cobertura defensiva</span>
                      <select className="w-full text-xs rounded border border-line bg-background p-1" value={ins.defensiveCover} onChange={(e) => {
                        const ni = { ...ins, defensiveCover: e.target.value as 'baixa' | 'media' | 'alta' };
                        setEdited({ ...edited, playerInstructions: { ...edited.playerInstructions, [p.id]: ni } });
                      }}>
                        <option value="baixa">Baixa</option><option value="media">Média</option><option value="alta">Alta</option>
                      </select>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Pressão</span>
                      <select className="w-full text-xs rounded border border-line bg-background p-1" value={ins.pressing} onChange={(e) => {
                        const ni = { ...ins, pressing: e.target.value as 'baixa' | 'media' | 'alta' };
                        setEdited({ ...edited, playerInstructions: { ...edited.playerInstructions, [p.id]: ni } });
                      }}>
                        <option value="baixa">Baixa</option><option value="media">Média</option><option value="alta">Alta</option>
                      </select>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

const DEFAULT_TACTICS_STORE: TeamTactics = {
  formation: '4-3-3',
  mentality: 'equilibrada',
  pressing: 'media',
  marking: 'zona',
  buildUp: 'curto',
  defensiveLine: 'media',
  width: 'equilibrada',
  depth: 'media',
  counterAttack: false,
  possession: false,
  playerInstructions: {},
};
