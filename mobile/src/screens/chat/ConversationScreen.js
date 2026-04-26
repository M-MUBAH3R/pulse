import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Alert, Modal } from 'react-native';
import { COLORS, SIZES, REACTIONS } from '../../utils/constants';
import { getMessages, sendMessage as sendMessageAPI } from '../../api/chats';
import { getSocket, sendSocketMessage, startTyping, stopTyping, markAsRead, joinChat } from '../../services/socketService';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../../components/Avatar';

const ConversationScreen = ({ route, navigation }) => {
  const { chatId, chatName, chatAvatar, chatType, isOnline } = route.params;
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [typingUsers, setTypingUsers] = useState([]);
  const [replyTo, setReplyTo] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showReactions, setShowReactions] = useState(false);
  const flatListRef = useRef();
  const typingTimeout = useRef();

  const loadMessages = useCallback(async () => {
    try {
      const response = await getMessages(chatId);
      setMessages(response.messages || []);
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  }, [chatId]);

  useEffect(() => {
    loadMessages();
    joinChat(chatId);
    markAsRead(chatId);

    const socket = getSocket();
    if (socket) {
      socket.on('message:new', (message) => {
        if (message.chatId === chatId) {
          setMessages((prev) => [...prev, message]);
          markAsRead(chatId);
        }
      });
      socket.on('message:edited', (message) => {
        setMessages((prev) => prev.map(m => m.id === message.id ? { ...m, ...message } : m));
      });
      socket.on('message:deleted', ({ messageId }) => {
        setMessages((prev) => prev.map(m => m.id === messageId ? { ...m, deletedForEveryone: true, content: 'This message was deleted' } : m));
      });
      socket.on('message:reaction', ({ messageId, userId: reactUserId, userName, emoji, action }) => {
        setMessages((prev) => prev.map(m => {
          if (m.id !== messageId) return m;
          const reactions = [...(m.reactions || [])];
          if (action === 'added') {
            reactions.push({ emoji, userId: reactUserId, User: { name: userName } });
          } else {
            const idx = reactions.findIndex(r => r.emoji === emoji && r.userId === reactUserId);
            if (idx > -1) reactions.splice(idx, 1);
          }
          return { ...m, reactions };
        }));
      });
      socket.on('typing:start', ({ chatId: cId, userName }) => {
        if (cId === chatId) {
          setTypingUsers((prev) => [...new Set([...prev, userName])]);
        }
      });
      socket.on('typing:stop', ({ chatId: cId, userId: uid }) => {
        if (cId === chatId) {
          setTypingUsers((prev) => prev.filter((_, i) => i !== 0));
        }
      });
    }

    return () => {
      if (socket) {
        socket.off('message:new');
        socket.off('message:edited');
        socket.off('message:deleted');
        socket.off('message:reaction');
        socket.off('typing:start');
        socket.off('typing:stop');
      }
    };
  }, [chatId, loadMessages]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    const options = {};
    if (replyTo) options.replyToId = replyTo.id;

    sendSocketMessage(chatId, inputText.trim(), 'text', options);
    setInputText('');
    setReplyTo(null);
  };

  const handleTyping = (text) => {
    setInputText(text);
    if (text.length > 0) {
      startTyping(chatId);
      clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => stopTyping(chatId), 2000);
    } else {
      stopTyping(chatId);
    }
  };

  const handleLongPress = (message) => {
    if (message.type === 'system') return;
    setSelectedMessage(message);
    setShowReactions(true);
  };

  const handleReaction = (emoji) => {
    if (selectedMessage) {
      const socket = getSocket();
      if (socket) {
        socket.emit('message:react', { messageId: selectedMessage.id, emoji });
      }
    }
    setShowReactions(false);
    setSelectedMessage(null);
  };

  const handleMessageAction = (action) => {
    const socket = getSocket();
    if (!socket || !selectedMessage) return;

    switch (action) {
      case 'reply':
        setReplyTo(selectedMessage);
        break;
      case 'edit':
        if (selectedMessage.senderId === user.id) {
          Alert.prompt('Edit Message', '', (text) => {
            if (text) socket.emit('message:edit', { messageId: selectedMessage.id, content: text });
          }, 'plain-text', selectedMessage.content);
        }
        break;
      case 'delete':
        Alert.alert('Delete Message', 'Choose an option', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete for me', onPress: () => socket.emit('message:delete', { messageId: selectedMessage.id, forEveryone: false }) },
          ...(selectedMessage.senderId === user.id ? [
            { text: 'Delete for everyone', style: 'destructive', onPress: () => socket.emit('message:delete', { messageId: selectedMessage.id, forEveryone: true }) },
          ] : []),
        ]);
        break;
      case 'forward':
        Alert.alert('Forward', 'Select a chat to forward this message (coming soon)');
        break;
    }
    setShowReactions(false);
    setSelectedMessage(null);
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'read': return { text: '✓✓', color: COLORS.read };
      case 'delivered': return { text: '✓✓', color: COLORS.sent };
      default: return { text: '✓', color: COLORS.sent };
    }
  };

  const renderMessage = ({ item }) => {
    if (item.type === 'system') {
      return (
        <View style={styles.systemMessage}>
          <Text style={styles.systemText}>{item.content}</Text>
        </View>
      );
    }

    if (item.deletedForEveryone) {
      return (
        <View style={[styles.messageBubble, item.senderId === user?.id ? styles.myMessage : styles.theirMessage]}>
          <Text style={styles.deletedText}>🚫 This message was deleted</Text>
        </View>
      );
    }

    const isMine = item.senderId === user?.id;
    const status = getStatusIcon(item.status);

    return (
      <TouchableOpacity
        onLongPress={() => handleLongPress(item)}
        style={[styles.messageBubble, isMine ? styles.myMessage : styles.theirMessage]}
      >
        {!isMine && chatType === 'group' && (
          <Text style={styles.senderName}>{item.sender?.name}</Text>
        )}

        {/* Reply preview */}
        {item.replyTo && (
          <View style={styles.replyPreview}>
            <Text style={styles.replyName}>{item.replyTo.sender?.name}</Text>
            <Text style={styles.replyText} numberOfLines={1}>{item.replyTo.content}</Text>
          </View>
        )}

        {item.isForwarded && (
          <Text style={styles.forwardedLabel}>Forwarded</Text>
        )}

        <Text style={[styles.messageText, isMine ? styles.myText : styles.theirText]}>
          {item.content}
        </Text>

        <View style={styles.messageFooter}>
          {item.isEdited && <Text style={[styles.editedLabel, isMine && { color: 'rgba(255,255,255,0.6)' }]}>edited</Text>}
          <Text style={[styles.messageTime, isMine && styles.myTime]}>
            {formatTime(item.createdAt)}
          </Text>
          {isMine && (
            <Text style={[styles.statusIcon, { color: status.color }]}>{status.text}</Text>
          )}
        </View>

        {/* Reactions */}
        {item.reactions && item.reactions.length > 0 && (
          <View style={styles.reactionsContainer}>
            {[...new Set(item.reactions.map(r => r.emoji))].map((emoji) => {
              const count = item.reactions.filter(r => r.emoji === emoji).length;
              return (
                <View key={emoji} style={styles.reactionBubble}>
                  <Text style={styles.reactionEmoji}>{emoji}</Text>
                  {count > 1 && <Text style={styles.reactionCount}>{count}</Text>}
                </View>
              );
            })}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>{'<'}</Text>
        </TouchableOpacity>
        <Avatar name={chatName} uri={chatAvatar} size={40} showOnline isOnline={isOnline} />
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>{chatName}</Text>
          {typingUsers.length > 0 ? (
            <Text style={styles.typingText}>{typingUsers.join(', ')} typing...</Text>
          ) : (
            <Text style={styles.headerStatus}>
              {isOnline ? 'Online' : chatType === 'group' ? 'Group' : 'Offline'}
            </Text>
          )}
        </View>
        <TouchableOpacity style={styles.headerAction}>
          <Text style={styles.headerActionText}>📞</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.headerAction}>
          <Text style={styles.headerActionText}>📹</Text>
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
      />

      {/* Reply bar */}
      {replyTo && (
        <View style={styles.replyBar}>
          <View style={styles.replyBarContent}>
            <Text style={styles.replyBarName}>{replyTo.sender?.name}</Text>
            <Text style={styles.replyBarText} numberOfLines={1}>{replyTo.content}</Text>
          </View>
          <TouchableOpacity onPress={() => setReplyTo(null)}>
            <Text style={styles.replyBarClose}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Input */}
      <View style={styles.inputBar}>
        <TouchableOpacity style={styles.attachBtn}>
          <Text style={styles.attachIcon}>+</Text>
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          value={inputText}
          onChangeText={handleTyping}
          multiline
          maxLength={5000}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={handleSend} disabled={!inputText.trim()}>
          <Text style={[styles.sendIcon, inputText.trim() && styles.sendActive]}>➤</Text>
        </TouchableOpacity>
      </View>

      {/* Reaction picker modal */}
      <Modal visible={showReactions} transparent animationType="fade">
        <TouchableOpacity style={styles.reactionOverlay} onPress={() => setShowReactions(false)} activeOpacity={1}>
          <View style={styles.reactionPicker}>
            <View style={styles.reactionRow}>
              {REACTIONS.map((emoji) => (
                <TouchableOpacity key={emoji} style={styles.reactionOption} onPress={() => handleReaction(emoji)}>
                  <Text style={styles.reactionOptionText}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.actionDivider} />
            <TouchableOpacity style={styles.actionItem} onPress={() => handleMessageAction('reply')}>
              <Text style={styles.actionText}>↩ Reply</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionItem} onPress={() => handleMessageAction('forward')}>
              <Text style={styles.actionText}>↗ Forward</Text>
            </TouchableOpacity>
            {selectedMessage?.senderId === user?.id && (
              <TouchableOpacity style={styles.actionItem} onPress={() => handleMessageAction('edit')}>
                <Text style={styles.actionText}>✏ Edit</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.actionItem} onPress={() => handleMessageAction('delete')}>
              <Text style={[styles.actionText, { color: COLORS.error }]}>🗑 Delete</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ECE5DD' },
  header: { flexDirection: 'row', alignItems: 'center', padding: SIZES.paddingMd, paddingTop: 50, backgroundColor: COLORS.primary },
  backBtn: { marginRight: 8 },
  backText: { color: COLORS.white, fontSize: 24, fontWeight: 'bold' },
  headerInfo: { flex: 1, marginLeft: 10 },
  headerName: { color: COLORS.white, fontSize: SIZES.lg, fontWeight: '600' },
  headerStatus: { color: 'rgba(255,255,255,0.7)', fontSize: SIZES.sm },
  typingText: { color: COLORS.secondary, fontSize: SIZES.sm, fontStyle: 'italic' },
  headerAction: { marginLeft: 12 },
  headerActionText: { fontSize: 20 },
  messagesList: { padding: SIZES.paddingMd, paddingBottom: 4 },
  systemMessage: { alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginVertical: 8 },
  systemText: { color: COLORS.textSecondary, fontSize: SIZES.sm },
  messageBubble: { maxWidth: '80%', padding: 10, borderRadius: 12, marginBottom: 6 },
  myMessage: { alignSelf: 'flex-end', backgroundColor: COLORS.chatBubbleMine, borderBottomRightRadius: 4 },
  theirMessage: { alignSelf: 'flex-start', backgroundColor: COLORS.chatBubbleTheirs, borderBottomLeftRadius: 4 },
  senderName: { fontSize: SIZES.sm, fontWeight: '600', color: COLORS.primary, marginBottom: 2 },
  replyPreview: { backgroundColor: 'rgba(0,0,0,0.1)', borderLeftWidth: 3, borderLeftColor: COLORS.primary, borderRadius: 4, padding: 6, marginBottom: 4 },
  replyName: { fontSize: SIZES.xs, fontWeight: '600', color: COLORS.primary },
  replyText: { fontSize: SIZES.sm, color: COLORS.textSecondary },
  forwardedLabel: { fontSize: SIZES.xs, fontStyle: 'italic', color: 'rgba(0,0,0,0.4)', marginBottom: 2 },
  messageText: { fontSize: SIZES.lg, lineHeight: 22 },
  myText: { color: COLORS.white },
  theirText: { color: COLORS.text },
  deletedText: { fontSize: SIZES.md, fontStyle: 'italic', color: COLORS.textSecondary },
  messageFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 4, gap: 4 },
  editedLabel: { fontSize: SIZES.xs, color: COLORS.textLight, fontStyle: 'italic' },
  messageTime: { fontSize: SIZES.xs, color: COLORS.textLight },
  myTime: { color: 'rgba(255,255,255,0.7)' },
  statusIcon: { fontSize: SIZES.xs },
  reactionsContainer: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4, gap: 4 },
  reactionBubble: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.08)', borderRadius: 12, paddingHorizontal: 6, paddingVertical: 2 },
  reactionEmoji: { fontSize: 14 },
  reactionCount: { fontSize: SIZES.xs, marginLeft: 2, color: COLORS.textSecondary },
  replyBar: { flexDirection: 'row', alignItems: 'center', padding: SIZES.paddingSm, backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border },
  replyBarContent: { flex: 1, borderLeftWidth: 3, borderLeftColor: COLORS.primary, paddingLeft: 8 },
  replyBarName: { fontSize: SIZES.sm, fontWeight: '600', color: COLORS.primary },
  replyBarText: { fontSize: SIZES.sm, color: COLORS.textSecondary },
  replyBarClose: { fontSize: 18, color: COLORS.textSecondary, padding: 8 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', padding: SIZES.paddingSm, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.border },
  attachBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surface, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  attachIcon: { fontSize: 22, color: COLORS.primary },
  input: { flex: 1, backgroundColor: COLORS.surface, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: SIZES.lg, maxHeight: 120 },
  sendBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  sendIcon: { fontSize: 22, color: COLORS.textLight },
  sendActive: { color: COLORS.primary },
  reactionOverlay: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'center', alignItems: 'center' },
  reactionPicker: { backgroundColor: COLORS.white, borderRadius: SIZES.radiusMd, width: '85%', overflow: 'hidden' },
  reactionRow: { flexDirection: 'row', justifyContent: 'space-around', padding: SIZES.paddingMd },
  reactionOption: { padding: 8 },
  reactionOptionText: { fontSize: 28 },
  actionDivider: { height: 1, backgroundColor: COLORS.border },
  actionItem: { padding: SIZES.paddingMd, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  actionText: { fontSize: SIZES.lg, color: COLORS.text },
});

export default ConversationScreen;
