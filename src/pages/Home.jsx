import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Users, Calendar, Activity } from 'lucide-react';
import './Home.css';

const Home = () => {
  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-container">
          <div className="hero-content animate-fade-in">
            <h1 className="hero-title">
              Empowering Students for a <span className="text-gradient">Better Tomorrow</span>
            </h1>
            <p className="hero-subtitle delay-100">
              Welcome to the official platform of Wisdom Students Kozhikode South District Committee. Join us in our journey of moral and educational empowerment.
            </p>
            <div className="hero-actions delay-200">
              <Link to="/register" className="btn-primary">
                Join Our Programs <ArrowRight size={18} style={{marginLeft: '8px', verticalAlign: 'middle'}}/>
              </Link>
              <Link to="/about" className="btn-secondary">
                Learn More
              </Link>
            </div>
          </div>
        </div>
        
        {/* Decorative elements */}
        <div className="hero-shape shape-1"></div>
        <div className="hero-shape shape-2"></div>
      </section>

      {/* Features Section */}
      <section className="features-section section">
        <div className="container">
          <div className="section-header">
            <h2>Our Core Focus</h2>
            <p>What drives our activities in Kozhikode South</p>
          </div>
          
          <div className="features-grid">
            <div className="glass-card feature-card">
              <div className="feature-icon"><Users size={32} /></div>
              <h3>Student Welfare</h3>
              <p>Supporting students in their academic and personal growth through mentoring and guidance.</p>
            </div>
            
            <div className="glass-card feature-card delay-100">
              <div className="feature-icon"><Calendar size={32} /></div>
              <h3>Moral Camps</h3>
              <p>Organizing vacation camps focusing on ethics, values, and holistic development.</p>
            </div>
            
            <div className="glass-card feature-card delay-200">
              <div className="feature-icon"><Activity size={32} /></div>
              <h3>Social Action</h3>
              <p>Engaging youth in community service and active social responsibility programs.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card" style={{borderRadius: '20px', boxShadow: '0 10px 40px rgba(0,0,0,0.1)'}}>
            <h2>Ready to be part of the movement?</h2>
            <p>Explore our upcoming programs and register today.</p>
            <Link to="/register" className="btn-primary" style={{marginTop: '20px'}}>View Programs</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
