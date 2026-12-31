import React from "react";

const Button = ({ label, onClick }) => {
  return (
    <button className="bg-brand text-white px-4 py-2 rounded hover:bg-brand-700 transition-colors" onClick={onClick}>
      {label}
    </button>
  );
};

export default Button;
