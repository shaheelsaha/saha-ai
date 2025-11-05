// FIX: Switched to namespace import for React to resolve JSX intrinsic element errors, which is necessary for this project's TypeScript configuration.
import * as React from 'react';
// FIX: Refactor Firebase calls to v8 compat syntax.
// import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth } from '../firebaseConfig';
import { UserIcon, EmailIcon, LockIcon, EyeIcon, EyeOffIcon } from './icons';
import ParticleNetwork from './ParticleNetwork';

interface RegisterProps {
    navigateToLogin: () => void;
}

const Register: React.FC<RegisterProps> = ({ navigateToLogin }) => {
    const [fullName, setFullName] = React.useState('');
    const [email, setEmail] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [passwordVisible, setPasswordVisible] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [loading, setLoading] = React.useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password.length < 6) {
            setError("Password should be at least 6 characters.");
            return;
        }
        setError(null);
        setLoading(true);
        try {
            // FIX: Refactor Firebase calls to v8 compat syntax.
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            if (userCredential.user) {
                await userCredential.user.updateProfile({
                    displayName: fullName
                });
            }
            // onAuthStateChanged in App.tsx will handle the redirect
        } catch (err: any) {
             switch (err.code) {
                case 'auth/email-already-in-use':
                    setError('This email address is already in use.');
                    break;
                case 'auth/invalid-email':
                    setError('Please enter a valid email address.');
                    break;
                case 'auth/weak-password':
                    setError('Password is too weak. Please choose a stronger one.');
                    break;
                default:
                    setError('Failed to create account. Please try again.');
                    console.error(err);
            }
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <div className="relative flex flex-col items-center justify-center min-h-screen bg-[#0D1117] text-gray-200 p-4 font-sans overflow-hidden">
             <ParticleNetwork />
             <div className="relative z-10 w-full flex flex-col items-center">
                <div className="text-center mb-8">
                    <h1 className="text-4xl md:text-5xl font-bold">
                        CREATE <span className="text-[#00FFC2]">ACCOUNT</span>
                    </h1>
                    <p className="text-gray-400 mt-4 max-w-md mx-auto">
                        Join the Sphere Ecosystem and start your journey into the future.
                    </p>
                </div>

                <div className="w-full max-w-md p-8 space-y-6 bg-gray-500/10 backdrop-blur-md border border-gray-400/20 rounded-2xl shadow-2xl">
                    <form className="space-y-6" onSubmit={handleSubmit}>
                        {error && <p className="text-red-400 text-sm text-center bg-red-500/10 p-2 rounded-md">{error}</p>}
                        <div>
                            <label htmlFor="name" className="text-sm font-medium text-gray-300">Full Name</label>
                            <div className="relative mt-2">
                                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input id="name" name="name" type="text" autoComplete="name" required
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="pl-10 w-full bg-gray-900/20 border border-gray-400/20 rounded-lg py-2.5 px-4 text-gray-200 focus:ring-2 focus:ring-[#00FFC2]/50 focus:border-[#00FFC2] outline-none transition"
                                placeholder="Enter your full name" />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="email" className="text-sm font-medium text-gray-300">Email</label>
                            <div className="relative mt-2">
                                <EmailIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input id="email" name="email" type="email" autoComplete="email" required 
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="pl-10 w-full bg-gray-900/20 border border-gray-400/20 rounded-lg py-2.5 px-4 text-gray-200 focus:ring-2 focus:ring-[#00FFC2]/50 focus:border-[#00FFC2] outline-none transition"
                                placeholder="Enter your email here" />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="password" className="text-sm font-medium text-gray-300">Password</label>
                            <div className="relative mt-2">
                                <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    id="password"
                                    name="password"
                                    type={passwordVisible ? "text" : "password"}
                                    autoComplete="new-password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="pl-10 pr-10 w-full bg-gray-900/20 border border-gray-400/20 rounded-lg py-2.5 px-4 text-gray-200 focus:ring-2 focus:ring-[#00FFC2]/50 focus:border-[#00FFC2] outline-none transition"
                                    placeholder="Create a strong password (min. 6 characters)"
                                />
                                <button type="button" onClick={() => setPasswordVisible(!passwordVisible)} className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 hover:text-[#00FFC2]">
                                    {passwordVisible ? <EyeOffIcon /> : <EyeIcon />}
                                </button>
                            </div>
                        </div>
                        <div>
                            <button type="submit" disabled={loading} className="w-full mt-2 py-3 px-4 rounded-lg text-black bg-[#00FFC2] font-bold text-base hover:bg-opacity-90 transition-all shadow-[0_0_20px_rgba(0,255,194,0.4)] disabled:bg-gray-500 disabled:shadow-none disabled:cursor-not-allowed">
                            {loading ? 'Creating Account...' : 'Sign Up Now'}
                            </button>
                        </div>
                    </form>
                    <p className="text-sm text-center text-gray-400">
                        Already have an account?{' '}
                        <button onClick={navigateToLogin} className="font-medium text-[#00FFC2] hover:underline">
                            Sign In
                        </button>
                    </p>
                </div>
                <p className="text-center text-xs text-gray-500 mt-12">
                    Copyright © 2025 Sehzade. All Rights Reserved.
                </p>
            </div>
        </div>
    );
};

export default Register;