import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { AlertCircle, ArrowRight, LoaderCircle } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";

export default function RegisterPage() {
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      return setError("Passwords do not match.");
    }
    if (form.password.length < 8) {
      return setError("Password must be at least 8 characters.");
    }

    setLoading(true);
    try {
      await register({
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        password: form.password,
      });
      navigate("/dashboard/customer");
    } catch (err) {
      setError(err.response?.data?.error?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="New customer"
      title="Create your account."
      description="Set up access to simulate transactions and follow their review."
    >
      {error && (
        <div
          id="register-error"
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-white/20 bg-[#17110f] px-3.5 py-3 text-sm text-white"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="register-first-name" className="block text-xs font-semibold text-slate-700">
              First name
            </label>
            <input
              id="register-first-name"
              name="first_name"
              autoComplete="given-name"
              value={form.first_name}
              onChange={handleChange}
              required
              aria-describedby={error ? "register-error" : undefined}
              className="mt-1.5 h-11 w-full rounded-lg border border-white/20 bg-[#090909] px-3.5 text-sm text-white outline-none transition focus:border-[#a3e635] focus:ring-4 focus:ring-[#a3e635]/15"
            />
          </div>
          <div>
            <label htmlFor="register-last-name" className="block text-xs font-semibold text-slate-700">
              Last name
            </label>
            <input
              id="register-last-name"
              name="last_name"
              autoComplete="family-name"
              value={form.last_name}
              onChange={handleChange}
              required
              aria-describedby={error ? "register-error" : undefined}
              className="mt-1.5 h-11 w-full rounded-lg border border-white/20 bg-[#090909] px-3.5 text-sm text-white outline-none transition focus:border-[#a3e635] focus:ring-4 focus:ring-[#a3e635]/15"
            />
          </div>
        </div>

        <div>
          <label htmlFor="register-email" className="block text-xs font-semibold text-slate-700">
            Email address
          </label>
          <input
            id="register-email"
            type="email"
            name="email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            required
            aria-describedby={error ? "register-error" : undefined}
            className="mt-1.5 h-11 w-full rounded-lg border border-white/20 bg-[#090909] px-3.5 text-sm text-white outline-none transition placeholder:text-white/60 focus:border-[#a3e635] focus:ring-4 focus:ring-[#a3e635]/15"
            placeholder="name@example.com"
          />
        </div>

        <div>
          <label htmlFor="register-password" className="block text-xs font-semibold text-slate-700">
            Password
          </label>
          <input
            id="register-password"
            type="password"
            name="password"
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange}
            required
            minLength={8}
            aria-describedby={error ? "register-error" : "password-hint"}
            className="mt-1.5 h-11 w-full rounded-lg border border-white/20 bg-[#090909] px-3.5 text-sm text-white outline-none transition placeholder:text-white/60 focus:border-[#a3e635] focus:ring-4 focus:ring-[#a3e635]/15"
            placeholder="At least 8 characters"
          />
        </div>

        <div>
          <label htmlFor="register-confirm-password" className="block text-xs font-semibold text-slate-700">
            Confirm password
          </label>
          <input
            id="register-confirm-password"
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={handleChange}
            required
            minLength={8}
            aria-describedby={error ? "register-error" : undefined}
            className="mt-1.5 h-11 w-full rounded-lg border border-white/20 bg-[#090909] px-3.5 text-sm text-white outline-none transition focus:border-[#a3e635] focus:ring-4 focus:ring-[#a3e635]/15"
          />
        </div>

        {!error && (
          <p id="password-hint" className="text-[11px] leading-5 text-white">
            Use at least 8 characters for your password.
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#a3e635]/70 bg-[#151a0c] px-4 text-sm font-semibold text-white transition hover:bg-[#202a10] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#a3e635]/25 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" />
              Creating account
            </>
          ) : (
            <>
              Create account
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-white">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-white underline decoration-[#a3e635] underline-offset-4 hover:decoration-white"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
