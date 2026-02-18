import { PlaceHolderImages } from './placeholder-images';
import { formatDistanceToNow } from 'date-fns';
import { Sparkles, Bookmark, MessageSquare, Repeat, Bell } from 'lucide-react';

export const mockUser = {
  username: 'Sovereign_User',
  handle: 'user.vibes',
  avatar: PlaceHolderImages.find(img => img.id === 'current-user-avatar')!.imageUrl,
  bio: 'sovereign identity vibing on the decentralized web.',
  extendedBio: 'exploring the outer reaches of the decentralized universe. building sovereign tools for sovereign individuals. #web3 #privacy #solarpunk',
  websiteUrl: 'https://vibesphere.xyz',
  themeColor: '262 80% 60%',
  pharos_address: '0xSovereign'
};

const otherUsers = [
  { 
    username: "Nova_Architect", 
    handle: "nova.vibes", 
    avatar: PlaceHolderImages.find(img => img.id === 'nova-avatar')!.imageUrl,
    themeColor: '217 91% 60%'
  },
  { 
    username: "Quantum_Leaper", 
    handle: "ql.vibes", 
    avatar: PlaceHolderImages.find(img => img.id === 'ql-avatar')!.imageUrl,
    themeColor: '198 93% 60%'
  },
  { 
    username: "DAO_Steward", 
    handle: "gov.vibes", 
    avatar: PlaceHolderImages.find(img => img.id === 'gov-avatar')!.imageUrl,
    themeColor: '0 84% 60%'
  },
  {
    username: "Alpha_Vibes",
    handle: "alpha_vibes.vibes",
    avatar: PlaceHolderImages.find(img => img.id === 'alpha-avatar')!.imageUrl,
    themeColor: '142 71% 45%'
  }
];

export const mockFeed = [
    { 
      id: 1, 
      ...otherUsers[0],
      time: formatDistanceToNow(new Date(Date.now() - 2 * 60 * 1000)), 
      text: "GM PHAROS Fam! The sovereign vibes are strong today.", 
      type: "tekt", 
      commentCount: 2, 
      repostCount: 5, 
      likeCount: 42, 
      media: null, 
      comments: [
        { 
          id: 101, 
          ...otherUsers[3],
          time: formatDistanceToNow(new Date(Date.now() - 5 * 60 * 1000)), 
          text: "kedaulatan digital!", 
          likeCount: 2, 
          comments: [] 
        },
        { 
          id: 102,
          ...otherUsers[1],
          time: formatDistanceToNow(new Date(Date.now() - 3 * 60 * 1000)), 
          text: "this is fire. the future is now.", 
          likeCount: 5, 
          comments: [] 
        },
      ] 
    },
    { 
      id: 2, 
      ...otherUsers[1],
      time: formatDistanceToNow(new Date(Date.now() - 30 * 60 * 1000)), 
      text: "Just deployed a new DApp on PHAROS... the speed is unreal. Year 3000 is now.", 
      type: "tekt", 
      commentCount: 0, 
      repostCount: 2, 
      likeCount: 28, 
      media: null, 
      comments: [] 
    },
    { 
      id: 3, 
      ...otherUsers[2],
      time: formatDistanceToNow(new Date(Date.now() - 2 * 60 * 60 * 1000)),
      title: "New governance proposal PIP-8 is live!",
      text: `It suggests adjusting the liquidity provider rewards to incentivize smaller, more diverse pools. This is critical for network health and decentralization.\n\nKey points:\n- Reduce rewards for top 5 pools by 10%\n- Increase rewards for pools outside top 20 by 15%\n- Introduce a 2-week lock-up period for new LPs to claim boosted rewards.\n\nPlease review the full proposal and cast your vote. Your vibe matters.`, 
      type: "article" , 
      commentCount: 1, 
      repostCount: 15, 
      likeCount: 99, 
      media: null,
      comments: [
          { 
            id: 301, 
            ...mockUser,
            time: formatDistanceToNow(new Date(Date.now() - 1 * 60 * 60 * 1000)), 
            text: "Important proposal. Everyone should vote.", 
            likeCount: 10, 
            comments: [] 
          }
      ]
    },
];

export const mockNotifications = [
    { id: 1, type: 'like', icon: Sparkles, from: otherUsers[1], content: 'vibed with your post.', time: '2 hours ago', unread: true },
    { id: 2, type: 'bookmark', icon: Bookmark, from: otherUsers[2], content: 'saved your article: "New governance proposal PIP-8..."', time: '5 hours ago', unread: true },
    { id: 3, type: 'message', icon: MessageSquare, from: otherUsers[0], content: 'sent you a message.', time: '1 day ago', unread: false },
    { id: 4, type: 'revibe', icon: Repeat, from: otherUsers[3], content: 'r\'echoed your vibe.', time: '2 days ago', unread: false },
];

export const mockConversations = [
    {
        ...otherUsers[0],
        lastMessage: "GM! Just saw your post on PIP-8, great points.",
        time: '1h'
    },
    {
        ...otherUsers[2],
        lastMessage: 'Your vote on PIP-8 has been confirmed.',
        time: '30m'
    },
    {
        ...otherUsers[1],
        lastMessage: 'The new DApp is live, check it out on Pharos.',
        time: '15m'
    }
];

export const mockMessages = [
    { id: 1, ...otherUsers[0], text: 'GM! Just saw your post on PIP-8, great points.', time: '1h', self: false },
    { id: 2, ...mockUser, text: 'Thanks! Appreciate the feedback.', time: '58m', self: true },
];
