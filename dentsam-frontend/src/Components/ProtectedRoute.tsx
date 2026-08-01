import { Navigate, useLocation } from 'react-router-dom';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * ProtectedRoute wraps any route that requires authentication.
 * If no token is found in storage, it redirects to /Login and
 * preserves the attempted path in location.state so the user
 * can be redirected back after logging in.
 *
 * Fix: After a Google OAuth redirect the backend sends the user to
 * /MainFunctions#token=<jwt>.  React renders ProtectedRoute *before*
 * OAuthTokenHandler's useEffect fires, so localStorage is still empty
 * on that first render and the user would incorrectly get kicked to /Login.
 * We solve this by also reading the hash fragment synchronously here.
 * OAuthTokenHandler will still persist + clear the hash as normal.
 */
export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const location = useLocation();

  // 1. Try storage first (normal logins)
  let token = localStorage.getItem('token') || sessionStorage.getItem('token');

  // 2. Fall back to the URL hash on the very first render after an OAuth redirect.
  //    The hash is never sent to servers so it is safe to read here.
  if (!token) {
    const hash = window.location.hash;
    if (hash.startsWith('#token=')) {
      const hashToken = hash.slice('#token='.length);
      if (hashToken) {
        // Persist immediately so any subsequent renders (and the OAuthTokenHandler
        // useEffect) find it in storage.
        localStorage.setItem('token', hashToken);
        sessionStorage.setItem('token', hashToken);
        token = hashToken;
      }
    }
  }

  if (!token) {
    return (
      <Navigate
        to="/Login"
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  return <>{children}</>;
}
