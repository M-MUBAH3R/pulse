import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import Avatar from '../../components/Avatar';
import { getMessages } from '../../api/chats';
import { getSocket, sendSocketMessage, startTyping, stopTyping, markAsRead } from '../../services/socketService';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SIZES } from '../../utils/constants';

const ConversationScreen = ({ route, navigation }) => {
  const { chatId, chatName, chatType } = route.params;
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(null);
  const flatListRef = useRef();
  const typingTimeout = useRef();

  useEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <View style={styles.headerTitle}>
          <Avatar name={chatName} size={32} />
          <View style={styles.headerInfo}>
            <Text style={styles.headerName}>{chatName}</Text>
            {typing && (
              <Text style={styles.headerTyping}>{typing} is typing...</Text>
            )}
          </View>
        </View>
      ),
    });
  }, [chatName, typing, navigation]);

  const loadMessages = useCallback(async () => {
    try {
      const result = await getMessages(chatId);
      setMessages(result.messages);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  }, [chatId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleNewMessage = (data) => {
      if (data.message.chatId === chatId) {
        setMessages(prev => [...prev, data.message]);
        markAsRead(chatId, data.message.id);
      }
    };

    const handleTypingStart = (data) => {
      if (data.chatId === chatId && data.userId !== user?.id) {
        setTyping(data.userName);
      }
    };

    const handleTypingStop = (data) => {
      if (data.chatId === chatId) {
        setTyping(null);
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
    };
  }, [chatId, user]);

  const handleSend = () => {
    if (!input.trim()) return;

    sendSocketMessage(chatId, input.trim(), 'text');
    setInput('');
    stopTyping(chatId);
  };

  const handleInputChange = (text) => {
    setInput(text);

    if (text) {
      startTyping(chatId);
      clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => {
        stopTyping(chatId);
      }, 2000);
    } else {
      stopTyping(chatId);
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isMyMessage = (msg) => msg.senderId === user?.id;

  const renderMessage = ({ item, index }) => {
    const isMine = isMyMessage(item);
    const showAvatar = !isMine && chatType === 'group' &&
      (index === 0 || messages[index - 1]?.senderId !== item.senderId);

    if (item.type === 'payment') {
      return (
        <View style={styles.paymentMessage}>
          <View style={styles.paymentCard}>
            <Text style={styles.paymentIcon}>💰</Text>
            <Text style={styles.paymentText}>
              {isMine ? 'You sent' : `${item.sender?.name || 'Someone'} sent`}
              {' '}<Text style={styles.paymentAmount}>${item.metadata?.amount}</Text>
            </Text>
            {item.content && (
              <Text style={styles.paymentNote}>{item.content}</Text>
            )}
            <Text style={styles.paymentTime}>{formatTime(item.createdAt)}</Text>
          </View>
        </View>
      );
    }

    return (
      <View style={[styles.messageRow, isMine && styles.messageRowRight]}>
        {showAvatar && (
          <Avatar name={item.sender?.name || '?'} size={28} />
        )}
        {!showAvatar && !isMine && chatType === 'group' && (
          <View style={{ width: 28 }} />
        )}
        <View style={[
          styles.messageBubble,
          isMine ? styles.myMessage : styles.theirMessage,
        ]}>
          {showAvatar && chatType === 'group' && (
            <Text style={styles.senderName}>{item.sender?.name}</Text>
          )}
          <Text style={[
            styles.messageText,
            isMine && styles.myMessageText,
          ]}>
            {item.content}
          </Text>
          <View style={styles.messageFooter}>
            <Text style={[
              styles.messageTime,
              isMine && styles.myMessageTime,
            ]}>
              {formatTime(item.createdAt)}
            </Text>
            {isMine && (
              <Text style={styles.messageStatus}>
                {item.status === 'read' ? '✓✓' : item.status === 'delivered' ? '✓✓' : '✓'}
              </Text>
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderDateSeparator = (date) => (
    <View style={styles.dateSeparator}>
      <Text style={styles.dateText}>{date}</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
      />

      {typing && (
        <View style={styles.typingIndicator}>
          <Text style={styles.typingText}>{typing} is typing...</Text>
        </View>
      )}

      <View style={styles.inputContainer}>
        <TouchableOpacity style={styles.attachButton}>
          <Text style={styles.attachIcon}>+</Text>
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={handleInputChange}
          placeholder="Message"
          placeholderTextColor={COLORS.textLight}
          multiline
          maxLength={5000}
        />
        <TouchableOpacity
          style={[styles.sendButton, !input.trim() && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!input.trim()}
        >
          <Text style={styles.sendIcon}>▶</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerInfo: {
    marginLeft: 10,
  },
  headerName: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
  },
  headerTyping: {
    fontSize: SIZES.xs,
    color: COLORS.primary,
  },
  messageList: {
    paddingHorizontal: SIZES.padding,
    paddingVertical: 8,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 4,
    alignItems: 'flex-end',
    gap: 6,
  },
  messageRowRight: {
    justifyContent: 'flex-end',
  },
  messageBubble: {
    maxWidth: '75%',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
  },
  myMessage: {
    backgroundColor: COLORS.chatBubbleSent,
    borderBottomRightRadius: 4,
  },
  theirMessage: {
    backgroundColor: COLORS.chatBubbleReceived,
    borderBottomLeftRadius: 4,
  },
  senderName: {
    fontSize: SIZES.xs,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 2,
  },
  messageText: {
    fontSize: SIZES.base,
    color: COLORS.text,
    lineHeight: 20,
  },
  myMessageText: {
    color: COLORS.white,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 2,
    gap: 4,
  },
  messageTime: {
    fontSize: 10,
    color: COLORS.textLight,
  },
  myMessageTime: {
    color: 'rgba(255,255,255,0.7)',
  },
  messageStatus: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.7)',
  },
  paymentMessage: {
    alignItems: 'center',
    marginVertical: 8,
  },
  paymentCard: {
    backgroundColor: COLORS.backgroundDark,
    borderRadius: SIZES.borderRadius,
    padding: 16,
    alignItems: 'center',
    width: '70%',
  },
  paymentIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  paymentText: {
    fontSize: SIZES.md,
    color: COLORS.text,
  },
  paymentAmount: {
    fontWeight: '700',
    color: COLORS.primary,
    fontSize: SIZES.lg,
  },
  paymentNote: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  paymentTime: {
    fontSize: SIZES.xs,
    color: COLORS.textLight,
    marginTop: 8,
  },
  dateSeparator: {
    alignItems: 'center',
    marginVertical: 16,
  },
  dateText: {
    fontSize: SIZES.xs,
    color: COLORS.textLight,
    backgroundColor: COLORS.backgroundDark,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
  },
  typingIndicator: {
    paddingHorizontal: SIZES.padding,
    paddingVertical: 4,
  },
  typingText: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: COLORS.background,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
  },
  attachButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.backgroundDark,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  attachIcon: {
    fontSize: 22,
    color: COLORS.textSecondary,
    fontWeight: '300',
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.backgroundDark,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: SIZES.base,
    color: COLORS.text,
    maxHeight: 100,
    marginRight: 8,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.backgroundDark,
  },
  sendIcon: {
    fontSize: 14,
    color: COLORS.white,
  },
});

export default ConversationScreen;
