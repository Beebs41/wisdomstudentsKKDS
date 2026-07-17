import React, { useState, useEffect, useRef } from 'react';
import html2canvas from 'html2canvas';
import { CheckCircle, X, Download } from 'lucide-react';
import './Registration.css';

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxSJfEQfVomQxyZYxF5OLUR_uZ1gAQQSZcTUjHsJNxI7nsWvmlz_hiYAoBXYNBW6GJD/exec";
const ZONES = ["ATHOLI", "BAYPORE", "CITY", "FEROKE", "KALLAI", "KARAPARAMBA", "KODIYATHOOR", "KODUVALLY", "MANKAVU", "MEDICAL COLLEGE", "MUKKAM", "NANMANDA", "NARIKKUNI EAST", "NARIKKUNI WEST", "RAMANATTUKARA", "THAMARASSERI"];

const Registration = () => {
  const [camps, setCamps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [selectedCamp, setSelectedCamp] = useState(null);
  const [step, setStep] = useState(1);
  
  // Form State
  const [formData, setFormData] = useState({
    fullName: '', gender: '', class: '', schoolName: '',
    zone: '', place: '', phoneCode: '91', phone: '',
    waCode: '91', whatsapp: '', paymentMethod: '', transactionId: ''
  });
  const [sameAsPhone, setSameAsPhone] = useState(false);
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);
  
  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const ticketRef = useRef(null);

  useEffect(() => {
    fetch(GOOGLE_SCRIPT_URL)
      .then(r => r.json())
      .then(data => {
        if (data.result === 'success' && data.camps) {
          setCamps(data.camps);
        } else {
          setError("Failed to load camps. Please try again later.");
        }
        setLoading(false);
      })
      .catch(e => {
        console.error(e);
        setError("Connection Error. Please check your internet and refresh.");
        setLoading(false);
      });
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const next = { ...prev, [name]: value };
      if (sameAsPhone && (name === 'phone' || name === 'phoneCode')) {
        if(name === 'phone') next.whatsapp = value;
        if(name === 'phoneCode') next.waCode = value;
      }
      return next;
    });
  };

  const handleCheckbox = (e) => {
    const checked = e.target.checked;
    setSameAsPhone(checked);
    if(checked) {
      setFormData(prev => ({...prev, whatsapp: prev.phone, waCode: prev.phoneCode}));
    }
  };

  const handleFileChange = (e) => {
    if(e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => setPaymentScreenshot(event.target.result.split(',')[1]); // base64
      reader.readAsDataURL(file);
    }
  };

  const openForm = (camp) => {
    setSelectedCamp(camp);
    setStep(1);
    setSuccessData(null);
  };

  const nextStep = () => setStep(prev => Math.min(prev + 1, 3));
  const prevStep = () => setStep(prev => Math.max(prev - 1, 1));

  const submitForm = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const id = new Date().getFullYear().toString().slice(-2) + "01" + Math.floor(1000 + Math.random() * 9000);
    const campName = selectedCamp.CampName || selectedCamp["Camp Name"];
    
    const payload = { 
      uniqueId: id, 
      CampName: campName, 
      FullName: formData.fullName, 
      Gender: formData.gender, 
      Class: formData.class, 
      School: formData.schoolName, 
      Zone: formData.zone, 
      Place: formData.place, 
      PhoneNumber: formData.phoneCode + formData.phone, 
      WhatsAppNumber: formData.waCode + formData.whatsapp, 
      paymentMethod: formData.paymentMethod, 
      transactionId: formData.transactionId || "N/A", 
      screenshotBase64: paymentScreenshot || "", 
      screenshotMimeType: paymentScreenshot ? "image/jpeg" : "" // simplified
    };

    try {
      await fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify(payload) });
    } catch(err) {
      console.error(err);
    }
    
    // Always show success to user (as original logic did)
    setSuccessData({ id, name: formData.fullName, camp: campName });
    setSubmitting(false);
  };

  const downloadTicket = async () => {
    if(ticketRef.current) {
      try {
        const canvas = await html2canvas(ticketRef.current, {scale: 2, useCORS: true});
        const img = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `Wisdom_Ticket_${successData.id}.png`;
        link.href = img;
        link.click();
      } catch(err) {
        console.error(err);
      }
    }
  };

  // Rendering Helper
  const getVal = (obj, keys) => {
    for (let key of keys) {
      if (obj[key] !== undefined) return obj[key];
    }
    return '';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    if (typeof dateStr === 'string' && dateStr.includes('T') && dateStr.includes('Z')) {
      const date = new Date(dateStr);
      if (!isNaN(date.getTime())) {
        return date.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
      }
    }
    return dateStr;
  };

  // Extract classes if selectedCamp exists
  const classesRaw = selectedCamp ? getVal(selectedCamp, ["Classes"]) : "";
  const campClasses = classesRaw ? classesRaw.split(',').map(s => s.trim()) : [];
  
  // Check if fee is free
  const feeRaw = selectedCamp ? getVal(selectedCamp, ["Fee", "Registration Fee"]) : "";
  const isFree = !feeRaw || String(feeRaw) === '0' || String(feeRaw).toLowerCase() === 'free';


  return (
    <div className="page-container">
      <div className="container">
        
        {/* Main Camps List */}
        {!selectedCamp && !successData && (
          <>
            <div className="page-header animate-fade-in">
              <h1 className="page-title">Program <span className="text-gradient">Registration</span></h1>
              <p className="page-subtitle">Select a program below to start your registration process.</p>
            </div>

            {loading ? (
              <div className="loader-container"><div className="loader"></div><p>Loading programs...</p></div>
            ) : error ? (
              <div className="error-message">{error}</div>
            ) : (
              <div className="camps-grid">
                {camps.map((camp, idx) => {
                  const name = getVal(camp, ["CampName", "Camp Name"]);
                  const dates = getVal(camp, ["Dates", "Date"]);
                  const loc = getVal(camp, ["Location"]);
                  const fee = getVal(camp, ["Fee", "Registration Fee"]);
                  const badge = getVal(camp, ["Badge"]);
                  
                  return (
                    <div key={idx} className={`glass-card camp-card animate-fade-in delay-${(idx%3+1)*100}`}>
                      <div className="camp-header">
                        {badge && <span className="camp-badge">{badge}</span>}
                        <h3>{name}</h3>
                      </div>
                      <div className="camp-details">
                        {dates && <p><strong>Dates:</strong> {formatDate(dates)}</p>}
                        {loc && <p><strong>Location:</strong> {loc}</p>}
                        <p><strong>Fee:</strong> {(!fee || String(fee)==='0' || String(fee).toLowerCase()==='free') ? 'Free' : `₹${fee}`}</p>
                      </div>
                      <button className="btn-primary w-100" onClick={() => openForm(camp)}>Register Now</button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Registration Form Wizard */}
        {selectedCamp && !successData && (
          <div className="wizard-container animate-fade-in">
            <div className="wizard-header">
              <button className="back-icon" onClick={() => setSelectedCamp(null)}><X size={24}/></button>
              <h2>{getVal(selectedCamp, ["CampName", "Camp Name"])} Registration</h2>
            </div>
            
            <div className="stepper">
              <div className={`step ${step >= 1 ? 'active' : ''}`}>1</div>
              <div className="step-line"></div>
              <div className={`step ${step >= 2 ? 'active' : ''}`}>2</div>
              <div className="step-line"></div>
              <div className={`step ${step >= 3 ? 'active' : ''}`}>3</div>
            </div>

            <form onSubmit={step === 3 ? submitForm : (e) => { e.preventDefault(); nextStep(); }}>
              {/* Step 1 */}
              {step === 1 && (
                <div className="form-section">
                  <h3>Student Details</h3>
                  <div className="input-group">
                    <label>Full Name *</label>
                    <input type="text" name="fullName" required value={formData.fullName} onChange={handleInputChange} placeholder="Enter full name"/>
                  </div>
                  <div className="input-group">
                    <label>Gender *</label>
                    <select name="gender" required value={formData.gender} onChange={handleInputChange}>
                      <option value="">Select Gender</option>
                      <option value="Boy">Boy</option>
                      <option value="Girl">Girl</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label>Class *</label>
                    {campClasses.length > 0 ? (
                      <select name="class" required value={formData.class} onChange={handleInputChange}>
                        <option value="">Select Class</option>
                        {campClasses.map((c, i) => (
                          <option key={i} value={c}>{c}</option>
                        ))}
                      </select>
                    ) : (
                      <input type="text" name="class" required value={formData.class} onChange={handleInputChange} placeholder="E.g. 10th Standard"/>
                    )}
                  </div>
                  <div className="input-group">
                    <label>School Name *</label>
                    <input type="text" name="schoolName" required value={formData.schoolName} onChange={handleInputChange} placeholder="Enter school name"/>
                  </div>
                  <button type="submit" className="btn-primary w-100 mt-4">Next Step</button>
                </div>
              )}

              {/* Step 2 */}
              {step === 2 && (
                <div className="form-section">
                  <h3>Contact Details</h3>
                  <div className="input-group">
                    <label>Zone *</label>
                    <select name="zone" required value={formData.zone} onChange={handleInputChange}>
                      <option value="">Select Zone</option>
                      {ZONES.map(z => <option key={z} value={z}>{z}</option>)}
                    </select>
                  </div>
                  <div className="input-group">
                    <label>Place *</label>
                    <input type="text" name="place" required value={formData.place} onChange={handleInputChange} placeholder="Enter city/town"/>
                  </div>
                  <div className="input-group">
                    <label>Phone Number *</label>
                    <div style={{display: 'flex', gap: '10px'}}>
                      <select name="phoneCode" value={formData.phoneCode} onChange={handleInputChange} style={{width: '80px'}}>
                        <option value="91">+91</option><option value="971">+971</option>
                      </select>
                      <input type="tel" name="phone" required value={formData.phone} onChange={handleInputChange} style={{flex: 1}}/>
                    </div>
                  </div>
                  
                  <div className="checkbox-group" style={{margin: '10px 0'}}>
                    <label style={{display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer'}}>
                      <input type="checkbox" checked={sameAsPhone} onChange={handleCheckbox}/>
                      WhatsApp is same as Phone
                    </label>
                  </div>

                  {!sameAsPhone && (
                    <div className="input-group">
                      <label>WhatsApp Number *</label>
                      <div style={{display: 'flex', gap: '10px'}}>
                        <select name="waCode" value={formData.waCode} onChange={handleInputChange} style={{width: '80px'}}>
                          <option value="91">+91</option><option value="971">+971</option>
                        </select>
                        <input type="tel" name="whatsapp" required value={formData.whatsapp} onChange={handleInputChange} style={{flex: 1}}/>
                      </div>
                    </div>
                  )}
                  <div style={{display: 'flex', gap: '15px', marginTop: '20px'}}>
                    <button type="button" className="btn-secondary" style={{flex: 1}} onClick={prevStep}>Back</button>
                    <button type="submit" className="btn-primary" style={{flex: 1}}>Next Step</button>
                  </div>
                </div>
              )}

              {/* Step 3 */}
              {step === 3 && (
                <div className="form-section">
                  <h3>Payment</h3>
                  <div className="fee-display">
                    Fee: <span>{getVal(selectedCamp, ["Fee", "Registration Fee"]) || "Free"}</span>
                  </div>
                  
                  {isFree ? (
                    <div className="input-group mt-4 text-center">
                      <p style={{color: '#38a169', fontWeight: 'bold', fontSize: '18px'}}>Registration is Free!</p>
                      <p style={{marginTop: '10px', color: '#718096'}}>Click the button below to complete your registration.</p>
                    </div>
                  ) : (
                    <div className="input-group">
                      <label>Payment Method *</label>
                      <select name="paymentMethod" required value={formData.paymentMethod} onChange={handleInputChange}>
                        <option value="">Select Method</option>
                        <option value="UPI">UPI Payment</option>
                        <option value="Cash">Cash at Venue</option>
                      </select>
                    </div>
                  )}

                  {formData.paymentMethod === 'UPI' && (
                    <div className="upi-box">
                      <p className="upi-info"><strong>UPI ID:</strong> {getVal(selectedCamp, ["UpiId", "UPI ID", "UPI"])}</p>
                      <div className="input-group mt-3">
                        <label>Transaction ID (UTR) *</label>
                        <input type="text" name="transactionId" required value={formData.transactionId} onChange={handleInputChange} />
                      </div>
                      <div className="input-group">
                        <label>Payment Screenshot *</label>
                        <input type="file" accept="image/*" required onChange={handleFileChange} />
                      </div>
                    </div>
                  )}

                  <div style={{display: 'flex', gap: '15px', marginTop: '20px'}}>
                    <button type="button" className="btn-secondary" style={{flex: 1}} onClick={prevStep} disabled={submitting}>Back</button>
                    <button type="submit" className="btn-primary" style={{flex: 2}} disabled={submitting}>
                      {submitting ? 'Processing...' : 'Complete Registration'}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        )}

        {/* Success Screen */}
        {successData && (
          <div className="success-screen animate-fade-in">
            <CheckCircle size={64} color="#38a169" style={{marginBottom: '20px'}}/>
            <h2>Registration Successful!</h2>
            
            <div className="digital-ticket" ref={ticketRef}>
              <div style={{textAlign: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '15px', marginBottom: '20px'}}>
                <img src="/legacy/assets/Wisdom students logo.png" alt="Wisdom Students" style={{ height: '40px', objectFit: 'contain' }} />
              </div>
              <div className="ticket-row"><span>Reg No.</span> <strong>{successData.id}</strong></div>
              <div className="ticket-row"><span>Name</span> <strong>{successData.name}</strong></div>
              <div className="ticket-row"><span>Program</span> <strong>{successData.camp}</strong></div>
            </div>

            <div className="success-actions">
              <button className="btn-primary" onClick={downloadTicket}>
                <Download size={18} style={{marginRight: '8px', verticalAlign: 'middle'}}/> Save Ticket
              </button>
              <button className="btn-secondary" onClick={() => window.location.reload()}>Return Home</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Registration;
