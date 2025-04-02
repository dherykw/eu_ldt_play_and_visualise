import React from 'react';
import './Breadcrumb.scss';
import playAndVisualize from '../../../../assets/images/play-and-visualize.svg';

const Breadcrumb: React.FC = function breadcrumb() {
  return (
    <div className="breadcrumb">
      <img src={playAndVisualize} alt="Play & Visualize" />
    </div>
  );
};

export default Breadcrumb;
