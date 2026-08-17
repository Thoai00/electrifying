import React from 'react';
import { buildData, fmtKw, F } from './ProposalDocument';

// ─── Trust badges row (decorative — same role as the certification seals on
// a printed proposal cover letter; not tied to any real verification). Shapes
// vary (circle/shield/ribbon) to mirror the mixed badge silhouettes typical
// of these award rows instead of five identical circles. ──────────────────
const BADGES = [
  { label: 'Approved\nSeller',  color: '#0EA5E9', shape: 'circle', icon: (<path d="M9 12.5l2 2 4-4.5" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>) },
  { label: 'Platinum\nDealer',  color: '#64748B', shape: 'shield', icon: (<path d="M12 7.5l-2.6 1.5v2.6c0 1.6 1.1 2.4 2.6 3 1.5-.6 2.6-1.4 2.6-3V9l-2.6-1.5z" fill="#fff"/>) },
  { label: 'AllStar\n2025',     color: '#D97706', shape: 'ribbon', icon: (<path d="M12 6.2l1.5 3 3.3.5-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.5 1.5-3z" fill="#fff"/>) },
  { label: 'Finalist\n2024',    color: '#1E293B', shape: 'circle', icon: (<path d="M12 7v8M9 11l3 3 3-3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>) },
  { label: 'Top Brand\nPV',     color: '#94A3B8', shape: 'shield', icon: (<path d="M7 8.5h10v5.2H7zM9.2 8.5V6.8h5.6v1.7" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" fill="none"/>) },
];

const BADGE_CLIP = {
  circle: '50%',
  shield: '50% 50% 50% 50% / 18% 18% 45% 45%',
  ribbon: '50% 50% 50% 50% / 50% 50% 30% 30%',
};

function Badge({ label, color, shape, icon }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', flex: 1, minWidth: 0 }}>
      <div style={{
        width: 38, height: 38, borderRadius: BADGE_CLIP[shape] ?? '50%', background: color,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        boxShadow: '0 2px 5px rgba(0,0,0,0.18)',
      }}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none">{icon}</svg>
      </div>
      <span style={{ fontFamily: F, fontSize: '8.5px', fontWeight: 600, color: '#64748B', textAlign: 'center', lineHeight: 1.3, whiteSpace: 'pre-line' }}>{label}</span>
    </div>
  );
}

export default function ProposalCoverModal({ isOpen, onBack, onContinue, ...proposalProps }) {
  if (!isOpen) return null;
  const data = buildData(proposalProps);
  const { customer, date, system } = data;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 8600,
      background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '20px', boxSizing: 'border-box',
    }}>
      <div style={{
        position: 'relative', width: '100%', maxWidth: '460px', maxHeight: 'calc(100vh - 40px)',
        background: '#fff', borderRadius: '20px', boxShadow: '0 32px 80px rgba(0,0,0,0.35)',
        boxSizing: 'border-box', display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>

        {/* Close button lives outside the scrollable area below, so it never
            scrolls out of view, and gets its own shadow so it stays visible
            regardless of what's behind/under it. */}
        <button onClick={onBack} style={{
          position: 'absolute', top: 14, right: 14, width: 32, height: 32, borderRadius: '50%',
          border: 'none', background: '#fff', cursor: 'pointer', zIndex: 2,
          boxShadow: '0 2px 10px rgba(15,23,42,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M12 4L4 12M4 4L12 12" stroke="#334155" strokeWidth="1.8" strokeLinecap="round"/></svg>
        </button>

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '28px 26px 22px', boxSizing: 'border-box' }}>

        {/* ── Brand (icon + name/tagline sit side-by-side, centered as one group) ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '18px' }}>
          <div style={{ width: 38, height: 38, borderRadius: '11px', background: 'linear-gradient(135deg,#4E61F6,#6C7DFF)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L2 7l10 5 10-5-10-5z" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
              <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <div style={{ fontFamily: F, fontSize: '14px', fontWeight: 700, color: '#1E293B', lineHeight: 1.25 }}>Electrifying</div>
            <div style={{ fontFamily: F, fontSize: '11px', color: '#94A3B8', lineHeight: 1.25 }}>Solar Design Platform</div>
          </div>
        </div>

        {/* ── Title ── */}
        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          <div style={{ fontFamily: F, fontSize: '19px', fontWeight: 800, color: '#1E293B' }}>Solar Energy System Proposal</div>
          <div style={{ fontFamily: F, fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>{fmtKw(system.systemKw)} kW System · {date}</div>
        </div>

        <div style={{ height: 1, background: '#F1F5F9', margin: '0 -26px 18px' }}/>

        {/* ── Letter body ── */}
        <div style={{ fontFamily: F, fontSize: '13px', color: '#334155', lineHeight: 1.75, marginBottom: '18px' }}>
          <p style={{ margin: '0 0 12px' }}>Dear <strong>{customer.name}</strong>,</p>
          <p style={{ margin: '0 0 12px' }}>We appreciate the opportunity to present this custom proposal for your solar energy solution.</p>
          <p style={{ margin: '0 0 12px' }}>This document outlines a tailored solar and battery system, designed by our team to deliver significant savings and greater energy independence. Inside, you will find a detailed breakdown of a high-quality system, expertly engineered for maximum performance, safety, and reliability based on your specific needs.</p>
          <p style={{ margin: '0 0 12px' }}>Please take your time to review the details. We are ready and available to schedule a follow-up call or visit to walk you through the proposal and discuss any questions you may have.</p>
          <p style={{ margin: 0 }}>Thank you for considering us as your trusted energy partner.</p>
        </div>

        {/* ── Connections ── */}
        <div style={{ background: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '12px', padding: '14px 16px', marginBottom: '18px' }}>
          <div style={{ fontFamily: F, fontSize: '9.5px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>Connections</div>
          <div style={{ fontFamily: F, fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '4px' }}>Electrifying</div>
          <div style={{ fontFamily: F, fontSize: '11.5px', color: '#64748B', marginBottom: '2px' }}>ABN: 12 345 678 901</div>
          <div style={{ fontFamily: F, fontSize: '11.5px', color: '#64748B' }}>Installer: Demo User (CEC Accredited)</div>
        </div>

        {/* ── Trust badges ── */}
        <div style={{ display: 'flex', gap: '6px', marginBottom: '18px' }}>
          {BADGES.map(b => <Badge key={b.label} {...b} />)}
        </div>

        {/* ── Banner: installer-on-roof scene, illustrated (no stock photo asset available) ── */}
        <div style={{ borderRadius: '14px', overflow: 'hidden', marginBottom: '20px', height: '120px' }}>
          <svg viewBox="0 0 400 120" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
            <defs>
              <linearGradient id="coverSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5FA8E8"/>
                <stop offset="100%" stopColor="#BFE3FB"/>
              </linearGradient>
            </defs>
            <rect width="400" height="120" fill="url(#coverSky)"/>
            <circle cx="335" cy="28" r="18" fill="#FFE9A8"/>
            <g opacity="0.55" fill="#fff">
              <ellipse cx="70" cy="30" rx="30" ry="10"/>
              <ellipse cx="95" cy="24" rx="22" ry="9"/>
              <ellipse cx="180" cy="22" rx="24" ry="8"/>
            </g>
            {/* tree */}
            <g>
              <rect x="18" y="68" width="6" height="36" fill="#5B4636"/>
              <circle cx="21" cy="62" r="20" fill="#2F7A3A"/>
              <circle cx="8" cy="70" r="13" fill="#347F40"/>
              <circle cx="36" cy="70" r="13" fill="#347F40"/>
            </g>
            {/* roof + panels */}
            <polygon points="120,104 260,104 220,58 160,58" fill="#3B2F2F"/>
            <polygon points="135,100 245,100 213,64 167,64" fill="#22324A"/>
            {[0, 1, 2, 3].map(i => (
              <rect key={i} x={140 + i * 27} y={70 + i * 1.2} width="23" height="26" fill="#16283F" stroke="#3E5A7D" strokeWidth="1"/>
            ))}
            {/* installer silhouette */}
            <g transform="translate(225,55)">
              <circle cx="0" cy="-2" r="5" fill="#1E293B"/>
              <rect x="-5" y="3" width="10" height="16" rx="3" fill="#F59E0B"/>
              <rect x="-6" y="18" width="5" height="14" rx="2" fill="#1E293B"/>
              <rect x="2" y="18" width="5" height="14" rx="2" fill="#1E293B"/>
            </g>
            <rect width="400" height="120" fill="rgba(8,18,40,0.10)"/>
          </svg>
        </div>

        {/* ── Actions ── */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={onBack} style={{
            flex: 1, height: '46px', borderRadius: '12px', border: '1px solid #E2E8F0', background: '#fff',
            color: '#475569', fontFamily: F, fontSize: '14px', fontWeight: 600, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
          }}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 12.5L5 8l4.5-4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Back
          </button>
          <button onClick={onContinue} style={{
            flex: 2, height: '46px', borderRadius: '12px', border: 'none',
            background: 'linear-gradient(135deg,#4E61F6,#6C7DFF)', color: '#fff',
            fontFamily: F, fontSize: '14px', fontWeight: 700, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
            boxShadow: '0 8px 20px rgba(78,97,246,0.35)',
          }}>
            Continue to Proposal
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M6.5 3.5L11 8l-4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
