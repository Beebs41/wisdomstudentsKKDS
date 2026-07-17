import React from 'react';
import './About.css';

const About = () => {
  return (
    <div className="page-container">
      <div className="container">
        <div className="page-header animate-fade-in">
          <h1 className="page-title">About <span className="text-gradient">Us</span></h1>
          <p className="page-subtitle">Wisdom Students Kozhikode South District Committee</p>
        </div>

        <div className="about-content">
          <div className="glass-card about-card delay-100">
            <h2>Our Mission</h2>
            <p>
              Wisdom Students is dedicated to mobilizing academic, cultural, and intellectual resources to foster a thriving, dynamic, proactive, and inclusive community. Our core focus is on protecting campuses from the loss of moral values and providing guidance to the youth based on the primordial teachings of Islam.
            </p>
          </div>
          
          <div className="glass-card about-card delay-200">
            <h2>Community & Welfare</h2>
            <p>
              We strive to uphold human values by actively participating in charity and reform initiatives alongside our parent organization, the Wisdom Islamic Organization. We are committed to social reform, fighting against substance abuse, and engaging in outreach programs like Wisdom Relief and Pain & Palliative Care.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
