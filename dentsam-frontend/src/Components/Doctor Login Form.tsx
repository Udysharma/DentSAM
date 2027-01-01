import React from 'react';
import DoctorAuthPortal from './DoctorAuthPortal';

interface LoginFormProps {
  setEmail: (email: string) => void;
}

const DoctorLogin: React.FC<LoginFormProps> = ({ setEmail }) => {
  return <DoctorAuthPortal initialMode="login" setEmail={setEmail} />;
};

export default DoctorLogin;
