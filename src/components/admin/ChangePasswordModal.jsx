import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { auth } from '../../config/firebase.js';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { KeyRound, Lock, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2, X, ShieldCheck } from 'lucide-react';
import './ChangePasswordModal.css';

const ChangePasswordModal = ({ isOpen, onClose, user }) => {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    if (!isOpen) return null;

    const handleUpdatePassword = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!currentPassword) {
            setError('Please enter your current password.');
            return;
        }

        if (newPassword.length < 6) {
            setError('New password must be at least 6 characters long.');
            return;
        }

        if (newPassword !== confirmPassword) {
            setError('New password and confirm password do not match.');
            return;
        }

        setLoading(true);

        try {
            const currentUser = auth.currentUser;
            if (!currentUser || !currentUser.email || currentUser.isAnonymous) {
                setError('Your session has expired. Please sign out and sign in again.');
                return;
            }

            // 1. Verify the current password with Firebase Auth (re-authentication)
            try {
                const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
                await reauthenticateWithCredential(currentUser, credential);
            } catch (reauthErr) {
                const code = reauthErr?.code || '';
                if (code === 'auth/too-many-requests') {
                    setError('Too many attempts. Please wait a few minutes and try again.');
                } else {
                    setError('Current password is incorrect.');
                }
                return;
            }

            // 2. Update the password in Firebase Auth only. Passwords are never stored
            //    in Firestore or localStorage.
            try {
                await updatePassword(currentUser, newPassword);
            } catch (updErr) {
                const code = updErr?.code || '';
                if (code === 'auth/weak-password') {
                    setError('New password is too weak. Please choose a stronger password.');
                } else if (code === 'auth/requires-recent-login') {
                    setError('Please sign out and sign in again, then retry.');
                } else {
                    setError('Failed to update password. Please try again.');
                }
                return;
            }

            setSuccess('Password updated successfully. Use the new password next time you sign in.');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');

            setTimeout(() => {
                if (onClose) onClose();
            }, 2000);
        } catch (err) {
            console.error('Password change error:', err?.code || err);
            setError('Failed to update password. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return createPortal(
        <div className="password-modal-overlay" onClick={onClose}>
            <div className="password-modal-container glass-panel" onClick={(e) => e.stopPropagation()}>
                <div className="password-modal-header">
                    <div className="header-info">
                        <div className="icon-wrapper">
                            <KeyRound size={22} color="#00d4ff" />
                        </div>
                        <div>
                            <h3>Change Admin Password</h3>
                            <span className="subtitle">Update security credentials for Admin Portal access</span>
                        </div>
                    </div>
                    <button className="close-btn" onClick={onClose} title="Close">
                        <X size={20} />
                    </button>
                </div>

                {error && (
                    <div className="password-alert-banner alert-error">
                        <AlertCircle size={18} />
                        <span>{error}</span>
                    </div>
                )}

                {success && (
                    <div className="password-alert-banner alert-success">
                        <CheckCircle2 size={18} />
                        <span>{success}</span>
                    </div>
                )}

                <form onSubmit={handleUpdatePassword} className="password-form">
                    <div className="form-group">
                        <label>Current Password</label>
                        <div className="input-password-wrap">
                            <input
                                type={showCurrent ? 'text' : 'password'}
                                placeholder="Enter your current password"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                className="toggle-vis-btn"
                                onClick={() => setShowCurrent(!showCurrent)}
                                tabIndex="-1"
                            >
                                {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>New Admin Password</label>
                        <div className="input-password-wrap">
                            <input
                                type={showNew ? 'text' : 'password'}
                                placeholder="Enter new password (min. 6 characters)"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                className="toggle-vis-btn"
                                onClick={() => setShowNew(!showNew)}
                                tabIndex="-1"
                            >
                                {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Confirm New Password</label>
                        <div className="input-password-wrap">
                            <input
                                type={showConfirm ? 'text' : 'password'}
                                placeholder="Re-enter new password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                className="toggle-vis-btn"
                                onClick={() => setShowConfirm(!showConfirm)}
                                tabIndex="-1"
                            >
                                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    </div>

                    <div className="password-security-hint">
                        <ShieldCheck size={15} color="#10b981" />
                        <span>Your password is managed securely by Firebase Authentication.</span>
                    </div>

                    <div className="password-modal-actions">
                        <button type="button" className="btn-cancel" onClick={onClose} disabled={loading}>
                            Cancel
                        </button>
                        <button type="submit" className="btn-submit-password" disabled={loading}>
                            {loading ? (
                                <>
                                    <Loader2 size={16} className="spinning" />
                                    <span>Updating...</span>
                                </>
                            ) : (
                                <>
                                    <Lock size={16} />
                                    <span>Update Password</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
};

export default ChangePasswordModal;
