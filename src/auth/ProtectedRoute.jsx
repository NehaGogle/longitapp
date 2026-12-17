import React from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import BrandLogo from '../brand/BrandLogo.jsx';
import { useAuth } from './AuthProvider.jsx';

export function ProtectedRoute({children,roles,projectId,websiteAdmin=false}){
  const auth = useAuth();
  const location = useLocation();

  if(!auth.enabled) return children;

  if(auth.loading) return <div className="lt-auth-loading">{!websiteAdmin&&<BrandLogo variant="icon" surface="light" style={{width:40,height:40}}/>}<Loader2 size={22} className="spin"/><span>Checking your session…</span></div>;

  if(!auth.session){
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/login" replace state={{from}}/>;
  }

  if(roles && !auth.hasRole(projectId,roles)){
    return <div className="lt-auth-shell"><div className="lt-auth-card lt-auth-forbidden">
      {!websiteAdmin&&<BrandLogo variant="icon" surface="light" style={{width:48,height:48,margin:'0 auto 14px'}}/>}
      <div className="lt-forbidden-icon"><AlertTriangle size={26}/></div>
      <h1>Access restricted</h1>
      <p>{websiteAdmin ? 'Your account needs permission to manage this website.' : 'Your account does not have one of the required roles for this workspace.'}</p>
      {!websiteAdmin&&<a className="btn btn-primary" href="#/">Return to Longitapp</a>}
    </div></div>;
  }

  return children;
}
