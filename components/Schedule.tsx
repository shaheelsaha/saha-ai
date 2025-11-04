
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { ChevronLeftIcon, ChevronRightIcon, UploadIcon, XIcon, TwitterIcon, LinkedInIcon, DribbbleIcon, FileIcon, InstagramIcon, FacebookIcon, TikTokIcon, ThreadsIcon, YouTubeIcon, PlayIcon, EditIcon, TrashIcon, SparklesIcon, CheckCircleIcon, AlertTriangleIcon } from './icons';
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
    [SocialPlatform.TWITTER]: { icon: TwitterIcon, color: 'bg-sky-500' },
    [SocialPlatform.LINKEDIN]: { icon: LinkedInIcon, color: 'bg-blue-700' },
    [SocialPlatform.DRIBBBLE]: { icon: DribbbleIcon, color: 'bg-pink-500' },
    [SocialPlatform.INSTAGRAM]: { icon: InstagramIcon, color: 'bg-pink-600' },
    [SocialPlatform.FACEBOOK]: { icon: FacebookIcon, color: 'bg-blue-800' },
    [SocialPlatform.THREADS]: { icon: ThreadsIcon, color: 'bg-black' },
    [SocialPlatform.YOUTUBE]: { icon: YouTubeIcon, color: 'bg-red-600' },
    [SocialPlatform.TIKTOK]: { icon: TikTokIcon, color: 'bg-black' },
};

type UploadWizardProps = {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (postData: Omit<Post, 'id' | 'userId'>, newMediaFiles: File[], existingMediaUrls: string[]) => void;
    initialData?: Post | null;
    initialDate?: Date;
    isUploading: boolean;
};

const UploadWizardModal: React.FC<UploadWizardProps> = ({ isOpen, onClose, onSubmit, initialData, initialDate, isUploading }) => {
    const [step, setStep] = useState(1);
    const [mediaFiles, setMediaFiles] = useState<File[]>([]);
    const [mediaPreviews, setMediaPreviews] = useState<{ file?: File; url: string; type: 'image' | 'video' | 'other' }[]>([]);
    const [caption, setCaption] = useState('');
    const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>([]);
    const [tags, setTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState('');
    const [scheduledAt, setScheduledAt] = useState(initialDate || new Date());
    const [isGenerating, setIsGenerating] = useState(false);
    
    const isEditing = !!initialData;

    const resetWizard = useCallback(() => {
        setStep(1);
        setMediaFiles([]);
        setMediaPreviews([]);
        setCaption('');
        setSelectedPlatforms([]);
        setTags([]);
        setTagInput('');
        setScheduledAt(initialDate || new Date());
    }, [initialDate]);
    
    useEffect(() => {
        if (isOpen) {
            if (initialData) {
                // Editing mode
                setCaption(initialData.caption);
                setSelectedPlatforms(initialData.platforms);
                setTags(initialData.tags || []);
                setScheduledAt(new Date(initialData.scheduledAt));
                const existingPreviews = initialData.mediaUrls.map(url => ({
                    url,
                    type: url.includes('.mp4') || url.includes('video') ? 'video' : 'image' as any, // Simple type check
                }));
                setMediaPreviews(existingPreviews);
                setMediaFiles([]);
            } else {
                // Creating mode
                resetWizard();
                setScheduledAt(initialDate || new Date());
            }
        }
    }, [isOpen, initialData, initialDate, resetWizard]);


    // Generate previews when mediaFiles change
    useEffect(() => {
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

        // Filter out duplicates if a file is re-added
        const combinedPreviews = [
            ...mediaPreviews.filter(p => p.url.startsWith('http')), // Keep existing URLs
            ...newFilePreviews
        ];

        setMediaPreviews(combinedPreviews);


        // Cleanup function to revoke object URLs and prevent memory leaks
        return () => {
            newFilePreviews.forEach(preview => URL.revokeObjectURL(preview.url));
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mediaFiles]);


    const handleClose = () => {
        resetWizard();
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


    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => e.preventDefault();
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (e.dataTransfer.files) {
            setMediaFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
        }
    };

    const togglePlatform = (platform: SocialPlatform) => {
        setSelectedPlatforms(prev => 
            prev.includes(platform) 
                ? prev.filter(p => p !== platform) 
                : [...prev, platform]
        );
    };

    const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if ((e.key === ',' || e.key === 'Enter') && tagInput.trim() !== '') {
            e.preventDefault();
            if (!tags.includes(tagInput.trim())) {
                setTags(prev => [...prev, tagInput.trim()]);
            }
            setTagInput('');
        }
    };

    const removeTag = (tagToRemove: string) => {
        setTags(prev => prev.filter(tag => tag !== tagToRemove));
    };

    const handleGenerateCaption = async () => {
        const imageFile = mediaPreviews.find(p => p.type === 'image')?.file;
        if (!imageFile) {
            alert("Please upload an image first to generate a caption.");
            return;
        }

        setIsGenerating(true);
        setCaption('');
        try {
            const user = auth.currentUser;
            if (!user) throw new Error("User not authenticated");

            // Fetch user's persona
            let systemInstruction = "Write a short, engaging social media caption for this image.";
            // FIX: Refactor Firebase calls to v8 compat syntax.
            const personaQuery = db.collection('personas').where("userId", "==", user.uid).limit(1);
            const personaSnapshot = await personaQuery.get();

            if (!personaSnapshot.empty) {
                const personaData = personaSnapshot.docs[0].data() as Persona;
                let instruction = personaData.characteristics;
                if (personaData.avoid) {
                    instruction += `\n\nIMPORTANT INSTRUCTIONS: ${personaData.avoid}`;
                }
                systemInstruction = instruction;
            }
            
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
            const imagePart = await fileToGenerativePart(imageFile);
            
            const responseStream = await ai.models.generateContentStream({
                model: 'gemini-2.5-flash',
                contents: { parts: [{ text: "Generate a caption for this image based on my persona." }, imagePart] },
                config: {
                    systemInstruction: systemInstruction,
                }
            });

            for await (const chunk of responseStream) {
            setCaption(prev => prev + chunk.text);
            }

        } catch (error) {
            console.error("AI Caption generation failed:", error);
            alert("Failed to generate caption. Please check the console for details.");
        } finally {
            setIsGenerating(false);
        }
    };


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const finalMediaUrls = mediaPreviews.filter(p => p.url.startsWith('http')).map(p => p.url);
        const newMediaFiles = mediaFiles;
        
        if (finalMediaUrls.length === 0 && newMediaFiles.length === 0) {
            alert('Please upload at least one file.');
            return;
        }
        if (selectedPlatforms.length === 0) {
            alert('Please select at least one platform.');
            return;
        }
        
        onSubmit({
            caption,
            platforms: selectedPlatforms,
            tags,
            scheduledAt: scheduledAt.toISOString(),
            status: initialData?.status || 'scheduled',
            // FIX: Added missing mediaUrls property to satisfy the Post type.
            mediaUrls: finalMediaUrls,
        }, newMediaFiles, finalMediaUrls);
    };

    if (!isOpen) return null;
    
    const StepIndicator: React.FC<{ stepNum: number; title: string; description: string; isActive: boolean }> = ({ stepNum, title, description, isActive }) => (
      <div className="flex items-start">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-4 flex-shrink-0 ${isActive ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
          {stepNum}
        </div>
        <div>
          <h4 className={`font-semibold ${isActive ? 'text-gray-800' : 'text-gray-500'}`}>{title}</h4>
          <p className="text-sm text-gray-400">{description}</p>
        </div>
      </div>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex justify-center items-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl flex relative">
                <button onClick={handleClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10">
                    <XIcon className="w-6 h-6" />
                </button>
                
                {/* Stepper */}
                <div className="w-1/3 bg-gray-50 p-8 rounded-l-2xl border-r border-gray-200">
                    <h2 className="text-2xl font-bold text-gray-800">{isEditing ? 'Edit Post' : 'Upload New work'}</h2>
                    <p className="text-sm text-gray-500 mt-1 mb-8">Follow the simple 4 steps to complete.</p>
                    <div className="space-y-4">
                        <StepIndicator stepNum={1} title="Upload File" description="Upload files in JPG and PNG format" isActive={step >= 1} />
                        <div className="h-6 border-l-2 border-gray-200 ml-4"></div>
                        <StepIndicator stepNum={2} title="Caption" description="Write a description about this uploaded photo" isActive={step >= 2} />
                         <div className="h-6 border-l-2 border-gray-200 ml-4"></div>
                        <StepIndicator stepNum={3} title="Tags" description="Put work-related tags to be seen more" isActive={step >= 3} />
                        <div className="h-6 border-l-2 border-gray-200 ml-4"></div>
                        <StepIndicator stepNum={4} title="Overview" description="Finally, do a final check and publish your post" isActive={step >= 4} />
                    </div>
                </div>

                {/* Content */}
                <div className="w-2/3 p-8 flex flex-col">
                    <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
                        <div className="flex-1">
                           {step === 1 && (
                                <div>
                                    <h3 className="text-lg font-semibold mb-4">Upload File</h3>
                                    <div onDragOver={handleDragOver} onDrop={handleDrop} className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center mb-4">
                                        <p className="font-semibold">Upload File</p>
                                        <p className="text-sm text-gray-500">Or</p>
                                        <p className="text-sm text-gray-500">Drag and Drop file</p>
                                        <input type="file" multiple onChange={handleFileChange} className="hidden" id="wizard-file-upload" />
                                        <label htmlFor="wizard-file-upload" className="text-blue-600 font-semibold cursor-pointer text-sm hover:underline mt-2 inline-block">Browse</label>
                                    </div>
                                    <div className="flex flex-wrap gap-2 p-1">
                                        {mediaPreviews.map((preview, i) => (
                                            <div key={i} className="relative flex-shrink-0 w-20 h-20 bg-gray-100 rounded-md overflow-hidden">
                                                {preview.type === 'image' ? (
                                                    <img src={preview.url} alt="preview" className="w-full h-full object-cover" />
                                                ) : preview.type === 'video' ? (
                                                    <div className="relative w-full h-full">
                                                        <video src={preview.url} muted className="w-full h-full object-cover" />
                                                        <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center">
                                                           <PlayIcon className="w-8 h-8 text-white" />
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center">
                                                        <FileIcon className="w-8 h-8 text-gray-400" />
                                                    </div>
                                                )}
                                                <button 
                                                    type="button" 
                                                    onClick={() => removeMedia(preview.url)}
                                                    className="absolute top-0.5 right-0.5 bg-black bg-opacity-50 text-white rounded-full p-0.5 hover:bg-opacity-75 transition-opacity"
                                                    aria-label={`Remove media`}
                                                >
                                                    <XIcon className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {step === 2 && (
                                <div>
                                    <h3 className="text-lg font-semibold mb-4">Caption & Platforms</h3>
                                    <div>
                                        <div className="flex justify-between items-center">
                                            <label htmlFor="caption" className="block text-sm font-medium text-gray-700">Caption</label>
                                            <button type="button" onClick={handleGenerateCaption} disabled={isGenerating} className="flex items-center text-sm font-semibold text-blue-600 hover:text-blue-800 disabled:text-gray-400">
                                                <SparklesIcon className="w-4 h-4 mr-1"/>
                                                {isGenerating ? 'Generating...' : 'Generate with AI'}
                                            </button>
                                        </div>
                                        <textarea id="caption" value={caption} onChange={e => setCaption(e.target.value)} rows={5} className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" placeholder="What's on your mind?"></textarea>
                                    </div>
                                    <div className="mt-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Platform</label>
                                        <div className="flex flex-wrap gap-3">
                                            {Object.entries(platformDetails).map(([key, {icon: Icon}]) => (
                                                <button key={key} type="button" onClick={() => togglePlatform(key as SocialPlatform)} className={`p-3 border rounded-lg transition-all ${selectedPlatforms.includes(key as SocialPlatform) ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-300 hover:border-blue-400'}`}>
                                                    <Icon className="w-6 h-6" />
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                             {step === 3 && (
                                <div>
                                    <h3 className="text-lg font-semibold mb-4">Tags</h3>
                                    <label htmlFor="tags" className="block text-sm font-medium text-gray-700">Add tags (comma or enter separated)</label>
                                    <div className="mt-1 flex flex-wrap items-center gap-2 p-2 border border-gray-300 rounded-md">
                                        {tags.map(tag => (
                                            <span key={tag} className="flex items-center bg-blue-100 text-blue-800 text-sm font-medium px-2.5 py-1 rounded-full">
                                                {tag}
                                                <button type="button" onClick={() => removeTag(tag)} className="ml-1.5 text-blue-500 hover:text-blue-700">
                                                    <XIcon className="w-3 h-3"/>
                                                </button>
                                            </span>
                                        ))}
                                        <input 
                                            type="text" 
                                            id="tags" 
                                            value={tagInput} 
                                            onChange={e => setTagInput(e.target.value)} 
                                            onKeyDown={handleTagKeyDown}
                                            placeholder="Add a tag..."
                                            className="flex-grow bg-transparent outline-none p-1"
                                        />
                                    </div>
                                </div>
                            )}
                            {step === 4 && (
                                <div>
                                    <h3 className="text-lg font-semibold mb-4">Overview & Schedule</h3>
                                    <div className="space-y-4 text-sm">
                                        <p><strong>Platforms:</strong> {selectedPlatforms.join(', ') || 'None selected'}</p>
                                        <p><strong>Tags:</strong> {tags.join(', ') || 'None'}</p>
                                        <p><strong>Media:</strong> {mediaPreviews.length} file(s) ready.</p>
                                        <div className="flex items-center space-x-4">
                                            <div>
                                                <label htmlFor="date" className="block text-sm font-medium text-gray-700">Date</label>
                                                <input
                                                    type="date"
                                                    id="date"
                                                    value={scheduledAt.toISOString().split('T')[0]}
                                                    onChange={e => setScheduledAt(new Date(`${e.target.value}T${scheduledAt.toTimeString().split(' ')[0]}`))}
                                                    className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label htmlFor="time" className="block text-sm font-medium text-gray-700">Time</label>
                                                <input
                                                    type="time"
                                                    id="time"
                                                    value={scheduledAt.toTimeString().split(' ')[0].substring(0, 5)}
                                                    onChange={e => setScheduledAt(new Date(`${scheduledAt.toISOString().split('T')[0]}T${e.target.value}`))}
                                                    className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 mt-auto">
                            <button type="button" onClick={handleClose} className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
                            {step > 1 && <button type="button" onClick={() => setStep(step - 1)} className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Back</button>}
                            {step < 4 && <button type="button" onClick={() => setStep(step + 1)} className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Next</button>}
                            {step === 4 && <button type="submit" disabled={isUploading} className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:bg-gray-400">{isUploading ? 'Saving...' : (isEditing ? 'Save Changes' : 'Schedule Post')}</button>}
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};


const Schedule: React.FC = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [posts, setPosts] = useState<Post[]>([]);
    const [isWizardOpen, setIsWizardOpen] = useState(false);
    const [editingPost, setEditingPost] = useState<Post | null>(null);
    const [initialWizardDate, setInitialWizardDate] = useState(new Date());
    const [isLoading, setIsLoading] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const startOfWeek = useMemo(() => {
        const date = new Date(currentDate);
        const day = date.getDay();
        const diff = date.getDate() - day + (day === 0 ? -6 : 0);
        return new Date(date.setDate(diff));
    }, [currentDate]);

    useEffect(() => {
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

    useEffect(() => {
        setIsLoading(true);
        const user = auth.currentUser;
        if (!user) {
            setError("You must be logged in to see posts.");
            setIsLoading(false);
            return;
        }

        // FIX: Refactor Firebase calls to v8 compat syntax.
        const postsCol = db.collection('posts');
        const q = postsCol.where("userId", "==", user.uid);
        
        const unsubscribe = q.onSnapshot((querySnapshot) => {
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

        return () => unsubscribe();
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


    const weekDays = useMemo(() => {
        return Array.from({ length: 7 }).map((_, i) => {
            const date = new Date(startOfWeek);
            date.setDate(startOfWeek.getDate() + i);
            return date;
        });
    }, [startOfWeek]);

    const timeSlots = useMemo(() => Array.from({ length: 24 }).map((_, i) => `${i.toString().padStart(2, '0')}:00`), []);

    const postsByDayAndHour = useMemo(() => {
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

    const changeWeek = useCallback((amount: number) => {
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
            
            <UploadWizardModal 
                isOpen={isWizardOpen} 
                onClose={() => { setIsWizardOpen(false); setEditingPost(null); }} 
                onSubmit={handleFormSubmit}
                initialData={editingPost}
                initialDate={initialWizardDate}
                isUploading={isUploading}
            />
        </div>
    );
};

export default Schedule;