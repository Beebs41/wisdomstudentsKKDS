import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin } from 'lucide-react';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="app-footer">
      <div className="container footer-container">
        <div className="footer-col">
          <img src="/legacy/assets/ST LOGO WHITE.png" alt="Wisdom Students" style={{ height: '50px', objectFit: 'contain', marginBottom: '10px' }} />
          <p className="footer-subtitle">Kozhikode South Committee</p>
          <div className="footer-contact">
            <p><MapPin size={16} style={{marginRight: '8px'}}/> WISDOM CENTRE, DISTRICT OFFICE,<br/> BURAQ PLAZA, CHALAPPURAM,<br/>KOZHIKKODE 673002</p>
            <p className="mt-2 text-blue"><Mail size={16} style={{marginRight: '8px'}}/> wisdomstudentsclts@gmail.com</p>
          </div>
        </div>
        
        <div className="footer-col">
          <h4 className="footer-heading">Quick Links</h4>
          <ul className="footer-links">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/about">About Us</Link></li>
            <li><Link to="/activities">Activities</Link></li>
            <li><Link to="/register">Programs</Link></li>
          </ul>
        </div>
        
        <div className="footer-col">
          <h4 className="footer-heading">Get In Touch</h4>
          <p className="mb-4">Follow our social media</p>
          <div className="footer-socials">
            <a href="https://www.facebook.com/wisdomKozhikode/" target="_blank" rel="noopener noreferrer" className="social-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>
            </a>
            <a href="https://www.instagram.com/wisdomstudents_calicut_south/" target="_blank" rel="noopener noreferrer" className="social-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
            </a>
            <a href="https://youtube.com/@wisdomkozhikode" target="_blank" rel="noopener noreferrer" className="social-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33 2.78 2.78 0 0 0 1.94 2c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.33 29 29 0 0 0-.46-5.33z"></path><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon></svg>
            </a>
          </div>
        </div>
        
        <div className="footer-col">
          <h4 className="footer-heading">Admin Access</h4>
          <p className="mb-4">For authorized coordinators</p>
          <a href="/legacy/dashboard.html" className="admin-btn" target="_blank" rel="noopener noreferrer">
            Coordinator Portal
          </a>
        </div>
      </div>
      
      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <div>© {new Date().getFullYear()} Wisdom Students Kozhikode South.</div>
          <div className="footer-bottom-links">
            <a href="/legacy/terms.html" target="_blank" rel="noreferrer">Terms of Use</a>
            <span className="separator">|</span>
            <a href="/legacy/privacy.html" target="_blank" rel="noreferrer">Privacy Policy</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
