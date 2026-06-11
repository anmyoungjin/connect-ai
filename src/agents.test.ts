import { AGENTS, AGENT_ORDER, SPECIALIST_IDS, AgentDef } from './agents';

describe('AGENTS data integrity', () => {
  it('has all agents listed in AGENT_ORDER', () => {
    for (const id of AGENT_ORDER) {
      expect(AGENTS[id]).toBeDefined();
    }
  });

  it('AGENT_ORDER has no duplicates', () => {
    const unique = new Set(AGENT_ORDER);
    expect(unique.size).toBe(AGENT_ORDER.length);
  });

  it('SPECIALIST_IDS is AGENT_ORDER without "ceo"', () => {
    expect(SPECIALIST_IDS).toEqual(AGENT_ORDER.filter((id) => id !== 'ceo'));
  });

  it('all agents have required fields', () => {
    const requiredKeys: (keyof AgentDef)[] = ['id', 'name', 'role', 'emoji', 'color', 'specialty', 'tagline'];
    for (const [key, agent] of Object.entries(AGENTS)) {
      for (const field of requiredKeys) {
        expect(agent[field]).toBeDefined();
        expect(typeof agent[field]).toBe('string');
        expect((agent[field] as string).length).toBeGreaterThan(0);
      }
      // id should match the key
      expect(agent.id).toBe(key);
    }
  });

  it('all colors are valid hex colors', () => {
    const hexPattern = /^#[0-9A-Fa-f]{6}$/;
    for (const agent of Object.values(AGENTS)) {
      expect(agent.color).toMatch(hexPattern);
    }
  });

  it('AGENT_ORDER starts with "ceo"', () => {
    expect(AGENT_ORDER[0]).toBe('ceo');
  });

  it('has exactly 10 agents', () => {
    expect(AGENT_ORDER.length).toBe(10);
    expect(Object.keys(AGENTS).length).toBe(10);
  });

  it('SPECIALIST_IDS has 9 agents (all except CEO)', () => {
    expect(SPECIALIST_IDS.length).toBe(9);
    expect(SPECIALIST_IDS).not.toContain('ceo');
  });

  it('each emoji is a non-empty string', () => {
    for (const agent of Object.values(AGENTS)) {
      expect(agent.emoji.length).toBeGreaterThan(0);
    }
  });

  it('optional fields have correct types when present', () => {
    for (const agent of Object.values(AGENTS)) {
      if (agent.profileImage !== undefined) {
        expect(typeof agent.profileImage).toBe('string');
        expect(agent.profileImage.length).toBeGreaterThan(0);
      }
      if (agent.persona !== undefined) {
        expect(typeof agent.persona).toBe('string');
        expect(agent.persona.length).toBeGreaterThan(0);
      }
    }
  });
});
