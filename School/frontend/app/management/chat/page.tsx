"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Send,
  Paperclip,
  ImageIcon,
  Mic,
  Search,
  MoreVertical,
  Phone,
  Video,
  Users,
  Bot,
  Shield,
  UserPlus,
  X,
  ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

// Sample data for contacts
const contacts = [
  {
    id: 1,
    name: "Subhan Gill",
    role: "Student",
    avatar: "/blank-slate-social.png",
    lastMessage: "Hello teacher, I have a question about the assignment",
    time: "10:30 AM",
    unread: 2,
  },
  {
    id: 2,
    name: "Sara Tendulkar",
    role: "Student",
    avatar: "/blank-slate-social.png",
    lastMessage: "Thank you for the feedback",
    time: "Yesterday",
    unread: 0,
  },
  {
    id: 3,
    name: "Ishan Kishan",
    role: "Student",
    avatar: "/blank-slate-social.png",
    lastMessage: "I'll submit the assignment by tomorrow",
    time: "Yesterday",
    unread: 0,
  },
  {
    id: 4,
    name: "Rajesh Kumar",
    role: "Parent",
    avatar: "/blank-slate-social.png",
    lastMessage: "Can we schedule a meeting?",
    time: "Monday",
    unread: 1,
  },
  {
    id: 5,
    name: "Priya Sharma",
    role: "Teacher",
    avatar: "/blank-slate-social.png",
    lastMessage: "Staff meeting at 3 PM",
    time: "Monday",
    unread: 0,
  },
  {
    id: 6,
    name: "Mathematics Group",
    role: "Group",
    avatar: "/blank-slate-social.png",
    lastMessage: "Veera: Don't forget to prepare for the quiz",
    time: "Sunday",
    unread: 5,
    members: 15,
  },
  {
    id: 7,
    name: "Science Project Team",
    role: "Group",
    avatar: "/blank-slate-social.png",
    lastMessage: "Sara: I've uploaded the research paper",
    time: "Last week",
    unread: 0,
    members: 8,
  },
];

// Sample data for messages
const sampleMessages = [
  {
    id: 1,
    sender: "Subhan Gill",
    text: "Hello teacher, I have a question about the assignment",
    time: "10:30 AM",
    isMe: false,
  },
  {
    id: 2,
    sender: "Me",
    text: "Sure, what's your question?",
    time: "10:32 AM",
    isMe: true,
  },
  {
    id: 3,
    sender: "Subhan Gill",
    text: "I'm not sure how to approach question 5 on the mathematics homework",
    time: "10:33 AM",
    isMe: false,
  },
  {
    id: 4,
    sender: "Me",
    text: "For question 5, you need to use the quadratic formula. Remember the formula is x = (-b ± √(b² - 4ac)) / 2a",
    time: "10:35 AM",
    isMe: true,
  },
  {
    id: 5,
    sender: "Subhan Gill",
    text: "Oh, I see! Thank you for explaining. I'll try to solve it now.",
    time: "10:36 AM",
    isMe: false,
  },
  {
    id: 6,
    sender: "Me",
    text: "No problem! Let me know if you need any further help.",
    time: "10:37 AM",
    isMe: true,
  },
  {
    id: 7,
    sender: "Subhan Gill",
    text: "I will. Also, when is the next quiz scheduled?",
    time: "10:40 AM",
    isMe: false,
  },
  {
    id: 8,
    sender: "Me",
    text: "The next quiz is scheduled for next Friday. Make sure to review chapters 5 and 6.",
    time: "10:42 AM",
    isMe: true,
  },
  {
    id: 9,
    sender: "Subhan Gill",
    text: "Got it, thank you!",
    time: "10:43 AM",
    isMe: false,
  },
];

// Sample FAQs for AI responses
const faqs = [
  {
    question: "When is the next parent-teacher meeting?",
    answer:
      "The next parent-teacher meeting is scheduled for May 15th at 4:00 PM.",
  },
  {
    question: "How do I submit an assignment?",
    answer:
      "You can submit assignments through the Assignments tab. Click on the relevant assignment and use the 'Upload' button to attach your work.",
  },
  {
    question: "What's the school holiday schedule?",
    answer:
      "The school will be closed for summer vacation from June 10th to July 15th. You can find the complete holiday schedule in the school calendar.",
  },
  {
    question: "How can I check my child's attendance?",
    answer:
      "Parents can check their child's attendance through the Student Attendance section. It shows daily attendance records and absence patterns.",
  },
  {
    question: "When are the final exams?",
    answer:
      "Final examinations will begin on May 25th and continue until June 5th. The detailed schedule is available in the Notifications section.",
  },
];

export default function ChatPage() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("direct");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedContact, setSelectedContact] = useState(contacts[0]);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState(sampleMessages);
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [showNewChatDialog, setShowNewChatDialog] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showChatOnMobile, setShowChatOnMobile] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [moderationSettings, setModerationSettings] = useState({
    filterProfanity: true,
    allowAttachments: true,
    allowGroupCreation: true,
    requireApproval: false,
    autoTranslate: false,
  });

  // Check if we're on a mobile device
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    // Initial check
    checkMobile();

    // Add event listener for window resize
    window.addEventListener("resize", checkMobile);

    // Cleanup
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const handleSignOut = () => {
    router.push("/");
  };

  const handleSendMessage = () => {
    if (message.trim() === "") return;

    const newMessage = {
      id: messages.length + 1,
      sender: "Me",
      text: message,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      isMe: true,
    };

    setMessages([...messages, newMessage]);
    setMessage("");

    // Simulate response after a short delay
    setTimeout(() => {
      // Check if message might be a FAQ
      const faqMatch = faqs.find((faq) =>
        message
          .toLowerCase()
          .includes(faq.question.toLowerCase().split(" ").slice(0, 3).join(" "))
      );

      if (faqMatch) {
        const aiResponse = {
          id: messages.length + 2,
          sender: "AI Assistant",
          text: `${faqMatch.answer} (AI-generated response)`,
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          isMe: false,
          isAI: true,
        };
        setMessages((prev) => [...prev, aiResponse]);
      } else if (selectedContact.role === "Group") {
        // Simulate a group member response
        const groupResponse = {
          id: messages.length + 2,
          sender: "Sara Tendulkar",
          text: "I have the same question too!",
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          isMe: false,
        };
        setMessages((prev) => [...prev, groupResponse]);
      }
    }, 1500);
  };

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const filteredContacts = contacts.filter((contact) => {
    if (activeTab === "direct" && contact.role === "Group") return false;
    if (activeTab === "groups" && contact.role !== "Group") return false;
    return (
      contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.role.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const handleContactSelect = (contact) => {
    setSelectedContact(contact);
    setShowChatOnMobile(true);
  };

  const handleBackToContacts = () => {
    setShowChatOnMobile(false);
  };

  // Render contact list
  const renderContactList = () => (
    <div className="flex flex-col h-full bg-[#252525] rounded-lg overflow-hidden">
      {/* Search and Tabs - Fixed */}
      <div className="p-3 border-b border-[#333]">
        <div className="relative mb-3">
          <Input
            type="text"
            placeholder="Search contacts..."
            className="pl-9 bg-[#1a1a1a] border-[#444] text-white"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        </div>
        <Tabs defaultValue="direct" onValueChange={setActiveTab}>
          <TabsList className="w-full bg-[#1a1a1a]">
            <TabsTrigger value="direct" className="flex-1">
              Direct
            </TabsTrigger>
            <TabsTrigger value="groups" className="flex-1">
              Groups
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* New Chat Button */}
      <div className="p-2">
        <Dialog open={showNewChatDialog} onOpenChange={setShowNewChatDialog}>
          <DialogTrigger asChild>
            <Button className="w-full bg-teal-600 hover:bg-teal-700 mb-2">
              <UserPlus className="h-4 w-4 mr-2" /> New Chat
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#252525] text-white border-[#444]">
            <DialogHeader>
              <DialogTitle>Start New Conversation</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="recipient">Select Recipient</Label>
                <Select>
                  <SelectTrigger className="w-full bg-teal-600 border-[#444] text-white">
                    <SelectValue placeholder="Select a recipient" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="student">Student</SelectItem>
                    <SelectItem value="parent">Parent</SelectItem>
                    <SelectItem value="teacher">Teacher</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="message">Initial Message (Optional)</Label>
                <Textarea
                  id="message"
                  placeholder="Type your message here..."
                  className="bg-[#1a1a1a] border-[#444] text-white min-h-[100px]"
                />
              </div>
              <Button className="w-full bg-teal-600 hover:bg-teal-700">
                Start Conversation
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Contacts List - Scrollable */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-2 space-y-1">
          {filteredContacts.map((contact) => (
            <button
              key={contact.id}
              className={`w-full flex items-center p-2 rounded-lg ${
                selectedContact.id === contact.id
                  ? "bg-teal-600"
                  : "hover:bg-[#333]"
              }`}
              onClick={() => handleContactSelect(contact)}
            >
              <div className="relative">
                <Avatar className="h-10 w-10">
                  <AvatarImage
                    src={contact.avatar || "/placeholder.svg"}
                    alt={contact.name}
                  />
                  <AvatarFallback className="bg-teal-600 text-white">
                    {contact.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                {contact.unread > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-green-500 text-white">
                    {contact.unread}
                  </Badge>
                )}
              </div>
              <div className="ml-3 flex-1 text-left">
                <div className="flex justify-between">
                  <span className="text-white font-medium">{contact.name}</span>
                  <span className="text-xs text-gray-400">{contact.time}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-gray-400 truncate max-w-[120px]">
                    {contact.lastMessage}
                  </span>
                  <span className="text-xs text-gray-400">{contact.role}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* AI and Settings Buttons - Fixed */}
      <div className="p-3 border-t border-[#333] flex justify-between">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={`text-white ${
                  showAIPanel ? "bg-teal-600" : "hover:bg-[#333]"
                }`}
                onClick={() => {
                  setShowAIPanel(!showAIPanel);
                  setShowSettingsPanel(false);
                }}
              >
                <Bot className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>AI Assistant</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={`text-white ${
                  showSettingsPanel ? "bg-teal-600" : "hover:bg-[#333]"
                }`}
                onClick={() => {
                  setShowSettingsPanel(!showSettingsPanel);
                  setShowAIPanel(false);
                }}
              >
                <Shield className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Moderation Settings</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );

  // Render chat area
  const renderChatArea = () => (
    <div className="flex flex-col h-full bg-[#252525] rounded-lg overflow-hidden">
      {/* Chat Header - Fixed */}
      <div className="p-3 border-b border-[#333] flex justify-between items-center">
        <div className="flex items-center">
          {isMobile && (
            <Button
              variant="ghost"
              size="icon"
              className="mr-2 text-white hover:bg-[#333]"
              onClick={handleBackToContacts}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
          )}
          <Avatar className="h-10 w-10">
            <AvatarImage
              src={selectedContact.avatar || "/placeholder.svg"}
              alt={selectedContact.name}
            />
            <AvatarFallback className="bg-teal-600 text-white">
              {selectedContact.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </AvatarFallback>
          </Avatar>
          <div className="ml-3">
            <div className="text-white font-medium">{selectedContact.name}</div>
            <div className="text-xs text-gray-400 flex items-center">
              {selectedContact.role === "Group" ? (
                <>
                  <Users className="h-3 w-3 mr-1" /> {selectedContact.members}{" "}
                  members
                </>
              ) : (
                <>{selectedContact.role}</>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-[#333]"
                >
                  <Phone className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Call</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-[#333]"
                >
                  <Video className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Video Call</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-[#333]"
                >
                  <MoreVertical className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>More Options</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* Messages - Scrollable */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.isMe ? "justify-end" : "justify-start"}`}
            >
              {!msg.isMe && (
                <Avatar className="h-8 w-8 mr-2 mt-1">
                  <AvatarFallback
                    className={`${
                      msg.isAI ? "bg-blue-500" : "bg-teal-600"
                    } text-white text-xs`}
                  >
                    {msg.isAI
                      ? "AI"
                      : msg.sender
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                  </AvatarFallback>
                </Avatar>
              )}
              <div
                className={`max-w-[70%] rounded-lg p-3 ${
                  msg.isMe
                    ? "bg-teal-600 text-white"
                    : msg.isAI
                    ? "bg-blue-600 text-white"
                    : "bg-[#333] text-white"
                }`}
              >
                {!msg.isMe && (
                  <div className="text-xs font-medium mb-1">{msg.sender}</div>
                )}
                <div>{msg.text}</div>
                <div className="text-xs opacity-70 text-right mt-1">
                  {msg.time}
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Message Input - Fixed */}
      <div className="p-3 border-t border-[#333]">
        <div className="flex items-center gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-[#333]"
                >
                  <Paperclip className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Attach File</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-[#333]"
                >
                  <ImageIcon className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Send Image</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <Input
            type="text"
            placeholder="Type a message..."
            className="flex-1 bg-[#1a1a1a] border-[#444] text-white"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSendMessage();
              }
            }}
          />

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`text-white ${
                    isRecording
                      ? "bg-red-500 hover:bg-red-600"
                      : "hover:bg-[#333]"
                  }`}
                  onClick={() => setIsRecording(!isRecording)}
                >
                  <Mic className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{isRecording ? "Stop Recording" : "Voice Message"}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <Button
            className="bg-teal-600 hover:bg-teal-700"
            onClick={handleSendMessage}
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#111827" }}>
      <div style={{ margin: 12 }}>
        {/* Main Content */}
        <main className="flex-1 flex flex-col h-[calc(100vh-60px)]">
          {isMobile ? (
            // Mobile view - keep as is
            <div className="h-full">
              {!showChatOnMobile ? renderContactList() : renderChatArea()}
            </div>
          ) : (
            // Desktop view - WhatsApp Web style
            <div className="flex h-full">
              {/* Left panel - contacts */}
              <div className="w-1/3 border-r border-[#333] flex flex-col h-full bg-[#252525]">
                {/* Fixed search and tabs section */}
                <div className="border-b border-[#333]">
                  <div className="p-3">
                    <div className="relative mb-3">
                      <Input
                        type="text"
                        placeholder="Search contacts..."
                        className="pl-9 bg-[#1a1a1a] border-[#444] text-white"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    </div>
                    <Tabs defaultValue="direct" onValueChange={setActiveTab}>
                      <TabsList className="w-full bg-[#1a1a1a]">
                        <TabsTrigger value="direct" className="flex-1">
                          Direct
                        </TabsTrigger>
                        <TabsTrigger value="groups" className="flex-1">
                          Groups
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>

                  {/* New Chat Button */}
                  <div className="px-2 pb-2">
                    <Dialog
                      open={showNewChatDialog}
                      onOpenChange={setShowNewChatDialog}
                    >
                      <DialogTrigger asChild>
                        <Button className="w-full bg-teal-600 hover:bg-teal-700">
                          <UserPlus className="h-4 w-4 mr-2" /> New Chat
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-[#252525] text-white border-[#444]">
                        <DialogHeader>
                          <DialogTitle>Start New Conversation</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label htmlFor="recipient">Select Recipient</Label>
                            <Select>
                              <SelectTrigger className="w-full bg-teal-600 border-[#444] text-white">
                                <SelectValue placeholder="Select a recipient" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="student">Student</SelectItem>
                                <SelectItem value="parent">Parent</SelectItem>
                                <SelectItem value="teacher">Teacher</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="message">
                              Initial Message (Optional)
                            </Label>
                            <Textarea
                              id="message"
                              placeholder="Type your message here..."
                              className="bg-[#1a1a1a] border-[#444] text-white min-h-[100px]"
                            />
                          </div>
                          <Button className="w-full bg-teal-600 hover:bg-teal-700">
                            Start Conversation
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>

                {/* Contacts List - Scrollable */}
                <div className="flex-1 overflow-y-auto">
                  <div className="p-2 space-y-1">
                    {filteredContacts.map((contact) => (
                      <button
                        key={contact.id}
                        className={`w-full flex items-center p-2 rounded-lg ${
                          selectedContact.id === contact.id
                            ? "bg-teal-600"
                            : "hover:bg-[#333]"
                        }`}
                        onClick={() => handleContactSelect(contact)}
                      >
                        <div className="relative">
                          <Avatar className="h-10 w-10">
                            <AvatarImage
                              src={contact.avatar || "/placeholder.svg"}
                              alt={contact.name}
                            />
                            <AvatarFallback className="bg-teal-600 text-white">
                              {contact.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          {contact.unread > 0 && (
                            <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-green-500 text-white">
                              {contact.unread}
                            </Badge>
                          )}
                        </div>
                        <div className="ml-3 flex-1 text-left">
                          <div className="flex justify-between">
                            <span className="text-white font-medium">
                              {contact.name}
                            </span>
                            <span className="text-xs text-gray-400">
                              {contact.time}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-xs text-gray-400 truncate max-w-[120px]">
                              {contact.lastMessage}
                            </span>
                            <span className="text-xs text-gray-400">
                              {contact.role}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* AI and Settings Buttons - Fixed */}
                <div className="p-3 border-t border-[#333] flex justify-between">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={`text-white ${
                            showAIPanel ? "bg-teal-600" : "hover:bg-[#333]"
                          }`}
                          onClick={() => {
                            setShowAIPanel(!showAIPanel);
                            setShowSettingsPanel(false);
                          }}
                        >
                          <Bot className="h-5 w-5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>AI Assistant</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={`text-white ${
                            showSettingsPanel
                              ? "bg-teal-600"
                              : "hover:bg-[#333]"
                          }`}
                          onClick={() => {
                            setShowSettingsPanel(!showSettingsPanel);
                            setShowAIPanel(false);
                          }}
                        >
                          <Shield className="h-5 w-5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Moderation Settings</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>

              {/* Right panel - chat area */}
              <div className="w-2/3 flex flex-col h-full bg-[#1a1a1a]">
                {/* Chat Header - Fixed */}
                <div className="p-3 border-b border-[#333] flex justify-between items-center bg-[#252525]">
                  <div className="flex items-center">
                    <Avatar className="h-10 w-10">
                      <AvatarImage
                        src={selectedContact.avatar || "/placeholder.svg"}
                        alt={selectedContact.name}
                      />
                      <AvatarFallback className="bg-teal-600 text-white">
                        {selectedContact.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="ml-3">
                      <div className="text-white font-medium">
                        {selectedContact.name}
                      </div>
                      <div className="text-xs text-gray-400 flex items-center">
                        {selectedContact.role === "Group" ? (
                          <>
                            <Users className="h-3 w-3 mr-1" />{" "}
                            {selectedContact.members} members
                          </>
                        ) : (
                          <>{selectedContact.role}</>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-white hover:bg-[#333]"
                          >
                            <Phone className="h-5 w-5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Call</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-white hover:bg-[#333]"
                          >
                            <Video className="h-5 w-5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Video Call</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-white hover:bg-[#333]"
                          >
                            <MoreVertical className="h-5 w-5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>More Options</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>

                {/* Messages - Scrollable */}
                <div className="flex-1 overflow-y-auto">
                  <div className="p-4 space-y-4">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${
                          msg.isMe ? "justify-end" : "justify-start"
                        }`}
                      >
                        {!msg.isMe && (
                          <Avatar className="h-8 w-8 mr-2 mt-1">
                            <AvatarFallback
                              className={`${
                                msg.isAI ? "bg-blue-500" : "bg-teal-600"
                              } text-white text-xs`}
                            >
                              {msg.isAI
                                ? "AI"
                                : msg.sender
                                    .split(" ")
                                    .map((n) => n[0])
                                    .join("")}
                            </AvatarFallback>
                          </Avatar>
                        )}
                        <div
                          className={`max-w-[70%] rounded-lg p-3 ${
                            msg.isMe
                              ? "bg-teal-600 text-white"
                              : msg.isAI
                              ? "bg-blue-600 text-white"
                              : "bg-[#333] text-white"
                          }`}
                        >
                          {!msg.isMe && (
                            <div className="text-xs font-medium mb-1">
                              {msg.sender}
                            </div>
                          )}
                          <div>{msg.text}</div>
                          <div className="text-xs opacity-70 text-right mt-1">
                            {msg.time}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                </div>

                {/* Message Input - Fixed */}
                <div className="p-3 border-t border-[#333] bg-[#252525]">
                  <div className="flex items-center gap-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-white hover:bg-[#333]"
                          >
                            <Paperclip className="h-5 w-5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Attach File</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-white hover:bg-[#333]"
                          >
                            <ImageIcon className="h-5 w-5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Send Image</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <Input
                      type="text"
                      placeholder="Type a message..."
                      className="flex-1 bg-[#1a1a1a] border-[#444] text-white"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleSendMessage();
                        }
                      }}
                    />

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={`text-white ${
                              isRecording
                                ? "bg-red-500 hover:bg-red-600"
                                : "hover:bg-[#333]"
                            }`}
                            onClick={() => setIsRecording(!isRecording)}
                          >
                            <Mic className="h-5 w-5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>
                            {isRecording ? "Stop Recording" : "Voice Message"}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <Button
                      className="bg-teal-600 hover:bg-teal-700"
                      onClick={handleSendMessage}
                    >
                      <Send className="h-5 w-5" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI Panel */}
          {showAIPanel && (
            <Card className="absolute right-4 bottom-20 w-80 bg-[#252525] border-[#444] text-white z-50">
              <CardContent className="p-4">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center">
                    <Bot className="h-5 w-5 mr-2 text-blue-400" />
                    <h3 className="font-medium">AI Assistant</h3>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-gray-400 hover:text-white hover:bg-[#333]"
                    onClick={() => setShowAIPanel(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-3">
                  <p className="text-sm text-gray-300">
                    Quick responses for common questions:
                  </p>

                  {faqs.slice(0, 3).map((faq, index) => (
                    <div
                      key={index}
                      className="bg-[#1a1a1a] p-2 rounded-lg text-sm"
                    >
                      <div className="font-medium text-blue-400">
                        {faq.question}
                      </div>
                      <div className="text-gray-300 mt-1">{faq.answer}</div>
                    </div>
                  ))}

                  <Input
                    type="text"
                    placeholder="Ask AI a question..."
                    className="bg-[#1a1a1a] border-[#444] text-white mt-2"
                  />

                  <div className="text-xs text-gray-400 mt-2">
                    AI responses are generated automatically and may require
                    verification.
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Settings Panel */}
          {showSettingsPanel && (
            <Card className="absolute right-4 bottom-20 w-80 bg-[#252525] border-[#444] text-white z-50">
              <CardContent className="p-4">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center">
                    <Shield className="h-5 w-5 mr-2 text-green-400" />
                    <h3 className="font-medium">Chat Moderation</h3>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-gray-400 hover:text-white hover:bg-[#333]"
                    onClick={() => setShowSettingsPanel(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="filter-profanity" className="text-sm">
                      Filter profanity
                    </Label>
                    <Switch
                      id="filter-profanity"
                      checked={moderationSettings.filterProfanity}
                      onCheckedChange={(checked) =>
                        setModerationSettings({
                          ...moderationSettings,
                          filterProfanity: checked,
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="allow-attachments" className="text-sm">
                      Allow attachments
                    </Label>
                    <Switch
                      id="allow-attachments"
                      checked={moderationSettings.allowAttachments}
                      onCheckedChange={(checked) =>
                        setModerationSettings({
                          ...moderationSettings,
                          allowAttachments: checked,
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="allow-group-creation" className="text-sm">
                      Allow group creation
                    </Label>
                    <Switch
                      id="allow-group-creation"
                      checked={moderationSettings.allowGroupCreation}
                      onCheckedChange={(checked) =>
                        setModerationSettings({
                          ...moderationSettings,
                          allowGroupCreation: checked,
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="require-approval" className="text-sm">
                      Require message approval
                    </Label>
                    <Switch
                      id="require-approval"
                      checked={moderationSettings.requireApproval}
                      onCheckedChange={(checked) =>
                        setModerationSettings({
                          ...moderationSettings,
                          requireApproval: checked,
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="auto-translate" className="text-sm">
                      Auto-translate messages
                    </Label>
                    <Switch
                      id="auto-translate"
                      checked={moderationSettings.autoTranslate}
                      onCheckedChange={(checked) =>
                        setModerationSettings({
                          ...moderationSettings,
                          autoTranslate: checked,
                        })
                      }
                    />
                  </div>

                  <Button className="w-full bg-teal-600 hover:bg-teal-700 mt-2">
                    Save Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
