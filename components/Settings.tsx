// FIX: Switched to namespace import for React to resolve JSX intrinsic element errors, which is necessary for this project's TypeScript configuration.
import * as React from 'react';
// FIX: Refactor Firebase calls to v8 compat syntax.
import firebase from 'firebase/compat/app';

interface SettingsProps {
    user: firebase.User;
}

const Settings: React.FC<{ user: firebase.User }> = ({ user }) => {
    const [fullName, setFullName] = React.useState(user.displayName || '');
    const [newPassword, setNewPassword] = React.useState('');
    const [message, setMessage] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [loading, setLoading] = React.useState(false);

    const userAvatar = user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || user.email || 'U')}&background=EBF4FF&color=4299E1&bold=true`;

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        const updatePromises: Promise<void>[] = [];

        if (fullName.trim() !== (user.displayName || '').trim() && fullName.trim() !== '') {
            // FIX: Refactor Firebase calls to v8 compat syntax.
            updatePromises.push(user.updateProfile({ displayName: fullName.trim() }));
        }

        if (newPassword) {
            if (newPassword.length < 6) {
                setMessage({ type: 'error', text: "New password must be at least 6 characters long." });
                setLoading(false);
                return;
            }
            // FIX: Refactor Firebase calls to v8 compat syntax.
            updatePromises.push(user.updatePassword(newPassword));
        }
        
        if (updatePromises.length === 0) {
            setMessage({ type: 'success', text: 'No changes to save.' });
            setLoading(false);
            setTimeout(() => setMessage(null), 5000);
            return;
        }

        try {
            await Promise.all(updatePromises);
            setMessage({ type: 'success', text: 'Your settings have been saved successfully!' });
            setNewPassword('');
        } catch (error: any) {
             let errorMessage = 'An error occurred. Please try again.';
             if (error.code === 'auth/requires-recent-login') {
                 errorMessage = 'This action is sensitive and requires recent authentication. Please log out and log back in to update your password.';
             } else if (error.message) {
                 errorMessage = error.message;
             }
             setMessage({ type: 'error', text: errorMessage });
        } finally {
            setLoading(false);
            setTimeout(() => setMessage(null), 5000);
        }
    };

    return (
        <div className="container mx-auto p-4 md:p-8">
            <h1 className="text-3xl font-bold mb-6 text-gray-900">Account Settings</h1>
            <div className="max-w-2xl mx-auto">
                <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-2xl p-8 space-y-6">
                    <div className="flex items-center space-x-6">
                        <img src={userAvatar} alt="Profile" className="h-24 w-24 rounded-full object-cover" />
                        <div>
                            <button type="button" className="px-4 py-2 text-sm font-semibold text-blue-600 bg-blue-100 rounded-md hover:bg-blue-200 transition-colors">Change Photo</button>
                            <p className="text-xs text-gray-500 mt-2">JPG, GIF or PNG. 1MB max. (Feature coming soon)</p>
                        </div>
                    </div>

                    <div>
                        <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">Full Name</label>
                        <input type="text" id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 block w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition"/>
                    </div>

                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email Address</label>
                        <input type="email" id="email" value={user.email || ''} disabled className="mt-1 block w-full px-3 py-2.5 bg-gray-200 border border-gray-300 rounded-lg text-gray-500 cursor-not-allowed"/>
                         <p className="text-xs text-gray-500 mt-2">Email address cannot be changed for security reasons.</p>
                    </div>

                    <div className="border-t border-gray-200 pt-6">
                         <h3 className="text-lg font-semibold text-gray-900 mb-4">Change Password</h3>
                         <div className="space-y-4">
                             <div>
                                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700">New Password</label>
                                <input type="password" id="newPassword" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Leave blank to keep current password" className="mt-1 block w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition"/>
                            </div>
                         </div>
                    </div>

                    <div className="flex justify-end pt-4">
                        <button type="submit" disabled={loading} className="px-6 py-2 rounded-lg text-white bg-blue-600 font-bold text-sm hover:bg-blue-700 transition-all shadow-md shadow-blue-500/20 disabled:bg-gray-400 disabled:shadow-none disabled:cursor-not-allowed">
                            {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>

                    {message && (
                        <div className={`mt-4 p-4 border rounded-md text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                           {message.text}
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
};

export default Settings;