import { describe, expect, it } from 'vitest';
import {
  assistantRecommendation, fitnessRecoveryBonus, generateStaff, marketEvaluationBonus,
  medicalInjuryReduction, staffMonthlyCost, tacticsAnalysisBonus, type StaffRole,
} from './staff';
import { type CareerV2 } from './career';

describe('staff', () => {
  it('gera funcionários determinísticos', () => {
    const a = generateStaff('x:aux', 'Auxiliar Técnico', 70);
    const b = generateStaff('x:aux', 'Auxiliar Técnico', 70);
    expect(a).toEqual(b);
    expect(a.rating).toBe(70);
    expect(a.salary).toBeGreaterThan(0);
  });

  it('custo mensal soma os salários', () => {
    const staff = [generateStaff('a', 'Auxiliar Técnico', 70), generateStaff('b', 'Preparador Físico', 65)];
    expect(staffMonthlyCost(staff)).toBe(staff[0]!.salary + staff[1]!.salary);
  });

  it('preparador físico dá bônus de recuperação', () => {
    const staff = [generateStaff('a', 'Preparador Físico', 80)];
    expect(fitnessRecoveryBonus(staff)).toBeGreaterThan(0);
    expect(fitnessRecoveryBonus([])).toBe(0);
  });

  it('médico reduz lesões', () => {
    const staff = [generateStaff('a', 'Departamento Médico', 80)];
    expect(medicalInjuryReduction(staff)).toBeGreaterThan(0);
    expect(medicalInjuryReduction([])).toBe(0);
  });

  it('diretor esportivo bônus de mercado', () => {
    const staff = [generateStaff('a', 'Diretor Esportivo', 80)];
    expect(marketEvaluationBonus(staff)).toBeGreaterThan(0);
    expect(marketEvaluationBonus([])).toBe(0);
  });

  it('analista bônus tático', () => {
    const staff = [generateStaff('a', 'Analista de Desempenho', 80)];
    expect(tacticsAnalysisBonus(staff)).toBeGreaterThan(0);
    expect(tacticsAnalysisBonus([])).toBe(0);
  });

  it('assistente dá recomendação', () => {
    const career = { squad: [], fixtures: [], clubId: 'c', news: [] } as unknown as CareerV2;
    const rec = assistantRecommendation(career, null);
    expect(typeof rec).toBe('string');
    expect(rec.length).toBeGreaterThan(0);
  });

  it('todos os cargos têm especialidade', () => {
    const roles: StaffRole[] = [
      'Auxiliar Técnico', 'Diretor Esportivo', 'Preparador Físico', 'Treinador de Goleiros',
      'Analista de Desempenho', 'Olheiro', 'Fisioterapeuta', 'Departamento Médico', 'Treinador de Base',
    ];
    for (const role of roles) {
      const s = generateStaff(`x:${role}`, role, 70);
      expect(s.role).toBe(role);
      expect(s.specialty).toBeDefined();
    }
  });
});
