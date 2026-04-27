import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [farms, setFarms] = useState([]);
  const [currentFarm, setCurrentFarm] = useState(null);
  const [role, setRole] = useState('farm-user'); // 'farm-user' or 'admin'

  useEffect(() => {
    fetch('/api/farms')
      .then(res => res.json())
      .then(data => {
        setFarms(data);
        if (data.length > 0) setCurrentFarm(data[0]);
      });
  }, []);

  const refreshFarms = () => {
    fetch('/api/farms')
      .then(res => res.json())
      .then(data => {
        setFarms(data);
        if (!data.find(f => f.id === currentFarm?.id) && data.length > 0) {
          setCurrentFarm(data[0]);
        }
      });
  };

  return (
    <AuthContext.Provider value={{ farms, currentFarm, setCurrentFarm, role, setRole, refreshFarms }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
