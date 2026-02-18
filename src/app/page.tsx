'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Search, X, Share2, MessageSquare, Repeat, Sparkles, Send, Copy, ArrowLeft, Edit2, FileUp, Video, Type, FileText, Bookmark, User, Bell, DollarSign, Settings, Landmark, Network, Globe } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { VibeAction } from '@/components/app/VibeAction';
import { ProfileInteraction } from '@/components/app/ProfileInteraction';
import { mockFeed, mockUser, mockNotifications, mockConversations, mockMessages } from '@/lib/data';

// --- Helper Functions ---
function hexToRgb(hex: string): [number, number, number] | null {
  if (!hex) return null;
  const result = /^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.startsWith('#') ? hex.substring(1) : hex);
  return result ? [
      parseInt(result[1], 16),
      parseInt(result[2], 16),
      parseInt(result[3], 16)
  ] : null;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return [h * 360, s, l];
}

const getDominantColorFromImage = (imageUrl: string, onComplete: (hslValues: string) => void) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.src = imageUrl;
    img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = 10;
        canvas.height = 10;
        ctx.drawImage(img, 0, 0, 10, 10);

        const imageData = ctx.getImageData(0, 0, 10, 10);
        const data = imageData.data;
        let r = 0, g = 0, b = 0;

        for (let i = 0; i < data.length; i += 4) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
        }

        const pixelCount = data.length / 4;
        r = Math.floor(r / pixelCount);
        g = Math.floor(g / pixelCount);
        b = Math.floor(b / pixelCount);

        let [h, s, l] = rgbToHsl(r, g, b);
        
        s = Math.min(1, s * 1.5);
        l = Math.max(0.55, Math.min(0.75, l)); 

        const newPrimaryValues = `${h.toFixed(0)} ${(s * 100).toFixed(0)}% ${(l * 100).toFixed(0)}%`;
        onComplete(newPrimaryValues);
    };
};

const nestComments = (commentList: any[]): any[] => {
    if (!commentList || commentList.length === 0) return [];
    
    const commentMap: { [key: string]: any } = {};
    
    commentList.forEach(comment => {
        commentMap[comment.id] = { ...comment, comments: [] };
    });

    const nestedComments: any[] = [];
    
    commentList.forEach(comment => {
        const currentComment = commentMap[comment.id];
        if (comment.parent_id && commentMap[comment.parent_id]) {
            commentMap[comment.parent_id].comments.unshift(currentComment);
        } else {
            nestedComments.push(currentComment);
        }
    });

    return nestedComments;
};

const ResonanceCard = ({ children, style, onClick, className }: { children: React.ReactNode, style?: React.CSSProperties, onClick?: () => void, className?: string }) => {
    const cardContent = (
      <motion.div 
        variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
        whileHover={onClick ? { y: -2 } : {}}
        className={cn("relative px-3 py-2 md:px-4 md:py-3 rounded-3xl bg-white/[0.02] border border-primary/20 backdrop-blur-3xl transition-all duration-500 hover:bg-white/[0.04] shadow-lg shadow-primary/10 hover:shadow-glow-md w-full", className)}
        style={style}
      >
        <div 
          aria-hidden="true"
          className="absolute -top-10 -right-10 w-32 h-32 bg-primary blur-[80px] rounded-full opacity-20 pointer-events-none transition-colors duration-500"
        ></div>
        
        {children}
      </motion.div>
    );

    if (onClick) {
        return <div onClick={onClick} className="cursor-pointer w-full">{cardContent}</div>
    }

    return cardContent;
};

export default function VibesphereApp() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isNavVisible, setIsNavVisible] = useState(true);
  const lastScrollY = useRef(0);
  const scrollUpCount = useRef(0);
  const [commentText, setCommentText] = useState("");
  const { toast } = useToast();
  
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [composerTab, setComposerTab] = useState<'media' | 'tekt' | 'artikel'>('tekt');
  const [composerTitle, setComposerTitle] = useState('');
  const [composerText, setComposerText] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const [isPosting, setIsPosting] = useState(false);
  
  const [profile, setProfile] = useState(mockUser);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [tempProfile, setTempProfile] = useState({ username: '', bio: '', extendedBio: '', websiteUrl: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profileTab, setProfileTab] = useState<'echo' | 'r-echo' | 'vibes'>('echo');

  const [conversations, setConversations] = useState(mockConversations);
  const [activeConversationMessages, setActiveConversationMessages] = useState<any[]>([]);
  const [inboxInput, setInboxInput] = useState('');
  
  const [feed, setFeed] = useState(mockFeed);
  const [isLoadingFeed, setIsLoadingFeed] = useState(false);
  const [bookmarkedPosts, setBookmarkedPosts] = useState<(number|string)[]>([]);
  const [likedPosts, setLikedPosts] = useState<(number|string)[]>([]);
  const [expandedItems, setExpandedItems] = useState<(number|string)[]>([]);
  const [vibedProfiles, setVibedProfiles] = useState<string[]>([]);

  const [showShareModal, setShowShareModal] = useState(false);
  const [postToShare, setPostToShare] = useState<any | null>(null);
  
  const [isCommentSectionVisible, setIsCommentSectionVisible] = useState(false);
  const [focusedCommentId, setFocusedCommentId] = useState<number | null>(null);
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(true);
  const [hasUnreadMessages, setHasUnreadMessages] = useState(true);
  const [notifications, setNotifications] = useState(mockNotifications);

  const [viewStack, setViewStack] = useState<any[]>([{ tab: 'home', viewingProfile: null, focusedPost: null, conversationWith: null }]);
  const currentView = viewStack[viewStack.length - 1];
  const { tab: activeTab, viewingProfile, focusedPost, conversationWith } = currentView;
  const parentView = viewStack.length > 2 ? viewStack[viewStack.length - 2] : null;
  const isCommentView = focusedPost && parentView?.focusedPost;
  const parentPostForCommentView = isCommentView ? parentView.focusedPost : null;
  const isHomeView = activeTab === 'home' && !focusedPost && !viewingProfile;

  const handleVibe = (handle: string) => {
    setVibedProfiles(prev => [...prev, handle]);
    toast({ title: `Now vibing with @${handle}` });
  };

  const handleUnvibe = (handle: string) => {
      setVibedProfiles(prev => prev.filter(h => h !== handle));
      toast({ title: `Stopped vibing with @${handle}` });
  };

  const handleNotificationClick = () => {
    pushView({ tab: 'notifications' });
    setHasUnreadNotifications(false);
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
  };
  
  const handleInboxClick = () => {
    pushView({ tab: 'inbox' });
    setHasUnreadMessages(false);
  };

  useEffect(() => {
    if (conversationWith) {
      const partner = viewingProfile;
      if (partner?.pharos_address) {
        setActiveConversationMessages(mockMessages);
      }
    }
  }, [conversationWith, viewingProfile]);
  
  useEffect(() => {
    if (replyingTo) {
      setCommentText("");
    }
  }, [replyingTo]);

  useEffect(() => {
    if (focusedPost) {
      setCommentText("");
      setReplyingTo(null);
      setFocusedCommentId(null);
    }
  }, [focusedPost]);

  const handleToggleBookmark = (postId: number | string) => {
    setBookmarkedPosts(prev => 
      prev.includes(postId) ? prev.filter(id => id !== postId) : [...prev, postId]
    );
    toast({ title: bookmarkedPosts.includes(postId) ? "Bookmark removed" : "Vibe bookmarked" });
  };
  
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setSearchResults([]);
      return;
    }
    const lowerCaseQuery = searchQuery.toLowerCase();
    const results = feed.filter(item => 
      item.text?.toLowerCase().includes(lowerCaseQuery) || 
      item.username?.toLowerCase().includes(lowerCaseQuery) || 
      item.handle?.toLowerCase().includes(lowerCaseQuery)
    );
    setSearchResults(results);
  }, [searchQuery, feed]);

  const pushView = (newView: Partial<typeof currentView>) => {
    if (newView.tab === 'home' && !newView.focusedPost && !newView.viewingProfile) {
      setViewStack([{ tab: 'home', viewingProfile: null, focusedPost: null, conversationWith: null }]);
      setIsSidebarOpen(false);
      return;
    }
    const isNewTab = newView.tab && newView.tab !== currentView.tab;
    if (isNewTab && ['bookmarks', 'profile', 'notifications', 'pharos-eco', 'settings', 'wallet', 'market'].includes(newView.tab!)) {
      setViewStack(prev => [...prev, { tab: newView.tab!, viewingProfile: newView.viewingProfile || null, focusedPost: null, conversationWith: null }]);
    } else if (newView.tab === 'inbox') {
      setViewStack(prev => [...prev, { 
        tab: 'inbox', 
        viewingProfile: newView.viewingProfile || currentView.viewingProfile,
        focusedPost: null, 
        conversationWith: newView.conversationWith || null 
      }]);
    } else {
      const baseView = isNewTab ? { tab: 'home', viewingProfile: null, focusedPost: null, conversationWith: null } : currentView;
      setViewStack(prev => [...prev, { ...baseView, ...newView }]);
    }
    if (newView.tab === 'profile' || newView.tab === 'user-profile') {
      setProfileTab('echo');
    }
    setIsSidebarOpen(false);
    if (newView.focusedPost) {
      setIsCommentSectionVisible(true);
    }
  };

  const popView = () => {
    if (viewStack.length > 1) {
        setViewStack(prev => prev.slice(0, -1));
    }
  };

  useEffect(() => {
    if (profile.themeColor) {
        document.documentElement.style.setProperty('--primary', profile.themeColor);
        const glowColor = profile.themeColor.replace(/ /g, ', ');
        document.documentElement.style.setProperty('--primary-glow', glowColor);
        document.body.classList.add('theme-transition');
        setTimeout(() => document.body.classList.remove('theme-transition'), 1000);
    }
  }, [profile.themeColor]);

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleProfileFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const imageUrl = reader.result as string;
        getDominantColorFromImage(imageUrl, (newColorValues) => {
            setProfile(prev => ({ ...prev, avatar: imageUrl, themeColor: newColorValues }));
            toast({ title: "Vibe updated..." });
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const openProfileModal = () => {
    setTempProfile({ 
      username: profile.username, 
      bio: profile.bio,
      extendedBio: profile.extendedBio || '',
      websiteUrl: profile.websiteUrl || '',
    });
    setIsProfileModalOpen(true);
  };

  const handleProfileSave = () => {
    setProfile(prev => ({ 
        ...prev, 
        username: tempProfile.username, 
        bio: tempProfile.bio,
        extendedBio: tempProfile.extendedBio,
        websiteUrl: tempProfile.websiteUrl
    }));
    setIsProfileModalOpen(false);
    toast({title: "Sovereign profile synced."});
  };
  
  useEffect(() => {
    lastScrollY.current = window.scrollY;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY < 100) {
        setIsNavVisible(true);
        scrollUpCount.current = 0;
        lastScrollY.current = currentScrollY;
        return;
      }
      if (currentScrollY > lastScrollY.current) {
        setIsNavVisible(false);
        scrollUpCount.current = 0;
      } else {
        scrollUpCount.current += 1;
        if (scrollUpCount.current >= 2) {
          setIsNavVisible(true);
        }
      }
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isHomeView]);

  const updateItemInFeed = (items: any[], itemId: number | string, updateFn: (item: any) => any): [any[], boolean] => {
    let itemFound = false;
    const updatedItems = items.map(item => {
        if (item.id === itemId) {
            itemFound = true;
            return updateFn(item);
        }
        if (item.comments && item.comments.length > 0) {
            const [updatedComments, nestedFound] = updateItemInFeed(item.comments, itemId, updateFn);
            if (nestedFound) {
                itemFound = true;
                return { ...item, comments: updatedComments };
            }
        }
        return item;
    });
    return [updatedItems, itemFound];
  };

  const handleSendComment = (postId: number, parentId: number | null) => {
    if (commentText.trim() === "") return;
    
    const newComment = {
      id: Date.now(),
      text: commentText.trim(),
      time: 'now',
      handle: profile.handle,
      username: profile.username,
      avatar: profile.avatar,
      themeColor: profile.themeColor,
      extendedBio: profile.extendedBio,
      websiteUrl: profile.websiteUrl,
      likeCount: 0,
      commentCount: 0,
      comments: [],
      parent_id: parentId,
      pharos_address: profile.pharos_address,
    };

    const [updatedFeed, itemFound] = updateItemInFeed(feed, postId, (item) => ({
      ...item,
      commentCount: item.commentCount + 1,
      comments: parentId 
        ? item.comments // In a real scenario, you'd recursively find the parent comment to update
        : [newComment, ...item.comments]
    }));
    
    if(itemFound) {
        setFeed(updatedFeed);
    }

    setCommentText("");
    setReplyingTo(null);
    toast({ title: "Reply sent" });
  };

  const handleToggleLike = (postId: number | string) => {
    const isLiked = likedPosts.includes(postId);
    setLikedPosts(prev => isLiked ? prev.filter(id => id !== postId) : [...prev, postId]);
    
    const [updatedFeed, itemFound] = updateItemInFeed(feed, postId, (item) => ({
      ...item,
      likeCount: isLiked ? item.likeCount - 1 : item.likeCount + 1,
    }));
    
    if (itemFound) {
      setFeed(updatedFeed);
    }
  };

  const handleOpenShareModal = (post: any) => {
    setPostToShare(post);
    setShowShareModal(true);
  };

  const handleCopyLink = () => {
    if (!postToShare) return;
    const postUrl = `${window.location.origin}/post/${postToShare.id}`;
    navigator.clipboard.writeText(postUrl);
    toast({ title: "Link copied" });
    setShowShareModal(false);
  };

  const handleNativeShare = () => {
    handleCopyLink();
    setShowShareModal(false);
  };

  const handlePost = () => {
    if (!composerText.trim() && !mediaFile) return;

    setIsPosting(true);
    toast({ title: "Broadcasting your vibe..." });

    setTimeout(() => {
      const newPost: any = {
          id: Date.now(),
          text: composerText,
          time: 'now',
          handle: profile.handle,
          username: profile.username,
          avatar: profile.avatar,
          themeColor: profile.themeColor,
          commentCount: 0,
          repostCount: 0,
          likeCount: 0,
          comments: [],
          media: mediaPreview ? { url: mediaPreview, type: mediaType } : null,
          type: composerTab === 'artikel' ? 'article' : (mediaFile ? 'media' : 'tekt'),
          title: composerTab === 'artikel' ? composerTitle : undefined
      };

      setFeed(prev => [newPost, ...prev]);
      setIsPosting(false);
      setIsComposerOpen(false);
      resetComposer();
      toast({ title: "Vibe is live!" });
    }, 1000);
  };
  
  const resetComposer = () => {
    setComposerTitle('');
    setComposerText('');
    setMediaFile(null);
    setMediaPreview(null);
    setMediaType(null);
    setComposerTab('tekt');
  };

  const handleMediaFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setMediaFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setMediaPreview(reader.result as string);
        if (file.type.startsWith('video')) {
          setMediaType('video');
        } else {
          setMediaType('image');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const getPostAuraColor = (post: any) => {
    return post?.themeColor || '262 100% 70%';
  };
  
  const handleSendInboxMessage = () => {
    if (!inboxInput.trim() || !conversationWith) return;
    
    const optimisticMessage = {
      id: Date.now(),
      from: profile.handle,
      text: inboxInput.trim(),
      time: 'now',
      avatar: profile.avatar,
      self: true,
      themeColor: profile.themeColor
    };
    setActiveConversationMessages(prev => [...prev, optimisticMessage]);
    setInboxInput('');
    toast({title: "Message sent (simulated)"});
  };

  const profileToShow = (activeTab === 'profile' && !viewingProfile) 
      ? profile
      : (activeTab === 'user-profile' && viewingProfile) 
      ? viewingProfile
      : null;

  let feedForProfileTab: any[] = [];
  if (profileToShow) {
      switch (profileTab) {
          case 'echo':
              feedForProfileTab = feed.filter(item => item.handle === profileToShow.handle && item.type !== 'revibe');
              break;
          case 'r-echo':
              feedForProfileTab = feed.filter(item => item.handle === profileToShow.handle && item.type === 'revibe');
              break;
          case 'vibes':
               feedForProfileTab = feed.filter(item => likedPosts.includes(item.id));
              break;
      }
  }

  const bookmarkedFeed = feed.filter(item => bookmarkedPosts.includes(item.id));

  const displayedFeed = searchQuery.trim()
    ? searchResults
    : activeTab === 'bookmarks'
    ? bookmarkedFeed
    : profileToShow
    ? feedForProfileTab
    : feed;
  
  const isSubView = viewStack.length > 1;

  let currentAuraColor = profile.themeColor;
  if (focusedPost) {
      currentAuraColor = getPostAuraColor(focusedPost);
  } else if (viewingProfile) {
      currentAuraColor = viewingProfile.themeColor || '262 100% 70%';
  }
  
  const isFocusedPostBookmarked = focusedPost ? bookmarkedPosts.includes(focusedPost.id) : false;
  const isFocusedPostLiked = focusedPost ? likedPosts.includes(focusedPost.id) : false;

  const Linkify: React.FC<{ text: string; className?: string; linkClassName?: string }> = ({ text, className, linkClassName }) => {
    if (!text) return null;
    const urlRegex = /(\b(https?|ftp|file):\/\/[-A-Z0-9+&@#\/%?=~_|!:,.;]*[-A-Z0-9+&@#\/%=~_|])/ig;
    const parts = text.split(urlRegex);
    return (
      <p className={cn("whitespace-normal break-words text-left", className)}>
        {parts.map((part, i) => {
          if (part && part.match(urlRegex)) {
            return (
              <a key={i} href={part} target="_blank" rel="noopener noreferrer" className={cn("text-primary hover:underline", linkClassName)} style={{ textShadow: '0 0 8px rgba(var(--primary-glow), 0.8)' }} onClick={(e) => e.stopPropagation()}>
                {part}
              </a>
            );
          }
          return <React.Fragment key={i}>{part}</React.Fragment>;
        })}
      </p>
    );
  };

  const CommentItem: React.FC<{ comment: any; postId: number; level?: number; }> = ({ comment, postId, level = 0 }) => {
    const commentAuraColor = getPostAuraColor(comment);
    const isCommentFocused = focusedCommentId === comment.id;
    const isReplying = replyingTo === comment.id;

    return (
        <div className={`mt-4 ${level > 0 ? "ml-4 border-l border-white/10 pl-4" : ""}`}>
            <ResonanceCard key={comment.id} onClick={() => setFocusedCommentId(isCommentFocused ? null : comment.id)} style={{'--primary': commentAuraColor, '--primary-glow': commentAuraColor.replace(/ /g, ', ') } as React.CSSProperties}>
                <div className="flex gap-3 items-start">
                    <div onClick={(e) => { e.stopPropagation(); pushView({ tab: 'user-profile', viewingProfile: comment }); }} className="cursor-pointer group">
                        <img src={comment.avatar} alt="commenter avatar" className="w-10 h-10 rounded-full border-2 object-cover transition-colors group-hover:border-primary/50" style={{borderColor: `hsl(${commentAuraColor})`}}/>
                    </div>
                    <div className="flex-1">
                        <div onClick={(e) => { e.stopPropagation(); pushView({ tab: 'user-profile', viewingProfile: comment })}} className='flex items-center gap-2 group cursor-pointer'>
                            <span className="text-sm font-bold group-hover:underline" style={{color: `hsl(${commentAuraColor})`}}>{comment.username}</span>
                            <span className="text-xs text-slate-300 font-mono">@{comment.handle} &bull; {comment.time}</span>
                        </div>
                        <p className="text-base text-slate-200 leading-relaxed mt-1 font-light whitespace-pre-wrap">{comment.text}</p>
                        <AnimatePresence>
                            {isCommentFocused && (
                                <motion.div initial={{ opacity: 0, height: 0, marginTop: 0 }} animate={{ opacity: 1, height: 'auto', marginTop: '8px' }} exit={{ opacity: 0, height: 0, marginTop: 0 }} className="flex items-center gap-4 text-primary">
                                    <motion.button whileTap={{ scale: 1.2 }} onClick={(e) => { e.stopPropagation(); handleToggleLike(comment.id); }} className="flex items-center gap-1.5 text-xs hover:brightness-125" style={likedPosts.includes(comment.id) ? { color: `hsl(${commentAuraColor})` } : {color: 'hsl(var(--primary))'}} aria-label="Like comment">
                                        <Sparkles size={14} fill={likedPosts.includes(comment.id) ? 'currentColor' : 'none'}/>
                                        <span>{comment.likeCount}</span>
                                    </motion.button>
                                    <motion.button whileTap={{ scale: 1.2 }} onClick={(e) => { e.stopPropagation(); setReplyingTo(replyingTo === comment.id ? null : comment.id); setFocusedCommentId(null); }} className="flex items-center gap-1.5 text-xs hover:brightness-125" style={{color: 'hsl(var(--primary))'}} aria-label="Reply to comment">
                                        <MessageSquare size={14}/>
                                        <span>Reply</span>
                                    </motion.button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </ResonanceCard>
            <AnimatePresence>
            {isReplying && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mt-2 ml-10">
                    <div className="relative flex items-center">
                        <textarea value={commentText} onChange={(e) => setCommentText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendComment(postId, comment.id))} placeholder={`reply to @${comment.handle}...`} className="w-full bg-transparent border-b border-white/10 pb-2 pl-2 pr-10 text-base font-light lowercase focus:outline-none focus:border-primary/50 transition-all text-slate-200 resize-none placeholder:text-slate-500" rows={1} autoFocus />
                        <button onClick={() => handleSendComment(postId, comment.id)} disabled={!commentText.trim()} className={`absolute right-1 bottom-1 transition-colors ${commentText.trim() ? 'text-primary hover:text-primary/80' : 'text-slate-700'}`} aria-label="Send reply">
                            <Send size={16} strokeWidth={2} />
                        </button>
                    </div>
                </motion.div>
            )}
            </AnimatePresence>
            {comment.comments && comment.comments.map((reply: any) => (
                <CommentItem key={reply.id} comment={reply} postId={postId} level={level + 1} />
            ))}
        </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans">
      <AnimatePresence>
        {isSubView && (
            <motion.button
              key="back-button-immersive"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{duration: 0.3, ease: "easeOut"}}
              onClick={popView}
              className="fixed top-6 left-6 p-2 hover:bg-white/10 rounded-full transition-colors z-[60]"
              style={{ color: `hsl(${currentAuraColor})` }}
              aria-label="Go back"
            >
              <ArrowLeft size={22} strokeWidth={1.5} />
            </motion.button>
        )}
      </AnimatePresence>

      <input type="file" ref={fileInputRef} onChange={handleProfileFileChange} style={{ display: 'none' }} accept="image/*" />
      <input type="file" ref={mediaInputRef} onChange={handleMediaFileChange} style={{ display: 'none' }} accept="image/*,video/*" />
      
      <AnimatePresence>
        {isHomeView && (
          <motion.header
            initial={{ y: -100 }}
            animate={{ y: isNavVisible ? 0 : -100 }}
            exit={{ y: -100 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
            className="fixed top-0 w-full p-6 flex justify-between items-center bg-black/40 backdrop-blur-2xl z-50 border-b"
            style={isSubView ? { borderColor: `hsla(${currentAuraColor.replace(/ /g, ',')}, 0.4)` } : {borderColor: 'rgba(255,255,255,0.05)'} }
          >
            <AnimatePresence mode="wait">
              {!isSearchOpen ? (
                <motion.button
                  key="menu-button"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsSidebarOpen(true)}
                  className="p-2 hover:bg-white/10 rounded-full transition"
                  aria-label="Open menu"
                >
                  <Menu size={22} className="text-slate-300" />
                </motion.button>
              ) : <div className='w-10 h-10'/>}
            </AnimatePresence>

            <div className="flex-1 flex justify-center px-4">
              {isSearchOpen ? (
                <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: "100%", opacity: 1 }} className="relative flex items-center w-full max-w-md">
                  <input autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="search vibes, users, or the web..." className="w-full bg-white/5 border border-purple-500/30 rounded-full py-2 pl-10 pr-12 text-sm font-mono lowercase tracking-wider focus:outline-none focus:border-purple-500 transition-all"/>
                  <Search size={16} className="absolute left-4 text-purple-400" />
                  <button onClick={() => { setIsSearchOpen(false); setSearchQuery(""); }} className="absolute right-4 p-1 hover:bg-white/10 rounded-full transition-colors" aria-label="Close search">
                    <X size={18} className="text-slate-300 hover:text-white" strokeWidth={1.5} />
                  </button>
                </motion.div>
              ) : (
                <motion.h1 initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm font-black tracking-[0.3em] lowercase italic bg-gradient-to-r from-slate-300 via-white to-slate-300 bg-clip-text text-transparent">
                  vibes of sovereign
                </motion.h1>
              )}
            </div>

            {!isSearchOpen ? (
              <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={() => setIsSearchOpen(true)} className="p-2 hover:bg-white/10 rounded-full transition" aria-label="Open search">
                <Search size={22} className="text-slate-300" />
              </motion.button>
            ) : <div className='w-10 h-10'/>}
          </motion.header>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[90]"/>
            <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', stiffness: 300, damping: 30 }} className="fixed inset-y-0 left-0 w-64 bg-[#050505] z-[100] border-r border-white/5 p-8 flex flex-col" style={{'--primary': profile.themeColor, '--primary-glow': profile.themeColor.replace(/ /g, ', ') } as React.CSSProperties}>
              <div className="flex flex-col gap-6 mb-12">
                 <button onClick={() => popView()} className="flex items-center gap-2 text-primary/80 hover:text-primary transition-colors duration-500">
                  <ArrowLeft size={18} strokeWidth={1.5} />
                  <span className="text-[10px] font-mono tracking-widest uppercase">back</span>
                </button>
                <h2 className="text-2xl font-black lowercase italic text-primary transition-colors duration-500 text-shadow-glow">vibesphere</h2>
              </div>
              <nav className="flex-1">
              <div className="flex flex-col gap-4 mt-8">
                  <button onClick={() => pushView({ tab: 'profile' })} className={`group relative flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-300 ${activeTab === 'profile' ? 'border-primary/30 text-primary shadow-[0_0_10px_rgba(var(--primary-glow),0.2)]' : 'border-primary/20 text-primary/70 hover:border-primary/20 hover:text-primary'}`}>
                    <div className={`absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${activeTab === 'profile' ? 'opacity-100' : ''}`} style={{ background: `radial-gradient(circle at center, hsla(var(--primary-glow), ${activeTab === 'profile' ? '0.15' : '0.1'}) 0%, transparent 70%)` }}/>
                    <div className="relative flex items-center gap-4">
                      <User size={20} strokeWidth={1.5} className={`${activeTab === 'profile' ? 'drop-shadow-[0_0_3px_hsl(var(--primary-glow))]' : ''}`} />
                      <span className={`text-xl font-bold tracking-widest lowercase ${activeTab === 'profile' ? 'text-shadow-glow' : ''}`} style={{color: `hsl(${profile.themeColor})`}}>profile</span>
                    </div>
                  </button>
                  <button onClick={() => pushView({ tab: 'bookmarks' })} className={`group relative flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-300 ${activeTab === 'bookmarks' ? 'border-primary/30 text-primary shadow-[0_0_10px_rgba(var(--primary-glow),0.2)]' : 'border-primary/20 text-primary/70 hover:border-primary/20 hover:text-primary'}`}>
                      <div className={`absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${activeTab === 'bookmarks' ? 'opacity-100' : ''}`} style={{ background: `radial-gradient(circle at center, hsla(var(--primary-glow), ${activeTab === 'bookmarks' ? '0.15' : '0.1'}) 0%, transparent 70%)` }}/>
                      <div className="relative flex items-center gap-4">
                          <Bookmark size={20} strokeWidth={1.5} className={`${activeTab === 'bookmarks' ? 'drop-shadow-[0_0_3px_hsl(var(--primary-glow))]' : ''}`} />
                          <span className={`text-xl font-bold tracking-widest lowercase ${activeTab === 'bookmarks' ? 'text-shadow-glow' : ''}`}>bookmark</span>
                      </div>
                  </button>
                  <button onClick={handleNotificationClick} className={`group relative flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-300 ${activeTab === 'notifications' ? 'border-primary/30 text-primary shadow-[0_0_10px_rgba(var(--primary-glow),0.2)]' : 'border-primary/20 text-primary/70 hover:border-primary/20 hover:text-primary'}`}>
                      <div className={`absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${activeTab === 'notifications' ? 'opacity-100' : ''}`} style={{ background: `radial-gradient(circle at center, hsla(var(--primary-glow), ${activeTab === 'notifications' ? '0.15' : '0.1'}) 0%, transparent 70%)` }}/>
                      <div className="relative flex items-center gap-4">
                          <div className="relative">
                              <Bell size={20} strokeWidth={1.5} className={`${activeTab === 'notifications' ? 'drop-shadow-[0_0_3px_hsl(var(--primary-glow))]' : ''}`} />
                              {hasUnreadNotifications && (<span className="absolute top-0 right-0 block h-2 w-2 rounded-full bg-primary ring-2 ring-[#050505] shadow-[0_0_8px_1px_hsl(var(--primary))] transition-all duration-500" />)}
                          </div>
                          <span className={`text-lg font-bold tracking-widest lowercase ${activeTab === 'notifications' ? 'text-shadow-glow' : ''}`}>notifications</span>
                      </div>
                  </button>
                  <button onClick={() => pushView({ tab: 'pharos-eco' })} className={`group relative flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-300 ${activeTab === 'pharos-eco' ? 'border-primary/30 text-primary shadow-[0_0_10px_rgba(var(--primary-glow),0.2)]' : 'border-primary/20 text-primary/70 hover:border-primary/20 hover:text-primary'}`}>
                      <div className={`absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${activeTab === 'pharos-eco' ? 'opacity-100' : ''}`} style={{ background: `radial-gradient(circle at center, hsla(var(--primary-glow), ${activeTab === 'pharos-eco' ? '0.15' : '0.1'}) 0%, transparent 70%)` }}/>
                      <div className="relative flex items-center gap-4">
                          <Globe size={20} strokeWidth={1.5} className={`${activeTab === 'pharos-eco' ? 'drop-shadow-[0_0_3px_hsl(var(--primary-glow))]' : ''}`} />
                          <span className={`text-xl font-bold tracking-widest lowercase ${activeTab === 'pharos-eco' ? 'text-shadow-glow' : ''}`}>pharos eco</span>
                      </div>
                  </button>
                  <button onClick={() => pushView({ tab: 'settings' })} className={`group relative flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-300 ${activeTab === 'settings' ? 'border-primary/30 text-primary shadow-[0_0_10px_rgba(var(--primary-glow),0.2)]' : 'border-primary/20 text-primary/70 hover:border-primary/20 hover:text-primary'}`}>
                      <div className={`absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${activeTab === 'settings' ? 'opacity-100' : ''}`} style={{ background: `radial-gradient(circle at center, hsla(var(--primary-glow), ${activeTab === 'settings' ? '0.15' : '0.1'}) 0%, transparent 70%)` }}/>
                      <div className="relative flex items-center gap-4">
                          <Settings size={20} strokeWidth={1.5} className={`${activeTab === 'settings' ? 'drop-shadow-[0_0_3px_hsl(var(--primary-glow))]' : ''}`} />
                          <span className={`text-xl font-bold tracking-widest lowercase ${activeTab === 'settings' ? 'text-shadow-glow' : ''}`}>settings</span>
                      </div>
                  </button>
                </div>
              </nav>
              <div className="mt-auto pt-6 border-t border-white/5">
                <div className="flex items-center gap-3 px-2">
                  <img src={profile.avatar} alt="User Avatar" className="w-10 h-10 rounded-full border-2 border-primary/50 object-cover transition-colors duration-500" />
                  <div>
                    <p className="font-bold text-sm" style={{ color: `hsl(${profile.themeColor})` }}>{profile.username}</p>
                    <p className="text-xs text-slate-300 font-mono">@{profile.handle}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <main className={`w-full max-w-4xl mx-auto min-h-screen px-6 ${isSubView ? 'pt-20 pb-24' : 'pb-48 pt-28'}`}>
        <AnimatePresence mode="wait">
          {focusedPost ? (
             <motion.div key="detail" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3, ease: 'easeOut' }} className="relative">
               <div aria-hidden="true" className="absolute inset-x-0 -top-20 h-96" style={{ background: `radial-gradient(ellipse 50% 50% at 50% 0%, hsla(${currentAuraColor.replace(/ /g, ',')}, 0.2), transparent 70%)`}}/>
              <div className="relative pb-24">
                {parentPostForCommentView && (
                    <div className="mb-4">
                        <div className="flex gap-3 items-start opacity-70">
                            <img src={parentPostForCommentView.avatar} alt="parent avatar" className="w-10 h-10 rounded-full border-2" style={{borderColor: `hsl(${getPostAuraColor(parentPostForCommentView)})`}}/>
                            <div className="flex-1">
                                <div className='flex items-center gap-2'>
                                    <span className="text-sm font-bold" style={{color: `hsl(${getPostAuraColor(parentPostForCommentView)})`}}>{parentPostForCommentView.username}</span>
                                    <span className="text-xs text-slate-300 font-mono">@{parentPostForCommentView.handle} &bull; {parentPostForCommentView.time}</span>
                                </div>
                                <p className="text-base text-slate-200 leading-relaxed mt-1 font-light whitespace-pre-wrap">{parentPostForCommentView.text}</p>
                            </div>
                        </div>
                        <div className="ml-5 h-8 w-0.5 bg-white/10" />
                    </div>
                )}
                <div className="relative" style={{'--primary': currentAuraColor, '--primary-glow': currentAuraColor.replace(/ /g, ', ') } as React.CSSProperties}>
                    <div onClick={(e) => { e.stopPropagation(); pushView({ tab: 'user-profile', viewingProfile: focusedPost }); }} className="flex items-center gap-4 mb-4 cursor-pointer group">
                        <img src={focusedPost.avatar} alt="avatar" className="w-12 h-12 rounded-full border-2 transition-all group-hover:scale-105" style={{borderColor: `hsl(${currentAuraColor})`}} />
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-lg font-bold transition-colors group-hover:brightness-125" style={{color: `hsl(${currentAuraColor})`}}>{focusedPost.username}</h2>
                          </div>
                          <p className="text-sm font-mono text-slate-300">@{focusedPost.handle}</p>
                        </div>
                    </div>
                    <div className="p-4 rounded-2xl">
                        {focusedPost.media && (<div className="mb-4 rounded-2xl overflow-hidden border border-white/10">{focusedPost.media.type === 'image' && <img src={focusedPost.media.url} alt="Post media" className="w-full h-auto" />}{focusedPost.media.type === 'video' && <video src={focusedPost.media.url} className="w-full h-auto" autoPlay muted loop playsInline />}</div>)}
                        <p className={`text-slate-200 leading-relaxed font-light whitespace-pre-wrap ${focusedPost.type === 'article' ? 'text-base md:text-lg' : 'text-lg md:text-xl'}`}>{focusedPost.text}</p>
                        <p className="text-xs font-mono text-slate-300 mt-6">{focusedPost.time}</p>
                      </div>
                      <div className="mt-4 pt-4 border-t" style={{borderColor: `hsla(${currentAuraColor.replace(/ /g, ',')}, 0.2)`}}>
                        <div className="flex justify-between items-center px-2">
                          <motion.button whileTap={{ scale: 1.2 }} transition={{ duration: 0.1 }} onClick={(e) => { e.stopPropagation(); setIsCommentSectionVisible(prev => !prev); }} className={`group flex items-center gap-2 transition-all text-primary hover:brightness-125`} aria-label="View comments">
                              <MessageSquare size={20} strokeWidth={1.5} />
                              <span className="text-sm font-mono">{focusedPost.commentCount}</span>
                            </motion.button>
                            <motion.button whileTap={{ scale: 1.2 }} transition={{ duration: 0.1 }} onClick={(e) => {e.stopPropagation()}} className="group flex items-center gap-2 text-primary hover:brightness-125 transition-all" aria-label="Re-echo post">
                              <Repeat size={22} strokeWidth={1.5} />
                              <span className="text-sm font-mono">{focusedPost.repostCount}</span>
                            </motion.button>
                            <motion.button whileTap={{ scale: 1.2 }} transition={{ duration: 0.1 }} onClick={(e) => {e.stopPropagation(); handleToggleLike(focusedPost.id)}} className="group flex items-center gap-2 text-primary hover:brightness-125 transition-all" style={isFocusedPostLiked ? { color: `hsl(${currentAuraColor})`, filter: `drop-shadow(0 0 6px hsl(${currentAuraColor.replace(/ /g, ', ')}))` } : {}} aria-label="Like post">
                              <Sparkles size={20} strokeWidth={1.5} fill={isFocusedPostLiked ? 'currentColor' : 'none'}/>
                              <span className="text-sm font-mono">{focusedPost.likeCount}</span>
                            </motion.button>
                          <motion.button whileTap={{ scale: 1.2 }} transition={{ duration: 0.1 }} onClick={(e) => { e.stopPropagation(); handleToggleBookmark(focusedPost.id); }} className={`group flex items-center gap-2 transition-all text-primary hover:brightness-125`} aria-label="Bookmark post">
                              <Bookmark size={20} strokeWidth={1.5} className="transition-all duration-300" fill={isFocusedPostBookmarked ? 'currentColor' : 'none'}/>
                          </motion.button>
                        </div>
                      </div>

                      <AnimatePresence>
                      {isCommentSectionVisible && (
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
                          <h3 className="text-base font-bold lowercase tracking-widest text-slate-300 my-6">replies</h3>
                          <div className="flex flex-col gap-6">
                              <div className="flex gap-3 items-start">
                                  <img src={profile.avatar} alt="Your avatar" className="w-10 h-10 rounded-full border-2 object-cover" style={{borderColor: `hsl(${profile.themeColor})`}}/>
                                  <div className="flex-1">
                                  <AnimatePresence>
                                      {!replyingTo && (
                                          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                              <div className="relative flex items-center">
                                              <textarea value={commentText} onChange={(e) => setCommentText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendComment(focusedPost.id, null))} placeholder="post your reply..." className="w-full bg-transparent border-b border-white/10 pb-2 pl-2 pr-10 text-base font-light lowercase focus:outline-none focus:border-primary/50 transition-all text-slate-200 resize-none placeholder:text-slate-500" rows={1}/>
                                              <button onClick={() => handleSendComment(focusedPost.id, null)} disabled={!commentText.trim()} className={`absolute right-1 bottom-1 transition-colors ${commentText.trim() ? 'text-primary hover:text-primary/80' : 'text-slate-700'}`} aria-label="Send reply">
                                                  <Send size={16} strokeWidth={2} />
                                              </button>
                                              </div>
                                          </motion.div>
                                      )}
                                  </AnimatePresence>
                                  </div>
                              </div>
                              {focusedPost.comments && focusedPost.comments.length > 0 ? (focusedPost.comments.map((comment: any) => (<CommentItem key={comment.id} comment={comment} postId={focusedPost.id} />))) : (<div className="text-center py-8"><p className="text-sm text-slate-300 font-mono">no replies yet.</p></div>)}
                          </div>
                        </motion.div>
                      )}
                      </AnimatePresence>
                </div>
              </div>
            </motion.div>
          ) : (
          <motion.div key={activeTab + (viewingProfile?.handle || '') + (conversationWith || '')} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.2 }}>
            {(isHomeView && searchQuery.trim() !== "") || activeTab === 'home' || activeTab === 'bookmarks' ? (
              <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.1 } } }} className="flex flex-col items-center gap-4">
                {isLoadingFeed ? (<div className="w-full space-y-4">{[...Array(3)].map((_, i) => (<ResonanceCard key={i}><div className="flex justify-between items-start mb-3"><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-full bg-muted animate-pulse" /><div className="flex flex-col gap-1.5"><div className="h-4 w-24 bg-muted animate-pulse rounded-md" /><div className="h-3 w-32 bg-muted animate-pulse rounded-md" /></div></div></div><div className="min-h-[40px] pl-12 space-y-2"><div className="h-4 w-full bg-muted animate-pulse rounded-md" /><div className="h-4 w-4/5 bg-muted animate-pulse rounded-md" /></div></ResonanceCard>))}</div>) : 
                displayedFeed.length === 0 ? (<motion.div className="text-center py-20 flex flex-col items-center text-slate-300">{activeTab === 'bookmarks' ? (<><Bookmark size={32} strokeWidth={1.5} className="mb-6"/><h2 className="text-xl font-light lowercase tracking-widest text-slate-300">no saved vibes</h2><p className="text-sm font-mono mt-2">your saved posts will appear here.</p></>) : (<><Search size={32} strokeWidth={1.5} className="mb-6"/><h2 className="text-xl font-light lowercase tracking-widest text-slate-300">no vibes found</h2><p className="text-sm font-mono mt-2">try a different search or check back later.</p></>)}</motion.div>) :
                displayedFeed.map((item, index) => {
                  const postAuraColor = getPostAuraColor(item);
                  const cardStyle = { '--primary': postAuraColor, '--primary-glow': postAuraColor.replace(/ /g, ', '), } as React.CSSProperties;
                  const isBookmarked = bookmarkedPosts.includes(item.id);
                  const isLiked = likedPosts.includes(item.id);

                  if (item.type === 'article') {
                      return (
                         <ResonanceCard key={`${item.id}-${index}`} style={cardStyle}>
                           <div className="flex justify-between items-start mb-3">
                             <div onClick={(e) => { e.stopPropagation(); pushView({ tab: 'user-profile', viewingProfile: item }); }} className="flex items-center gap-3 cursor-pointer group">
                               <div className="w-9 h-9 rounded-full border border-white/10 overflow-hidden group-hover:border-primary/50 transition-all flex items-center justify-center bg-primary/10"><FileText size={16} className="text-primary" /></div>
                               <div className="flex flex-col"><div className="flex items-center gap-2"><span className="text-sm font-bold transition-colors duration-500" style={{ color: `hsl(${postAuraColor})` }}>{item.username}</span><div className="w-1.5 h-1.5 rounded-full bg-primary opacity-75 transition-colors duration-500 shadow-[0_0_8px_1px_hsl(var(--primary))]"></div></div><span className="text-[11px] text-slate-300 font-mono tracking-tighter">@{item.handle} • {item.time}</span></div>
                             </div>
                             <button aria-label="Share article" onClick={(e) => {e.stopPropagation(); handleOpenShareModal(item)}} className="group p-2 -mr-2 -mt-1"><Share2 size={16} className="text-primary/70 group-hover:text-white transition-colors duration-500" style={{strokeWidth: 1.5}}/></button>
                           </div>
                           <div className="pl-12">
                              <h3 onClick={(e) => { e.stopPropagation(); pushView({ focusedPost: item }); }} className="text-lg font-bold text-slate-100 leading-snug cursor-pointer hover:underline">{item.title}</h3>
                              <p className="text-slate-200 text-base leading-relaxed font-light mt-2 whitespace-pre-wrap">{item.text}</p>
                              <div className="flex justify-between items-center mt-4 pt-3 border-t" style={{borderColor: `hsla(${postAuraColor.replace(/ /g, ',')}, 0.2)`}}>
                                  <motion.button whileTap={{ scale: 1.2 }} transition={{ duration: 0.1 }} onClick={(e) => {e.stopPropagation(); pushView({ focusedPost: item }); setTimeout(() => setIsCommentSectionVisible(true), 100); }} className="group flex items-center gap-2 text-primary/70 hover:text-primary transition-all p-2 rounded-full hover:bg-primary/10" aria-label="Comment on article"><MessageSquare size={18} strokeWidth={1.5} /><span className="text-sm font-mono">{item.commentCount || 0}</span></motion.button>
                                  <motion.button whileTap={{ scale: 1.2 }} transition={{ duration: 0.1 }} onClick={(e) => {e.stopPropagation(); handleToggleLike(item.id)}} className="group flex items-center gap-2 text-primary/70 hover:text-primary transition-all p-2 rounded-full hover:bg-primary/10" style={isLiked ? { color: `hsl(${postAuraColor})`, filter: `drop-shadow(0 0 5px hsla(${postAuraColor.replace(/ /g, ',')}, 0.8))` } : {}} aria-label="Like article"><Sparkles size={18} strokeWidth={1.5} fill={isLiked ? 'currentColor' : 'none'}/><span className="text-sm font-mono">{item.likeCount || 0}</span></motion.button>
                                  <motion.button whileTap={{ scale: 1.2 }} transition={{ duration: 0.1 }} onClick={(e) => {e.stopPropagation(); toast({title: "Tipping feature coming soon!"})}} className="group flex items-center gap-2 text-primary/70 hover:text-primary transition-all p-2 rounded-full hover:bg-primary/10" aria-label="Tip author"><DollarSign size={18} strokeWidth={1.5} /><span className="text-sm font-mono">tip</span></motion.button>
                                  <motion.button whileTap={{ scale: 1.2 }} transition={{ duration: 0.1 }} onClick={(e) => {e.stopPropagation(); handleToggleBookmark(item.id)}} className="group flex items-center gap-2 text-primary/70 hover:text-primary transition-all p-2 rounded-full hover:bg-primary/10" aria-label="Bookmark article"><Bookmark size={18} strokeWidth={1.5} className="transition-all duration-300" fill={isBookmarked ? 'currentColor' : 'none'}/></motion.button>
                              </div>
                           </div>
                         </ResonanceCard>
                      )
                  }
                  return (
                    <ResonanceCard key={`${item.id}-${index}`} style={cardStyle}>
                      <div onClick={() => pushView({ focusedPost: item })} className="cursor-pointer">
                          <div className="flex justify-between items-start mb-3">
                            <div onClick={(e) => { e.stopPropagation(); pushView({ tab: 'user-profile', viewingProfile: item }); }} className="flex items-center gap-3 cursor-pointer group">
                              <div className="w-9 h-9 rounded-full border border-white/10 overflow-hidden group-hover:border-primary/50 transition-all"><img src={item.avatar} alt="avatar" className="w-full h-full object-cover bg-white/10" /></div>
                              <div className="flex flex-col"><div className="flex items-center gap-2"><span className="text-sm font-bold transition-colors duration-500" style={{ color: `hsl(${postAuraColor})` }}>{item.username}</span><div className="w-1.5 h-1.5 rounded-full bg-primary opacity-75 transition-colors duration-500 shadow-[0_0_8px_1px_hsl(var(--primary))]" style={{'--primary': postAuraColor} as React.CSSProperties}></div></div><span className="text-[11px] text-slate-300 font-mono tracking-tighter">@{item.handle} • {item.time}</span></div>
                            </div>
                            <button aria-label="Share post" onClick={(e) => {e.stopPropagation(); handleOpenShareModal(item)}} className="group p-2 -mr-2 -mt-1"><Share2 size={16} className="text-primary/70 group-hover:text-white transition-colors duration-500" style={{strokeWidth: 1.5}}/></button>
                          </div>
                          <div className={`min-h-[40px] pl-12`}>
                            {item.media && (<div className="mb-2 rounded-xl overflow-hidden border border-white/10">{item.media.type === 'image' && <img src={item.media.url} alt="Post media" className="w-full h-auto" />}{item.media.type === 'video' && <video src={item.media.url} className="w-full h-auto" autoPlay muted loop playsInline />}</div>)}
                            <p className="text-slate-200 text-base leading-relaxed font-light mb-2 whitespace-pre-wrap line-clamp-5">{item.text}</p>
                          </div>
                      </div>
                      <div className="flex justify-between items-center mt-3 pt-3 border-t pl-10" style={{borderColor: `hsla(${postAuraColor.replace(/ /g, ',')}, 0.2)`}}>
                          <motion.button whileTap={{ scale: 1.2 }} transition={{ duration: 0.1 }} onClick={(e) => {e.stopPropagation(); pushView({ focusedPost: item }); setTimeout(() => setIsCommentSectionVisible(true), 100); }} className="group flex items-center gap-2 text-primary/70 hover:text-primary transition-all p-2 rounded-full hover:bg-primary/10" aria-label="View comments"><MessageSquare size={18} strokeWidth={1.5} /><span className="text-sm font-mono">{item.commentCount}</span></motion.button>
                          <motion.button whileTap={{ scale: 1.2 }} transition={{ duration: 0.1 }} onClick={(e) => {e.stopPropagation();}} className="group flex items-center gap-2 text-primary/70 hover:text-primary transition-all p-2 rounded-full hover:bg-primary/10" aria-label="Re-echo post"><Repeat size={20} strokeWidth={1.5} /><span className="text-sm font-mono">{item.repostCount}</span></motion.button>
                          <motion.button whileTap={{ scale: 1.2 }} transition={{ duration: 0.1 }} onClick={(e) => {e.stopPropagation(); handleToggleLike(item.id)}} className="group flex items-center gap-2 text-primary/70 hover:text-primary transition-all p-2 rounded-full hover:bg-primary/10" style={isLiked ? { color: `hsl(${postAuraColor})`, filter: `drop-shadow(0 0 5px hsla(${postAuraColor.replace(/ /g, ',')}, 0.8))` } : {}} aria-label="Like post"><Sparkles size={18} strokeWidth={1.5} fill={isLiked ? 'currentColor' : 'none'}/><span className="text-sm font-mono">{item.likeCount}</span></motion.button>
                          <motion.button whileTap={{ scale: 1.2 }} transition={{ duration: 0.1 }} onClick={(e) => {e.stopPropagation(); handleToggleBookmark(item.id)}} className="group flex items-center gap-2 text-primary/70 hover:text-primary transition-all p-2 rounded-full hover:bg-primary/10" aria-label="Bookmark post"><Bookmark size={18} strokeWidth={1.5} className="transition-all duration-300" fill={isBookmarked ? 'currentColor' : 'none'}/></motion.button>
                      </div>
                      {item.comments && item.comments.length > 0 && (<div className="mt-3 pt-3 border-t pl-12" style={{borderColor: `hsla(${postAuraColor.replace(/ /g, ',')}, 0.1)`}}>{item.comments.slice(0, 1).map((comment: any) => (<div key={comment.id} className="mt-2 first:mt-0 cursor-pointer" onClick={(e) => {e.stopPropagation(); pushView({ focusedPost: comment })}}><div className="flex items-start gap-2"><img src={comment.avatar} alt="commenter avatar" className="w-6 h-6 rounded-full border" style={{borderColor: `hsl(${getPostAuraColor(comment)})`}}/><div className="flex-1 text-sm"><p className="font-light text-slate-200"><span onClick={(e) => { e.stopPropagation(); pushView({ tab: 'user-profile', viewingProfile: comment }); }} className="font-bold mr-2 cursor-pointer hover:underline" style={{color: `hsl(${getPostAuraColor(comment)})`}}>@{comment.handle}</span>{' '}{comment.text}</p></div></div></div>))}</div>)}
                    </ResonanceCard>
                  );
                })}
                <div className="h-20"></div>
              </motion.div>
            ) : profileToShow ? (
              <motion.div className="flex flex-col items-center gap-4" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.15 } } }}>
                <div className="relative w-full aspect-[3/2] md:aspect-[2/1] max-h-[500px] rounded-3xl overflow-hidden shadow-lg shadow-black/30" style={{'--primary': currentAuraColor, '--primary-glow': currentAuraColor.replace(/ /g, ', ') } as React.CSSProperties}>
                    <img src={profileToShow.avatar} alt="User avatar" className="w-full h-full object-cover"/>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4">
                        <div className={cn("group w-fit backdrop-blur-2xl border border-primary/20 bg-black/40 rounded-3xl py-2 md:py-2 px-3 md:px-5 text-center")}>
                            <h2 className="text-xl md:text-2xl font-black lowercase italic tracking-tighter" style={{ color: `hsl(${currentAuraColor})`, textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>{profileToShow.username}</h2>
                            <p className="text-sm md:text-base font-mono text-slate-300" style={{ textShadow: '0 1px 5px rgba(0,0,0,0.5)' }}>@{profileToShow.handle}</p>
                        </div>
                        {profileToShow.handle !== profile.handle && (<ProfileInteraction isVibing={vibedProfiles.includes(profileToShow.handle)} onVibe={() => handleVibe(profileToShow.handle)} onUnvibe={() => handleUnvibe(profileToShow.handle)} onMessage={() => pushView({ tab: 'inbox', conversationWith: profileToShow.handle, viewingProfile: profileToShow })} themeColor={currentAuraColor}/>)}
                    </div>
                    {profileToShow.handle === profile.handle && (<div className="absolute bottom-4 left-4 z-30"><button onClick={openProfileModal} className="group w-fit backdrop-blur-2xl border border-primary/20 bg-black/40 rounded-3xl py-2 px-4 text-center transition-colors hover:border-primary/40" aria-label="Edit profile"><div className="flex items-center gap-2 text-xs font-mono lowercase tracking-widest text-slate-300 hover:text-white transition-colors"><Edit2 size={14} />edit</div></button></div>)}
                    {profileToShow.handle === profile.handle && (<div className="absolute bottom-4 right-4 z-30"><button onClick={handleAvatarClick} className="group w-fit backdrop-blur-2xl border border-primary/20 bg-black/40 rounded-3xl py-2 px-4 text-center transition-colors hover:border-primary/40" aria-label="Upload new avatar"><div className="flex items-center gap-2 text-xs font-mono lowercase tracking-widest text-slate-300 hover:text-white transition-colors"><FileUp size={14} /></div></button></div>)}
                </div>
                {(profileToShow?.extendedBio || profileToShow?.websiteUrl) && (<div className="my-4 w-full"><ResonanceCard className="backdrop-blur-2xl overflow-hidden" style={{'--primary': currentAuraColor, '--primary-glow': currentAuraColor.replace(/ /g, ', ') } as React.CSSProperties}><div className="flex flex-col text-left gap-2 p-4"><Linkify text={`${profileToShow.extendedBio || ''} ${profileToShow.websiteUrl || ''}`.trim()} className="text-base font-light text-slate-200 max-w-prose" /></div></ResonanceCard></div>)}
                <div className="w-full border-b" style={{ borderColor: `hsla(${currentAuraColor.replace(/ /g, ',')}, 0.2)`}}>
                  <div className="flex justify-around max-w-sm mx-auto">
                      <button onClick={() => setProfileTab('echo')} className={`flex-1 py-3 text-center text-sm font-bold lowercase tracking-widest transition-colors ${profileTab === 'echo' ? 'border-b-2' : 'text-slate-400 hover:text-white border-b-2 border-transparent'}`} style={profileTab === 'echo' ? { color: `hsl(${currentAuraColor})`, borderColor: `hsl(${currentAuraColor})` } : {}}>echo</button>
                      <button onClick={() => setProfileTab('r-echo')} className={`flex-1 py-3 text-center text-sm font-bold lowercase tracking-widest transition-colors ${profileTab === 'r-echo' ? 'border-b-2' : 'text-slate-400 hover:text-white border-b-2 border-transparent'}`} style={profileTab === 'r-echo' ? { color: `hsl(${currentAuraColor})`, borderColor: `hsl(${currentAuraColor})` } : {}}>r'echo</button>
                      <button onClick={() => setProfileTab('vibes')} className={`flex-1 py-3 text-center text-sm font-bold lowercase tracking-widest transition-colors ${profileTab === 'vibes' ? 'border-b-2' : 'text-slate-400 hover:text-white border-b-2 border-transparent'}`} style={profileTab === 'vibes' ? { color: `hsl(${currentAuraColor})`, borderColor: `hsl(${currentAuraColor})` } : {}}>vibes</button>
                  </div>
                </div>
                {displayedFeed.length > 0 ? (displayedFeed.map((item, index) => (<ResonanceCard key={`${item.id}-${index}`} style={{'--primary': getPostAuraColor(item), '--primary-glow': getPostAuraColor(item).replace(/ /g, ', ') } as React.CSSProperties}><div onClick={() => pushView({ focusedPost: item })} className="cursor-pointer"><div className="flex justify-between items-start mb-3"><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-full border overflow-hidden"><img src={item.avatar} alt="avatar" className="w-full h-full object-cover" /></div><div><span className="text-sm font-bold" style={{ color: `hsl(${getPostAuraColor(item)})` }}>{item.username}</span><span className="text-[11px] text-slate-300 font-mono">@{item.handle} • {item.time}</span></div></div></div><p className="text-slate-200 text-base leading-relaxed font-light whitespace-pre-wrap pl-12">{item.text}</p></div></ResonanceCard>))) : (<motion.div className="text-center py-20 flex flex-col items-center text-slate-500"><h2 className="text-xl font-light lowercase tracking-widest text-slate-300">no vibrations found here.</h2></motion.div>)}
              </motion.div>
            ) : activeTab === 'notifications' ? (
              <motion.div className="w-full max-w-md mx-auto flex flex-col gap-4">
                  <h2 className="text-center text-slate-300 font-light tracking-[0.3em] uppercase text-2xl mb-4" style={{ color: `hsl(${profile.themeColor})`, textShadow: `0 0 10px hsla(${profile.themeColor.replace(/ /g, ',')}, 0.5)` }}>Notifications</h2>
                  {notifications.length > 0 ? (notifications.map((notif) => (<ResonanceCard key={notif.id} style={{ '--primary': getPostAuraColor({avatar: notif.from.avatar}), '--primary-glow': getPostAuraColor({avatar: notif.from.avatar}).replace(/ /g, ', ') } as React.CSSProperties}><div className="flex items-start gap-4 p-1"><div className="w-8 h-8 flex-shrink-0 rounded-full bg-primary/20 flex items-center justify-center"><notif.icon size={16} className="text-primary" /></div><div className="flex-1"><img src={notif.from.avatar} alt={`${notif.from.username} avatar`} className="w-6 h-6 rounded-full inline-block mr-2 border border-white/10" /><p className="inline text-sm text-slate-200 font-light"><span className="font-bold" style={{color: 'white'}}>{notif.from.username}</span> {notif.content}</p><p className="text-xs text-slate-300 font-mono mt-1">{notif.time}</p></div>{notif.unread && <div className="w-2 h-2 rounded-full bg-primary mt-1 shadow-[0_0_8px_1px_hsl(var(--primary))]"></div>}</div></ResonanceCard>))) : (<div className="text-center py-20"><p className="text-sm text-slate-300 font-mono">no new vibrations.</p></div>)}
              </motion.div>
            ) : activeTab === 'inbox' ? (
              <motion.div key="inbox-view" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.2 }} className="flex flex-col h-[85vh] max-w-2xl mx-auto">
                  {!conversationWith ? (<><h2 className="text-center text-slate-300 font-light tracking-[0.3em] uppercase text-2xl mb-8" style={{ color: `hsl(${profile.themeColor})`, textShadow: `0 0 10px hsla(${profile.themeColor.replace(/ /g, ',')}, 0.5)` }}>Inbox</h2><div className="flex-1 overflow-y-auto custom-scrollbar -mr-4 pr-4"><motion.div className="flex flex-col gap-4" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.1 } } }}>{conversations.map((partner) => (<ResonanceCard key={partner.handle} style={{'--primary': partner.themeColor, '--primary-glow': partner.themeColor.replace(/ /g, ', ') } as React.CSSProperties} onClick={() => pushView({ tab: 'inbox', conversationWith: partner.handle, viewingProfile: partner })}><div className="flex items-start gap-4"><img src={partner.avatar} alt="avatar" className="w-10 h-10 rounded-full border-2 object-cover" style={{ borderColor: `hsl(${partner.themeColor})` }}/><div className="flex-1 overflow-hidden"><div className="flex items-center justify-between"><span className="font-bold text-sm" style={{ color: `hsl(${partner.themeColor})` }}>{partner.username}</span><span className="text-xs text-slate-300 font-mono flex-shrink-0">{partner.time}</span></div><p className="text-slate-300 mt-1 font-light text-sm truncate">{partner.lastMessage}</p></div></div></ResonanceCard>))}</motion.div></div></>) : 
                  (() => {
                      let partnerInfo = viewingProfile || conversations.find(p => p.handle === conversationWith);
                      if (!partnerInfo) return <div>User not found.</div>;
                      const threadMessages = activeConversationMessages;
                      const partnerAuraColor = partnerInfo.themeColor;
                      return (<><div onClick={() => pushView({ tab: 'user-profile', viewingProfile: partnerInfo })} className="flex items-center gap-3 mb-6 cursor-pointer group" style={{'--primary': partnerAuraColor, '--primary-glow': partnerAuraColor.replace(/ /g, ', ') } as React.CSSProperties}><img src={partnerInfo.avatar} alt="avatar" className="w-10 h-10 rounded-full border-2 border-primary object-cover group-hover:scale-105 transition-transform" /><div><h3 className="font-bold text-primary text-lg group-hover:brightness-125 transition-all">{partnerInfo.username || partnerInfo.handle}</h3><p className="text-sm font-mono text-slate-300">@{partnerInfo.handle}</p></div></div><div className="flex-1 overflow-y-auto custom-scrollbar -mr-4 pr-4">{<motion.div className="flex flex-col gap-4" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.05 } } }}>{threadMessages.length > 0 ? threadMessages.map((msg) => (<motion.div key={msg.id} variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }} className={`flex items-start gap-3 ${msg.self ? 'justify-end' : 'justify-start'}`}>{!msg.self && <img src={msg.avatar} alt="avatar" className="w-8 h-8 rounded-full border-2" style={{borderColor: `hsl(${msg.themeColor})`}} />}<div className={`max-w-xs md:max-w-md`}><ResonanceCard style={{'--primary': msg.themeColor, '--primary-glow': msg.themeColor.replace(/ /g, ', ') } as React.CSSProperties}><div className={cn("p-1", msg.self ? "rounded-br-none" : "rounded-bl-none")}><p className="relative text-base font-light leading-relaxed text-slate-100">{msg.text}</p></div></ResonanceCard></div>{msg.self && <img src={msg.avatar} alt="avatar" className="w-8 h-8 rounded-full border-2" style={{borderColor: `hsl(${msg.themeColor})`}} />}</motion.div>)) : <div className="text-center py-20 text-slate-300 font-mono text-sm">no messages yet.</div>}</motion.div>}</div><div className="mt-auto pt-6"><div className="relative flex items-center"><input value={inboxInput} onChange={(e) => setInboxInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendInboxMessage())} placeholder="send a sovereign message..." className="w-full bg-white/5 border border-primary/20 rounded-full py-4 pl-6 pr-16 text-sm font-light lowercase focus:outline-none focus:border-primary/50 transition-all text-slate-200 placeholder:text-slate-500" style={{'--primary': partnerAuraColor, '--primary-glow': partnerAuraColor.replace(/ /g, ', ') } as React.CSSProperties}/><button onClick={handleSendInboxMessage} disabled={!inboxInput.trim()} className={`absolute right-2 transition-all duration-300 p-3 rounded-full ${inboxInput.trim() ? 'bg-primary text-primary-foreground hover:shadow-glow-md' : 'bg-slate-800 text-slate-600'}`} style={{'--primary': partnerAuraColor, '--primary-glow': partnerAuraColor.replace(/ /g, ', ') } as React.CSSProperties} aria-label="Send message"><Send size={18} strokeWidth={2} className="-rotate-45" /></button></div></div></>);
                  })()}
              </motion.div>
            ) : null}
          </motion.div>
          )}
        </AnimatePresence>
      </main>
      
      {isHomeView && (
          <motion.div animate={{ y: isNavVisible ? 0 : 100 }} transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }} className="fixed bottom-0 left-0 right-0 flex items-center justify-around py-5 bg-black/80 backdrop-blur-xl border-t border-white/5 z-[80]">
            <button aria-label="Home" onClick={() => pushView({ tab: 'home' })} className={`p-2 transition-all ${activeTab === 'home' ? 'opacity-100 scale-110' : 'opacity-80 hover:opacity-100'}`}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 9.5L12 3L21 9.5V20C21 20.5523 20.5523 21 20 21H4C3.44772 21 3 20.5523 3 20V9.5Z" stroke="url(#paint0_linear)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><defs><linearGradient id="paint0_linear" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse"><stop stopColor="hsl(var(--primary))"/><stop offset="1" stopColor="#3B82F6"/></linearGradient></defs></svg></button>
            <button aria-label="Market" onClick={() => pushView({ tab: 'market' })} className={`p-2 transition-all ${activeTab === 'market' ? 'opacity-100 scale-110' : 'opacity-80 hover:opacity-100'}`}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 18L9 12L13 16L21 8M21 8H16M21 8V13" stroke="url(#paint1_linear)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><defs><linearGradient id="paint1_linear" x1="3" y1="8" x2="21" y2="18" gradientUnits="userSpaceOnUse"><stop stopColor="hsl(var(--primary))"/><stop offset="1" stopColor="#3B82F6"/></linearGradient></defs></svg></button>
            <button aria-label="Create new post" onClick={() => setIsComposerOpen(true)} className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-blue-600 shadow-lg shadow-primary/20 active:scale-90 transition-all duration-500"><span className="text-3xl font-light" style={{color: 'white'}}>+</span></button>
            <button aria-label="Inbox" onClick={handleInboxClick} className={`relative p-2 transition-all ${activeTab === 'inbox' ? 'opacity-100 scale-110' : 'opacity-80 hover:opacity-100'}`}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 7L12 13L21 7M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="url(#paint2_linear)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><defs><linearGradient id="paint2_linear" x1="2" y1="4" x2="22" y2="20" gradientUnits="userSpaceOnUse"><stop stopColor="hsl(var(--primary))"/><stop offset="1" stopColor="#3B82F6"/></linearGradient></defs></svg>{hasUnreadMessages && (<span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-red-500 ring-1 ring-black" />)}</button>
            <button aria-label="Wallet" onClick={() => pushView({ tab: 'wallet' })} className={`p-2 transition-all ${activeTab === 'wallet' ? 'opacity-100 scale-110' : 'opacity-80 hover:opacity-100'}`}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20 12V8C20 6.89543 19.1046 6 18 6H4C2.89543 6 2 6.89543 2 8V16C2 17.1046 2.89543 18 4 18H18C19.1046 18 20 17.1046 20 16V14M20 12H17C15.8954 12 15 12.8954 15 14C15 15.1046 15.8954 16 17 16H20M20 12V14" stroke="url(#paint3_linear)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><defs><linearGradient id="paint3_linear" x1="2" y1="6" x2="20" y2="18" gradientUnits="userSpaceOnUse"><stop stopColor="hsl(var(--primary))"/><stop offset="1" stopColor="#3B82F6"/></linearGradient></defs></svg></button>
          </motion.div>
      )}
      
      <AnimatePresence>
        {isComposerOpen && (<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsComposerOpen(false)} className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl"><motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl bg-[#0a0a0a]/80 backdrop-blur-xl border border-white/10 rounded-[2.5rem] p-8 flex flex-col shadow-2xl"><div className="flex items-center justify-between mb-6"><div className="flex items-center gap-2"><img src={profile.avatar} alt="Your avatar" className="w-8 h-8 rounded-full border border-primary/50 object-cover" /><span className="text-sm font-bold lowercase" style={{color: `hsl(${profile.themeColor})`}}>{profile.username}</span></div><button aria-label="Close composer" onClick={() => setIsComposerOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-300"><X size={18} /></button></div><div className="flex gap-2 mb-4 p-1 bg-white/5 rounded-full"><button onClick={() => setComposerTab('media')} className={`flex-1 flex items-center justify-center gap-2 text-xs font-light lowercase tracking-widest py-2 rounded-full transition-colors ${composerTab === 'media' ? 'bg-primary/20 text-white' : 'text-slate-300 hover:bg-white/5'}`}><FileUp size={14}/>media</button><button onClick={() => setComposerTab('tekt')} className={`flex-1 flex items-center justify-center gap-2 text-xs font-light lowercase tracking-widest py-2 rounded-full transition-colors ${composerTab === 'tekt' ? 'bg-primary/20 text-white' : 'text-slate-300 hover:bg-white/5'}`}><Type size={14}/>tekt</button><button onClick={() => setComposerTab('artikel')} className={`flex-1 flex items-center justify-center gap-2 text-xs font-light lowercase tracking-widest py-2 rounded-full transition-colors ${composerTab === 'artikel' ? 'bg-primary/20 text-white' : 'text-slate-300 hover:bg-white/5'}`}><FileText size={14}/>artikel</button></div><div className="flex-1 flex flex-col gap-4">{composerTab === 'artikel' && (<input value={composerTitle} onChange={e => setComposerTitle(e.target.value)} placeholder="article title..." className="w-full bg-transparent text-xl text-slate-100 font-bold focus:outline-none placeholder:text-slate-500"/>)}<textarea value={composerText} onChange={e => setComposerText(e.target.value)} placeholder={composerTab === 'media' ? 'add a vibe to your media...' : composerTab === 'tekt' ? 'what is your vibe...' : 'your sovereign thoughts...'} className="w-full bg-transparent text-lg text-slate-200 resize-none focus:outline-none placeholder:text-slate-500" rows={composerTab === 'artikel' ? 4 : 4}/>{composerTab === 'media' && (<div className="mt-4">{mediaPreview ? (<div className="relative group rounded-2xl overflow-hidden border border-white/10">{mediaType === 'image' && <img src={mediaPreview} alt="media preview" className="w-full h-auto max-h-60 object-contain" />}{mediaType === 'video' && <video src={mediaPreview} className="w-full h-auto max-h-60" autoPlay muted loop playsInline />}<button aria-label="Remove media" onClick={() => { setMediaFile(null); setMediaPreview(null); }} className="absolute top-2 right-2 p-1.5 bg-black/50 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"><X size={16} /></button></div>) : (<button onClick={() => mediaInputRef.current?.click()} className="w-full h-32 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-slate-500 hover:border-primary/50 hover:text-primary transition-colors"><Video size={24}/><span className="text-xs font-light lowercase mt-2">upload photo or video</span></button>)}</div>)}</div><div className="mt-6 flex justify-end"><button onClick={handlePost} disabled={isPosting || (composerTab === 'artikel' ? (!composerTitle.trim() || !composerText.trim()) : (!composerText.trim() && !mediaFile))} className={cn("py-3 px-8 text-primary-foreground rounded-full text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-50 disabled:shadow-none", isPosting ? "bg-primary/20 shadow-glow-lg animate-pulse" : "bg-primary hover:shadow-[0_0_20px_rgba(var(--primary-glow),0.4)]")}>{isPosting ? "broadcasting..." : (composerTab === 'artikel' ? "publish" : "post")}</button></div></motion.div></motion.div>)}
      </AnimatePresence>
      <AnimatePresence>
        {isProfileModalOpen && (<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsProfileModalOpen(false)} className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl"><motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} onClick={(e) => e.stopPropagation()} style={{'--primary': profile.themeColor, '--primary-glow': profile.themeColor.replace(/ /g, ', ') } as React.CSSProperties} className="w-full max-w-sm bg-[#0a0a0a]/80 backdrop-blur-2xl border border-primary/20 rounded-[2.5rem] p-8 shadow-2xl"><h3 className="text-sm font-bold lowercase tracking-widest mb-6 text-primary">edit profile</h3><div className='flex flex-col gap-4'><div><label className='text-[10px] font-mono uppercase tracking-[0.2em] text-slate-300'>username</label><input value={tempProfile.username} onChange={(e) => setTempProfile(p => ({...p, username: e.target.value}))} className="w-full mt-1 p-3 bg-white/5 border border-primary/20 rounded-2xl text-sm font-mono lowercase focus:outline-none focus:border-primary placeholder:text-slate-500"/></div><div><label className='text-[10px] font-mono uppercase tracking-[0.2em] text-slate-300'>short bio</label><textarea value={tempProfile.bio} onChange={(e) => setTempProfile(p => ({...p, bio: e.target.value.toLowerCase()}))} className="w-full mt-1 p-3 bg-white/5 border border-primary/20 rounded-2xl text-sm font-mono lowercase focus:outline-none focus:border-primary resize-none placeholder:text-slate-500" rows={2} placeholder="a short, sovereign vibe."/></div><div><label className='text-[10px] font-mono uppercase tracking-[0.2em] text-slate-300'>extended bio & links</label><textarea value={tempProfile.extendedBio} onChange={(e) => setTempProfile(p => ({...p, extendedBio: e.target.value.toLowerCase()}))} className="w-full mt-1 p-3 bg-white/5 border border-primary/20 rounded-2xl text-sm font-mono lowercase focus:outline-none focus:border-primary resize-none placeholder:text-slate-500" rows={4} placeholder="your story, projects, social links..."/></div><div><label className='text-[10px] font-mono uppercase tracking-[0.2em] text-slate-300'>primary website</label><input value={tempProfile.websiteUrl} onChange={(e) => setTempProfile(p => ({...p, websiteUrl: e.target.value.toLowerCase()}))} className="w-full mt-1 p-3 bg-white/5 border border-primary/20 rounded-2xl text-sm font-mono lowercase focus:outline-none focus:border-primary placeholder:text-slate-500" placeholder="https://your-site.com"/></div></div><div className="flex gap-4 mt-8"><button onClick={() => setIsProfileModalOpen(false)} className="flex-1 py-3 rounded-2xl bg-white/5 border border-white/10 text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-all">cancel</button><button onClick={handleProfileSave} disabled={tempProfile.username === profile.username && tempProfile.bio === profile.bio && tempProfile.extendedBio === (profile.extendedBio || '') && tempProfile.websiteUrl === (profile.websiteUrl || '')} className="flex-1 py-3 rounded-2xl bg-primary text-primary-foreground text-xs font-bold uppercase tracking-widest hover:shadow-[0_0_20px_rgba(var(--primary-glow),0.4)] transition-all disabled:opacity-50">save</button></div></motion.div></motion.div>)}
      </AnimatePresence>
      <AnimatePresence>
        {showShareModal && (<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowShareModal(false)} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[110] flex items-end"><motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 30 }} onClick={(e) => e.stopPropagation()} className="w-full bg-black/80 backdrop-blur-xl rounded-t-3xl border-t-2" style={{ borderColor: `hsl(var(--primary))`}}><div className="p-8 flex flex-col gap-6"><button onClick={handleCopyLink} className="flex items-center gap-4 text-slate-300 hover:text-white group"><Copy size={20} strokeWidth={1.5} className="text-primary group-hover:scale-110 transition-transform" /><span className="text-lg font-light lowercase tracking-wider">copy link</span></button><button onClick={handleNativeShare} className="flex items-center gap-4 text-slate-300 hover:text-white group"><Share2 size={20} strokeWidth={1.5} className="text-primary group-hover:scale-110 transition-transform" /><span className="text-lg font-light lowercase tracking-wider">share with...</span></button></div></motion.div></motion.div>)}
      </AnimatePresence>
    </div>
  );
}
