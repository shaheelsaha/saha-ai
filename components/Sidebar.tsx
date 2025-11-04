
import React from 'react';
import { Page } from '../types';
import { AnalyticsIcon, ChevronDownIcon, ConnectionsIcon, ConversationIcon, DashboardIcon, MyBoostedShotsIcon, MyCollectionsIcon, PersonaIcon, ScheduleIcon, SettingsIcon } from './icons';

interface SidebarProps {
    navigate: (page: Page) => void;
    currentPage: Page;
}

const NavLink: React.FC<{
    page: Page,
    currentPage: Page,
    navigate: (page: Page) => void,
    icon: React.ReactElement,
    label: string,
    hasNotification?: boolean,
    isSub?: boolean
}> = ({ page, currentPage, navigate, icon, label, hasNotification, isSub }) => {
    const isActive = currentPage === page;
    return (
        <button
            onClick={() => navigate(page)}
            className={`w-full flex items-center text-left px-4 py-2.5 rounded-lg transition-colors text-sm font-medium ${
                isActive
                ? 'bg-[#AFFFEC] text-black'
                : 'text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
        >
            {/* Fix: Explicitly provide the type for the props in React.cloneElement to resolve a TypeScript inference issue. */}
            {React.cloneElement<{ className?: string }>(icon, { className: 'w-5 h-5 mr-3' })}
            <span>{label}</span>
            {hasNotification && <span className="ml-auto bg-blue-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">4</span>}
            {isSub && <ChevronDownIcon className="w-4 h-4 ml-auto" />}
        </button>
    );
};


const Sidebar: React.FC<SidebarProps> = ({ navigate, currentPage }) => {
    return (
        <aside className="w-64 bg-[#1C1C24] text-white p-4 flex flex-col flex-shrink-0">
            <div className="flex items-center mb-8 px-2">
                <div className="bg-white rounded-md p-1.5 mr-2">
                    <svg className="w-6 h-6 text-black" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C8.963 0 6.206 1.63 4.5 4.042c-2.32 3.28-2.32 8.634 0 11.916C6.206 18.37 8.963 20 12 20s5.794-1.63 7.5-4.042c2.32-3.28 2.32-8.634 0-11.916C17.794 1.63 15.037 0 12 0zm0 18c-3.309 0-6-2.691-6-6s2.691-6 6-6 6 2.691 6 6-2.691 6-6 6z"/><path d="M12 4c-4.411 0-8 3.589-8 8s3.589 8 8 8 8-3.589 8-8-3.589-8-8-8zm0 14c-3.309 0-6-2.691-6-6s2.691-6 6-6 6 2.691 6 6-2.691 6-6 6z"/></svg>
                </div>
                <h1 className="text-xl font-bold">SocialMedia</h1>
            </div>

            <nav className="flex-1 space-y-2">
                <NavLink page={Page.DASHBOARD} currentPage={currentPage} navigate={navigate} icon={<DashboardIcon />} label="Dashboard" isSub />
                <NavLink page={Page.SCHEDULE} currentPage={currentPage} navigate={navigate} icon={<ScheduleIcon />} label="Schedule" />
                <NavLink page={Page.CONVERSATION} currentPage={currentPage} navigate={navigate} icon={<ConversationIcon />} label="Conversation" hasNotification />
                <NavLink page={Page.ANALYTICS} currentPage={currentPage} navigate={navigate} icon={<AnalyticsIcon />} label="Analytics" />
                
                <div className="pt-6 space-y-2">
                     <NavLink page={Page.COLLECTIONS} currentPage={currentPage} navigate={navigate} icon={<MyCollectionsIcon />} label="My Collections" />
                     <NavLink page={Page.BOOSTED} currentPage={currentPage} navigate={navigate} icon={<MyBoostedShotsIcon />} label="My Boosted Shots" />
                     <NavLink page={Page.CONNECTIONS} currentPage={currentPage} navigate={navigate} icon={<ConnectionsIcon />} label="Add Profile" />
                     <NavLink page={Page.PERSONA} currentPage={currentPage} navigate={navigate} icon={<PersonaIcon />} label="AI Persona" />
                     <NavLink page={Page.SETTINGS} currentPage={currentPage} navigate={navigate} icon={<SettingsIcon />} label="Setting" />
                </div>
            </nav>

            <div className="mt-auto">
                <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 mx-auto flex items-center justify-center mb-3">
                         <svg className="w-6 h-6 text-white" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
                    </div>
                    <h3 className="font-semibold text-white">Pro Plan</h3>
                    <p className="text-xs text-gray-400 mt-1 mb-3">Get detailed report, sale analysis.</p>
                    <button className="w-full bg-[#AFFFEC] text-black font-bold text-sm py-2 px-4 rounded-lg hover:bg-opacity-90 transition-all">
                        Get Pro
                    </button>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
