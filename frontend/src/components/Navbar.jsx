import React from 'react';
import { NavLink } from 'react-router-dom';
import { Scan, Image as ImageIcon, Video, Camera, Info } from 'lucide-react';

const Navbar = () => {
  return (
    <nav className="navbar glass">
      <div className="nav-brand">
        <Scan size={28} className="text-primary" />
        <span>ODUP AI</span>
      </div>
      <div className="nav-links">
        <NavLink to="/" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
          Home
        </NavLink>
        <NavLink to="/image-detection" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
          <div className="flex items-center gap-2">
            <ImageIcon size={18} />
            <span>Image</span>
          </div>
        </NavLink>
        <NavLink to="/video-detection" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
          <div className="flex items-center gap-2">
            <Video size={18} />
            <span>Video</span>
          </div>
        </NavLink>
        <NavLink to="/webcam-detection" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
          <div className="flex items-center gap-2">
            <Camera size={18} />
            <span>Webcam</span>
          </div>
        </NavLink>
        <NavLink to="/about" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
          <div className="flex items-center gap-2">
            <Info size={18} />
            <span>About</span>
          </div>
        </NavLink>
      </div>
    </nav>
  );
};

export default Navbar;
