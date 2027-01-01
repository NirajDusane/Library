// Any address that is no page
import React, { useEffect } from "react";
import { useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Home, LogIn, LayoutDashboard } from "lucide-react";
import { logView } from "../api/activity";
import Brand from "../components/Brand";
import Button from "../components/ui/Button";
import { COLLEGE_NAME } from "../constants/college";
import { setPageTitle } from "../utils/pageTitle";

const NotFound = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, initializing, user } = useSelector((state) => state.auth);
  // Only when there is a page of this site to go back to (React Router counts them)
  const canGoBack = window.history.state?.idx > 0;

  useEffect(() => {
    logView("not-found", pathname);
    setPageTitle("not-found");
  }, [pathname]);

  // Wait to know whether someone is signed in, so the buttons do not change under the pointer
  if (initializing) return null;

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <header className="border-b border-line p-5">
        <Link to="/" className="inline-block rounded-lg no-underline">
          <Brand size={40} />
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-10 text-center">
        <div className="w-full max-w-md">
          {/* A shelf with one book missing: decoration only, the heading says what happened */}
          <div aria-hidden="true" className="mx-auto mb-6 w-fit">
            <div className="flex items-end gap-1.5 px-3">
              <span className="h-20 w-5 rounded-t-sm bg-brand-strong" />
              <span className="h-24 w-6 rounded-t-sm bg-ink" />
              <span className="h-16 w-4 rounded-t-sm bg-tan" />
              <span className="h-[88px] w-12 rounded-t-sm border-2 border-dashed border-tan" />
              <span className="h-[72px] w-5 rounded-t-sm bg-brand" />
              <span className="h-20 w-5 origin-bottom-left rotate-12 rounded-t-sm bg-ink-soft" />
            </div>
            <div className="h-2 w-56 rounded-full bg-line" />
          </div>

          <p className="m-0 font-serif text-[64px] font-bold leading-none text-brand-strong">404</p>
          <h1 className="m-0 mt-3 font-serif text-[length:var(--fs-auth)] font-normal leading-tight text-ink">Page not found</h1>
          <p className="m-0 mt-3 text-[14px] leading-relaxed text-ink-soft">
            This page is not on our shelves. The address may be typed wrong, or the page has moved.
          </p>
          <p className="m-0 mt-3 text-[13px] text-ink-soft [overflow-wrap:anywhere]">
            You asked for <code className="rounded-md bg-cream-deep px-1.5 py-0.5 text-ink">{pathname}</code>
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {isAuthenticated ? (
              <Link to={user?.role === "admin" ? "/admin/dashboard" : "/dashboard"} className="btn btn-primary btn-lg">
                <LayoutDashboard size={16} aria-hidden="true" /> Go to dashboard
              </Link>
            ) : (
              <>
                <Link to="/" className="btn btn-primary btn-lg">
                  <Home size={16} aria-hidden="true" /> Go to home page
                </Link>
                <Link to="/login" className="btn btn-outline btn-lg">
                  <LogIn size={16} aria-hidden="true" /> Sign in
                </Link>
              </>
            )}
            {canGoBack && (
              <Button variant="ghost" size="lg" icon={ArrowLeft} onClick={() => navigate(-1)}>Go back</Button>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-line px-6 py-5 text-center">
        <p className="m-0 text-[11px] uppercase tracking-[0.1em] text-ink-soft">
          © {new Date().getFullYear()} {COLLEGE_NAME}
        </p>
      </footer>
    </div>
  );
};

export default NotFound;
