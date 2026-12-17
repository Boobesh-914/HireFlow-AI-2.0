import { useEffect } from 'react';

import Layout from './components/Layout.jsx';
import { useHashRoute, navigate } from './hooks/useHashRoute.js';
import { useAuth } from './context/AuthContext.jsx';

import SignIn from './pages/SignIn.jsx';
import SignUp from './pages/SignUp.jsx';

import Dashboard from './pages/Dashboard.jsx';
import Recruitment from './pages/Recruitment.jsx';
import ResumeScreening from './pages/ResumeScreening.jsx';
import Interviews from './pages/Interviews.jsx';
import Employees from './pages/Employees.jsx';
import Attendance from './pages/Attendance.jsx';
import LeaveManagement from './pages/LeaveManagement.jsx';
import Reports from './pages/Reports.jsx';

const pages = {
  dashboard: Dashboard,
  recruitment: Recruitment,
  screening: ResumeScreening,
  interviews: Interviews,
  employees: Employees,
  attendance: Attendance,
  leave: LeaveManagement,
  reports: Reports,
};

export default function App() {
  const { page, param } = useHashRoute();
  const { isAuthenticated } = useAuth();

  const isAuthPage = page === 'signin' || page === 'signup';

  useEffect(() => {
    if (!isAuthenticated && !isAuthPage) {
      navigate('signin');
    }

    if (isAuthenticated && isAuthPage) {
      navigate('dashboard');
    }
  }, [isAuthenticated, isAuthPage]);

  // Show authentication pages before accessing the dashboard.
  if (!isAuthenticated) {
    return page === 'signup' ? <SignUp /> : <SignIn />;
  }

  // Redirect authenticated users away from login/signup.
  if (isAuthPage) {
    return null;
  }

  const key = pages[page] ? page : 'dashboard';
  const Page = pages[key];

  return (
    <Layout page={key}>
      <div key={key} className="animate-fade-up">
        <Page param={param} />
      </div>
    </Layout>
  );
}