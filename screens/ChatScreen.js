import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  FlatList,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Button,
} from "react-native";
import { useAuth } from "../hooks/useAuth";
import apiClient from "../api/client";
import socket from "../socket/socket";

const ChatScreen = ({ route, navigation }) => {
  const { recipient } = route.params;
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [conversationId, setConversationId] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const { user } = useAuth();
  const typingTimeout = useRef(null);

  useEffect(() => {
    navigation.setOptions({ title: recipient.username });
    const getConversation = async () => {
      try {
        const response = await apiClient.get(`/conversations/${recipient._id}`);
        setMessages(response.data.messages);
        setConversationId(response.data.conversationId);
      } catch (error) {
        console.error("Failed to fetch conversation:", error);
      }
    };
    getConversation();
  }, [recipient, navigation]);

  useEffect(() => {
    const handleNewMessage = (message) => {
      if (message.conversationId === conversationId) {
        setMessages((prev) => [...prev, message]);
      }
    };
    const handleTypingStart = ({ userId }) => {
      if (userId === recipient._id) setIsTyping(true);
    };
    const handleTypingStop = ({ userId }) => {
      if (userId === recipient._id) setIsTyping(false);
    };

    socket.on("message:new", handleNewMessage);
    socket.on("typing:start", handleTypingStart);
    socket.on("typing:stop", handleTypingStop);

    return () => {
      socket.off("message:new", handleNewMessage);
      socket.off("typing:start", handleTypingStart);
      socket.off("typing:stop", handleTypingStop);
    };
  }, [conversationId, recipient._id]);

  const handleSend = () => {
    if (text.trim() && conversationId) {
      const messageData = {
        conversationId,
        senderId: user.userId,
        recipientId: recipient._id,
        text,
      };
      socket.emit("message:send", messageData);
      setMessages((prev) => [
        ...prev,
        {
          ...messageData,
          _id: Math.random().toString(),
          createdAt: new Date().toISOString(),
        },
      ]);
      setText("");
      if (typingTimeout.current) clearTimeout(typingTimeout.current);
      socket.emit("typing:stop", {
        senderId: user.userId,
        recipientId: recipient._id,
      });
    }
  };

  const handleTyping = (inputText) => {
    setText(inputText);
    if (!typingTimeout.current) {
      socket.emit("typing:start", {
        senderId: user.userId,
        recipientId: recipient._id,
      });
    } else {
      clearTimeout(typingTimeout.current);
    }
    typingTimeout.current = setTimeout(() => {
      socket.emit("typing:stop", {
        senderId: user.userId,
        recipientId: recipient._id,
      });
      typingTimeout.current = null;
    }, 3000);
  };

  const renderMessage = ({ item }) => {
    const isMyMessage = item.senderId === user.userId;
    return (
      <View
        style={[
          styles.messageRow,
          isMyMessage ? styles.myMessageRow : styles.theirMessageRow,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            isMyMessage ? styles.myMessageBubble : styles.theirMessageBubble,
          ]}
        >
          <Text
            style={isMyMessage ? styles.myMessageText : styles.theirMessageText}
          >
            {item.text}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={90}
      >
        <FlatList
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item._id.toString()}
          contentContainerStyle={styles.messagesContainer}
          inverted
        />
        {isTyping && (
          <Text style={styles.typingIndicator}>
            {recipient.username} is typing...
          </Text>
        )}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={handleTyping}
            placeholder="Type a message..."
          />
          <Button title="Send" onPress={handleSend} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// Styles for ChatScreen
const chatStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },
  messagesContainer: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    flexDirection: "column-reverse",
  },
  messageRow: { flexDirection: "row", marginVertical: 5 },
  myMessageRow: { justifyContent: "flex-end" },
  theirMessageRow: { justifyContent: "flex-start" },
  messageBubble: { borderRadius: 20, padding: 10, maxWidth: "75%" },
  myMessageBubble: { backgroundColor: "#007AFF" },
  theirMessageBubble: { backgroundColor: "#E5E5EA" },
  myMessageText: { color: "white" },
  theirMessageText: { color: "black" },
  inputContainer: {
    flexDirection: "row",
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: "#ddd",
    backgroundColor: "white",
  },
  input: {
    flex: 1,
    backgroundColor: "#E5E5EA",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 10,
  },
  typingIndicator: {
    paddingHorizontal: 15,
    paddingBottom: 5,
    fontStyle: "italic",
    color: "gray",
  },
});
// Re-assigning to avoid conflict
const styles = chatStyles;

export default ChatScreen;
