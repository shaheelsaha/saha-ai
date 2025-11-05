// FIX: Switched to namespace import for React to resolve JSX intrinsic element errors, which is necessary for this project's TypeScript configuration.
import * as React from 'react';

const Dashboard: React.FC = () => {
    return (
        <div className="container mx-auto p-4 md:p-8">
            <h1 className="text-3xl font-bold mb-6 text-gray-900">Dashboard</h1>
            <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-gray-500">
                <p>Dashboard content will be displayed here.</p>
                <p className="mt-2 text-sm">This is a placeholder for your main analytics and overview.</p>
            </div>
        </div>
    );
};

export default Dashboard;