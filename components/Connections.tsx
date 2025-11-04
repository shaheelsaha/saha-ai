
import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebaseConfig';
import { 
    FacebookIcon, 
    InstagramIcon, 
    LinkedInIcon, 
    YouTubeIcon, 
    TikTokIcon, 
    ThreadsIcon, 
    CheckCircleIcon,
    ExternalLinkIcon
} from './icons';

type SocialPlatformKey = 'meta' | 'instagram' | 'linkedin' | 'youtube' | 'tiktok' | 'threads';

const platforms: {
    id: SocialPlatformKey;
    name: string;
    description: string;
    icon: React.FC<any>;
    color: string;
}[] = [
    { id: 'meta', name: 'Meta Page', description: 'Connect Facebook pages for posts.', icon: FacebookIcon, color: '#1877F2' },
    { id: 'instagram', name: 'Instagram Business', description: 'Connect profiles for Reels & Stories.', icon: InstagramIcon, color: '#E4405F' },
    { id: 'linkedin', name: 'LinkedIn Page', description: 'Engage your professional network.', icon: LinkedInIcon, color: '#0A66C2' },
    { id: 'youtube', name: 'YouTube Channel', description: 'Schedule and publish videos.', icon: YouTubeIcon, color: '#FF0000' },
    { id: 'tiktok', name: 'TikTok', description: 'Share short-form videos.', icon: TikTokIcon, color: '#FFFFFF' },
    { id: 'threads', name: 'Threads', description: 'Share text updates and join conversations.', icon: ThreadsIcon, color: '#FFFFFF' }
];

const Connections: React.FC = () => {
    const [connectedPlatforms, setConnectedPlatforms] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const user = auth.currentUser;
        if (!user) {
            setLoading(false);
            return;
        }

        const docRef = db.collection('userConnections').doc(user.uid);
        const unsubscribe = docRef.onSnapshot(doc => {
            if (doc.exists) {
                const data = doc.data();
                setConnectedPlatforms(data?.platforms || []);
            } else {
                setConnectedPlatforms([]);
            }
            setLoading(false);
        }, err => {
            console.error("Error fetching connections:", err);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleConnect = (platformId: SocialPlatformKey) => {
        if (platformId === 'meta') {
            const user = auth.currentUser;
            if (!user) {
                alert("You must be logged in to connect your account.");
                return;
            }
            const safeUserId = encodeURIComponent(user.uid);
            const oauthUrl = `https://www.facebook.com/v24.0/dialog/oauth?client_id=1743080133238177&redirect_uri=https://n8n.sahaai.online/webhook/facebook-login&scope=email,read_insights,publish_video,threads_business_basic,pages_show_list,ads_management,ads_read,business_management,pages_messaging,instagram_basic,instagram_manage_comments,instagram_manage_insights,instagram_content_publish,whatsapp_business_management,instagram_manage_messages,pages_read_engagement,pages_manage_metadata,pages_read_user_content,pages_manage_posts,pages_manage_engagement,whatsapp_business_messaging,instagram_branded_content_brand,instagram_branded_content_creator,instagram_branded_content_ads_brand,instagram_manage_upcoming_events,pages_utility_messaging,whatsapp_business_manage_events,public_profile&response_type=code&state=${safeUserId}`;
            
            // Redirect the main window to the OAuth URL
            window.location.href = oauthUrl;

        } else {
            alert(`Connecting to ${platformId} is coming soon!`);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-full p-8 bg-[#0D1117]">
                <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-[#00FFC2]"></div>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-8 bg-[#0D1117] min-h-full text-white">
            <h1 className="text-3xl font-bold mb-2">Connect Your Social Universe</h1>
            <p className="text-gray-400 mb-8">Link your accounts to unlock the full power of AutoPost AI.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {platforms.map(platform => {
                    const isConnected = connectedPlatforms.includes(platform.id);
                    const Icon = platform.icon;
                    return (
                        <div key={platform.id} className="bg-[#161B22] border border-gray-700 rounded-xl p-6 flex flex-col items-center text-center transition-all duration-300 hover:border-[#00FFC2] hover:shadow-[0_0_20px_rgba(0,255,194,0.2)]">
                            <Icon className="w-12 h-12 mb-4" style={{ color: platform.color }} />
                            <h2 className="text-xl font-bold mb-1">{platform.name}</h2>
                            <p className="text-sm text-gray-400 mb-6 flex-grow">{platform.description}</p>
                            
                            {isConnected ? (
                                <button disabled className="w-full flex items-center justify-center py-2.5 px-4 rounded-lg bg-green-600/20 text-green-400 font-semibold text-sm cursor-not-allowed">
                                    <CheckCircleIcon className="w-5 h-5 mr-2" />
                                    Connected
                                </button>
                            ) : (
                                <button 
                                    onClick={() => handleConnect(platform.id)}
                                    className="w-full flex items-center justify-center py-2.5 px-4 rounded-lg bg-[#00FFC2] text-black font-bold text-sm hover:bg-opacity-90 transition-all shadow-[0_0_15px_rgba(0,255,194,0.3)]"
                                >
                                    {platform.id === 'meta' && <ExternalLinkIcon className="w-4 h-4 mr-2" />}
                                    Connect
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default Connections;
