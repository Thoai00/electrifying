import React, { useState, useMemo } from 'react';

const font = 'Urbanist, sans-serif';

// ─── Icons ────────────────────────────────────────────────────────────────────

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" style={{ flexShrink: 0 }}>
    <path d="M13.125 13.125L16.5 16.5" stroke="#718096" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M15 8.25C15 4.52208 11.978 1.5 8.25 1.5C4.52208 1.5 1.5 4.52208 1.5 8.25C1.5 11.978 4.52208 15 8.25 15C11.978 15 15 11.978 15 8.25Z" stroke="#718096" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ChevronDown = ({ collapsed }) => (
  <svg
    width="16" height="16" viewBox="0 0 16 16" fill="none"
    style={{ transition: 'transform 0.2s', transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)', flexShrink: 0 }}
  >
    <path d="M4 6L8 10L12 6" stroke="#9EA2AE" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CheckmarkSVG = () => (
  <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
    <path d="M0.75 5.75L4.08333 9.08333L12.4167 0.75" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const PrevArrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

const NextArrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

// ─── Filter Sub-components ────────────────────────────────────────────────────

const RadioOption = ({ label, checked, onClick }) => (
  <div onClick={onClick} style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', marginBottom: '2px' }}>
    <div style={{ display: 'flex', width: '34px', padding: '5px 12px', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 0.75C18.2132 0.75 23.25 5.7868 23.25 12C23.25 18.2132 18.2132 23.25 12 23.25C5.7868 23.25 0.75 18.2132 0.75 12C0.75 5.7868 5.7868 0.75 12 0.75Z"
          stroke={checked ? '#4E61F6' : '#D2D5DB'} strokeWidth="1.5"
        />
        {checked && <circle cx="12" cy="12" r="6" fill="#4E61F6" />}
      </svg>
    </div>
    <div style={{ display: 'flex', padding: '5px 12px', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', flex: '1 0 0' }}>
      <span style={{ color: '#131927', fontFamily: font, fontSize: '14px', fontWeight: 400, lineHeight: '20px' }}>{label}</span>
    </div>
  </div>
);

const CheckboxOption = ({ label, checked, onClick }) => (
  <div onClick={onClick} style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', marginBottom: '2px' }}>
    <div style={{ display: 'flex', width: '34px', padding: '5px 12px', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
      <div style={{
        width: '24px', height: '24px', padding: '2px',
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        borderRadius: '8px',
        background: checked ? '#4E61F6' : '#fff',
        border: checked ? 'none' : '1.5px solid #D2D5DB',
        boxSizing: 'border-box',
      }}>
        {checked && <CheckmarkSVG />}
      </div>
    </div>
    <div style={{ display: 'flex', padding: '5px 12px', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', flex: '1 0 0' }}>
      <span style={{ color: '#131927', fontFamily: font, fontSize: '14px', fontWeight: 400, lineHeight: '20px' }}>{label}</span>
    </div>
  </div>
);

const FilterSection = ({ title, sectionKey, expanded, onToggle, children }) => (
  <div style={{ marginBottom: '4px' }}>
    <div
      onClick={() => onToggle(sectionKey)}
      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', marginBottom: '6px' }}
    >
      <h4 style={{ color: '#2D3748', fontFamily: font, fontSize: '16px', fontWeight: 600, lineHeight: '20px', margin: 0 }}>{title}</h4>
      <ChevronDown collapsed={!expanded} />
    </div>
    {expanded && <div>{children}</div>}
  </div>
);

// ─── Solar Panel Preview ──────────────────────────────────────────────────────
const SolarPanelPreview = ({ width = 60, height = 90 }) => (
  <div style={{
    width, height,
    background: '#1a3a5c',
    borderRadius: '4px',
    border: '2px solid #1e2d3d',
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr',
    gridTemplateRows: '1fr 1fr 1fr 1fr 1fr 1fr',
    gap: '1px',
    padding: '3px',
    boxSizing: 'border-box',
    flexShrink: 0,
  }}>
    {Array.from({ length: 18 }).map((_, i) => (
      <div key={i} style={{
        background: 'linear-gradient(135deg, #1e4a6e 0%, #0d2a45 100%)',
        borderRadius: '1px',
        border: '0.5px solid #2a5a7e',
      }} />
    ))}
  </div>
);

// ─── Product Thumbnail ────────────────────────────────────────────────────────
const ProductThumb = ({ name }) => (
  <div style={{
    width: '41px', height: '41px', flexShrink: 0,
    borderRadius: '8px', border: '1px solid #E2E8F0',
    background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  }}>
    <SolarPanelPreview width={35} height={35} />
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────
const ProductSelectorModal = ({ isOpen, onClose, onProductSelected }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [pendingProduct, setPendingProduct] = useState(null);

  const [expandedSections, setExpandedSections] = useState({
    stock: true, brand: true, warranty: true, rating: true,
  });

  const [filters, setFilters] = useState({
    stock: 'All Stock', brands: ['All'], warranty: ['All'], rating: ['All'],
  });

  const products = [
    { id: 1, name: "SolarEdge Home Battery DSH", updated: "10/15/2023", brand: "Trina Solar",  model: "TSM-440NEG9R.28", specs: "440W · N-Type",  price: 280,   cost: 210,  status: "In Stock",     warranty: "10 years", rating: "2kW - 3kW" },
    { id: 2, name: "Fronius Primo 475W Panel",   updated: "11/11/2023", brand: "Fronius",      model: "Primo 5.0-1",     specs: "475W · N-Type",  price: 280,   cost: 210,  status: "In Stock",     warranty: "5 years",  rating: "3kW - 5kW" },
    { id: 3, name: "Jinko Eagle 5kW Hybrid",     updated: "08/10/2023", brand: "Jinko Solar",  model: "JKM475N-60HL4",   specs: "5kW · Hybrid",   price: 1950,  cost: 1400, status: "In Stock",     warranty: "10 years", rating: "3kW - 5kW" },
    { id: 4, name: "Tesla Powerwall 2",          updated: "11/11/2023", brand: "Tesla",        model: "PW2-1",           specs: "13.5kWh",        price: 10500, cost: 9000, status: "In Stock",     warranty: "10 years", rating: "3kW - 5kW" },
    { id: 5, name: "SolarEdge Symo 10kW",        updated: "09/20/2023", brand: "Fronius",      model: "Symo 10.0",       specs: "10kW",           price: 2100,  cost: 1800, status: "Out of Stock", warranty: "5 years",  rating: "3kW - 5kW" },
    { id: 6, name: "Jinko Tiger Pro 400W",       updated: "10/05/2023", brand: "Jinko Solar",  model: "JKM400",          specs: "400W",           price: 250,   cost: 190,  status: "In Stock",     warranty: "10 years", rating: "< 2kW"    },
    { id: 7, name: "Trina Vertex S 400W",        updated: "12/01/2023", brand: "Trina Solar",  model: "TSM-DE09",        specs: "400W",           price: 260,   cost: 200,  status: "In Stock",     warranty: "5 years",  rating: "< 2kW"    },
    { id: 8, name: "Fronius Smart Meter 63A",    updated: "01/15/2024", brand: "Fronius",      model: "63A-3",           specs: "Three Phase",    price: 400,   cost: 320,  status: "In Stock",     warranty: "10 years", rating: "< 2kW"    },
  ];

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const s = searchTerm.toLowerCase();
      return (
        (p.name.toLowerCase().includes(s) || p.brand.toLowerCase().includes(s)) &&
        (filters.stock === 'All Stock' || p.status === filters.stock) &&
        (filters.brands.includes('All') || filters.brands.includes(p.brand)) &&
        (filters.warranty.includes('All') || filters.warranty.includes(p.warranty)) &&
        (filters.rating.includes('All') || filters.rating.includes(p.rating))
      );
    });
  }, [searchTerm, filters]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const currentItems = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (!isOpen) return null;

  const toggleSection = (key) => setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));

  const handleCheckbox = (category, value) => {
    setFilters(prev => {
      if (value === 'All') return { ...prev, [category]: ['All'] };
      const cur = prev[category];
      let next = cur.includes(value)
        ? cur.filter(i => i !== value)
        : [...cur.filter(i => i !== 'All'), value];
      if (next.length === 0) next = ['All'];
      return { ...prev, [category]: next };
    });
    setCurrentPage(1);
  };

  const toggleRowSelect = (product) => {
    setSelectedRows(prev => {
      const next = new Set(prev);
      next.has(product.id) ? next.delete(product.id) : next.add(product.id);
      return next;
    });
    setPendingProduct(prev => prev?.id === product.id ? null : product);
  };

  // "Place on Map" button
  const handlePlaceOnMap = () => {
    if (!pendingProduct) return;
    if (onProductSelected) {
      onProductSelected(pendingProduct);
    }
  };

  const statusBadgeStyle = (status) => {
    const ok = status === 'In Stock';
    return {
      display: 'inline-flex', height: '22px', padding: '2px 8px',
      justifyContent: 'center', alignItems: 'center', gap: '4px',
      borderRadius: '14px',
      border: `1px solid ${ok ? '#B9F8CF' : '#FECACA'}`,
      background: ok ? '#DCFCE7' : '#FEE2E2',
      color: ok ? '#008236' : '#DC2626',
      fontFamily: font, fontSize: '12px', fontWeight: 400, lineHeight: '16px',
    };
  };

  const selectBtnStyle = (selected) => ({
    display: 'flex', height: '40px', padding: '0 16px',
    justifyContent: 'center', alignItems: 'center',
    borderRadius: '12px',
    border: selected ? 'none' : '1px solid #D2D5DB',
    background: selected ? '#4E61F6' : '#fff',
    color: selected ? '#fff' : '#6D717F',
    cursor: 'pointer', fontFamily: font,
    fontSize: '14px', fontWeight: 500, lineHeight: '20px',
    whiteSpace: 'nowrap',
  });

  const arrowBtnStyle = (disabled) => ({
    display: 'flex', alignItems: 'center', gap: '4px',
    padding: '8px 16px', borderRadius: '12px',
    border: '1px solid #E2E8F0', background: '#fff',
    cursor: disabled ? 'not-allowed' : 'pointer',
    color: disabled ? '#cbd5e1' : '#131927',
    fontFamily: font, fontSize: '14px', fontWeight: 600,
  });

  const pageNumStyle = (active) => ({
    width: '38px', height: '38px', borderRadius: '10px', border: 'none',
    background: active ? '#fff' : 'transparent',
    color: active ? '#4E61F6' : '#64748b',
    cursor: 'pointer', fontFamily: font, fontWeight: 700, fontSize: '14px',
    boxShadow: 'none',
    transform: active ? 'scale(1.05)' : 'scale(1)',
  });

  const from = filteredProducts.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const to = Math.min(currentPage * itemsPerPage, filteredProducts.length);

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      background: 'rgba(0,0,0,0.35)', zIndex: 9999,
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      backdropFilter: 'blur(6px)',
    }}>
      <div style={{
        width: '95%', maxWidth: '1400px', height: '90vh',
        background: '#FFF', borderRadius: '12px',
        boxShadow: '5px 12px 5.3px 0 rgba(0,0,0,0.25)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        fontFamily: font,
      }}>

        {/* Header */}
        <div style={{
          padding: '16px 20px', borderBottom: '1px solid #E2E8F0',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #f8faff 0%, #fff 100%)',
          flexShrink: 0,
        }}>
          <div>
            <h2 style={{ margin: 0, fontFamily: font, fontSize: '20px', fontWeight: 700, color: '#131927' }}>
              Select Solar Panel
            </h2>
            <p style={{ margin: '2px 0 0', fontFamily: font, fontSize: '13px', color: '#718096' }}>
              Choose a product to place on the roof map
            </p>
          </div>
          {pendingProduct && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '12px',
              background: '#f0f3ff', padding: '10px 16px', borderRadius: '12px',
              border: '1px solid #c7d0fd',
            }}>
              <SolarPanelPreview width={40} height={55} />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#131927' }}>{pendingProduct.name}</div>
                <div style={{ fontSize: '12px', color: '#718096' }}>{pendingProduct.specs} · ${pendingProduct.price}</div>
              </div>
              <button
                onClick={handlePlaceOnMap}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '10px 20px', borderRadius: '12px', border: 'none',
                  background: '#4E61F6', color: '#fff', cursor: 'pointer',
                  fontFamily: font, fontSize: '14px', fontWeight: 600,
                  boxShadow: '0 4px 12px rgba(78,97,246,0.35)',
                  transition: 'transform 0.1s',
                }}
                onMouseOver={e => e.currentTarget.style.transform = 'scale(1.02)'}
                onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
                  <circle cx="12" cy="9" r="2.5" fill="white" stroke="none"/>
                </svg>
                Place on Map
              </button>
            </div>
          )}
        </div>

        {/* BODY */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

          {/* SIDEBAR */}
          <div style={{
            width: '224px', padding: '12px', flexShrink: 0,
            borderRight: '1px solid #E2E8F0', overflowY: 'auto',
            display: 'flex', flexDirection: 'column', gap: '12px',
          }}>
            <FilterSection title="Stock Availability" sectionKey="stock" expanded={expandedSections.stock} onToggle={toggleSection}>
              {[
                { label: 'All Stock', val: 'All Stock' },
                { label: 'In Stock', val: 'In Stock' },
                { label: 'Out of Stock', val: 'Out of Stock' },
              ].map(({ label, val }) => (
                <RadioOption
                  key={val} label={label}
                  checked={filters.stock === val}
                  onClick={() => { setFilters(f => ({ ...f, stock: val })); setCurrentPage(1); }}
                />
              ))}
            </FilterSection>

            <FilterSection title="Brand" sectionKey="brand" expanded={expandedSections.brand} onToggle={toggleSection}>
              {['All', 'Jinko Solar', 'Fronius', 'Tesla', 'Trina Solar'].map(b => (
                <CheckboxOption key={b} label={b} checked={filters.brands.includes(b)} onClick={() => handleCheckbox('brands', b)} />
              ))}
            </FilterSection>

            <FilterSection title="Warranty" sectionKey="warranty" expanded={expandedSections.warranty} onToggle={toggleSection}>
              {['All', '10 years', '5 years'].map(w => (
                <CheckboxOption key={w} label={w} checked={filters.warranty.includes(w)} onClick={() => handleCheckbox('warranty', w)} />
              ))}
            </FilterSection>

            <FilterSection title="Rating" sectionKey="rating" expanded={expandedSections.rating} onToggle={toggleSection}>
              {['All', '< 2kW', '2kW - 3kW', '3kW - 5kW'].map(r => (
                <CheckboxOption key={r} label={r} checked={filters.rating.includes(r)} onClick={() => handleCheckbox('rating', r)} />
              ))}
            </FilterSection>
          </div>

          {/* RIGHT PANEL */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

            {/* Search + Close */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '12px 16px', flexShrink: 0,
            }}>
              <div style={{
                display: 'flex', width: '288px', height: '40px',
                alignItems: 'center', gap: '8px', padding: '0 12px', boxSizing: 'border-box',
                borderRadius: '12px', border: '1px solid rgba(0,0,0,0)',
                background: 'rgba(255,255,255,0.50)',
                boxShadow: '0 1px 3px 0 rgba(0,0,0,0.10), 0 1px 2px -1px rgba(0,0,0,0.10)',
              }}>
                <SearchIcon />
                <input
                  type="text"
                  placeholder="Search Products..."
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  style={{
                    border: 'none', background: 'transparent', outline: 'none', width: '100%',
                    fontFamily: font, fontSize: '12px', color: '#6D717F', fontWeight: 400, lineHeight: '16px',
                  }}
                />
              </div>

              <button
                onClick={onClose}
                style={{
                  display: 'flex', width: '39px', height: '40px',
                  alignItems: 'center', justifyContent: 'center',
                  borderRadius: '12px', border: '1px solid rgba(0,0,0,0)',
                  background: 'rgba(255,255,255,0.50)',
                  boxShadow: '0 1px 3px 0 rgba(0,0,0,0.10), 0 1px 2px -1px rgba(0,0,0,0.10)',
                  cursor: 'pointer', fontSize: '16px', color: '#64748b',
                }}
              >✕</button>
            </div>

            {/* Table */}
            <div style={{ flex: 1, padding: '0 16px 16px 16px', overflowY: 'auto' }}>
              <div style={{
                borderRadius: '12px', border: '1px solid #D2D5DB',
                overflow: 'hidden', height: '100%',
              }}>
                <div style={{ overflowY: 'auto', height: '100%' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: font }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 1 }}>
                      <tr>
                        <th style={thStyle}>Product Info</th>
                        <th style={thStyle}>Brand / Model</th>
                        <th style={thStyle}>Specs</th>
                        <th style={thStyle}>Price</th>
                        <th style={thStyle}>Status</th>
                        <th style={{ ...thStyle, textAlign: 'center' }}>Select</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentItems.map((p) => {
                        const isSelected = selectedRows.has(p.id);
                        return (
                          <tr
                            key={p.id}
                            style={{
                              borderBottom: '1px solid #F1F5F9',
                              background: isSelected ? 'rgba(78,97,246,0.04)' : 'transparent',
                              transition: 'background 0.15s',
                            }}
                          >
                            <td style={{ padding: '10px 8px' }}>
                              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                <ProductThumb name={p.name} />
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                  <span style={{ color: '#131927', fontSize: '14px', fontWeight: isSelected ? 600 : 400, lineHeight: '20px' }}>{p.name}</span>
                                  <span style={{ color: '#718096', fontSize: '12px', fontWeight: 400, lineHeight: '16px' }}>Updated {p.updated}</span>
                                </div>
                              </div>
                            </td>
                            <td style={{ padding: '10px 8px' }}>
                              <span style={{ display: 'block', color: '#2D3748', fontSize: '14px', fontWeight: 400, lineHeight: '20px' }}>{p.brand}</span>
                              <span style={{ color: '#718096', fontSize: '12px', fontWeight: 400, lineHeight: '16px' }}>{p.model}</span>
                            </td>
                            <td style={{ padding: '10px 8px' }}>
                              <span style={{ color: '#718096', fontSize: '12px', fontWeight: 400, lineHeight: '16px' }}>{p.specs}</span>
                            </td>
                            <td style={{ padding: '10px 8px' }}>
                              <span style={{ display: 'block', color: '#2D3748', fontSize: '14px', fontWeight: 400, lineHeight: '20px' }}>${p.price.toLocaleString()}</span>
                              <span style={{ color: '#718096', fontSize: '12px', fontWeight: 400, lineHeight: '16px' }}>Cost: ${p.cost.toLocaleString()}</span>
                            </td>
                            <td style={{ padding: '10px 8px' }}>
                              <div style={statusBadgeStyle(p.status)}>{p.status}</div>
                            </td>
                            <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                              <button onClick={() => toggleRowSelect(p)} style={selectBtnStyle(isSelected)}>
                                {isSelected ? '✓ Selected' : 'Select'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {currentItems.length === 0 && (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: '48px', color: '#718096', fontSize: '14px' }}>
                            No products found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '0 20px', height: '70px', flexShrink: 0,
          borderTop: '1px solid #E2E8F0', background: '#fcfdfe',
        }}>
          <span style={{ color: '#64748b', fontFamily: font, fontSize: '14px' }}>
            Showing{' '}
            <strong style={{ color: '#131927', fontWeight: 700 }}>{from}</strong>
            {' '}to{' '}
            <strong style={{ color: '#131927', fontWeight: 700 }}>{to}</strong>
            {' '}of{' '}
            <strong style={{ color: '#131927', fontWeight: 700 }}>{filteredProducts.length}</strong>
            {' '}results
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} style={arrowBtnStyle(currentPage === 1)}>
              <PrevArrow /> <span>Previous</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f1f5f9', padding: '4px', borderRadius: '12px' }}>
              {[...Array(totalPages)].map((_, i) => (
                <button key={i} onClick={() => setCurrentPage(i + 1)} style={pageNumStyle(currentPage === i + 1)}>
                  {i + 1}
                </button>
              ))}
            </div>

            <button disabled={currentPage === totalPages || totalPages === 0} onClick={() => setCurrentPage(p => p + 1)} style={arrowBtnStyle(currentPage === totalPages || totalPages === 0)}>
              <span>Next</span> <NextArrow />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

const thStyle = {
  padding: '7.75px 8px 12.25px 8px',
  textAlign: 'left',
  background: '#E6E6E6',
  color: '#131927',
  fontSize: '14px',
  fontWeight: 400,
  lineHeight: '20px',
  borderBottom: '1px solid #D2D5DB',
  whiteSpace: 'nowrap',
};

export default ProductSelectorModal;