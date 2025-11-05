// FIX: Switched to namespace import for React to resolve JSX intrinsic element errors, which is necessary for this project's TypeScript configuration.
import * as React from 'react';
import { CheckCircleIcon } from './icons';

// A simple Logo component to match the style of the app
const Logo: React.FC = () => (
    <div className="flex items-center mb-8">
        <div className="bg-gray-800 rounded-md p-1.5 mr-2">
            <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C8.963 0 6.206 1.63 4.5 4.042c-2.32 3.28-2.32 8.634 0 11.916C6.206 18.37 8.963 20 12 20s5.794-1.63 7.5-4.042c2.32-3.28 2.32-8.634 0-11.916C17.794 1.63 15.037 0 12 0zm0 18c-3.309 0-6-2.691-6-6s2.691-6 6-6 6 2.691 6 6-2.691 6-6 6z"/><path d="M12 4c-4.411 0-8 3.589-8 8s3.589 8 8 8 8-3.589 8-8-3.589-8-8 8zm0 14c-3.309 0-6-2.691-6-6s2.691-6 6-6 6 2.691 6 6-2.691 6-6 6z"/></svg>
        </div>
        <h1 className="text-xl font-bold text-gray-800">SocialMedia</h1>
    </div>
);


const SuccessPage: React.FC = () => {
  React.useEffect(() => {
    // Close the window after a short delay
    const timer = setTimeout(() => {
      window.close();
    }, 2500); // 2.5 seconds

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4 font-sans">
      <Logo />
      <div className="mt-8 bg-white border border-gray-200 rounded-2xl p-8 shadow-lg w-full max-w-md text-center">
        <div className="flex flex-col items-center justify-center gap-4">
          <CheckCircleIcon className="w-16 h-16 text-green-500" />
          <h1 className="text-2xl font-bold text-gray-800">Connection Successful!</h1>
        </div>
        <div className="mt-4">
          <p className="text-gray-500">
            Your account has been connected successfully. This window will close automatically.
          </p>
        </div>
      </div>
    </div>
  );
}

export default SuccessPage;