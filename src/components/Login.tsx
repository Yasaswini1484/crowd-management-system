import { useState, useRef, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useDispatch } from "react-redux";
import { loginUser } from "../utils/request";
import { storeToken } from "../utils/appToken";
import { Eye, EyeOff } from "lucide-react";

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [emailErrorMessage, setEmailErrorMessage] = useState(false);
  const [loginFailed, setLoginFailed] = useState("");
  const email = useRef<HTMLInputElement | null>(null);
  const password = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;

    setEmailErrorMessage(false);
    setLoginFailed("");

    const emailValue = email.current?.value.trim() ?? "";
    const passwordValue = password.current?.value ?? "";
    const emailInvalid = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue);
    if (!emailValue || !passwordValue || emailInvalid) {
      setEmailErrorMessage(!emailValue || emailInvalid);
      if (!passwordValue) setLoginFailed("Please enter your email address and password.");
      return;
    }

    try {
      setIsLoading(true);
      const response = await loginUser({ email: emailValue, password: passwordValue });
      const token = response?.data?.token;
      if (response?.status === 200 && token) {
        // Keep the authenticated session across refreshes in this browser tab.
        sessionStorage.setItem("crowd_management_token", token);
        dispatch(storeToken(token));
        navigate("/home", { replace: true });
      } else {
        setLoginFailed("We couldn't sign you in. Please check your credentials and try again.");
      }
    } catch (error) {
      console.error("Login error:", error);
      setLoginFailed(error instanceof Error ? error.message : "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="login-card-heading">
          <h1>Welcome to Crowd Management System</h1>
          <p>Sign in to access your dashboard.</p>
        </div>

        <label className="login-label" htmlFor="login-email">Email address</label>
        <input
          ref={email}
          id="login-email"
          className={`login-input ${emailErrorMessage ? "has-error" : ""}`}
          type="email"
          placeholder="name@company.com"
          autoComplete="username"
          required
        />
        {emailErrorMessage && <span className="login-field-error">Please enter a valid email address.</span>}

        <div className="login-password-heading">
          <label className="login-label" htmlFor="login-password">Password</label>
        </div>
        <div className="login-password-wrap">
          <input
            ref={password}
            id="login-password"
            className="login-input"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />
          <button
            className="login-password-toggle"
            type="button"
            onClick={() => setShowPassword(value => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            title={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={19} strokeWidth={1.8} /> : <Eye size={19} strokeWidth={1.8} />}
          </button>
        </div>

        {loginFailed && <div className="login-error-banner" role="alert">{loginFailed}</div>}
        <button className="login-submit" type="submit" disabled={isLoading}>
          {isLoading ? <><span className="login-spinner" /> Signing in…</> : "Sign in"}
        </button>
      </form>
    </main>
  );
};

export default Login;
