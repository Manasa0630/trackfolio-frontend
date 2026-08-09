import './LandingPage.css';

// Wire onLoginClick / onSignupClick / onGetStartedClick to your router
// (e.g. navigate('/login'), navigate('/signup')) once React Router is set up.
function LandingPage({ onLoginClick, onSignupClick, onGetStartedClick }) {
  return (
    <div className="landing">
      <div className="grid-overlay"></div>

      <nav>
        <div className="logo">TRACKFOLIO.</div>
        <div className="nav-links">
          <a href="#about">About</a>
          <a href="#contact">Contact Us</a>
          <a href="#whats-new">What's New?</a>
        </div>
        <div className="nav-actions">
          <button className="btn btn-ghost" onClick={onLoginClick}>
            Log In
          </button>
          <button className="btn btn-solid" onClick={onSignupClick}>
            Sign Up
          </button>
        </div>
      </nav>

      <main>
        <h1>
          Best <span className="accent">placement</span>
          <br />
          organizing platform
          <br />
          for your future.
        </h1>
        <p className="subtext">
          Stop juggling multiple platforms during your placement prep.
          <br />
          Spend your time preparing, we'll handle the organization.
        </p>
        <div className="cta-row">
          <button className="btn btn-solid cta-main" onClick={onGetStartedClick}>
            Get Started
          </button>
        </div>
      </main>
    </div>
  );
}

export default LandingPage;
