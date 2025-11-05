// FIX: Switched to namespace import for React to resolve JSX intrinsic element errors, which is necessary for this project's TypeScript configuration.
import * as React from 'react';
import firebase from 'firebase/compat/app';
import { LogoutIcon, SearchIcon, BellIcon, MessageIcon, ChevronDownIcon } from './icons';

interface HeaderProps {
    user: firebase.User;
    onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ user, onLogout }) => {
    const [isProfileOpen, setIsProfileOpen] = React.useState(false);
    const userAvatar = user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || user.email || 'U')}&background=EBF4FF&color=4299E1&bold=true`;

    return (
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6 flex-shrink-0">
            {/* Search Bar */}
            <div className="relative w-full max-w-xs">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                    type="text"
                    placeholder="Search"
                    className="pl-10 pr-4 py-2 w-full bg-gray-100 border border-transparent rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
            </div>
            
            {/* Right side icons and profile */}
            <div className="flex items-center space-x-5">
                <button className="relative text-gray-500 hover:text-gray-800">
                    <BellIcon className="w-6 h-6" />
                    <span className="absolute top-0 right-0 block h-2 w-2 rounded-full bg-red-500 ring-2 ring-white"></span>
                </button>
                <button className="text-gray-500 hover:text-gray-800">
                    <MessageIcon className="w-6 h-6" />
                </button>

                <div className="relative">
                    <button onClick={() => setIsProfileOpen(!isProfileOpen)} className="flex items-center space-x-2">
                        <img className="h-9 w-9 rounded-full" src={userAvatar} alt="User" />
                        <div className="text-left hidden md:block">
                             <div className="text-sm font-semibold text-gray-800">{user.displayName || 'Jhon Lever'}</div>
                             <div className="text-xs text-gray-500">UI Designer</div>
                        </div>
                        <ChevronDownIcon className="w-4 h-4 text-gray-500" />
                    </button>

                    {isProfileOpen && (
                        <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5 z-20"
                            onMouseLeave={() => setIsProfileOpen(false)}>
                            <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100" role="menuitem">Your Profile</a>
                            <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100" role="menuitem">Settings</a>
                            <button onClick={onLogout} className="w-full text-left flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100" role="menuitem">
                                <LogoutIcon className="w-4 h-4 mr-2" />
                                Sign out
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Header;