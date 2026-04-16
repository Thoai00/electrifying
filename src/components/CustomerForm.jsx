import React from 'react';

// --- STYLES ---

const containerStyle = {
  display: 'flex',
  width: '100%',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '14px',
  padding: '40px 0',
  backgroundColor: '#F8FAFC',
  minHeight: '100vh',
  boxSizing: 'border-box',
};

const headerSectionStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  width: '100%',
  marginBottom: '10px'
};

const formCardStyle = {
  display: 'flex',
  width: '1093px',
  padding: '40px',
  flexDirection: 'column',
  borderRadius: '24px',
  border: '1px solid rgba(45, 55, 72, 0.08)',
  background: '#FFF',
  boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.02)',
  boxSizing: 'border-box',
};

const customerDetailsTitle = {
  color: '#2D3748',
  textAlign: 'center',
  fontFamily: 'Urbanist',
  fontSize: '24px',
  fontWeight: '700',
  lineHeight: '32px',
  letterSpacing: '-0.24px',
  margin: '0 0 4px 0',
};

const underTextTitle = {
  color: '#718096',
  textAlign: 'center',
  fontFamily: 'Urbanist',
  fontSize: '14px',
  fontWeight: '400',
  lineHeight: '22.4px',
  maxWidth: '500px',
  margin: '0',
};

const contactInfoTypography = {
  color: '#2D3748',
  fontFamily: 'Urbanist',
  fontSize: '15px',
  fontWeight: '400',
  lineHeight: '15px',
  margin: '0 0 4px 0',
};

const contactUnderTextTypography = {
  color: '#718096',
  fontFamily: 'Urbanist',
  fontSize: '14px',
  fontWeight: '400',
  lineHeight: '22.4px',
  margin: '0 0 24px 0',
};

const inputLabelStyle = {
  color: '#2D3748',
  fontFamily: 'Urbanist',
  fontSize: '14px',
  fontWeight: '400',
  lineHeight: '14px',
  display: 'block',
  marginBottom: '10px', // Spacing between label and input
};

const inputWrapperStyle = {
  position: 'relative',
  width: '510px',
  height: '40px',
};

const inputStyle = {
  width: '100%',
  height: '100%',
  padding: '4px 12px 4px 36px',
  borderRadius: '12px',
  border: '1px solid rgba(45, 55, 72, 0.08)',
  background: 'rgba(255, 255, 255, 0.50)',
  boxSizing: 'border-box',
  fontFamily: 'Urbanist',
  fontSize: '14px',
  color: '#2D3748',
  outline: 'none',
};

const iconStyle = {
  position: 'absolute',
  left: '12px',
  top: '50%',
  transform: 'translateY(-50%)',
  display: 'flex',
  alignItems: 'center',
  pointerEvents: 'none',
};

// --- ICON COMPONENTS ---

const UserIcon = () => (
  <div style={iconStyle}>
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M13.3334 14V12.6667C13.3334 11.9594 13.0525 11.2811 12.5524 10.781C12.0523 10.281 11.374 10 10.6667 10H5.33341C4.62617 10 3.94789 10.281 3.44779 10.781C2.9477 11.2811 2.66675 11.9594 2.66675 12.6667V14" stroke="#94A3B8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M8.00008 7.33333C9.47284 7.33333 10.6667 6.13942 10.6667 4.66667C10.6667 3.19391 9.47284 2 8.00008 2C6.52732 2 5.33341 3.19391 5.33341 4.66667C5.33341 6.13942 6.52732 7.33333 8.00008 7.33333Z" stroke="#94A3B8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  </div>
);

const PhoneIcon = () => (
  <div style={iconStyle}>
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M14.6667 11.28V13.28C14.6675 13.4656 14.63 13.6493 14.5564 13.8198C14.4828 13.9903 14.3746 14.1437 14.2386 14.2707C14.1026 14.3977 13.9419 14.4955 13.7663 14.5581C13.5907 14.6206 13.4041 14.6465 13.2181 14.6334C11.1683 14.4103 9.20468 13.7121 7.48008 12.5934C5.87523 11.5647 4.51531 10.2048 3.48661 8.6C2.36214 6.86439 1.66395 4.88785 1.44675 2.82669C1.4336 2.64132 1.45934 2.45543 1.52243 2.28045C1.58552 2.10547 1.68457 1.94532 1.81347 1.80963C1.94237 1.67394 2.09825 1.56573 2.27137 1.49162C2.4445 1.41751 2.63102 1.37913 2.82008 1.37869H4.82008C5.14382 1.3755 5.45781 1.49129 5.70014 1.70329C5.94248 1.91528 6.09645 2.20934 6.13141 2.52735C6.19632 3.15574 6.34994 3.77341 6.58875 4.36002C6.67732 4.57726 6.70274 4.8152 6.66236 5.04746C6.62198 5.27972 6.51739 5.49688 6.36008 5.67402L5.51341 6.52069C6.46014 8.18562 7.83446 9.56 9.49941 10.5067L10.3461 9.66002C10.5232 9.50271 10.7404 9.39812 10.9726 9.35774C11.2049 9.31736 11.4428 9.34278 11.6601 9.43135C12.2467 9.67016 12.8643 9.82378 13.4927 9.88869C13.8136 9.92404 14.1098 10.0811 14.3218 10.3276C14.5338 10.5741 14.6473 10.8936 14.6394 11.2214V11.28Z" stroke="#94A3B8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  </div>
);

const MailIcon = () => (
  <div style={iconStyle}>
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M2.66675 2.66667H13.3334C14.0667 2.66667 14.6667 3.26667 14.6667 4V12C14.6667 12.7333 14.0667 13.3333 13.3334 13.3333H2.66675C1.93341 13.3333 1.33341 12.7333 1.33341 12V4C1.33341 3.26667 1.93341 2.66667 2.66675 2.66667Z" stroke="#94A3B8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M14.6667 4L8.00008 8.66667L1.33341 4" stroke="#94A3B8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  </div>
);

const NotesIcon = () => (
  <div style={{ ...iconStyle, top: '14px', transform: 'none' }}>
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M9.33341 1.33333H4.00008C3.64646 1.33333 3.30732 1.47381 3.05727 1.72386C2.80722 1.97391 2.66675 2.31304 2.66675 2.66667V13.3333C2.66675 13.687 2.80722 14.0261 3.05727 14.2761C3.30732 14.5262 3.64646 14.6667 4.00008 14.6667H12.0001C12.3537 14.6667 12.6928 14.5262 12.9429 14.2761C13.1929 14.0261 13.3334 13.687 13.3334 13.3333V5.33333L9.33341 1.33333Z" stroke="#94A3B8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M9.33341 1.33333V5.33333H13.3334" stroke="#94A3B8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M10.6667 8.66667H5.33341" stroke="#94A3B8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M10.6667 11.3333H5.33341" stroke="#94A3B8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  </div>
);

// --- COMPONENT ---

const CustomerForm = ({ formData, setFormData }) => {
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div style={containerStyle}>
      <div style={headerSectionStyle}>
        <h1 style={customerDetailsTitle}>Customer Details</h1>
        <p style={underTextTitle}>
          Enter the customer's contact information to begin the project. This will automatically link to the CRM record if a match is found.
        </p>
      </div>

      <div style={formCardStyle}>
        <div>
          <h3 style={contactInfoTypography}>Contact Information</h3>
          <p style={contactUnderTextTypography}>Primary contact details for the proposal.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px 24px', marginBottom: '24px' }}>
          
          {/* First Name */}
          <div>
            <label style={inputLabelStyle}>First Name</label>
            <div style={inputWrapperStyle}>
              <UserIcon />
              <input
                style={inputStyle}
                name="firstName"
                placeholder="John"
                value={formData.firstName}
                onChange={handleInputChange}
              />
            </div>
          </div>

          {/* Last Name */}
          <div>
            <label style={inputLabelStyle}>Last Name</label>
            <div style={inputWrapperStyle}>
              <input
                style={{ ...inputStyle, paddingLeft: '12px' }}
                name="lastName"
                placeholder="Doe"
                value={formData.lastName}
                onChange={handleInputChange}
              />
            </div>
          </div>

          {/* Phone Number */}
          <div>
            <label style={inputLabelStyle}>Phone Number</label>
            <div style={inputWrapperStyle}>
              <PhoneIcon />
              <input
                style={inputStyle}
                name="phone"
                placeholder="+61 400 000 000"
                value={formData.phone}
                onChange={handleInputChange}
              />
            </div>
          </div>

          {/* Email Address */}
          <div>
            <label style={inputLabelStyle}>Email Address</label>
            <div style={inputWrapperStyle}>
              <MailIcon />
              <input
                style={inputStyle}
                name="email"
                placeholder="john.doe@example.com"
                value={formData.email}
                onChange={handleInputChange}
              />
            </div>
          </div>

          {/* Lead Source */}
          <div>
            <label style={inputLabelStyle}>Lead Source</label>
            <div style={inputWrapperStyle}>
              <select
                style={{ ...inputStyle, paddingLeft: '12px', appearance: 'none', cursor: 'pointer' }}
                name="leadSource"
                value={formData.leadSource}
                onChange={handleInputChange}
              >
                <option value="Website Enquiry">Website Enquiry</option>
                <option value="Referral">Referral</option>
              </select>
            </div>
          </div>

          {/* CRM Status */}
          <div>
            <label style={inputLabelStyle}>CRM Status</label>
            <div style={inputWrapperStyle}>
              <input
                style={{ ...inputStyle, paddingLeft: '12px', background: '#F7FAFC', color: '#718096' }}
                value="New Lead (Auto-created)"
                readOnly
              />
            </div>
          </div>
        </div>

        {/* Project Notes */}
        <div>
          <label style={inputLabelStyle}>Project Notes</label>
          <div style={{ position: 'relative', width: '100%' }}>
            <NotesIcon />
            <textarea
              name="notes"
              style={{ 
                ...inputStyle, 
                width: '100%', 
                height: '100px', 
                paddingTop: '12px', 
                resize: 'none' 
              }}
              placeholder="Enter any specific requirements or notes..."
              value={formData.notes}
              onChange={handleInputChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerForm;