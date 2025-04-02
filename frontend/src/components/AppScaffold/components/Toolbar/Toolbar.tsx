import React from 'react';
import './Toolbar.scss';
import euLdtToolboxImage from '../../../../assets/images/eu-ldt-toolbox.svg';

const Toolbar: React.FC = function toolbar() {
  return (
    <div className="toolbar">
      <img src={euLdtToolboxImage} alt="EU LDT Toolbox" />
    </div>
  );
};

export default Toolbar;
