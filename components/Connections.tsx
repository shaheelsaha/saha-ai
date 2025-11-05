// FIX: Switched to namespace import for React to resolve JSX intrinsic element errors, which is necessary for this project's TypeScript configuration.
import * as React from 'react';
import firebase from 'firebase/compat/app';
import { auth, db } from '../firebaseConfig';
import { 
    FacebookIcon, 
    InstagramIcon,
    LinkedInIcon, 
    TikTokIcon, 
    ThreadsIcon, 
    YouTubeIcon,
    CheckCircleIcon,
    SpinnerIcon,
    TrashIcon
} from './icons';

type SocialPlatformKey = 'meta' | 'instagram' | 'linkedin' | 'youtube' | 'tiktok' | 'threads';

const platforms: {
    id: SocialPlatformKey;
    name: string;
    description: string;
    icon: React.FC<any>;
    color: string;
    iconColorClass: string;
}[] = [
    { id: 'meta', name: 'Meta Page', description: 'Connect Facebook pages for posts.', icon: FacebookIcon, color: '#1877F2', iconColorClass: 'text-white' },
    { id: 'instagram', name: 'Instagram Business', description: 'Connect profiles for Reels & Stories.', icon: InstagramIcon, color: 'transparent', iconColorClass: '' },
    { id: 'linkedin', name: 'LinkedIn Page', description: 'Engage your professional network.', icon: LinkedInIcon, color: '#0A66C2', iconColorClass: 'text-white' },
    { id: 'youtube', name: 'YouTube Channel', description: 'Schedule and publish videos.', icon: YouTubeIcon, color: '#FF0000', iconColorClass: 'text-white' },
    { id: 'tiktok', name: 'TikTok', description: 'Share short-form videos.', icon: TikTokIcon, color: '#000000', iconColorClass: 'text-white' },
    { id: 'threads', name: 'Threads', description: 'Share text updates and join conversations.', icon: ThreadsIcon, color: '#000000', iconColorClass: 'text-white' },
];

// Configuration for OAuth providers
const OAUTH_CONFIG: { [key in SocialPlatformKey]?: { url: string, clientId: string, redirectUri: string, scope: string } } = {
    meta: {
        url: 'https://www.facebook.com/v24.0/dialog/oauth',
        clientId: '1743080133238177',
        redirectUri: 'https://n8n.sahaai.online/webhook/facebook-login',
        scope: 'email,read_insights,publish_video,threads_business_basic,pages_show_list,ads_management,ads_read,business_management,pages_messaging,instagram_basic,instagram_manage_comments,instagram_manage_insights,instagram_content_publish,whatsapp_business_management,instagram_manage_messages,pages_read_engagement,pages_manage_metadata,pages_read_user_content,pages_manage_posts,pages_manage_engagement,whatsapp_business_messaging,instagram_branded_content_brand,instagram_branded_content_creator,instagram_branded_content_ads_brand,instagram_manage_upcoming_events,pages_utility_messaging,whatsapp_business_manage_events,public_profile'
    },
    linkedin: {
        url: 'https://www.linkedin.com/oauth/v2/authorization',
        clientId: '86sjtmizfmhbof',
        redirectUri: 'https://n8n.sahaai.online/webhook/facebook-login', // As provided by user
        scope: 'openid profile email w_member_social w_organization_social rw_organization_admin'
    },
    threads: {
        url: 'https://threads.net/oauth/authorize',
        clientId: '1892572211603273',
        redirectUri: 'https://n8n.sahaai.online/webhook/facebook-login',
        scope: 'threads_basic,threads_content_publish,threads_keyword_search,threads_manage_mentions,threads_manage_replies,threads_read_replies'
    }
};

// Maps platform keys to their respective fields in Firestore
const PLATFORM_DB_CONFIG: { 
    [key in SocialPlatformKey]?: { 
        checkField: string, // The primary field to check to determine connection status
        fieldsToDelete: string[] // All fields to remove from Firestore on disconnect
    } 
} = {
    meta: { 
        checkField: 'Fb_ID', 
        fieldsToDelete: ['Fb_Access', 'Fb_ID', 'Fb_name', 'Insta_ID', 'Insta_name']
    },
    linkedin: { 
        checkField: 'LinkedIn_Access_token',
        fieldsToDelete: ['LinkedIn_Access_token', 'LinkedIn_refresh_token', 'Linkedin_ID', 'Linkedin_name']
    },
    threads: { 
        checkField: 'Thread_Access',
        fieldsToDelete: ['Thread_Access', 'Threads_ID', 'Threads_name']
    }
};

export const Connections: React.FC = () => {
    const [connectedPlatforms, setConnectedPlatforms] = React.useState<string[]>([]);
    const [metaPageName, setMetaPageName] = React.useState<string | null>(null);
    const [loading, setLoading] = React.useState(true);
    const [connectingPlatform, setConnectingPlatform] = React.useState<SocialPlatformKey | null>(null);
    const pollIntervalRef = React.useRef<number | null>(null);

    React.useEffect(() => {
        const user = auth.currentUser;
        if (!user) {
            setLoading(false);
            return;
        }

        const docRef = db.collection('users').doc(user.uid).collection('connection').doc('connection');
        
        const unsubscribe = docRef.onSnapshot(doc => {
            if (doc.exists) {
                const data = doc.data()!;
                const connected = Object.keys(PLATFORM_DB_CONFIG).filter(platformKey => {
                    const config = PLATFORM_DB_CONFIG[platformKey as SocialPlatformKey];
                    return config && data[config.checkField];
                });
                setConnectedPlatforms(connected);
                
                // Handle specific state updates if needed
                if (data.Fb_ID) {
                    setMetaPageName(data.Fb_name || null);
                } else {
                    setMetaPageName(null);
                }
            } else {
                setConnectedPlatforms([]);
                setMetaPageName(null);
            }
            setLoading(false);
        }, err => {
            console.error("Error fetching connections:", err);
            setLoading(false);
        });

        return () => {
            if (pollIntervalRef.current) {
                clearInterval(pollIntervalRef.current);
            }
            unsubscribe();
        };
    }, []);

    React.useEffect(() => {
        // This effect handles the SUCCESS case for connection.
        // When the platform appears as connected, we stop the loading state.
        if (connectingPlatform && connectedPlatforms.includes(connectingPlatform)) {
            if (pollIntervalRef.current) {
                clearInterval(pollIntervalRef.current!);
                pollIntervalRef.current = null;
            }
            setConnectingPlatform(null);
        }
    }, [connectedPlatforms, connectingPlatform]);


    const handleConnect = (platformId: SocialPlatformKey) => {
        if (connectingPlatform) return;

        const user = auth.currentUser;
        if (!user) {
            alert("You must be logged in to connect your account.");
            return;
        }

        const config = OAUTH_CONFIG[platformId];
        if (!config) {
            alert(`Connecting to ${platformId} is coming soon!`);
            return;
        }
            
        setConnectingPlatform(platformId);
        
        const safeUserId = encodeURIComponent(user.uid);
        const params = new URLSearchParams({
            response_type: 'code',
            client_id: config.clientId,
            redirect_uri: config.redirectUri,
            scope: config.scope,
            state: safeUserId,
        });
        const oauthUrl = `${config.url}?${params.toString()}`;
        
        const popup = window.open(oauthUrl, `${platformId}-auth-popup`, 'width=600,height=700');

        if (!popup) {
            alert("Popup blocked! Please allow popups for this site to connect your account.");
            setConnectingPlatform(null);
            return;
        }

        // Clear any previous interval
        if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
        }

        // This poller handles the FAILURE/CANCEL case by checking status after the popup closes.
        pollIntervalRef.current = window.setInterval(() => {
            if (!popup || popup.closed) {
                clearInterval(pollIntervalRef.current!);
                pollIntervalRef.current = null;
                
                setTimeout(() => {
                    const currentUser = auth.currentUser;
                    if (!currentUser) {
                        setConnectingPlatform(null);
                        return;
                    }

                    const docRef = db.collection('users').doc(currentUser.uid).collection('connection').doc('connection');
                    
                    docRef.get().then(doc => {
                        const config = PLATFORM_DB_CONFIG[connectingPlatform as SocialPlatformKey];
                        const isConnectedNow = doc.exists && config && doc.data()?.[config.checkField];
                        
                        if (connectingPlatform && !isConnectedNow) {
                             alert(`The ${connectingPlatform} connection attempt failed or was cancelled. If you saw an error message in the popup, it indicates a problem with the account authorization. Please try again, and if the issue persists, contact support.`);
                        }
                        
                        setConnectingPlatform(null);
                    }).catch(err => {
                        console.error("Failed to verify connection status:", err);
                        setConnectingPlatform(null);
                    });

                }, 1500);
            }
        }, 500);
    };
    
    const handleDisconnect = async (platformId: SocialPlatformKey) => {
        const platformName = platforms.find(p => p.id === platformId)?.name || 'this platform';
        if (!window.confirm(`Are you sure you want to disconnect ${platformName}?`)) {
            return;
        }
    
        const user = auth.currentUser;
        if (!user) {
            alert("You must be logged in to perform this action.");
            return;
        }

        const config = PLATFORM_DB_CONFIG[platformId];
        if (!config) {
            console.error(`Disconnect configuration not found for ${platformId}.`);
            alert("Cannot disconnect this platform: configuration missing.");
            return;
        }
    
        const docRef = db.collection('users').doc(user.uid).collection('connection').doc('connection');
        try {
            const doc = await docRef.get();
            if (!doc.exists) {
                console.warn("No connection data found to disconnect.");
                return;
            }

            const webhookPayload = {
                eventType: 'disconnect',
                timestamp: new Date().toISOString(),
                user: { uid: user.uid, email: user.email },
                connection: { platform: platformId, ...doc.data() }
            };

            const response = await fetch('https://n8n.sahaai.online/webhook/Disconnect-button', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(webhookPayload)
            });

            if (!response.ok) {
                console.error('Webhook failed:', response.status, await response.text());
                alert(`There was an error processing the disconnection (Webhook failed). Please try again.`);
                return;
            }
            
            const updates: { [key: string]: any } = {};
            config.fieldsToDelete.forEach(field => {
                 updates[field] = firebase.firestore.FieldValue.delete();
            });
            await docRef.update(updates);

            if (platformId === 'meta') {
                setMetaPageName(null);
            }
            
        } catch (error) {
            console.error("Error during disconnection:", error);
            alert("Failed to disconnect. Please check the console and try again.");
        }
    };

    return (
        <div className="bg-[#0D1117] h-full p-4 md:p-8 text-white">
            <div className="container mx-auto">
                <h1 className="text-3xl font-bold mb-2">Connect Your Social Universe</h1>
                <p className="text-gray-400 mb-8">Link your accounts to unlock the full power of AutoPost AI.</p>
        
                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <SpinnerIcon className="w-12 h-12 animate-spin text-[#00FFC2]" />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {platforms.map(platform => {
                            const isConnected = connectedPlatforms.includes(platform.id);
                            const isConnecting = connectingPlatform === platform.id;
                            const Icon = platform.icon;
                            
                            return (
                                <div 
                                    key={platform.id} 
                                    className={`bg-[#1C1C24] border border-gray-800 rounded-2xl p-6 flex flex-col text-center justify-between min-h-[290px] ${platform.id === 'instagram' ? 'border-[#00FFC2]/50' : ''}`}
                                >
                                    <div>
                                        <div className={`w-16 h-16 rounded-lg flex items-center justify-center mb-4 mx-auto`} style={{ backgroundColor: platform.color }}>
                                            <Icon className={`w-8 h-8 ${platform.iconColorClass}`} />
                                        </div>
                                        <h3 className="font-bold text-lg text-white">{platform.name}</h3>
                                        <p className="text-sm text-gray-400 mt-1">{platform.description}</p>
                                    </div>
        
                                    <div className="mt-6 w-full">
                                        {isConnected ? (
                                             <div className="w-full flex items-center justify-between px-4 py-2.5 bg-[#163326] border border-[#27C27A] rounded-lg text-white">
                                                <div className="flex items-center">
                                                    <CheckCircleIcon className="w-5 h-5 mr-2 text-[#27C27A]" />
                                                    <span className="font-semibold text-sm">Connected</span>
                                                </div>
                                                <button onClick={() => handleDisconnect(platform.id)} className="p-1 rounded-md hover:bg-red-500/20">
                                                    <TrashIcon className="w-5 h-5 text-red-500" />
                                                </button>
                                            </div>
                                        ) : (
                                            <button 
                                                onClick={() => handleConnect(platform.id)} 
                                                disabled={isConnecting}
                                                className="w-full py-2.5 px-4 rounded-lg text-black bg-[#00FFC2] font-bold text-sm hover:bg-opacity-90 transition-all shadow-[0_0_20px_rgba(0,255,194,0.4)] disabled:bg-gray-500 disabled:shadow-none disabled:cursor-wait"
                                            >
                                                {isConnecting ? (
                                                    <div className="flex items-center justify-center">
                                                        <SpinnerIcon className="w-4 h-4 mr-2 animate-spin" />
                                                        Connecting...
                                                    </div>
                                                ) : (
                                                    'Connect'
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};