import React from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// DESIGNS PANEL — lets one client have multiple solar layout/equipment
// variants ("Design 1", "Design 1 Copy", ...). Only the step-5 layout
// (panels/MPPTs/strings/product) is per-design; the roof/site drawing from
// step 4 is shared across all of them. New designs are created via the
// "Duplicate Project" action in the Advanced panel.
// ─────────────────────────────────────────────────────────────────────────────
const ChevronDown = () => (
  <svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M0.666504 0.666667L4.6665 4.66667L8.6665 0.666667" stroke="#718096" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/></svg>
);
const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M11.6667 3.5L5.25 9.91667L2.33333 7" stroke="#00A63E" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
);

const summarizeDesign = (design, activeDesignId, livePanels, liveMppts) => {
  const isActive = design.id === activeDesignId;
  const srcPanels = isActive ? livePanels : (design.panels || []);
  const srcMppts  = isActive ? liveMppts  : (design.mppts  || []);
  const groupIds = new Set(srcPanels.filter(p => p.groupId).map(p => p.groupId));
  const totalKw = srcPanels.reduce((sum, p) => sum + ((p.product?.ratingW || 0) / 1000), 0);
  const withProduct = srcPanels.find(p => p.product);
  const productName = withProduct?.product?.name || withProduct?.product?.model || null;
  return { isActive, arrayCount: groupIds.size, panelCount: srcPanels.length, totalKw, productName, mpptCount: srcMppts.length };
};

const DesignsPanel = ({
  designsOpen = false,
  designs = [],
  activeDesignId = null,
  panels = [],
  mppts = [],
  onSwitchDesign,
  onChangeSolarModel,
}) => {
  if (!designsOpen) return null;

  const active = designs.find(d => d.id === activeDesignId);
  const activeSummary = active ? summarizeDesign(active, activeDesignId, panels, mppts) : null;

  return (
    <div style={S.wrapper}>
      <div style={S.sectionLabel}>Designs for this client</div>

      <div style={S.list}>
        {designs.map(d => {
          const s = summarizeDesign(d, activeDesignId, panels, mppts);
          return (
            <div
              key={d.id}
              style={{ ...S.row, ...(s.isActive ? S.rowActive : null) }}
              onClick={() => !s.isActive && onSwitchDesign?.(d.id)}
            >
              <div style={S.rowTop}>
                <span style={S.rowName}>{d.name}</span>
                {s.isActive ? (
                  <span style={S.activeBadge}><CheckIcon />Active</span>
                ) : (
                  <span style={S.switchHint}>Switch</span>
                )}
              </div>
              <div style={S.rowSub}>
                {s.arrayCount} array{s.arrayCount === 1 ? '' : 's'} · {s.panelCount} panel{s.panelCount === 1 ? '' : 's'} · {s.totalKw.toFixed(2)} kW
              </div>
            </div>
          );
        })}
      </div>

      {active && (
        <>
          <div style={S.divider} />
          <div style={S.sectionLabel}>Selected equipment — {active.name}</div>

          <div style={S.equipRow} onClick={() => onChangeSolarModel?.()}>
            <div style={S.equipInfo}>
              <span style={S.equipLabel}>Solar Panel</span>
              <span style={S.equipValue}>{activeSummary.productName || 'No model selected'}</span>
            </div>
            <ChevronDown />
          </div>
          <div style={S.equipRowStatic}>
            <div style={S.equipInfo}>
              <span style={S.equipLabel}>Inverter / MPPT</span>
              <span style={S.equipValue}>
                {activeSummary.mpptCount > 0 ? `${activeSummary.mpptCount} MPPT${activeSummary.mpptCount === 1 ? '' : 's'} configured` : 'Not configured'}
              </span>
            </div>
          </div>

          <div style={S.hint}>Tap Solar Panel to choose the model used for the next panels you place in this design.</div>
        </>
      )}
    </div>
  );
};

// ─── STYLES ───────────────────────────────────────────────────────────────────
const S = {
  wrapper: {
    position: 'absolute', top: '50px', left: '0px', display: 'flex', width: '280px',
    padding: '12px', flexDirection: 'column', gap: '4px', borderRadius: '20px',
    border: '1px solid #E2E8F0', background: 'rgba(255,255,255,0.97)',
    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', fontFamily: 'Urbanist,sans-serif',
    boxSizing: 'border-box', zIndex: 1200,
  },
  sectionLabel: { fontSize: '10px', fontWeight: 700, color: '#90A1B9', textTransform: 'uppercase', letterSpacing: '0.5px', margin: '4px 2px' },
  list: { display: 'flex', flexDirection: 'column', gap: '6px' },
  row: { padding: '10px 12px', borderRadius: '12px', border: '1px solid #F1F5F9', cursor: 'pointer', transition: 'background 0.12s' },
  rowActive: { background: '#F0FDF4', border: '1px solid #BBF7D0', cursor: 'default' },
  rowTop: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  rowName: { fontSize: '13px', fontWeight: 600, color: '#2D3748' },
  activeBadge: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', fontWeight: 700, color: '#00A63E' },
  switchHint: { fontSize: '10px', fontWeight: 600, color: '#4E61F6' },
  rowSub: { fontSize: '11px', color: '#94A3B8', marginTop: '3px' },
  divider: { margin: '8px 2px', borderBottom: '1px solid #f1f5f9' },
  equipRow: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 12px',
    borderRadius: '12px', border: '1px solid #E2E8F0', cursor: 'pointer', marginBottom: '6px',
  },
  equipRowStatic: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 12px',
    borderRadius: '12px', border: '1px solid #F1F5F9', marginBottom: '6px',
  },
  equipInfo: { display: 'flex', flexDirection: 'column', gap: '2px' },
  equipLabel: { fontSize: '10px', fontWeight: 700, color: '#90A1B9', textTransform: 'uppercase', letterSpacing: '0.3px' },
  equipValue: { fontSize: '12px', fontWeight: 600, color: '#2D3748' },
  hint: { fontSize: '10px', color: '#94A3B8', padding: '2px 2px 0', lineHeight: '14px' },
};

export default DesignsPanel;
