import React from "react";

const Navbar = () => {
  return (
    <nav className="bg-brand text-white p-4 flex justify-between items-center">
      <h1 className="text-xl font-bold">JARIAM</h1>
      <div>
        <button className="bg-white/15 hover:bg-white/25 px-4 py-2 rounded transition-colors">Déconnexion</button>
      </div>
    </nav>
  );
};

export default Navbar;
