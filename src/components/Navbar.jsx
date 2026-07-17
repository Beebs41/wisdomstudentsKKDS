import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import './Navbar.css';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const toggleMenu = () => setIsOpen(!isOpen);
  const closeMenu = () => setIsOpen(false);

  const navLinks = [
    { path: '/', label: 'Home' },
    { path: '/about', label: 'About Us' },
    { path: '/activities', label: 'Activities' },
    { path: '/register', label: 'Programs' }
  ];

  return (
    <nav className="glass-navbar">
      <div className="nav-container">
        <Link to="/" className="nav-logo" onClick={closeMenu}>
          <img src="/legacy/assets/Wisdom students logo.png" alt="Wisdom Students Logo" style={{ height: '40px', objectFit: 'contain' }} />
        </Link>
        
        {/* Desktop Menu */}
        <div className="nav-menu">
          {navLinks.map((link) => (
            <Link 
              key={link.path} 
              to={link.path} 
              className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
          <a href="/legacy/dashboard.html" className="btn-secondary nav-btn" target="_blank" rel="noopener noreferrer">Admin Login</a>
        </div>

        {/* Mobile Hamburger */}
        <div className="mobile-icon" onClick={toggleMenu}>
          {isOpen ? <X size={28} /> : <Menu size={28} />}
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="mobile-menu animate-fade-in">
          {navLinks.map((link) => (
            <Link 
              key={link.path} 
              to={link.path} 
              className={`mobile-link ${location.pathname === link.path ? 'active' : ''}`}
              onClick={closeMenu}
            >
              {link.label}
            </Link>
          ))}
          <a href="/legacy/dashboard.html" className="mobile-link" onClick={closeMenu} target="_blank" rel="noopener noreferrer">Admin Login</a>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
