// FIX: Switched to namespace import for React to resolve JSX intrinsic element errors, which is necessary for this project's TypeScript configuration.
import * as React from 'react';
// FIX: Refactor Firebase calls to v8 compat syntax.
// import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebaseConfig';
import { EmailIcon, LockIcon, EyeIcon, EyeOffIcon } from './icons';
import ParticleNetwork from './ParticleNetwork';

interface LoginProps {
    navigateToRegister: () => void;
}

const Login: React.FC<LoginProps> = ({ navigateToRegister }) => {
    const [email, setEmail] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [passwordVisible, setPasswordVisible] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [loading, setLoading] = React.useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            // FIX: Refactor Firebase calls to v8 compat syntax.
            await auth.signInWithEmailAndPassword(email, password);
            // onAuthStateChanged in App.tsx will handle the redirect
        } catch (err: any) {
            switch (err.code) {
                case 'auth/invalid-credential':
                    setError('Invalid email or password.');
                    break;
                case 'auth/user-not-found':
                    setError('No account found with this email.');
                    break;
                case 'auth/wrong-password':
                    setError('Incorrect password.');
                    break;
                default:
                    setError('Failed to sign in. Please try again.');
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
                        LET'S <span className="text-[#00FFC2]">CONNECT</span>
                    </h1>
                    <h2 className="text-2xl md:text-3xl font-semibold text-white mt-2">
                        WITH SPHERE ECOSYSTEM
                    </h2>
                    <p className="text-gray-400 mt-4 max-w-md mx-auto">
                        Seamlessly Enhance The Future Through Our Sphere Technology
                    </p>
                </div>

                <div className="w-full max-w-md p-8 space-y-6 bg-gray-500/10 backdrop-blur-md border border-gray-400/20 rounded-2xl shadow-2xl">
                    <div className="flex border-b border-gray-400/20">
                        <button className="flex-1 py-2 text-sm font-semibold border-b-2 border-[#00FFC2] text-white">
                            Email account
                        </button>
                        <button className="flex-1 py-2 text-sm font-semibold text-gray-500">
                            Phone number
                        </button>
                    </div>

                    <form className="space-y-6" onSubmit={handleSubmit}>
                        {error && <p className="text-red-400 text-sm text-center bg-red-500/10 p-2 rounded-md">{error}</p>}
                        <div>
                            <label htmlFor="email" className="text-sm font-medium text-gray-300">Email</label>
                            <div className="relative mt-2">
                                <EmailIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="pl-10 w-full bg-gray-900/20 border border-gray-400/20 rounded-lg py-2.5 px-4 text-gray-200 focus:ring-2 focus:ring-[#00FFC2]/50 focus:border-[#00FFC2] outline-none transition"
                                    placeholder="Enter your email here"
                                />
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between items-center">
                                <label htmlFor="password" className="text-sm font-medium text-gray-300">Password</label>
                                <a href="#" className="text-sm text-[#00FFC2] hover:underline">Forgot Password?</a>
                            </div>
                            <div className="relative mt-2">
                                <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    id="password"
                                    name="password"
                                    type={passwordVisible ? "text" : "password"}
                                    autoComplete="current-password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="pl-10 pr-10 w-full bg-gray-900/20 border border-gray-400/20 rounded-lg py-2.5 px-4 text-gray-200 focus:ring-2 focus:ring-[#00FFC2]/50 focus:border-[#00FFC2] outline-none transition"
                                    placeholder="********"
                                />
                                <button type="button" onClick={() => setPasswordVisible(!passwordVisible)} className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 hover:text-[#00FFC2]">
                                    {passwordVisible ? <EyeOffIcon /> : <EyeIcon />}
                                </button>
                            </div>
                        </div>
                        <div>
                            <button type="submit" disabled={loading} className="w-full mt-2 py-3 px-4 rounded-lg text-black bg-[#00FFC2] font-bold text-base hover:bg-opacity-90 transition-all shadow-[0_0_20px_rgba(0,255,194,0.4)] disabled:bg-gray-500 disabled:shadow-none disabled:cursor-not-allowed">
                                {loading ? 'Signing In...' : 'Sign In Now'}
                            </button>
                        </div>
                    </form>

                    <p className="text-sm text-center text-gray-400">
                        Don't have access yet?{' '}
                        <button onClick={navigateToRegister} className="font-medium text-[#00FFC2] hover:underline">
                            Sign Up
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

export default Login;