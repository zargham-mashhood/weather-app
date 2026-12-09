import { CloudSun, Award } from 'lucide-react';

export default function Header() {
  return (
    <header className="site-header">
      <div className="inner">
        <div className="logo">
          <span className="logo-tile"><CloudSun size={26} /></span>
          <h1>Weather App</h1>
        </div>
        <div className="header-pills">
          <span className="pill"><i className="dot" /> Built by <strong>Zargham Khan</strong></span>
          <span className="pill outline"><Award size={16} /> PM Accelerator</span>
        </div>
      </div>
    </header>
  );
}
