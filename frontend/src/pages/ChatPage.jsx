import { useEffect, useRef, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams, useNavigate } from 'react-router-dom';
import {
  fetchMyChats, fetchOrCreateChat, fetchMessages, sendMessage,
  setActiveChat,
} from '../redux/slices/chatSlice.js';
import { formatDistanceToNow, format } from 'date-fns';
import {
  HiPaperAirplane, HiPhotograph, HiArrowLeft, HiDotsVertical,
  HiSearch, HiX, HiEmojiHappy,
} from 'react-icons/hi';
import { joinChat, leaveChat, emitTyping, emitStopTyping } from '../services/socket.js';
import api from '../services/api.js';
import EmojiPicker from 'emoji-picker-react';
import toast from 'react-hot-toast';

function Avatar({ user, size = 'sm', showOnline, isOnline }) {
  const s = size === 'sm' ? 'w-10 h-10' : 'w-12 h-12';
  return (
    <div className={`${s} rounded-full overflow-hidden flex-shrink-0 relative`}>
      {user?.avatar?.url
        ? <img src={user.avatar.url} alt="" className="w-full h-full object-cover" />
        : <div className="w-full h-full bg-gradient-to-br from-brand-400 to-purple-500 flex items-center justify-center text-white font-bold">
            {user?.username?.[0]?.toUpperCase()}
          </div>
      }
      {showOnline && (
        <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-slate-800 ${isOnline ? 'bg-green-400' : 'bg-slate-300'}`} />
      )}
    </div>
  );
}

export default function ChatPage() {
  const { userId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user: currentUser } = useSelector(s => s.auth);
  const { chats, activeChat, messages, loading, onlineUsers, typingUsers } = useSelector(s => s.chat);
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [sending, setSending] = useState(false);
  const [showSidebar, setShowSidebar] = useState(!userId);
  const bottomRef = useRef();
  const fileRef = useRef();
  const typingTimer = useRef();
  const inputRef = useRef();

  useEffect(() => { dispatch(fetchMyChats()); }, []);

  useEffect(() => {
    if (userId) {
      dispatch(fetchOrCreateChat(userId));
      setShowSidebar(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!activeChat) return;
    joinChat(activeChat._id);
    dispatch(fetchMessages({ chatId: activeChat._id, page: 1 }));
    return () => leaveChat(activeChat._id);
  }, [activeChat?._id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages[activeChat?._id]?.length]);

  const handleTyping = () => {
    if (!activeChat) return;
    emitTyping(activeChat._id, currentUser._id, currentUser.username);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => emitStopTyping(activeChat._id, currentUser._id), 2000);
  };

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setImageFile(f);
    const r = new FileReader();
    r.onloadend = () => setImagePreview(r.result);
    r.readAsDataURL(f);
  };

  const handleSend = async () => {
    if (!text.trim() && !imageFile) return;
    if (!activeChat) return;
    setSending(true);
    try {
      const fd = new FormData();
      if (text.trim()) fd.append('text', text.trim());
      if (imageFile) fd.append('image', imageFile);
      await dispatch(sendMessage({ chatId: activeChat._id, formData: fd })).unwrap();
      setText('');
      setImageFile(null);
      setImagePreview(null);
      setShowEmoji(false);
      emitStopTyping(activeChat._id, currentUser._id);
    } catch { toast.error('Failed to send message'); } finally { setSending(false); }
  };

  const onEmojiClick = (emojiData) => {
    setText(prev => prev + emojiData.emoji);
    inputRef.current?.focus();
  };

  const getOtherParticipant = (chat) => chat?.participants?.find(p => p._id !== currentUser._id);

  const chatMessages = messages[activeChat?._id] || [];
  const otherUser = getOtherParticipant(activeChat);
  const isOtherOnline = onlineUsers.includes(otherUser?._id);
  const currentTypers = activeChat ? Object.values(typingUsers[activeChat._id] || {}).filter(u => u !== currentUser.username) : [];

  const handleSelectChat = (chat) => {
    dispatch(setActiveChat(chat));
    setShowSidebar(false);
    navigate('/chat');
  };

  return (
    <div className="flex h-[calc(100vh-7rem)] md:h-[calc(100vh-2rem)] -mx-4 -my-6">
      {/* Chats List Sidebar */}
      <div className={`${showSidebar ? 'flex' : 'hidden md:flex'} flex-col w-full md:w-80 bg-white dark:bg-slate-800 border-r border-slate-100 dark:border-slate-700 flex-shrink-0`}>
        <div className="p-4 border-b border-slate-100 dark:border-slate-700">
          <h2 className="font-black text-slate-900 dark:text-white text-lg">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {chats.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
              <div className="w-16 h-16 bg-brand-50 dark:bg-brand-900/10 rounded-full flex items-center justify-center mb-3">
                <HiPaperAirplane className="text-2xl text-brand-400 rotate-45" />
              </div>
              <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">No conversations yet</p>
              <p className="text-sm text-slate-400">Visit a profile to start chatting</p>
            </div>
          ) : (
            chats.map(chat => {
              const other = getOtherParticipant(chat);
              const isOnline = onlineUsers.includes(other?._id);
              const isActive = activeChat?._id === chat._id;
              return (
                <div
                  key={chat._id}
                  onClick={() => handleSelectChat(chat)}
                  className={`flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${isActive ? 'bg-brand-50 dark:bg-brand-900/10 border-r-2 border-brand-500' : ''}`}
                >
                  <Avatar user={other} showOnline isOnline={isOnline} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{other?.fullName || other?.username}</p>
                      {chat.lastMessage?.createdAt && (
                        <p className="text-xs text-slate-400 flex-shrink-0 ml-2">
                          {formatDistanceToNow(new Date(chat.lastMessage.createdAt), { addSuffix: false })}
                        </p>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {chat.lastMessage?.isDeleted
                        ? 'Message deleted'
                        : chat.lastMessage?.text || (chat.lastMessage?.image ? '📷 Image' : 'No messages yet')}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Window */}
      <div className={`${!showSidebar ? 'flex' : 'hidden md:flex'} flex-1 flex-col bg-slate-50 dark:bg-slate-900`}>
        {!activeChat ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6">
            <div className="w-20 h-20 bg-brand-50 dark:bg-brand-900/10 rounded-full flex items-center justify-center mb-4">
              <HiPaperAirplane className="text-3xl text-brand-400 rotate-45" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-xl mb-2">Your Messages</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Select a conversation to start messaging</p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 px-4 py-3 flex items-center gap-3">
              <button onClick={() => setShowSidebar(true)} className="md:hidden p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500">
                <HiArrowLeft className="text-lg" />
              </button>
              <Avatar user={otherUser} showOnline isOnline={isOtherOnline} />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-900 dark:text-white truncate">{otherUser?.fullName || otherUser?.username}</p>
                <p className={`text-xs font-medium ${isOtherOnline ? 'text-green-500' : 'text-slate-400'}`}>
                  {isOtherOnline ? 'Online' : 'Offline'}
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loading && chatMessages.length === 0 && (
                <div className="flex justify-center py-8">
                  <div className="w-8 h-8 border-2 border-brand-400 border-t-transparent rounded-full animate-spin" />
                </div>
              )}

              {chatMessages.map((msg, i) => {
                const isMine = msg.sender?._id === currentUser._id || msg.sender === currentUser._id;
                const showDate = i === 0 || new Date(msg.createdAt).toDateString() !== new Date(chatMessages[i - 1]?.createdAt).toDateString();

                return (
                  <div key={msg._id}>
                    {showDate && (
                      <div className="text-center my-3">
                        <span className="text-xs text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
                          {format(new Date(msg.createdAt), 'MMM d, yyyy')}
                        </span>
                      </div>
                    )}
                    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'} items-end gap-2`}>
                      {!isMine && <Avatar user={msg.sender} size="xs" />}
                      <div className={`max-w-[70%] space-y-1 ${isMine ? 'items-end' : 'items-start'} flex flex-col`}>
                        {msg.image?.url && !msg.isDeleted && (
                          <img src={msg.image.url} alt="" className="rounded-2xl max-w-48 object-cover shadow-sm" />
                        )}
                        {msg.text && (
                          <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                            msg.isDeleted
                              ? 'bg-slate-100 dark:bg-slate-700 text-slate-400 italic'
                              : isMine
                              ? 'bg-gradient-to-br from-brand-500 to-purple-500 text-white rounded-br-md'
                              : 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-md'
                          }`}>
                            {msg.text}
                          </div>
                        )}
                        <p className="text-xs text-slate-400 px-1">{format(new Date(msg.createdAt), 'HH:mm')}</p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {currentTypers.length > 0 && (
                <div className="flex items-end gap-2">
                  <Avatar user={otherUser} size="xs" />
                  <div className="bg-white dark:bg-slate-700 px-4 py-3 rounded-2xl rounded-bl-md shadow-sm">
                    <div className="flex gap-1 items-center">
                      {[0, 0.2, 0.4].map(d => (
                        <div key={d} className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: `${d}s` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Image Preview */}
            {imagePreview && (
              <div className="px-4 py-2 bg-white dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700">
                <div className="relative inline-block">
                  <img src={imagePreview} alt="" className="h-20 rounded-xl object-cover" />
                  <button onClick={() => { setImageFile(null); setImagePreview(null); }} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5">
                    <HiX className="text-xs" />
                  </button>
                </div>
              </div>
            )}

            {/* Emoji Picker */}
            {showEmoji && (
              <div className="absolute bottom-20 left-4 z-20">
                <EmojiPicker onEmojiClick={onEmojiClick} theme={document.documentElement.classList.contains('dark') ? 'dark' : 'light'} height={350} />
              </div>
            )}

            {/* Input Bar */}
            <div className="bg-white dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700 px-4 py-3">
              <div className="flex items-center gap-2">
                <button onClick={() => setShowEmoji(!showEmoji)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-brand-500 transition-colors flex-shrink-0">
                  <HiEmojiHappy className="text-xl" />
                </button>
                <button onClick={() => fileRef.current?.click()} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-brand-500 transition-colors flex-shrink-0">
                  <HiPhotograph className="text-xl" />
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

                <input
                  ref={inputRef}
                  value={text}
                  onChange={e => { setText(e.target.value); handleTyping(); }}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                  placeholder="Type a message..."
                  className="flex-1 bg-slate-50 dark:bg-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-400 transition-all"
                />

                <button
                  onClick={handleSend}
                  disabled={sending || (!text.trim() && !imageFile)}
                  className="p-2.5 bg-gradient-to-br from-brand-500 to-purple-500 text-white rounded-xl hover:opacity-90 disabled:opacity-40 transition-all active:scale-95 flex-shrink-0"
                >
                  {sending
                    ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    : <HiPaperAirplane className="text-lg rotate-90" />
                  }
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
