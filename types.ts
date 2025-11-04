
export enum Page {
    LOGIN = 'LOGIN',
    REGISTER = 'REGISTER',
    DASHBOARD = 'DASHBOARD',
    SCHEDULE = 'SCHEDULE',
    CONVERSATION = 'CONVERSATION',
    ANALYTICS = 'ANALYTICS',
    COLLECTIONS = 'COLLECTIONS',
    BOOSTED = 'BOOSTED',
    SETTINGS = 'SETTINGS',
    CONNECTIONS = 'CONNECTIONS',
    PERSONA = 'PERSONA',
    SUCCESS = 'SUCCESS',
}

export enum SocialPlatform {
    TWITTER = 'Twitter',
    LINKEDIN = 'LinkedIn',
    DRIBBBLE = 'Dribbble',
    INSTAGRAM = 'Instagram',
    FACEBOOK = 'Facebook',
    THREADS = 'Threads',
    YOUTUBE = 'YouTube',
    TIKTOK = 'TikTok',
}

export interface Post {
    id: string;
    userId: string;
    caption: string;
    platforms: SocialPlatform[];
    tags: string[];
    mediaUrls: string[];
    scheduledAt: string; // Stored as ISO string in state
    status: 'scheduled' | 'published' | 'failed';
}

export interface Persona {
    id?: string;
    userId: string;
    name: string;
    characteristics: string;
    avoid: string;
}
