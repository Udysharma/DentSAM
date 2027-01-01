import React from 'react';
import DoctorAuthPortal from './DoctorAuthPortal';

interface DoctorRegisterProps {
  setEmail: (email: string) => void;
}

const DoctorRegister: React.FC<DoctorRegisterProps> = ({ setEmail }) => {
  return <DoctorAuthPortal initialMode="register" setEmail={setEmail} />;
};

export default DoctorRegister;
