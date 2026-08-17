import React, { useState, useRef } from 'react';

// ── Bar chart ──────────────────────────────────────────────────────────────
// 7 bars. Each bar: width 57.5781px, container height 24px, radius top 6px.
// Heights differ per bar but bar WIDTH stays the same.
const UsageBars = ({ pattern, isSelected }) => {
  const dayHeights   = [40, 30, 55, 72, 90, 80, 60];
  const nightHeights = [60, 75, 45, 30, 40, 80, 95];
  const heights  = pattern === 'day' ? dayHeights : nightHeights;
  const barColor = isSelected ? '#8B9CF4' : '#D1D5DB';

  return (
    // Container is 24px tall; bars fill the width evenly (each ~57.58px in card).
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '24px', width: '100%' }}>
      {heights.map((h, i) => (
        <div
          key={i}
          style={{
            flex: 1,
            height: `${h}%`,
            background: barColor,
            borderRadius: '6px 6px 0 0',
            transition: 'background 0.2s',
          }}
        />
      ))}
    </div>
  );
};

// ── Shared card style helpers ──────────────────────────────────────────────
const cardSelected = {
  background: 'rgba(78,97,246,0.08)',
  border: '1px solid rgba(78,97,246,0.25)',
};
const cardUnselected = {
  background: 'rgba(245,244,247,0.5)',
  border: '1px solid #F1F5F9',
};

// ── Reusable field label ────────────────────────────────────────────────────
const fieldLabel = {
  fontFamily: 'Urbanist, sans-serif', fontSize: '13px', fontWeight: 500,
  color: '#718096', marginBottom: '8px',
};

// ── Reusable input style (Image 3 / 8): h36, radius 12, bg #F5F4F7 ──────────
const inputStyle = {
  width: '100%', height: '36px', borderRadius: '12px',
  border: '1px solid rgba(0,0,0,0)', background: '#F5F4F7',
  fontFamily: 'Urbanist, sans-serif', fontSize: '14px', color: '#314158',
  boxSizing: 'border-box', outline: 'none',
};

// ── Main component ─────────────────────────────────────────────────────────
const EnergyConsumptionProfile = () => {
  const [billType, setBillType]         = useState('quarterly');
  const [consumption, setConsumption]   = useState('');
  const [billAmount, setBillAmount]     = useState('');
  const [usagePattern, setUsagePattern] = useState('night');

  // Tariff & Retailer
  const [importTariff, setImportTariff] = useState('');
  const [feedTariff, setFeedTariff]     = useState('');
  const [tariffPreset, setTariffPreset] = useState('30');
  const [retailer, setRetailer]         = useState('');
  const [retailerOpen, setRetailerOpen] = useState(false);
  const [retailerSearch, setRetailerSearch] = useState('');

  // Household Context
  const [people, setPeople]       = useState(3);
  const [billPeriod, setBillPeriod] = useState('');

  const fileInputRef = useRef(null);

  const billLabel = { monthly: 'Monthly', quarterly: 'Quarterly', annual: 'Annual' }[billType];
  const ph = {
    monthly:   { c: 'e.g. 608',  a: 'e.g. 207'  },
    quarterly: { c: 'e.g. 1825', a: 'e.g. 620'  },
    annual:    { c: 'e.g. 7300', a: 'e.g. 2480' },
  }[billType];

  const retailers = ['Retailer 01', 'Retailer 02', 'Retailer 03', 'Retailer 04'];
  const filteredRetailers = retailers.filter(r =>
    r.toLowerCase().includes(retailerSearch.toLowerCase())
  );

  return (
    <div style={{ width: '100%', maxWidth: '1400px', padding: '0 12px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '40px' }}>

      {/* ── Title ── */}
      <div style={{ textAlign: 'center', marginBottom: '4px' }}>
        <h2 style={{ margin: 0, fontFamily: 'Urbanist, sans-serif', fontSize: '24px', fontWeight: 700, lineHeight: '32px', letterSpacing: '-0.24px', color: '#1A202C' }}>
          Energy Consumption Profile
        </h2>
        <p style={{ margin: '8px 0 0', fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 400, lineHeight: '22.4px', color: '#718096' }}>
          Understand the customer's usage to right-size the system. Upload a bill or enter details manually.
        </p>
      </div>

      {/* ── Attach electricity bill ── */}
      <div style={{
        background: '#FFF', borderRadius: '12px', border: '1px solid #E2E8F0',
        padding: '17px', height: '72px', boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" stroke="#4E61F6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 15V3" stroke="#4E61F6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M8 7l4-4 4 4" stroke="#4E61F6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 600, color: '#222F43', lineHeight: '20px' }}>Attach electricity bill</div>
            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 400, color: '#90A1B9', marginTop: '2px', lineHeight: '18px' }}>
              Optional — PDF, JPG or PNG up to 10 MB. Fields will be pre-filled.
            </div>
          </div>
        </div>

        <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }} onChange={e => {}} />
        <button
          onClick={() => fileInputRef.current?.click()}
          style={{
            height: '32px', padding: '7px 16.45px 7px 17px', borderRadius: '12px',
            border: '1px solid #E2E8F0', background: '#FFF',
            fontFamily: 'Urbanist, sans-serif', fontSize: '13px', fontWeight: 600,
            color: '#314158', cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
            boxSizing: 'border-box', lineHeight: 1, display: 'inline-flex', alignItems: 'center',
          }}
        >
          Select file
        </button>
      </div>

      {/* ── Bill & Consumption ── */}
      <div style={{ background: '#FFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '21px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '16px', fontWeight: 600, color: '#222F43' }}>
          Bill &amp; Consumption
        </div>

        <div>
          <div style={fieldLabel}>Bill type</div>
          <div style={{ display: 'flex', background: '#F5F4F7', borderRadius: '12px', padding: '4px', gap: '4px', border: '1px solid #EDF2F7' }}>
            {['Monthly', 'Quarterly', 'Annual'].map(t => {
              const active = billType === t.toLowerCase();
              return (
                <button
                  key={t}
                  onClick={() => setBillType(t.toLowerCase())}
                  style={{
                    flex: 1, height: '36px', borderRadius: '12px', border: 'none',
                    background: active ? '#FFF' : 'transparent',
                    boxShadow: active ? '0 1px 6px rgba(78,97,246,0.12), 0 0 0 1px rgba(78,97,246,0.10)' : 'none',
                    fontFamily: 'Urbanist, sans-serif', fontSize: '14px',
                    fontWeight: active ? 600 : 500,
                    color: active ? '#4E61F6' : '#718096',
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '15px' }}>
          <div style={{ flex: 1 }}>
            <div style={fieldLabel}>{billLabel} consumption (kWh)</div>
            <input type="text" value={consumption} onChange={e => setConsumption(e.target.value)} placeholder={ph.c} style={{ ...inputStyle, padding: '0 12px' }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={fieldLabel}>{billLabel} bill amount</div>
            <input type="text" value={billAmount} onChange={e => setBillAmount(e.target.value)} placeholder={ph.a} style={{ ...inputStyle, padding: '0 12px' }} />
          </div>
        </div>
      </div>

      {/* ── Energy Usage Pattern ── */}
      <div style={{ background: '#FFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '21px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', color: '#90A1B9', textTransform: 'uppercase', marginBottom: '4px' }}>
              ENERGY USAGE PATTERN
            </div>
            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '13px', fontWeight: 400, color: '#64748B' }}>
              When does the customer use most of their electricity?
            </div>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', height: '28px', padding: '0 14px', borderRadius: '20px', border: '1px solid #C7D2FE', background: '#EEF2FF', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 600, color: '#4E61F6', whiteSpace: 'nowrap', flexShrink: 0 }}>
            Battery recommended
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>

          {/* Mostly during the day */}
          {(() => {
            const sel = usagePattern === 'day';
            const s = sel ? cardSelected : cardUnselected;
            return (
              <div onClick={() => setUsagePattern('day')} style={{ borderRadius: '16px', padding: '20px', cursor: 'pointer', position: 'relative', transition: 'background 0.2s, border 0.2s', boxSizing: 'border-box', ...s }}>
                {sel && (
                  <div style={{ position: 'absolute', top: '14px', right: '14px', width: '20px', height: '20px', borderRadius: '50%', background: '#4E61F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="11" height="8" viewBox="0 0 11 8" fill="none"><path d="M1 4L3.8 7L10 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </div>
                )}
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#FFF7E0', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="4" fill="#F59E0B"/>
                    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" stroke="#FE9A00" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                </div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 600, color: sel ? '#4E61F6' : '#131927', marginBottom: '6px', transition: 'color 0.2s' }}>
                  Mostly during the day
                </div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 400, color: '#90A1B9', lineHeight: '18px', marginBottom: '16px' }}>
                  High daytime self-consumption. Solar panels deliver maximum direct savings.
                </div>
                <UsageBars pattern="day" isSelected={sel} />
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#90A1B9', marginTop: '10px' }}>Peak: 9 am – 5 pm</div>
              </div>
            );
          })()}

          {/* Mostly at night */}
          {(() => {
            const sel = usagePattern === 'night';
            const s = sel ? cardSelected : cardUnselected;
            return (
              <div onClick={() => setUsagePattern('night')} style={{ borderRadius: '16px', padding: '20px', cursor: 'pointer', position: 'relative', transition: 'background 0.2s, border 0.2s', boxSizing: 'border-box', ...s }}>
                {sel && (
                  <div style={{ position: 'absolute', top: '14px', right: '14px', width: '20px', height: '20px', borderRadius: '50%', background: '#4E61F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="11" height="8" viewBox="0 0 11 8" fill="none"><path d="M1 4L3.8 7L10 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </div>
                )}
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: sel ? 'rgba(78,97,246,0.10)' : '#F0F0F5', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', transition: 'background 0.2s' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M21 12.79A9 9 0 1111.21 3a7 7 0 109.79 9.79z" fill="#818CF8"/></svg>
                </div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 600, color: sel ? '#4E61F6' : '#131927', marginBottom: '6px', transition: 'color 0.2s' }}>
                  Mostly at night
                </div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 400, color: '#90A1B9', lineHeight: '18px', marginBottom: '16px' }}>
                  High evening and overnight load. A battery will significantly increase ROI.
                </div>
                <UsageBars pattern="night" isSelected={sel} />
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#90A1B9', marginTop: '10px' }}>Peak: 6 pm – midnight</div>
              </div>
            );
          })()}

        </div>
      </div>

      {/* ── Tariff & Retailer ── */}
      <div style={{ background: '#FFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '21px', display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative', overflow: 'visible' }}>
        <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '16px', fontWeight: 600, color: '#222F43' }}>
          Tariff &amp; Retailer
        </div>

        <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-start' }}>

          {/* Import tariff */}
          <div style={{ flex: 1 }}>
            <div style={fieldLabel}>Import tariff ($/kWh)</div>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', fontFamily: 'Urbanist, sans-serif', fontSize: '14px', color: '#90A1B9' }}>$</span>
              <input type="text" value={importTariff} onChange={e => setImportTariff(e.target.value)} placeholder="0.3" style={{ ...inputStyle, padding: '0 12px 0 28px' }} />
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
              {['22', '30', '42'].map(p => {
                const active = tariffPreset === p;
                return (
                  <button
                    key={p}
                    onClick={() => { setTariffPreset(p); setImportTariff(`0.${p}`); }}
                    style={{
                      flex: 1, height: '32px', borderRadius: '10px', cursor: 'pointer',
                      border: active ? '1px solid rgba(78,97,246,0.35)' : '1px solid #EDF2F7',
                      background: active ? 'rgba(78,97,246,0.08)' : '#F5F4F7',
                      fontFamily: 'Urbanist, sans-serif', fontSize: '13px', fontWeight: 600,
                      color: active ? '#4E61F6' : '#718096', transition: 'all 0.15s',
                    }}
                  >
                    {p}¢
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feed-in tariff */}
          <div style={{ flex: 1 }}>
            <div style={fieldLabel}>Feed-in tariff ($/kWh)</div>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', fontFamily: 'Urbanist, sans-serif', fontSize: '14px', color: '#90A1B9' }}>$</span>
              <input type="text" value={feedTariff} onChange={e => setFeedTariff(e.target.value)} placeholder="0.05" style={{ ...inputStyle, padding: '0 12px 0 28px' }} />
            </div>
            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#90A1B9', marginTop: '10px' }}>
              Credit earned for energy exported to grid
            </div>
          </div>

          {/* Electricity retailer */}
          <div style={{ flex: 1, position: 'relative' }}>
            <div style={fieldLabel}>Electricity retailer</div>
            <button
              onClick={() => setRetailerOpen(o => !o)}
              style={{
                ...inputStyle, padding: '0 12px', display: 'flex', alignItems: 'center',
                justifyContent: 'space-between', cursor: 'pointer', textAlign: 'left',
                color: retailer ? '#314158' : '#90A1B9',
              }}
            >
              <span>{retailer || 'Select retailer'}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M6 9l6 6 6-6" stroke="#90A1B9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>

            {retailerOpen && (
              <div style={{
                position: 'absolute', top: 'calc(100% + 11px)', right: 0, width: '305px',
                background: '#FFF', borderRadius: '20px', border: '1px solid #EDF2F7',
                boxShadow: '0 12px 40px rgba(15,23,42,0.12)', padding: '13px',
                display: 'flex', flexDirection: 'column', gap: '8px', zIndex: 20, boxSizing: 'border-box',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', height: '40px', background: '#F5F4F7', borderRadius: '12px', padding: '0 12px' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <circle cx="11" cy="11" r="7" stroke="#90A1B9" strokeWidth="2"/>
                    <path d="M21 21l-4-4" stroke="#90A1B9" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                  <input
                    type="text" value={retailerSearch} onChange={e => setRetailerSearch(e.target.value)}
                    placeholder="Search Retailer"
                    style={{ border: 'none', outline: 'none', background: 'transparent', fontFamily: 'Urbanist, sans-serif', fontSize: '14px', color: '#314158', width: '100%' }}
                  />
                </div>

                {filteredRetailers.map(r => {
                  const active = retailer === r;
                  return (
                    <div
                      key={r}
                      onClick={() => { setRetailer(r); setRetailerOpen(false); }}
                      style={{
                        height: '40px', borderRadius: '12px', padding: '0 12px',
                        display: 'flex', alignItems: 'center', cursor: 'pointer',
                        background: active ? 'rgba(78,97,246,0.08)' : 'transparent',
                        fontFamily: 'Urbanist, sans-serif', fontSize: '14px',
                        fontWeight: active ? 600 : 500,
                        color: active ? '#4E61F6' : '#314158',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => { if (!active) e.currentTarget.style.background = '#F8FAFC'; }}
                      onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}
                    >
                      {r}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* ── Household Context ── */}
      <div style={{ background: '#FFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '21px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '16px', fontWeight: 600, color: '#222F43' }}>
          Household Context
        </div>

        <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-start' }}>

          {/* People in household */}
          <div style={{ flex: 1 }}>
            <div style={fieldLabel}>People in household</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                onClick={() => setPeople(p => Math.max(1, p - 1))}
                style={{ width: '36px', height: '36px', borderRadius: '16px', border: '1px solid #E2E8F0', background: '#FFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '18px', color: '#314158' }}
              >
                −
              </button>
              <div style={{ flex: 1, height: '36px', borderRadius: '12px', background: '#F5F4F7', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '18px', fontWeight: 700, color: '#1A202C' }}>{people}</span>
                <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '13px', color: '#90A1B9' }}>people</span>
              </div>
              <button
                onClick={() => setPeople(p => p + 1)}
                style={{ width: '36px', height: '36px', borderRadius: '16px', border: '1px solid #E2E8F0', background: '#FFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '18px', color: '#314158' }}
              >
                +
              </button>
            </div>
          </div>

          {/* Bill period */}
          <div style={{ flex: 1 }}>
            <div style={fieldLabel}>Bill period / reference</div>
            <input type="text" value={billPeriod} onChange={e => setBillPeriod(e.target.value)} placeholder="e.g. Q4 2024 or Jan–Mar" style={{ ...inputStyle, padding: '0 12px' }} />
            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#90A1B9', marginTop: '8px' }}>
              Used to normalise seasonal usage
            </div>
          </div>

        </div>
      </div>

    </div>
  );
};

export default EnergyConsumptionProfile;