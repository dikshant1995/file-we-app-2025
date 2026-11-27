import React, { useState } from 'react';
import { auth, db } from '../../config/firebase.js';
import {
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    signOut,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { Lock, Mail, Eye, EyeOff, ArrowLeft, CheckCircle, AlertCircle, Loader2, Shield, X } from 'lucide-react';
import laxmiLogo from '../../assets/laxmi-logo.png';
import './AdminLogin.css';

// Roles allowed into the admin portal. Must match ADMIN_ROLES in firestore.rules.
export const ADMIN_ROLES = ['ceo', 'admin'];

/**
 * Returns the verified admin profile for a Firebase Auth user, or null.
 * Access requires a users/{uid} Firestore doc whose `role` is in ADMIN_ROLES.
 * There is NO fallback/default profile: no doc (or wrong role) = no access.
 */
export const fetchAdminProfile = async (firebaseUser) => {
    if (!firebaseUser || firebaseUser.isAnonymous) return null;
    const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
    if (!snap.exists()) return null;
    const data = snap.data() || {};
    if (!ADMIN_ROLES.includes(data.role)) return null;
    return { ...data, uid: firebaseUser.uid, email: data.email || firebaseUser.email || '' };
};

const AdminLogin = ({ onLoginSuccess, onBack }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // Forgot password view state
    const [isForgotView, setIsForgotView] = useState(false);
    const [resetEmail, setResetEmail] = useState('');
    const [resetLoading, setResetLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccessMessage('');

        let userCredential;
        try {
            await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
            userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
        } catch (err) {
            console.error('Login Error:', err?.code || err);
            const code = String(err?.code || '');
            const messages = {
                'auth/invalid-credential': 'Wrong email or password. If you used one of the old master passwords, they no longer work — use your own Firebase password or click "Forgot password?".',
                'auth/wrong-password': 'Wrong password. Click "Forgot password?" to set a new one.',
                'auth/user-not-found': 'No admin account exists for this email.',
                'auth/invalid-email': 'Please enter a valid email address.',
                'auth/user-disabled': 'This account has been disabled in Firebase.',
                'auth/too-many-requests': 'Too many attempts. Wait a few minutes, or reset your password.',
                'auth/operation-not-allowed': 'Email/password sign-in is turned off in the Firebase console.',
                'auth/network-request-failed': 'Network error. Check your internet connection.'
            };
            setError(messages[code] || `Sign-in failed (${code || 'unknown error'}).`);
            setLoading(false);
            return;
        }

        try {
            const profile = await fetchAdminProfile(userCredential.user);
            if (!profile) {
                await signOut(auth);
                setError('This account is not authorised to access the admin portal.');
                setLoading(false);
                return;
            }
            setPassword('');
            onLoginSuccess(profile);
        } catch (err) {
            console.error('Admin profile check failed:', err?.code || err);
            try { await signOut(auth); } catch (e) { }
            setError('Could not verify admin access. Please try again.');
            setLoading(false);
        }
    };

    const handlePasswordReset = async (e) => {
        e.preventDefault();
        if (!resetEmail) {
            setError('Please enter your registered email address.');
            return;
        }
        setResetLoading(true);
        setError('');
        setSuccessMessage('');
        try {
            await sendPasswordResetEmail(auth, resetEmail);
            setSuccessMessage('Password reset link sent! Check your inbox.');
            setTimeout(() => {
                setIsForgotView(false);
                setSuccessMessage('');
            }, 3000);
        } catch (err) {
            console.error('Reset Error:', err);
            setError('Failed to send reset link. Ensure the email is registered.');
        } finally {
            setResetLoading(false);
        }
    };

    return (
        <div className="simple-login-backdrop" onClick={(e) => {
            if (e.target === e.currentTarget && onBack) onBack();
        }}>
            <div className="simple-login-card">
                {/* Header Tab & Close */}
                <div className="simple-login-tabs">
                    <div className="simple-tab active">
                        <Shield size={16} />
                        <span>Admin Login</span>
                    </div>
                    {onBack && (
                        <button
                            type="button"
                            className="simple-modal-close"
                            onClick={onBack}
                            title="Close and return to website"
                            aria-label="Close"
                        >
                            <X size={18} />
                        </button>
                    )}
                </div>

                <div className="simple-login-body">
                    {/* Brand Header */}
                    <div className="simple-login-brand">
                        <div className="simple-brand-name" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                            <img src={laxmiLogo} alt="Laxmi Credit Icon" style={{ height: '36px', width: 'auto', objectFit: 'contain' }} />
                            <span>Laxmi<span>Credit</span></span>
                        </div>
                        <p className="simple-brand-subtitle">
                            {isForgotView ? 'Reset your administrator password' : 'Enter your credentials to access the admin portal'}
                        </p>
                    </div>

                    {/* Alerts */}
                    {error && (
                        <div className="simple-login-alert error">
                            <AlertCircle size={15} />
                            <span>{error}</span>
                        </div>
                    )}
                    {successMessage && (
                        <div className="simple-login-alert success">
                            <CheckCircle size={15} />
                            <span>{successMessage}</span>
                        </div>
                    )}

                    {!isForgotView ? (
                        <form onSubmit={handleLogin} className="simple-login-form">
                            <div className="simple-form-group">
                                <label htmlFor="admin-email">Email Address</label>
                                <div className="simple-input-box">
                                    <Mail size={16} className="simple-input-icon" />
                                    <input
                                        id="admin-email"
                                        type="email"
                                        placeholder="admin@laxmicredit.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        autoComplete="email"
                                        disabled={loading}
                                    />
                                </div>
                            </div>

                            <div className="simple-form-group">
                                <div className="simple-label-row">
                                    <label htmlFor="admin-password">Password</label>
                                    <button
                                        type="button"
                                        className="simple-forgot-link"
                                        onClick={() => {
                                            setIsForgotView(true);
                                            setResetEmail(email);
                                            setError('');
                                            setSuccessMessage('');
                                        }}
                                    >
                                        Forgot password?
                                    </button>
                                </div>
                                <div className="simple-input-box">
                                    <Lock size={16} className="simple-input-icon" />
                                    <input
                                        id="admin-password"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        autoComplete="current-password"
                                        disabled={loading}
                                    />
                                    <button
                                        type="button"
                                        className="simple-eye-btn"
                                        onClick={() => setShowPassword(!showPassword)}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            <div className="simple-remember-row">
                                <label className="simple-checkbox-label">
                                    <input
                                        type="checkbox"
                                        checked={rememberMe}
                                        onChange={(e) => setRememberMe(e.target.checked)}
                                    />
                                    <span>Remember me</span>
                                </label>
                            </div>

                            <button
                                type="submit"
                                className="simple-submit-btn"
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 size={16} className="simple-spin" />
                                        <span>Signing In...</span>
                                    </>
                                ) : (
                                    <span>Sign In</span>
                                )}
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handlePasswordReset} className="simple-login-form">
                            <div className="simple-form-group">
                                <label htmlFor="reset-email">Registered Email Address</label>
                                <div className="simple-input-box">
                                    <Mail size={16} className="simple-input-icon" />
                                    <input
                                        id="reset-email"
                                        type="email"
                                        placeholder="admin@laxmicredit.com"
                                        value={resetEmail}
                                        onChange={(e) => setResetEmail(e.target.value)}
                                        required
                                        autoComplete="email"
                                        disabled={resetLoading}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="simple-submit-btn"
                                disabled={resetLoading}
                            >
                                {resetLoading ? (
                                    <>
                                        <Loader2 size={16} className="simple-spin" />
                                        <span>Sending Reset Link...</span>
                                    </>
                                ) : (
                                    <span>Send Reset Link</span>
                                )}
                            </button>

                            <button
                                type="button"
                                className="simple-secondary-btn"
                                onClick={() => {
                                    setIsForgotView(false);
                                    setError('');
                                    setSuccessMessage('');
                                }}
                            >
                                Back to Login
                            </button>
                        </form>
                    )}

                    {/* Return to website */}
                    {onBack && (
                        <div className="simple-login-footer">
                            <button
                                type="button"
                                className="simple-back-link"
                                onClick={onBack}
                            >
                                <ArrowLeft size={14} />
                                <span>Return to Website</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminLogin;
