import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, LoaderCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import AuthLayout from "../../components/auth/AuthLayout";

const ROLE_ROUTES = {
  customer: "/dashboard/customer",
  analyst: "/dashboard/analyst",
  manager: "/dashboard/manager",
  admin: "/dashboard/admin",
  auditor: "/dashboard/auditor",
};

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(ROLE_ROUTES[user.role] || "/dashboard");
    } catch (err) {
      setError(err.response?.data?.error?.message || "Sign in failed. Check your details and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Account access"
      title="Welcome back."
      description="Sign in with your assigned account to continue to the risk workspace."
    >
      {error && (
        <div
          id="login-error"
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-white/20 bg-[#17110f] px-3.5 py-3 text-sm text-white"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="login-email"
            className="block text-xs font-semibold text-slate-700"
          >
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            name="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            aria-describedby={error ? "login-error" : undefined}
            className="mt-1.5 h-11 w-full rounded-lg border border-white/20 bg-[#090909] px-3.5 text-sm text-white outline-none transition placeholder:text-white/60 focus:border-[#a3e635] focus:ring-4 focus:ring-[#a3e635]/15"
            placeholder="name@example.com"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-semibold text-slate-700"
          >
            Password
          </label>
          <input
            id="login-password"
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            aria-describedby={error ? "login-error" : undefined}
            className="mt-1.5 h-11 w-full rounded-lg border border-white/20 bg-[#090909] px-3.5 text-sm text-white outline-none transition placeholder:text-white/60 focus:border-[#a3e635] focus:ring-4 focus:ring-[#a3e635]/15"
            placeholder="Enter your password"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#a3e635]/70 bg-[#151a0c] px-4 text-sm font-semibold text-white transition hover:bg-[#202a10] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#a3e635]/25 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" />
              Signing in
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-white">
        New to FraudGuard?{" "}
        <Link
          to="/register"
          className="font-semibold text-white underline decoration-[#a3e635] underline-offset-4 hover:decoration-white"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
