import React, { useState, useEffect } from 'react';

const F = "'Urbanist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

function calcMonthlyPayment(principal, annualRatePct, termYears) {
  const months = termYears * 12;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
}

const fmt  = n => Math.round(n).toLocaleString('en-AU');
const fmt2 = n => Number(n).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });


const StatCard = ({ label, sub, value, highlight }) => (
  <div style={{ flex: 1, background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px' }}>
    <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginBottom: '4px' }}>{label}</div>
    <div style={{ fontFamily: F, fontSize: '20px', fontWeight: 700, color: highlight ? '#4E61F6' : '#222F43' }}>{value}</div>
    {sub && <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginTop: '2px' }}>{sub}</div>}
  </div>
);

const SavingsRow = ({ label, value }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #F1F5F9' }}>
    <span style={{ fontFamily: F, fontSize: '13px', color: '#64748B' }}>{label}</span>
    <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#222F43' }}>{value}</span>
  </div>
);

const RepayRow = ({ label, value, valueColor }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
    <span style={{ fontFamily: F, fontSize: '13px', color: '#90A1B9' }}>{label}</span>
    <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: valueColor || '#E2E8F0' }}>{value}</span>
  </div>
);

const LoanInput = ({ label, value, onChange, suffix, hint, prefix }) => (
  <div style={{ marginBottom: '14px' }}>
    <label style={{ fontFamily: F, fontSize: '12px', color: '#90A1B9', display: 'block', marginBottom: '6px' }}>{label}</label>
    <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid #E2E8F0', borderRadius: '10px', background: '#F8FAFC', overflow: 'hidden', height: '42px' }}>
      {prefix && (
        <span style={{ padding: '0 12px', fontFamily: F, fontSize: '14px', color: '#64748B', borderRight: '1px solid #E2E8F0', background: '#F1F5F9', height: '100%', display: 'flex', alignItems: 'center' }}>
          {prefix}
        </span>
      )}
      <input
        type="number"
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{ flex: 1, border: 'none', background: 'transparent', fontFamily: F, fontSize: '14px', fontWeight: 600, color: '#222F43', padding: '0 12px', outline: 'none', minWidth: 0 }}
      />
      {suffix && <span style={{ padding: '0 12px', fontFamily: F, fontSize: '13px', color: '#64748B' }}>{suffix}</span>}
    </div>
    {hint && <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginTop: '4px' }}>{hint}</div>}
  </div>
);

const PaymentOptions = () => {
  const [tab, setTab] = useState('cash');
  const [proposalSaved, setProposalSaved] = useState(true);

  useEffect(() => {
    const id = 'urbanist-font-link';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Urbanist:wght@400;600;700;800&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  const [interestRate, setInterestRate] = useState('6.99');
  const [loanTerm, setLoanTerm] = useState('5');
  const [upfrontDeposit, setUpfrontDeposit] = useState('0');

  const systemSizeKw = 6.60;
  const equipment    = 17425;
  const installation = 4979;
  const rebates      = 3157;
  const netPayable   = equipment + installation - rebates;
  const deposit      = Math.round(netPayable * 0.10);
  const balance      = netPayable - deposit;
  const annualSaving = 1468;
  const paybackYrs   = (netPayable / annualSaving).toFixed(1);

  const loanTermNum  = Math.max(1, Math.min(12, parseFloat(loanTerm)      || 5));
  const rateNum      = Math.max(0.01,            parseFloat(interestRate)  || 6.99);
  const depositNum   = Math.max(0,               parseFloat(upfrontDeposit) || 0);
  const loanAmount   = Math.max(0, netPayable - depositNum);
  const months       = loanTermNum * 12;
  const monthlyPmt   = calcMonthlyPayment(loanAmount, rateNum, loanTermNum);
  const weeklyEquiv  = (monthlyPmt * 12) / 52;
  const totalRepay   = monthlyPmt * months;
  const totalInterest = totalRepay - loanAmount;
  const monthlyBillSaving = annualSaving / 12;

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', background: 'transparent', overflowY: 'auto', alignItems: 'flex-start' }}>

      {/* ── Left main content ── */}
      <div style={{ flex: 1, padding: '28px 28px 60px', minWidth: 0 }}>

        {/* Page header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect x="2" y="5" width="20" height="14" rx="2" stroke="#4E61F6" strokeWidth="1.5"/>
              <path d="M2 10h20" stroke="#4E61F6" strokeWidth="1.5"/>
              <path d="M6 15h4" stroke="#4E61F6" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <div>
            <h2 style={{ margin: 0, fontFamily: F, fontSize: '18px', fontWeight: 700, color: '#222F43' }}>Payment Options</h2>
            <p style={{ margin: 0, fontFamily: F, fontSize: '13px', color: '#90A1B9' }}>Select the financing method for your solar proposal</p>
          </div>
        </div>

        {/* System Price Summary bar */}
        <div style={{ background: '#FFF', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="#64748B" strokeWidth="1.5"/>
              <path d="M12 8v4M12 16v.5" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#64748B' }}>System Price Summary</span>
            <span style={{ fontFamily: F, fontSize: '12px', color: '#90A1B9' }}>{systemSizeKw.toFixed(2)}kW · 18 panels</span>
          </div>
          <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
            {[
              ['Equipment',    `$${fmt(equipment)}`],
              ['Installation', `$${fmt(installation)}`],
              ['Rebates',      `-$${fmt(rebates)}`],
            ].map(([k, v]) => (
              <div key={k} style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9' }}>{k}</div>
                <div style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: k === 'Rebates' ? '#22C55E' : '#222F43' }}>{v}</div>
              </div>
            ))}
            <div style={{ textAlign: 'right', paddingLeft: '12px', borderLeft: '1px solid #E2E8F0' }}>
              <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9' }}>Net Payable</div>
              <div style={{ fontFamily: F, fontSize: '15px', fontWeight: 700, color: '#222F43' }}>${fmt(netPayable)}</div>
            </div>
          </div>
        </div>

        {/* Cash / Loan tabs */}
        <div style={{ display: 'flex', borderRadius: '12px', border: '1px solid #E2E8F0', overflow: 'hidden', marginBottom: '16px' }}>
          <button
            onClick={() => setTab('cash')}
            style={{ flex: 1, height: '44px', border: 'none', background: tab === 'cash' ? '#4E61F6' : '#FFF', fontFamily: F, fontSize: '14px', fontWeight: 600, color: tab === 'cash' ? '#FFF' : '#718096', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', transition: 'all 0.15s' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke={tab === 'cash' ? '#FFF' : '#718096'} strokeWidth="1.5"/>
              <path d="M12 6v2M12 16v2M8.5 9.5C8.5 8.12 10.12 7 12 7s3.5 1.12 3.5 2.5S13.88 12 12 12s-3.5 1.12-3.5 2.5S9.88 17 12 17s3.5-1.12 3.5-2.5" stroke={tab === 'cash' ? '#FFF' : '#718096'} strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
            Cash
          </button>
          <button
            onClick={() => setTab('loan')}
            style={{ flex: 1, height: '44px', border: 'none', borderLeft: '1px solid #E2E8F0', background: tab === 'loan' ? '#4E61F6' : '#FFF', fontFamily: F, fontSize: '14px', fontWeight: 600, color: tab === 'loan' ? '#FFF' : '#718096', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', transition: 'all 0.15s' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <rect x="2" y="5" width="20" height="14" rx="2" stroke={tab === 'loan' ? '#FFF' : '#718096'} strokeWidth="1.5"/>
              <path d="M2 10h20" stroke={tab === 'loan' ? '#FFF' : '#718096'} strokeWidth="1.5"/>
            </svg>
            Loan
          </button>
        </div>

        {/* ── CASH TAB ── */}
        {tab === 'cash' && (
          <>
            <div style={{ background: '#FFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="9" stroke="#4E61F6" strokeWidth="1.5"/>
                      <path d="M12 6v2M12 16v2M8.5 9.5C8.5 8.12 10.12 7 12 7s3.5 1.12 3.5 2.5S13.88 12 12 12s-3.5 1.12-3.5 2.5S9.88 17 12 17s3.5-1.12 3.5-2.5" stroke="#4E61F6" strokeWidth="1.3" strokeLinecap="round"/>
                    </svg>
                  </div>
                  <div>
                    <div style={{ fontFamily: F, fontSize: '15px', fontWeight: 700, color: '#222F43' }}>Cash Purchase</div>
                    <div style={{ fontFamily: F, fontSize: '12px', color: '#90A1B9', marginTop: '2px' }}>Best long-term ROI · deposit then balance</div>
                  </div>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', height: '24px', padding: '0 12px', borderRadius: '20px', background: '#EEF2FF', fontFamily: F, fontSize: '12px', fontWeight: 600, color: '#4E61F6' }}>Recommended</div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
                <StatCard label="Deposit (10%)" sub="On signing"       value={`$${fmt(deposit)}`}/>
                <StatCard label="Balance (90%)" sub="On installation"  value={`$${fmt(balance)}`}/>
                <StatCard label="Payback Period" sub="Est. savings"    value={`${paybackYrs} yrs`} highlight/>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderTop: '1px solid #F1F5F9' }}>
                <span style={{ fontFamily: F, fontSize: '14px', color: '#64748B' }}>Total Investment</span>
                <span style={{ fontFamily: F, fontSize: '18px', fontWeight: 700, color: '#4E61F6' }}>${fmt(netPayable)}</span>
              </div>
            </div>

            <div style={{ background: '#FFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px' }}>
              <div style={{ fontFamily: F, fontSize: '14px', fontWeight: 700, color: '#222F43', marginBottom: '4px' }}>Projected Savings</div>
              {[
                ['Annual Savings',  `$${fmt(annualSaving)}/yr`],
                ['5-Year Savings',  `$${fmt(annualSaving * 5)}`],
                ['10-Year Savings', `$${fmt(annualSaving * 10)}`],
                ['25-Year Savings', `$${fmt(annualSaving * 25)}`],
              ].map(([label, value]) => (
                <SavingsRow key={label} label={label} value={value}/>
              ))}
            </div>
          </>
        )}

        {/* ── LOAN TAB ── */}
        {tab === 'loan' && (
          <div style={{ display: 'flex', gap: '16px' }}>

            {/* Loan Configuration */}
            <div style={{ flex: '0 0 44%', background: '#FFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ fontFamily: F, fontSize: '15px', fontWeight: 700, color: '#222F43', marginBottom: '18px' }}>Loan Configuration</div>

              <LoanInput
                label="Interest Rate"
                value={interestRate}
                onChange={setInterestRate}
                suffix="%"
                hint="Typical 5% - 6.5%"
              />
              <LoanInput
                label="Loan Term"
                value={loanTerm}
                onChange={setLoanTerm}
                suffix="yrs"
                hint="Max 12 years"
              />
              <LoanInput
                label="Upfront Deposit"
                value={upfrontDeposit}
                onChange={setUpfrontDeposit}
                prefix="$"
                hint="Min $0"
              />

              <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: F, fontSize: '13px', color: '#64748B' }}>Loan Amount</span>
                <span style={{ fontFamily: F, fontSize: '16px', fontWeight: 700, color: '#4E61F6' }}>${fmt(loanAmount)}</span>
              </div>
            </div>

            {/* Repayment Summary */}
            <div style={{ flex: 1, background: '#0F1923', borderRadius: '12px', padding: '20px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ fontFamily: F, fontSize: '14px', fontWeight: 700, color: '#E2E8F0', marginBottom: '16px' }}>Repayment Summary</div>

              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginBottom: '4px' }}>Monthly Payment</div>
                <div style={{ fontFamily: F, fontSize: '30px', fontWeight: 800, color: '#22C55E', lineHeight: 1 }}>
                  ${fmt(Math.round(monthlyPmt))}
                </div>
                <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginTop: '5px' }}>
                  {months} months @ {rateNum.toFixed(2)}% pa
                </div>
              </div>

              <div style={{ flex: 1 }}>
                <RepayRow label="Weekly Equiv."   value={`$${fmt2(weeklyEquiv)}`}/>
                <RepayRow label="Total Repayment" value={`$${fmt(Math.round(totalRepay))}`}/>
                <RepayRow label="Total Interest"  value={`$${fmt(Math.round(totalInterest))}`} valueColor="#F59E0B"/>
                <RepayRow label="Savings/Month"   value={`$${fmt(Math.round(monthlyBillSaving))}`} valueColor="#22C55E"/>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Right sidebar (transparent column) ── */}
      <div style={{ width: 280, background: 'transparent', flexShrink: 0, display: 'flex', flexDirection: 'column', minHeight: '100vh', padding: '18px' }}>

        {/* Proposal Summary — the ONLY dark box */}
        <div style={{ background: '#0F1923', borderRadius: '16px', padding: '20px 18px', flexShrink: 0 }}>

          {/* Title */}
          <div style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#90A1B9', letterSpacing: '0.04em', marginBottom: '14px' }}>
            Proposal Summary
          </div>

          {/* Total Investment inner card */}
          <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '16px', marginBottom: '18px' }}>
            <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginBottom: '6px' }}>Total Investment</div>
            <div style={{ fontFamily: F, fontSize: '32px', fontWeight: 800, color: '#22C55E', lineHeight: 1 }}>
              ${fmt(netPayable)}
            </div>
          </div>

          {/* Info rows */}
          {[
            { label: 'Payment Method', value: tab === 'cash' ? 'Cash Upfront' : 'Loan Finance' },
            { label: 'System Size',    value: '0kW' },
            { label: 'Annual Saving',  value: `$${fmt(annualSaving)}/yr`,          color: '#22C55E' },
            { label: 'Payback',        value: `${paybackYrs} yrs` },
            { label: 'STC Rebate',     value: `-$${fmt(rebates)}`,                 color: '#22C55E' },
            { label: 'Monthly Pmt',    value: `$${fmt(Math.round(monthlyPmt))}` },
            { label: 'Interest Total', value: `$${fmt(Math.round(totalInterest))}` },
          ].map(({ label, value, color }, i, arr) => (
            <div
              key={label}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 0',
                borderBottom: i < arr.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none',
              }}
            >
              <span style={{ fontFamily: F, fontSize: '12px', color: '#90A1B9' }}>{label}</span>
              <span style={{ fontFamily: F, fontSize: '12px', fontWeight: 600, color: color || '#E2E8F0' }}>{value}</span>
            </div>
          ))}
        </div>
        {/* end dark Proposal Summary box */}

        {/* Customer white card */}
        <div style={{ margin: '14px 0 0', background: '#FFFFFF', borderRadius: '14px', padding: '16px', flexShrink: 0, border: '1px solid #E2E8F0' }}>
          <div style={{ fontFamily: F, fontSize: '13px', fontWeight: 700, color: '#222F43', marginBottom: '12px' }}>Customer</div>
          {[
            { label: 'Name',    value: 'John Doe' },
            { label: 'Address', value: '6 Hibble St' },
          ].map(({ label, value }, i, arr) => (
            <div
              key={label}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '9px 0',
                borderBottom: i < arr.length - 1 ? '1px solid #F1F5F9' : 'none',
              }}
            >
              <span style={{ fontFamily: F, fontSize: '12px', color: '#90A1B9' }}>{label}</span>
              <span style={{ fontFamily: F, fontSize: '12px', fontWeight: 600, color: '#222F43' }}>{value}</span>
            </div>
          ))}
        </div>

        {/* Generate Proposal + saved state */}
        <div style={{ padding: '14px 0 0', flexShrink: 0 }}>
          <button
            onClick={() => setProposalSaved(true)}
            style={{
              width: '100%', height: '44px', borderRadius: '12px', border: 'none',
              background: '#4E61F6', fontFamily: F, fontSize: '14px', fontWeight: 700,
              color: '#FFF', cursor: 'pointer', display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: '8px', marginBottom: proposalSaved ? '12px' : 0,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="white" strokeWidth="1.5"/>
              <path d="M14 2v6h6M9 15h6M9 11h6M9 7h2" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            Generate Proposal
          </button>

          {proposalSaved && (
            <>
              {/* Success badge */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '11px 13px', borderRadius: '10px', background: 'rgba(34,197,94,0.10)', border: '1px solid rgba(34,197,94,0.20)', marginBottom: '10px' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: '1px' }}>
                  <circle cx="12" cy="12" r="10" fill="#22C55E"/>
                  <path d="M7.5 12l3 3 5.5-5.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <div>
                  <div style={{ fontFamily: F, fontSize: '12px', fontWeight: 700, color: '#22C55E', marginBottom: '2px' }}>Proposal saved!</div>
                  <div style={{ fontFamily: F, fontSize: '11px', color: '#86EFAC', lineHeight: 1.45 }}>Your project has been created successfully.</div>
                </div>
              </div>

              {/* View Proposal button */}
              <button
                style={{
                  width: '100%', height: '44px', borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  background: '#FFFFFF',
                  fontFamily: F, fontSize: '14px', fontWeight: 600, color: '#475569',
                  cursor: 'pointer', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', gap: '8px',
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                  <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M15 3h6v6M10 14L21 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                View Proposal
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentOptions;