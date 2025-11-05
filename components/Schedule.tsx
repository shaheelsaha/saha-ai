// FIX: Switched to namespace import for React to resolve JSX intrinsic element errors, which is necessary for this project's TypeScript configuration.
import * as React from 'react';
import { GoogleGenAI } from '@google/genai';
import { ChevronLeftIcon, ChevronRightIcon, UploadIcon, XIcon, TwitterIcon, LinkedInIcon, DribbbleIcon, FileIcon, InstagramIcon, FacebookIcon, TikTokIcon, ThreadsIcon, YouTubeIcon, PlayIcon, EditIcon, TrashIcon, SparklesIcon, CheckCircleIcon, AlertTriangleIcon, PlusIcon, InfoIcon } from './icons';
import { Post, SocialPlatform, Persona } from '../types';
import { db, storage, auth } from '../firebaseConfig';
// FIX: Refactor Firebase calls to v8 compat syntax.
import firebase from 'firebase/compat/app';
// import { collection, addDoc, query, where, onSnapshot, Timestamp, doc, updateDoc, deleteDoc, getDocs, limit } from 'firebase/firestore';
// import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';

// Helper to convert file to base64
const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
  };
};


const platformDetails: { [key in SocialPlatform]: { icon: React.FC<{className?: string}>, color: string } } = {
    [SocialPlatform.FACEBOOK]: { icon: FacebookIcon, color: 'bg-blue-800' },
    [SocialPlatform.INSTAGRAM]: { icon: InstagramIcon, color: 'bg-pink-600' },
    [SocialPlatform.LINKEDIN]: { icon: LinkedInIcon, color: 'bg-blue-700' },
    [SocialPlatform.THREADS]: { icon: ThreadsIcon, color: 'bg-black' },
    [SocialPlatform.TWITTER]: { icon: TwitterIcon, color: 'bg-sky-500' },
    [SocialPlatform.TIKTOK]: { icon: TikTokIcon, color: 'bg-black' },
    [SocialPlatform.YOUTUBE]: { icon: YouTubeIcon, color: 'bg-red-600' },
    [SocialPlatform.DRIBBBLE]: { icon: DribbbleIcon, color: 'bg-pink-500' },
};

type PostEditorProps = {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (postData: Omit<Post, 'id' | 'userId'>, newMediaFiles: File[], existingMediaUrls: string[]) => void;
    initialData?: Post | null;
    initialDate?: Date;
    isUploading: boolean;
    connectedPlatforms: SocialPlatform[];
};

const PostEditorModal: React.FC<PostEditorProps> = ({ isOpen, onClose, onSubmit, initialData, initialDate, isUploading, connectedPlatforms }) => {
    const [mediaFiles, setMediaFiles] = React.useState<File[]>([]);
    const [mediaPreviews, setMediaPreviews] = React.useState<{ file?: File; url: string; type: 'image' | 'video' | 'other' }[]>([]);
    const [caption, setCaption] = React.useState('');
    const [selectedPlatforms, setSelectedPlatforms] = React.useState<SocialPlatform[]>([]);
    const [scheduledAt, setScheduledAt] = React.useState(initialDate || new Date());
    const [isGenerating, setIsGenerating] = React.useState(false);
    const [publishMode, setPublishMode] = React.useState<'schedule' | 'now'>('schedule');
    const [errors, setErrors] = React.useState<{ platform?: string; caption?: string; schedule?: string }>({});

    const isEditing = !!initialData;

    const resetForm = React.useCallback(() => {
        setMediaFiles([]);
        setMediaPreviews([]);
        setCaption('');
        setSelectedPlatforms([]);
        setScheduledAt(initialDate || new Date());
        setPublishMode('schedule');
        setErrors({});
    }, [initialDate]);
    
    React.useEffect(() => {
        if (isOpen) {
            if (initialData) {
                // Editing mode
                setCaption(initialData.caption);
                setSelectedPlatforms(initialData.platforms);
                setScheduledAt(new Date(initialData.scheduledAt));
                 // Simple check to determine initial publish mode
                if (new Date(initialData.scheduledAt) < new Date(Date.now() + 60000)) { // If scheduled in the past or within a minute
                    setPublishMode('now');
                } else {
                    setPublishMode('schedule');
                }

                const existingPreviews = initialData.mediaUrls.map(url => ({
                    url,
                    type: url.includes('.mp4') || url.includes('video') ? 'video' : 'image' as any,
                }));
                setMediaPreviews(existingPreviews);
                setMediaFiles([]);
            } else {
                // Creating mode
                resetForm();
                setScheduledAt(initialDate || new Date());
            }
        }
    }, [isOpen, initialData, initialDate, resetForm]);


    // Generate previews when mediaFiles change
    React.useEffect(() => {
        const newFilePreviews = mediaFiles.map(file => {
            let type: 'image' | 'video' | 'other' = 'other';
            if (file.type.startsWith('image/')) type = 'image';
            else if (file.type.startsWith('video/')) type = 'video';
            
            return {
                file,
                url: URL.createObjectURL(file),
                type
            };
        });

        // Combine existing media with new file previews
        const existingPreviews = initialData ? initialData.mediaUrls.map(url => ({
             url, type: url.includes('.mp4') || url.includes('video') ? 'video' : 'image' as any
        })) : [];

        // This ensures existing previews are not duplicated
        const combinedPreviews = [
            ...mediaPreviews.filter(p => p.url.startsWith('http')), // Keep existing URLs from initialData
            ...newFilePreviews
        ];

        setMediaPreviews(combinedPreviews);


        // Cleanup function to revoke object URLs and prevent memory leaks
        return () => {
            newFilePreviews.forEach(preview => URL.revokeObjectURL(preview.url));
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mediaFiles]);

    const mediaType = React.useMemo(() => {
        if (mediaPreviews.length === 0) return null;
        return mediaPreviews.some(p => p.type === 'video') ? 'Video' : 'Image';
    }, [mediaPreviews]);


    const handleClose = () => {
        resetForm();
        onClose();
    };
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setMediaFiles(prev => [...prev, ...Array.from(e.target.files!)]);
        }
    };

    const removeMedia = (urlToRemove: string) => {
        setMediaPreviews(prev => prev.filter(p => p.url !== urlToRemove));
        const fileToRemove = mediaFiles.find(f => URL.createObjectURL(f) === urlToRemove);
        if (fileToRemove) {
            setMediaFiles(prev => prev.filter(f => f !== fileToRemove));
        }
    };

    const togglePlatform = (platform: SocialPlatform) => {
        setSelectedPlatforms(prev => 
            prev.includes(platform) 
                ? prev.filter(p => p !== platform) 
                : [...prev, platform]
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});

        const newErrors: { platform?: string; caption?: string; schedule?: string } = {};

        if (selectedPlatforms.length === 0) {
            newErrors.platform = 'Please select at least one platform.';
        }
        if (caption.trim() === '') {
            newErrors.caption = 'A caption is required.';
        }
        if (publishMode === 'schedule' && scheduledAt <= new Date()) {
            newErrors.schedule = 'Scheduled time must be in the future.';
        }
        
        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }
        
        const finalMediaUrls = mediaPreviews.filter(p => p.url.startsWith('http')).map(p => p.url);
        const newMediaFiles = mediaFiles;
        
        if (finalMediaUrls.length === 0 && newMediaFiles.length === 0) {
            alert('Please upload at least one file.');
            return;
        }
        
        onSubmit({
            caption,
            platforms: selectedPlatforms,
            tags: [], // Tags removed from UI, send empty array
            scheduledAt: publishMode === 'now' ? new Date().toISOString() : scheduledAt.toISOString(),
            status: initialData?.status || 'scheduled',
            mediaUrls: finalMediaUrls,
        }, newMediaFiles, finalMediaUrls);
    };

    if (!isOpen) return null;
    
    const MainPreview = () => {
        if (mediaPreviews.length === 0) return null;
        const firstItem = mediaPreviews[0];
        if (firstItem.type === 'video') {
            return <video src={firstItem.url} controls className="w-full h-auto max-h-[400px] object-contain rounded-lg bg-gray-900"></video>;
        }
        return <img src={firstItem.url} alt="preview" className="w-full h-auto max-h-[400px] object-contain rounded-lg"/>;
    };
    
    const Thumbnails = () => (
        <div className="flex flex-wrap gap-2 mt-2">
            {mediaPreviews.map((preview, i) => (
                <div key={i} className="relative w-16 h-16 border-2 border-transparent rounded-md overflow-hidden cursor-pointer hover:border-blue-500">
                    {preview.type === 'image' ? (
                        <img src={preview.url} alt="thumbnail" className="w-full h-full object-cover" />
                    ) : (
                        <div className="relative w-full h-full">
                            <video src={preview.url} muted className="w-full h-full object-cover" />
                             <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
                               <PlayIcon className="w-6 h-6 text-white" />
                            </div>
                        </div>
                    )}
                    <button 
                        type="button" 
                        onClick={() => removeMedia(preview.url)}
                        className="absolute top-0.5 right-0.5 bg-black bg-opacity-60 text-white rounded-full p-0.5 hover:bg-red-500 transition-colors"
                        aria-label={`Remove media`}
                    >
                        <XIcon className="w-3 h-3" />
                    </button>
                </div>
            ))}
            <label htmlFor="modal-file-upload-thumb" className="w-16 h-16 border-2 border-dashed border-gray-300 rounded-md flex items-center justify-center cursor-pointer hover:bg-gray-100">
                <PlusIcon className="w-6 h-6 text-gray-400" />
            </label>
             <input type="file" multiple onChange={handleFileChange} className="hidden" id="modal-file-upload-thumb" />
        </div>
    );
    
    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex justify-center items-center z-50 p-4 font-sans">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col relative">
                <header className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
                    <h2 className="text-lg font-semibold text-gray-800">Share to social media</h2>
                    <button onClick={handleClose} className="text-gray-400 hover:text-gray-600">
                        <XIcon className="w-6 h-6" />
                    </button>
                </header>

                <form onSubmit={handleSubmit} className="flex-1 flex overflow-hidden">
                    <div className="w-1/2 p-6 overflow-y-auto space-y-6">
                        {/* Platform Selector */}
                        <div>
                            <div className="grid grid-cols-4 gap-3">
                                {Object.entries(platformDetails).map(([key, {icon: Icon}]) => {
                                    const platformKey = key as SocialPlatform;
                                    const isConnected = connectedPlatforms.includes(platformKey);
                                    
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            onClick={() => isConnected && togglePlatform(platformKey)}
                                            disabled={!isConnected}
                                            title={!isConnected ? `Connect ${platformKey} in 'Add Profile' page` : `Click to publish to ${platformKey}`}
                                            className={`p-3 border-2 rounded-lg flex items-center justify-center transition-all duration-200 h-16
                                                ${selectedPlatforms.includes(platformKey) 
                                                    ? 'border-blue-500 bg-blue-50' 
                                                    : 'border-gray-200 bg-white'
                                                }
                                                ${isConnected 
                                                    ? 'hover:border-blue-400 cursor-pointer' 
                                                    : 'grayscale opacity-60 cursor-not-allowed'
                                                }
                                            `}
                                        >
                                            <Icon className="w-8 h-8" />
                                        </button>
                                    );
                                })}
                            </div>
                            {errors.platform && <p className="text-red-500 text-xs mt-2">{errors.platform}</p>}
                        </div>
                        
                        {/* Auto-detected Post Type */}
                         {mediaType && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Post Type</label>
                                <div className="flex items-center space-x-4 mt-2">
                                    {(['Image', 'Video'] as const).map(type => (
                                        <label key={type} className="flex items-center text-sm">
                                            <input type="radio" name="postType" value={type}
                                                checked={mediaType === type}
                                                disabled
                                                className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500" />
                                            <span className="ml-2 text-gray-500">{type}</span>
                                        </label>
                                    ))}
                                </div>
                                <p className="text-xs text-gray-500 mt-1">Post type is automatically detected from your uploaded media.</p>
                            </div>
                        )}


                        {/* Caption */}
                        <div>
                            <label htmlFor="caption" className="block text-sm font-medium text-gray-700">Caption</label>
                            <textarea id="caption" value={caption} onChange={e => setCaption(e.target.value)} rows={5} className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" placeholder="What's on your mind?"></textarea>
                            {errors.caption && <p className="text-red-500 text-xs mt-1">{errors.caption}</p>}
                        </div>
                        
                         {/* Scheduling */}
                         <div>
                            <div className="flex items-center space-x-4">
                                <label className="flex items-center text-sm">
                                    <input type="radio" name="publishMode" value="schedule"
                                           checked={publishMode === 'schedule'}
                                           onChange={() => setPublishMode('schedule')}
                                           className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500" />
                                    <span className="ml-2 text-gray-700">Schedule</span>
                                </label>
                                 <label className="flex items-center text-sm">
                                    <input type="radio" name="publishMode" value="now"
                                           checked={publishMode === 'now'}
                                           onChange={() => setPublishMode('now')}
                                           className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500" />
                                    <span className="ml-2 text-gray-700">Publish now</span>
                                     <InfoIcon className="w-4 h-4 text-gray-400 ml-1" title="Post will be published within the next minute."/>
                                </label>
                            </div>
                             {publishMode === 'schedule' && (
                                <div className="flex items-center space-x-2 mt-2 pl-6">
                                    <input
                                        type="date"
                                        value={scheduledAt.toISOString().split('T')[0]}
                                        onChange={e => setScheduledAt(new Date(`${e.target.value}T${scheduledAt.toTimeString().split(' ')[0]}`))}
                                        className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                    />
                                    <input
                                        type="time"
                                        value={scheduledAt.toTimeString().split(' ')[0].substring(0, 5)}
                                        onChange={e => setScheduledAt(new Date(`${scheduledAt.toISOString().split('T')[0]}T${e.target.value}`))}
                                        className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                    />
                                </div>
                            )}
                            {errors.schedule && <p className="text-red-500 text-xs mt-2 pl-6">{errors.schedule}</p>}
                         </div>

                    </div>
                    <div className="w-1/2 p-6 bg-gray-50 border-l border-gray-200 overflow-y-auto">
                        {mediaPreviews.length > 0 ? (
                            <div>
                                <MainPreview />
                                <Thumbnails />
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-gray-300 rounded-lg">
                                 <UploadIcon className="w-12 h-12 text-gray-400 mb-4" />
                                 <h3 className="font-semibold text-gray-700">Upload your media</h3>
                                 <p className="text-sm text-gray-500 mt-1">Drag & drop files or click to browse.</p>
                                 <label htmlFor="modal-file-upload-main" className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer">
                                    Browse files
                                 </label>
                                 <input type="file" multiple onChange={handleFileChange} className="hidden" id="modal-file-upload-main" />
                            </div>
                        )}
                    </div>
                </form>

                 <footer className="flex items-center justify-end p-4 border-t border-gray-200 flex-shrink-0 space-x-3 bg-gray-50 rounded-b-lg">
                    <button type="button" className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50" disabled>Preview</button>
                    <button type="button" onClick={handleSubmit} disabled={isUploading} className="px-5 py-2 text-sm font-semibold text-white bg-gray-800 rounded-lg hover:bg-gray-900 disabled:bg-gray-400">
                        {isUploading ? 'Saving...' : (publishMode === 'now' ? 'Publish' : 'Schedule')}
                    </button>
                </footer>
            </div>
        </div>
    );
};


const Schedule: React.FC = () => {
    const [currentDate, setCurrentDate] = React.useState(new Date());
    const [posts, setPosts] = React.useState<Post[]>([]);
    const [isWizardOpen, setIsWizardOpen] = React.useState(false);
    const [editingPost, setEditingPost] = React.useState<Post | null>(null);
    const [initialWizardDate, setInitialWizardDate] = React.useState(new Date());
    const [isLoading, setIsLoading] = React.useState(true);
    const [isUploading, setIsUploading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [connectedPlatforms, setConnectedPlatforms] = React.useState<SocialPlatform[]>([]);

    const startOfWeek = React.useMemo(() => {
        const date = new Date(currentDate);
        const day = date.getDay();
        const diff = date.getDate() - day + (day === 0 ? -6 : 0);
        return new Date(date.setDate(diff));
    }, [currentDate]);

    React.useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
                return;
            }
            if (event.key === 'ArrowLeft') {
                changeWeek(-1);
            } else if (event.key === 'ArrowRight') {
                changeWeek(1);
            } else if (event.key.toLowerCase() === 't') {
                setCurrentDate(new Date());
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    React.useEffect(() => {
        setIsLoading(true);
        const user = auth.currentUser;
        if (!user) {
            setError("You must be logged in to see posts.");
            setIsLoading(false);
            return;
        }

        // Listener for connected platforms
        const connectionDocRef = db.collection('users').doc(user.uid).collection('connection').doc('connection');
        const unsubscribeConnections = connectionDocRef.onSnapshot(doc => {
            const connected: SocialPlatform[] = [];
            if (doc.exists) {
                const data = doc.data()!;
                if (data.Fb_ID) connected.push(SocialPlatform.FACEBOOK);
                if (data.Insta_ID) connected.push(SocialPlatform.INSTAGRAM);
                if (data.LinkedIn_Access_token) connected.push(SocialPlatform.LINKEDIN);
                if (data.Thread_Access) connected.push(SocialPlatform.THREADS);
            }
            setConnectedPlatforms(connected);
        });

        // Listener for posts
        const postsCol = db.collection('posts');
        const q = postsCol.where("userId", "==", user.uid);
        
        const unsubscribePosts = q.onSnapshot((querySnapshot) => {
            const postsData: Post[] = [];
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                postsData.push({ 
                    id: doc.id,
                    ...data,
                    // Ensure scheduledAt is always a string in state
                    scheduledAt: (data.scheduledAt as firebase.firestore.Timestamp).toDate().toISOString()
                } as Post);
            });
            setPosts(postsData);
            setIsLoading(false);
            setError(null);
        }, (err) => {
            console.error("Error fetching posts: ", err);
            setError("Failed to fetch posts. Check console for details.");
            setIsLoading(false);
        });

        return () => {
            unsubscribeConnections();
            unsubscribePosts();
        }
    }, []);
    
    const handleCreatePostClick = (date: Date) => {
        setEditingPost(null);
        setInitialWizardDate(date);
        setIsWizardOpen(true);
    };
    
    const handleEditPostClick = (post: Post) => {
        setEditingPost(post);
        setIsWizardOpen(true);
    };

    const handleDeletePost = async (post: Post) => {
        if (!window.confirm("Are you sure you want to delete this post? This action cannot be undone.")) return;
        
        try {
            // Delete media from storage
            const deletePromises = post.mediaUrls.map(url => {
                // FIX: Refactor Firebase calls to v8 compat syntax.
                const fileRef = storage.refFromURL(url);
                return fileRef.delete();
            });
            await Promise.all(deletePromises);

            // Delete post from firestore
            // FIX: Refactor Firebase calls to v8 compat syntax.
            await db.collection('posts').doc(post.id).delete();

        } catch (error) {
            console.error("Error deleting post:", error);
            alert("Failed to delete post. Please check the console.");
        }
    };


    const handleFormSubmit = async (postData: Omit<Post, 'id' | 'userId'>, newMediaFiles: File[], existingMediaUrls: string[]) => {
        const user = auth.currentUser;
        if (!user) {
            alert("You must be logged in to create a post.");
            return;
        }
        setIsUploading(true);
        try {
            const newMediaUrls = await Promise.all(
                newMediaFiles.map(async file => {
                    // FIX: Refactor Firebase calls to v8 compat syntax.
                    const storageRef = storage.ref(`posts/${user.uid}/${Date.now()}_${file.name}`);
                    await storageRef.put(file);
                    return await storageRef.getDownloadURL();
                })
            );

            const finalMediaUrls = [...existingMediaUrls, ...newMediaUrls];
            const dataToSave = {
                ...postData,
                userId: user.uid,
                mediaUrls: finalMediaUrls,
                // FIX: Refactor Firebase calls to v8 compat syntax.
                scheduledAt: firebase.firestore.Timestamp.fromDate(new Date(postData.scheduledAt)),
            };

            if (editingPost) {
                // Update existing post
                // FIX: Refactor Firebase calls to v8 compat syntax.
                const postRef = db.collection('posts').doc(editingPost.id);
                await postRef.update(dataToSave);
            } else {
                // Create new post
                // FIX: Refactor Firebase calls to v8 compat syntax.
                await db.collection('posts').add(dataToSave);
            }

            setIsWizardOpen(false);
            setEditingPost(null);
        } catch (err) {
            console.error("Error saving post: ", err);
            alert("Failed to save post. Please check console for details.");
        } finally {
            setIsUploading(false);
        }
    };


    const weekDays = React.useMemo(() => {
        return Array.from({ length: 7 }).map((_, i) => {
            const date = new Date(startOfWeek);
            date.setDate(startOfWeek.getDate() + i);
            return date;
        });
    }, [startOfWeek]);

    const timeSlots = React.useMemo(() => Array.from({ length: 24 }).map((_, i) => `${i.toString().padStart(2, '0')}:00`), []);

    const postsByDayAndHour = React.useMemo(() => {
        const grid: { [key: string]: Post[] } = {};
        posts.forEach(post => {
            if (post.scheduledAt) {
                const date = new Date(post.scheduledAt);
                const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${date.getHours()}`;
                if (!grid[key]) grid[key] = [];
                grid[key].push(post);
            }
        });
        return grid;
    }, [posts]);

    const changeWeek = React.useCallback((amount: number) => {
        setCurrentDate(current => {
            const newDate = new Date(current);
            newDate.setDate(newDate.getDate() + amount * 7);
            return newDate;
        });
    }, []);
    
    return (
        <div className="p-4 md:p-6 lg:p-8 h-full flex flex-col">
            <header className="flex items-center justify-between mb-6 flex-shrink-0">
                <div className="flex items-center space-x-4">
                    <h1 className="text-2xl font-bold text-gray-800">
                       {currentDate.toLocaleString('default', { month: 'long' })} {currentDate.getFullYear()}
                    </h1>
                    <div className="flex items-center space-x-1">
                        <button onClick={() => changeWeek(-1)} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500"><ChevronLeftIcon className="w-5 h-5" /></button>
                        <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1.5 text-sm font-semibold border border-gray-300 rounded-md hover:bg-gray-100">Today</button>
                        <button onClick={() => changeWeek(1)} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500"><ChevronRightIcon className="w-5 h-5" /></button>
                    </div>
                </div>
                <div className="flex items-center space-x-2">
                    <div className="hidden md:flex items-center bg-gray-100 rounded-lg p-1 text-sm font-semibold">
                       <button className="px-3 py-1 rounded-md">Day</button>
                       <button className="px-3 py-1 rounded-md">Week</button>
                       <button className="px-3 py-1 rounded-md bg-white shadow-sm text-blue-600">Month</button>
                       <button className="px-3 py-1 rounded-md">Year</button>
                    </div>
                    <button onClick={() => handleCreatePostClick(new Date())} className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold text-sm hover:bg-blue-700 transition-colors">
                        <UploadIcon className="w-4 h-4 mr-2" />
                        Create Post
                    </button>
                </div>
            </header>
            
            <div className="flex-1 overflow-auto border border-gray-200 rounded-xl bg-white">
                <div className="grid grid-cols-[auto_1fr] min-w-[800px]">
                    {/* Time Gutter */}
                    <div className="col-start-1 row-start-1 sticky top-0 bg-white z-10">
                        <div className="h-14 border-b border-r border-gray-200"></div>
                    </div>
                    {/* Header */}
                    <div className="col-start-2 row-start-1 grid grid-cols-7 sticky top-0 bg-white z-10">
                        {weekDays.map(day => (
                            <div key={day.toISOString()} className="h-14 border-b border-gray-200 flex flex-col items-center justify-center">
                                <span className="text-xs text-gray-500">{day.toLocaleString('default', { weekday: 'short' })}</span>
                                <span className={`text-lg font-semibold ${new Date().toDateString() === day.toDateString() ? 'text-blue-600' : 'text-gray-700'}`}>{day.getDate()}</span>
                            </div>
                        ))}
                    </div>

                    {/* Grid */}
                    <div className="col-start-1 row-start-2 border-r border-gray-200 text-right">
                        {timeSlots.map(time => (
                            <div key={time} className="h-20 flex justify-end pr-2 pt-1">
                                <span className="text-xs text-gray-400">{time}</span>
                            </div>
                        ))}
                    </div>
                    <div className="col-start-2 row-start-2 grid grid-cols-7">
                        {weekDays.map(day => (
                            <div key={day.toISOString()} className="border-l border-gray-200">
                                {timeSlots.map((_, hour) => {
                                    const slotDate = new Date(day);
                                    slotDate.setHours(hour, 0, 0, 0);
                                    const key = `${slotDate.getFullYear()}-${slotDate.getMonth()}-${slotDate.getDate()}-${slotDate.getHours()}`;
                                    const dayPosts = postsByDayAndHour[key] || [];

                                    return (
                                        <div key={hour} className="h-20 border-t border-gray-200 p-1 group relative">
                                            {dayPosts.length > 0 ? (
                                                <div className="space-y-1">
                                                {dayPosts.map(post => {
                                                    const platform = post.platforms[0];
                                                    const PlatformIcon = platformDetails[platform]?.icon || FileIcon;
                                                    const statusStyles = {
                                                        scheduled: 'bg-blue-50 border-blue-200 text-blue-800',
                                                        published: 'bg-green-50 border-green-200 text-green-800',
                                                        failed: 'bg-red-50 border-red-200 text-red-800',
                                                    };
                                                    const statusIcons = {
                                                        published: <CheckCircleIcon className="w-3.5 h-3.5 mr-1.5 text-green-600"/>,
                                                        failed: <AlertTriangleIcon className="w-3.5 h-3.5 mr-1.5 text-red-600"/>,
                                                        scheduled: <PlatformIcon className="w-3.5 h-3.5 mr-1.5 text-blue-600"/>,
                                                    };

                                                    return (
                                                        <div key={post.id} className={`rounded p-1.5 text-xs overflow-hidden border ${statusStyles[post.status]}`}>
                                                            <div className="flex items-center justify-between">
                                                                <div className="flex items-center overflow-hidden">
                                                                    {statusIcons[post.status]}
                                                                    <span className="font-semibold truncate">{post.caption || 'No Caption'}</span>
                                                                </div>
                                                                <div className="absolute top-1 right-1 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/50 backdrop-blur-sm rounded-full p-0.5">
                                                                    <button onClick={() => handleEditPostClick(post)} className="p-1 hover:bg-gray-200 rounded-full"><EditIcon className="w-3 h-3 text-gray-600"/></button>
                                                                    <button onClick={() => handleDeletePost(post)} className="p-1 hover:bg-gray-200 rounded-full"><TrashIcon className="w-3 h-3 text-gray-600"/></button>
                                                                </div>
                                                            </div>
                                                            <p className="truncate pl-5">{post.caption}</p>
                                                        </div>
                                                    );
                                                })}
                                                </div>
                                            ) : (
                                                 <button onClick={() => handleCreatePostClick(slotDate)} className="w-full h-full rounded hover:bg-gray-50"></button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>
                 {isLoading && <div className="absolute inset-0 bg-white bg-opacity-70 flex justify-center items-center"><div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div></div>}
                 {error && <div className="absolute inset-0 bg-white bg-opacity-70 flex justify-center items-center text-red-500">{error}</div>}
            </div>
            
            <PostEditorModal 
                isOpen={isWizardOpen} 
                onClose={() => { setIsWizardOpen(false); setEditingPost(null); }} 
                onSubmit={handleFormSubmit}
                initialData={editingPost}
                initialDate={initialWizardDate}
                isUploading={isUploading}
                connectedPlatforms={connectedPlatforms}
            />
        </div>
    );
};

export default Schedule;