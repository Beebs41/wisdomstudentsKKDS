import React from 'react';
import { ExternalLink } from 'lucide-react';
import './Activities.css';

const Activities = () => {
  const activities = [
    {
      title: "Student Scholarship Program",
      desc: "Providing financial aid, mentorship, and guidance to high-potential Muslim students to help them pursue higher education.",
      date: "Annual",
      category: "Education"
    },
    {
      title: "Academic & Moral Conferences",
      desc: "State-level and district-level seminars designed to promote knowledge, moral awareness, and leadership skills among the student community.",
      date: "Periodic",
      category: "Mentorship"
    },
    {
      title: "Charity & Social Reform",
      desc: "Active involvement in campaigns against substance abuse, as well as contributing to Wisdom Relief and community palliative care initiatives.",
      date: "Ongoing",
      category: "Social Action"
    }
  ];

  return (
    <div className="page-container">
      <div className="container">
        <div className="page-header animate-fade-in">
          <h1 className="page-title">Our <span className="text-gradient">Activities</span></h1>
          <p className="page-subtitle">Discover the initiatives we lead to empower the student community.</p>
        </div>

        <div className="activities-grid">
          {activities.map((act, index) => (
            <div key={index} className={`glass-card activity-card delay-${(index + 1) * 100}`}>
              <div className="activity-meta">
                <span className="activity-category">{act.category}</span>
                <span className="activity-date">{act.date}</span>
              </div>
              <h3>{act.title}</h3>
              <p>{act.desc}</p>
            </div>
          ))}
        </div>
        
        <div className="social-cta glass-card delay-300">
          <h3>See Our Latest Updates</h3>
          <p>Follow us on social media for the most recent photos, event announcements, and daily updates from our committee.</p>
          <div className="social-buttons">
            <a href="https://www.instagram.com/wisdomstudents_calicut_south/" target="_blank" rel="noopener noreferrer" className="btn-primary">
              Instagram <ExternalLink size={16} style={{marginLeft: '8px', verticalAlign: 'middle'}}/>
            </a>
            <a href="https://www.facebook.com/wisdomKozhikode/" target="_blank" rel="noopener noreferrer" className="btn-secondary">
              Facebook <ExternalLink size={16} style={{marginLeft: '8px', verticalAlign: 'middle'}}/>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Activities;
