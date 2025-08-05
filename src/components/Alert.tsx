import React from 'react';

interface AlertProps {
  message: string;
  onClose: () => void;
}

const Alert = ({ message, onClose }: AlertProps) => (
  <div id="alert">
    <p>{message}</p>
    <div className="single">
      <button onClick={onClose}>Close</button>
    </div>
  </div>
);

export default Alert; 