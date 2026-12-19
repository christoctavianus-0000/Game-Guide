'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SortIcon } from '@/components/Icons';
import { SearchInput } from '@/components/SearchInput';
import {
  COLOR_TO_SPEC,
  findCombinations,
  getAllSpecialFusions,
  resolveCardByName,
  resolveForwardFusion,
  type DigimonCardRecord,
  type DigimonFusionData,
} from '@/lib/digimon-fusion';

type SortKey = 'name1' | 'spec1' | 'mat1' | 'name2' | 'spec2' | 'mat2' | 'sum' | 'type';
type SpecialSortKey = 'card1' | 'spec1' | 'card2' | 'spec2' | 'result' | 'resultSpec';

const MATRIX_COLORS = ['Red', 'Blue', 'Green', 'Black', 'Yellow', 'Option'] as const;

function colorBadgeClass(matrixColor: string): string {
  const spec = COLOR_TO_SPEC[matrixColor] ?? matrixColor;
  return `spec-badge spec-${spec.toLowerCase()}`;
}

export function DigimonFusionLab({
  cards,
  fusionData,
  initialCardQuery = '',
}: {
  cards: DigimonCardRecord[];
  fusionData: DigimonFusionData;
  initialCardQuery?: string;
}) {
  const [activeTab, setActiveTab] = useState<'lookup' | 'special'>('lookup');

  // Forward Simulator state
  const [mat1Query, setMat1Query] = useState('Agumon');
  const [mat2Query, setMat2Query] = useState('Mutant Digivolve');

  // Reverse Lookup state
  const [targetQuery, setTargetQuery] = useState(initialCardQuery || 'Phoenixmon');
  const [comboFilter, setComboFilter] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('mat1');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  // Special Fusions tab state
  const [specialFilter, setSpecialFilter] = useState('');
  const [specialSortKey, setSpecialSortKey] = useState<SpecialSortKey>('result');
  const [specialSortDir, setSpecialSortDir] = useState<'asc' | 'desc'>('asc');

  const matCard1 = useMemo(() => resolveCardByName(cards, mat1Query), [cards, mat1Query]);
  const matCard2 = useMemo(() => resolveCardByName(cards, mat2Query), [cards, mat2Query]);

  const forwardOutcome = useMemo(() => {
    if (!matCard1 || !matCard2) return null;
    return resolveForwardFusion(matCard1, matCard2, cards, fusionData);
  }, [matCard1, matCard2, cards, fusionData]);

  const targetCard = useMemo(() => resolveCardByName(cards, targetQuery), [cards, targetQuery]);

  const rawCombos = useMemo(() => {
    if (!targetCard) return [];
    return findCombinations(targetCard, cards, fusionData);
  }, [targetCard, cards, fusionData]);

  const filteredAndSortedCombos = useMemo(() => {
    const q = comboFilter.trim().toLowerCase();
    const filtered = q
      ? rawCombos.filter(
          (c) =>
            c.card1.name.toLowerCase().includes(q) ||
            c.card2.name.toLowerCase().includes(q) ||
            c.card1.specialty.toLowerCase().includes(q) ||
            c.card2.specialty.toLowerCase().includes(q)
        )
      : rawCombos;

    const dir = sortDir === 'asc' ? 1 : -1;
    const numVal = (v: number | string | undefined) => {
      const n = parseInt(String(v ?? ''), 10);
      return Number.isNaN(n) ? -1 : n;
    };

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'name1':
          cmp = a.card1.name.localeCompare(b.card1.name);
          break;
        case 'spec1':
          cmp = a.card1.specialty.localeCompare(b.card1.specialty);
          break;
        case 'mat1':
          cmp = numVal(a.card1.materialValue) - numVal(b.card1.materialValue);
          break;
        case 'name2':
          cmp = a.card2.name.localeCompare(b.card2.name);
          break;
        case 'spec2':
          cmp = a.card2.specialty.localeCompare(b.card2.specialty);
          break;
        case 'mat2':
          cmp = numVal(a.card2.materialValue) - numVal(b.card2.materialValue);
          break;
        case 'sum':
          cmp = (a.sum ?? -1) - (b.sum ?? -1);
          break;
        case 'type':
          cmp = a.type.localeCompare(b.type);
          break;
      }
      return (cmp || a.card1.name.localeCompare(b.card1.name)) * dir;
    });
  }, [rawCombos, comboFilter, sortKey, sortDir]);

  const allSpecials = useMemo(
    () => getAllSpecialFusions(cards, fusionData),
    [cards, fusionData]
  );

  const filteredSpecials = useMemo(() => {
    const q = specialFilter.trim().toLowerCase();
    const list = q
      ? allSpecials.filter(
          (s) =>
            s.card1.name.toLowerCase().includes(q) ||
            s.card2.name.toLowerCase().includes(q) ||
            s.result.name.toLowerCase().includes(q) ||
            s.result.specialty.toLowerCase().includes(q)
        )
      : allSpecials;

    const dir = specialSortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      let cmp = 0;
      switch (specialSortKey) {
        case 'card1':
          cmp = a.card1.name.localeCompare(b.card1.name);
          break;
        case 'spec1':
          cmp = a.card1.specialty.localeCompare(b.card1.specialty);
          break;
        case 'card2':
          cmp = a.card2.name.localeCompare(b.card2.name);
          break;
        case 'spec2':
          cmp = a.card2.specialty.localeCompare(b.card2.specialty);
          break;
        case 'resultSpec':
          cmp = a.result.specialty.localeCompare(b.result.specialty);
          break;
        default:
          cmp = a.result.name.localeCompare(b.result.name);
      }
      return cmp * dir;
    });
  }, [allSpecials, specialFilter, specialSortKey, specialSortDir]);

  function toggleSort(nextKey: SortKey) {
    if (sortKey === nextKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(nextKey);
      setSortDir('asc');
    }
  }

  function toggleSpecialSort(nextKey: SpecialSortKey) {
    if (specialSortKey === nextKey) {
      setSpecialSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSpecialSortKey(nextKey);
      setSpecialSortDir('asc');
    }
  }

  return (
    <>
      <datalist id="digimon-card-names">
        {cards.map((c) => (
          <option key={c.slug} value={c.name}>
            #{c.no} · {c.specialty} (Mat {String(c.materialValue)} / Res {String(c.resultValue)})
          </option>
        ))}
      </datalist>

      <div className="filter-pills" style={{ marginBottom: '1.25rem' }} role="tablist" aria-label="Fusion Lab Tabs">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'lookup'}
          className={`filter-pill ${activeTab === 'lookup' ? 'active' : ''}`}
          onClick={() => setActiveTab('lookup')}
        >
          Simulator &amp; Reverse Lookup
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'special'}
          className={`filter-pill ${activeTab === 'special' ? 'active' : ''}`}
          onClick={() => setActiveTab('special')}
        >
          Special Fusions ({allSpecials.length}) &amp; Color Matrix
        </button>
      </div>

      {activeTab === 'lookup' ? (
        <>
          {/* Forward Simulator */}
          <section className="filter-card" aria-label="Forward fusion simulator">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: '0.75rem' }}>
              Forward Fusion Simulator (Card 1 + Card 2 → Result)
            </h2>
            <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', alignItems: 'end' }}>
              <div>
                <label htmlFor="fusion-mat-1" style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                  Material Card 1
                </label>
                <SearchInput
                  id="fusion-mat-1"
                  list="digimon-card-names"
                  value={mat1Query}
                  onChange={setMat1Query}
                  placeholder="Type card name..."
                  ariaLabel="Material Card 1"
                />
              </div>
              <div>
                <label htmlFor="fusion-mat-2" style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                  Material Card 2
                </label>
                <SearchInput
                  id="fusion-mat-2"
                  list="digimon-card-names"
                  value={mat2Query}
                  onChange={setMat2Query}
                  placeholder="Type card name..."
                  ariaLabel="Material Card 2"
                />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    setMat1Query('Omnimon I');
                    setMat2Query('Paildramon');
                  }}
                >
                  Try Special (Omnimon I + Paildramon)
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    setMat1Query('Leomon');
                    setMat2Query('Mutant Digivolve');
                  }}
                >
                  Try Never-a-Material
                </button>
              </div>
            </div>

            <div
              style={{
                marginTop: '1rem',
                padding: '0.95rem 1.1rem',
                borderRadius: '10px',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {!matCard1 || !matCard2 || !forwardOutcome ? (
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  Enter valid names for both Material Card 1 and Material Card 2 to simulate PS1 fusion.
                </p>
              ) : forwardOutcome.type === 'none' || forwardOutcome.results.length === 0 ? (
                <p style={{ fontSize: '0.88rem', color: 'var(--gold)' }}>{forwardOutcome.ruleNote}</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.55rem' }}>
                    <span
                      className="role-badge"
                      style={
                        forwardOutcome.type === 'special'
                          ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
                          : undefined
                      }
                    >
                      {forwardOutcome.type === 'special' ? 'Special Fusion' : 'Standard Fusion'}
                    </span>
                    <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      {matCard1.name} (Mat {String(matCard1.materialValue)}) + {matCard2.name} (Mat {String(matCard2.materialValue)})
                      {typeof forwardOutcome.sum === 'number' ? ` = Sum ${forwardOutcome.sum}` : ''}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
                    {forwardOutcome.results.map((resCard) => (
                      <Link
                        key={resCard.slug}
                        href={`/digimon/cards/${resCard.slug}`}
                        className="codex-card codex-card-interactive"
                        style={{ flexDirection: 'row', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 0.9rem' }}
                      >
                        {resCard.imagePath && (
                          <img
                            src={resCard.imagePath}
                            alt={resCard.name}
                            width={48}
                            height={60}
                            style={{ width: '48px', height: '60px', objectFit: 'cover', borderRadius: '6px' }}
                          />
                        )}
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--crystal)' }}>{resCard.name} →</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            #{resCard.no} · {resCard.specialty} · Res {String(resCard.resultValue)}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{forwardOutcome.ruleNote}</p>
                </div>
              )}
            </div>
          </section>

          {/* Reverse Lookup */}
          <section className="filter-card" aria-label="Reverse fusion recipe lookup">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: '0.75rem' }}>
              Reverse Recipe Lookup (Find All Pairs Producing Target)
            </h2>
            <div className="filter-grid">
              <div>
                <label htmlFor="reverse-target-input" style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                  Target Result Card (supports aliases like &quot;Omnimon 1&quot;, &quot;Net Scape&quot;, &quot;H-Kabuterimon&quot;)
                </label>
                <SearchInput
                  id="reverse-target-input"
                  list="digimon-card-names"
                  value={targetQuery}
                  onChange={setTargetQuery}
                  placeholder="Search target card (e.g. Phoenixmon, Imperialdramon, Togemon)..."
                  ariaLabel="Target result card"
                />
              </div>

              <div className="filter-pills">
                {['Phoenixmon', 'Imperialdramon', 'Togemon', 'Net Worm', 'Golden Banana'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`filter-pill ${targetCard?.name === preset ? 'active' : ''}`}
                    aria-pressed={targetCard?.name === preset}
                    onClick={() => setTargetQuery(preset)}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {targetCard ? (
            <>
              <section className="codex-card" style={{ marginBottom: '1.25rem', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: '1rem' }}>
                {targetCard.imagePath && (
                  <img
                    src={targetCard.imagePath}
                    alt={targetCard.name}
                    width={76}
                    height={95}
                    style={{ width: '76px', height: '95px', objectFit: 'cover', borderRadius: '8px' }}
                  />
                )}
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>{targetCard.name}</h3>
                    <span className={`spec-badge spec-${targetCard.specialty.toLowerCase()}`}>{targetCard.specialty}</span>
                    <span className="role-badge">Lv. {targetCard.level}</span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    Material Value: <strong style={{ color: 'var(--gold)' }}>{String(targetCard.materialValue)}</strong> · Result Value:{' '}
                    <strong style={{ color: 'var(--crystal)' }}>{String(targetCard.resultValue)}</strong> ·{' '}
                    <strong>{rawCombos.length}</strong> valid combinations
                  </p>
                </div>
                <Link href={`/digimon/cards/${targetCard.slug}`} className="btn-primary">
                  Open Card Detail →
                </Link>
              </section>

              <section className="filter-card" style={{ marginBottom: '1rem' }}>
                <div className="filter-grid">
                  <SearchInput
                    value={comboFilter}
                    onChange={setComboFilter}
                    placeholder="Filter combinations by Material Card 1 or 2..."
                    ariaLabel="Filter material combinations"
                  />
                  <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    Showing <strong style={{ color: 'var(--text-primary)' }}>{filteredAndSortedCombos.length}</strong> of {rawCombos.length} pairs
                  </span>
                </div>
              </section>

              <div className="table-wrap">
                <table className="codex-table" aria-label={`Fusion recipes for ${targetCard.name}`}>
                  <thead>
                    <tr>
                      <th>
                        <button type="button" className={`th-sort-btn ${sortKey === 'name1' ? 'active' : ''}`} onClick={() => toggleSort('name1')}>
                          Card 1 <SortIcon dir={sortKey === 'name1' ? sortDir : null} />
                        </button>
                      </th>
                      <th>
                        <button type="button" className={`th-sort-btn ${sortKey === 'spec1' ? 'active' : ''}`} onClick={() => toggleSort('spec1')}>
                          Spec 1 <SortIcon dir={sortKey === 'spec1' ? sortDir : null} />
                        </button>
                      </th>
                      <th>
                        <button type="button" className={`th-sort-btn ${sortKey === 'mat1' ? 'active' : ''}`} onClick={() => toggleSort('mat1')}>
                          Mat 1 <SortIcon dir={sortKey === 'mat1' ? sortDir : null} />
                        </button>
                      </th>
                      <th>
                        <button type="button" className={`th-sort-btn ${sortKey === 'name2' ? 'active' : ''}`} onClick={() => toggleSort('name2')}>
                          Card 2 <SortIcon dir={sortKey === 'name2' ? sortDir : null} />
                        </button>
                      </th>
                      <th>
                        <button type="button" className={`th-sort-btn ${sortKey === 'spec2' ? 'active' : ''}`} onClick={() => toggleSort('spec2')}>
                          Spec 2 <SortIcon dir={sortKey === 'spec2' ? sortDir : null} />
                        </button>
                      </th>
                      <th>
                        <button type="button" className={`th-sort-btn ${sortKey === 'mat2' ? 'active' : ''}`} onClick={() => toggleSort('mat2')}>
                          Mat 2 <SortIcon dir={sortKey === 'mat2' ? sortDir : null} />
                        </button>
                      </th>
                      <th>
                        <button type="button" className={`th-sort-btn ${sortKey === 'sum' ? 'active' : ''}`} onClick={() => toggleSort('sum')}>
                          Sum <SortIcon dir={sortKey === 'sum' ? sortDir : null} />
                        </button>
                      </th>
                      <th>
                        <button type="button" className={`th-sort-btn ${sortKey === 'type' ? 'active' : ''}`} onClick={() => toggleSort('type')}>
                          Type <SortIcon dir={sortKey === 'type' ? sortDir : null} />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAndSortedCombos.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                          No fusion combinations match that filter.
                        </td>
                      </tr>
                    ) : (
                      filteredAndSortedCombos.slice(0, 250).map((c) => (
                        <tr key={`${c.card1.slug}-${c.card2.slug}-${c.type}`}>
                          <td>
                            <Link href={`/digimon/cards/${c.card1.slug}`} style={{ color: 'var(--crystal)', fontWeight: 600 }}>
                              {c.card1.name}
                            </Link>
                          </td>
                          <td>
                            <span className={`spec-badge spec-${c.card1.specialty.toLowerCase()}`}>
                              {c.card1.specialty}
                            </span>
                          </td>
                          <td>{String(c.card1.materialValue)}</td>
                          <td>
                            <Link href={`/digimon/cards/${c.card2.slug}`} style={{ color: 'var(--crystal)', fontWeight: 600 }}>
                              {c.card2.name}
                            </Link>
                          </td>
                          <td>
                            <span className={`spec-badge spec-${c.card2.specialty.toLowerCase()}`}>
                              {c.card2.specialty}
                            </span>
                          </td>
                          <td>{String(c.card2.materialValue)}</td>
                          <td>{c.sum ?? '—'}</td>
                          <td>
                            <span
                              className="role-badge"
                              style={
                                c.type === 'special'
                                  ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
                                  : undefined
                              }
                            >
                              {c.type}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {filteredAndSortedCombos.length > 250 && (
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.65rem' }}>
                  Showing first 250 of {filteredAndSortedCombos.length} pairs — use the material filter above to narrow down.
                </p>
              )}
            </>
          ) : (
            <div className="codex-card">
              <p style={{ color: 'var(--text-muted)' }}>Card not found. Try another card name or alias.</p>
            </div>
          )}
        </>
      ) : (
        <>
          <section className="filter-card">
            <div className="filter-grid">
              <SearchInput
                value={specialFilter}
                onChange={setSpecialFilter}
                placeholder="Filter 19 Special Fusions by material or result..."
                ariaLabel="Filter special fusions"
              />
              <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                Showing <strong style={{ color: 'var(--text-primary)' }}>{filteredSpecials.length}</strong> of {allSpecials.length} Special Fusions
              </span>
            </div>
          </section>

          <div className="table-wrap" style={{ marginBottom: '2rem' }}>
            <table className="codex-table" aria-label="19 Official Special Fusions">
              <thead>
                <tr>
                  <th>
                    <button type="button" className={`th-sort-btn ${specialSortKey === 'card1' ? 'active' : ''}`} onClick={() => toggleSpecialSort('card1')}>
                      Material 1 <SortIcon dir={specialSortKey === 'card1' ? specialSortDir : null} />
                    </button>
                  </th>
                  <th>
                    <button type="button" className={`th-sort-btn ${specialSortKey === 'spec1' ? 'active' : ''}`} onClick={() => toggleSpecialSort('spec1')}>
                      Spec 1 <SortIcon dir={specialSortKey === 'spec1' ? specialSortDir : null} />
                    </button>
                  </th>
                  <th>
                    <button type="button" className={`th-sort-btn ${specialSortKey === 'card2' ? 'active' : ''}`} onClick={() => toggleSpecialSort('card2')}>
                      Material 2 <SortIcon dir={specialSortKey === 'card2' ? specialSortDir : null} />
                    </button>
                  </th>
                  <th>
                    <button type="button" className={`th-sort-btn ${specialSortKey === 'spec2' ? 'active' : ''}`} onClick={() => toggleSpecialSort('spec2')}>
                      Spec 2 <SortIcon dir={specialSortKey === 'spec2' ? specialSortDir : null} />
                    </button>
                  </th>
                  <th>
                    <button type="button" className={`th-sort-btn ${specialSortKey === 'result' ? 'active' : ''}`} onClick={() => toggleSpecialSort('result')}>
                      Result Card <SortIcon dir={specialSortKey === 'result' ? specialSortDir : null} />
                    </button>
                  </th>
                  <th>
                    <button type="button" className={`th-sort-btn ${specialSortKey === 'resultSpec' ? 'active' : ''}`} onClick={() => toggleSpecialSort('resultSpec')}>
                      Result Specialty <SortIcon dir={specialSortKey === 'resultSpec' ? specialSortDir : null} />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredSpecials.map((sf) => (
                  <tr key={`${sf.card1.slug}-${sf.card2.slug}-${sf.result.slug}`}>
                    <td>
                      <Link href={`/digimon/cards/${sf.card1.slug}`} style={{ color: 'var(--crystal)', fontWeight: 600 }}>
                        {sf.card1.name}
                      </Link>
                    </td>
                    <td>
                      <span className={`spec-badge spec-${sf.card1.specialty.toLowerCase()}`}>{sf.card1.specialty}</span>
                    </td>
                    <td>
                      <Link href={`/digimon/cards/${sf.card2.slug}`} style={{ color: 'var(--crystal)', fontWeight: 600 }}>
                        {sf.card2.name}
                      </Link>
                    </td>
                    <td>
                      <span className={`spec-badge spec-${sf.card2.specialty.toLowerCase()}`}>{sf.card2.specialty}</span>
                    </td>
                    <td>
                      <Link href={`/digimon/cards/${sf.result.slug}`} style={{ color: 'var(--gold)', fontWeight: 700 }}>
                        {sf.result.name} →
                      </Link>
                    </td>
                    <td>
                      <span className={`spec-badge spec-${sf.result.specialty.toLowerCase()}`}>
                        {sf.result.specialty}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section aria-label="6 by 6 Elemental Fusion Matrix">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', marginBottom: '0.75rem' }}>
              6×6 Elemental Specialty Matrix
            </h2>
            <div className="table-wrap">
              <table className="codex-table">
                <thead>
                  <tr>
                    <th>Card 1 \ Card 2</th>
                    {MATRIX_COLORS.map((col) => (
                      <th key={col}>{COLOR_TO_SPEC[col]} ({col})</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {MATRIX_COLORS.map((rowColor) => (
                    <tr key={rowColor}>
                      <td>
                        <span className={colorBadgeClass(rowColor)}>
                          {COLOR_TO_SPEC[rowColor]}
                        </span>
                      </td>
                      {MATRIX_COLORS.map((colColor) => {
                        const res =
                          fusionData.fusion_table[`${rowColor}+${colColor}`] ??
                          fusionData.fusion_table[`${colColor}+${rowColor}`] ??
                          '—';
                        return (
                          <td key={`${rowColor}-${colColor}`}>
                            <span className={colorBadgeClass(res)}>
                              {COLOR_TO_SPEC[res] ?? res}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
