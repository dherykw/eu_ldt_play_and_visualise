import './Toolbar.scss';
import euLdtToolboxImage from '../../../../assets/images/eu-ldt-toolbox.svg';

const Toolbar = function toolbar() {
  return (
    <div className="toolbar">
      <img src={euLdtToolboxImage} alt="EU LDT Toolbox" />
    </div>
  );
};

export default Toolbar;
