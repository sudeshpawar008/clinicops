import { useState, useEffect } from 'react';
import './App.css';

const API_URL = 'http://localhost:8000/api';
const WORKSPACE_ID = 1; // Demo workspace

// Utility function for API calls
const api = async (endpoint, options = {}) => {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Workspace-Id': WORKSPACE_ID.toString(),
      'X-User-Role': localStorage.getItem('userRole') || 'owner',
      ...options.headers,
    },
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'API request failed');
  }
  return response.json();
};

function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [userRole, setUserRole] = useState(localStorage.getItem('userRole') || 'owner');
  const [darkMode, setDarkMode] = useState(false);
  
  // Dashboard data
  const [dashboardData, setDashboardData] = useState(null);
  
  // Inbox data
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  
  // Bookings data
  const [bookings, setBookings] = useState([]);
  const [bookingTypes, setBookingTypes] = useState([]);
  const [contacts, setContacts] = useState([]);
  
  // Inventory data
  const [inventory, setInventory] = useState([]);
  
  // Forms data
  const [automationLogs, setAutomationLogs] = useState([]);
  
  // Load initial data
  useEffect(() => {
    loadDashboard();
    loadBookingTypes();
  }, []);
  
  useEffect(() => {
    localStorage.setItem('userRole', userRole);
  }, [userRole]);
  
  // Data loading functions
  const loadDashboard = async () => {
    try {
      const data = await api('/dashboard');
      setDashboardData(data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    }
  };
  
  const loadInbox = async () => {
    try {
      const data = await api('/inbox');
      setConversations(data.conversations);
    } catch (error) {
      console.error('Error loading inbox:', error);
    }
  };
  
  const loadConversationMessages = async (conversationId) => {
    try {
      const data = await api(`/conversations/${conversationId}/messages`);
      setMessages(data.messages);
      setSelectedConversation(conversationId);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };
  
  const sendMessageInConversation = async () => {
    if (!newMessage.trim() || !selectedConversation) return;
    
    try {
      await api(`/conversations/${selectedConversation}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          conversation_id: selectedConversation,
          content: newMessage,
          channel: 'email'
        })
      });
      setNewMessage('');
      await loadConversationMessages(selectedConversation);
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    }
  };
  
  const loadBookings = async () => {
    try {
      const data = await api('/bookings');
      setBookings(data.bookings);
    } catch (error) {
      console.error('Error loading bookings:', error);
    }
  };
  
  const loadBookingTypes = async () => {
    try {
      const data = await api('/booking-types');
      setBookingTypes(data.booking_types);
    } catch (error) {
      console.error('Error loading booking types:', error);
    }
  };
  
  const loadContacts = async () => {
    try {
      const data = await api('/contacts');
      setContacts(data.contacts);
    } catch (error) {
      console.error('Error loading contacts:', error);
    }
  };
  
  const loadInventory = async () => {
    try {
      const data = await api('/inventory');
      setInventory(data.inventory);
    } catch (error) {
      console.error('Error loading inventory:', error);
    }
  };
  
  const loadAutomationLogs = async () => {
    try {
      const data = await api('/automation-logs');
      setAutomationLogs(data.logs);
    } catch (error) {
      console.error('Error loading automation logs:', error);
    }
  };
  
  // View change handler
  const changeView = (view) => {
    setCurrentView(view);
    switch(view) {
      case 'dashboard':
        loadDashboard();
        break;
      case 'inbox':
        loadInbox();
        break;
      case 'bookings':
        loadBookings();
        loadContacts();
        break;
      case 'inventory':
        loadInventory();
        break;
      case 'automation':
        loadAutomationLogs();
        break;
    }
  };
  
  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  // Format date for input
  const formatDateForInput = (dateString) => {
    const date = new Date(dateString);
    return date.toISOString().slice(0, 16);
  };

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-gray-900 dark:to-slate-900 transition-colors">
        
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-2 rounded-xl">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-white">CareOps</h1>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Unified Operations Platform</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                {/* Role Selector */}
                <select
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value)}
                  className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 text-sm font-medium"
                >
                  <option value="owner">👨‍💼 Owner</option>
                  <option value="staff">👨‍💻 Staff</option>
                </select>
                
                {/* Dark Mode Toggle */}
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition"
                >
                  {darkMode ? '☀️' : '🌙'}
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex gap-6">
            
            {/* Sidebar Navigation */}
            <aside className="w-64 flex-shrink-0">
              <nav className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 space-y-1">
                {[
                  { id: 'dashboard', icon: '📊', label: 'Dashboard', badge: null },
                  { id: 'inbox', icon: '💬', label: 'Inbox', badge: dashboardData?.overview?.open_conversations },
                  { id: 'bookings', icon: '📅', label: 'Bookings', badge: dashboardData?.overview?.upcoming_bookings },
                  { id: 'contacts', icon: '👥', label: 'Contacts', badge: dashboardData?.overview?.new_inquiries },
                  { id: 'inventory', icon: '📦', label: 'Inventory', badge: dashboardData?.overview?.low_stock_items },
                  { id: 'automation', icon: '⚙️', label: 'Automation', badge: null },
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => changeView(item.id)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-left transition ${
                      currentView === item.id
                        ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-medium'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    <span className="flex items-center space-x-3">
                      <span className="text-xl">{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    {item.badge > 0 && (
                      <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
              
              {userRole === 'owner' && (
                <div className="mt-4 bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-xl p-4 border border-purple-200 dark:border-purple-800">
                  <p className="text-xs font-semibold text-purple-900 dark:text-purple-300 mb-1">Owner Mode</p>
                  <p className="text-xs text-purple-700 dark:text-purple-400">Full access to all features</p>
                </div>
              )}
            </aside>

            {/* Main Content */}
            <main className="flex-1">
              
              {/* Dashboard View */}
              {currentView === 'dashboard' && dashboardData && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h2>
                    <button
                      onClick={loadDashboard}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
                    >
                      🔄 Refresh
                    </button>
                  </div>
                  
                  {/* Stats Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: "Today's Bookings", value: dashboardData.overview.todays_bookings, icon: '📅', color: 'blue' },
                      { label: 'Open Conversations', value: dashboardData.overview.open_conversations, icon: '💬', color: 'green' },
                      { label: 'Pending Forms', value: dashboardData.overview.pending_forms, icon: '📝', color: 'yellow' },
                      { label: 'Low Stock Items', value: dashboardData.overview.low_stock_items, icon: '⚠️', color: 'red' },
                    ].map((stat, idx) => (
                      <div key={idx} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-700">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-3xl">{stat.icon}</span>
                          <span className={`text-3xl font-bold text-${stat.color}-600`}>{stat.value}</span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{stat.label}</p>
                      </div>
                    ))}
                  </div>
                  
                  {/* Alerts Section */}
                  {dashboardData.alerts.length > 0 && (
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-700">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                        <span className="text-xl mr-2">🔔</span>
                        Recent Alerts
                      </h3>
                      <div className="space-y-2">
                        {dashboardData.alerts.map((alert, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                            <span className="text-sm text-red-700 dark:text-red-300">{alert.message} is running low</span>
                            <span className="text-xs text-red-500">{formatDate(alert.created_at)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-700">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Upcoming Bookings</h3>
                      <p className="text-4xl font-bold text-blue-600">{dashboardData.overview.upcoming_bookings}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Scheduled appointments</p>
                    </div>
                    
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-700">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">New Inquiries</h3>
                      <p className="text-4xl font-bold text-green-600">{dashboardData.overview.new_inquiries}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Awaiting response</p>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Inbox View */}
              {currentView === 'inbox' && (
                <div className="space-y-4">
                  <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Unified Inbox</h2>
                  
                  <div className="grid grid-cols-3 gap-4">
                    {/* Conversations List */}
                    <div className="col-span-1 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                        <h3 className="font-semibold text-gray-900 dark:text-white">Conversations</h3>
                      </div>
                      <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-[600px] overflow-y-auto">
                        {conversations.length === 0 ? (
                          <p className="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">No conversations yet</p>
                        ) : (
                          conversations.map(conv => (
                            <button
                              key={conv.id}
                              onClick={() => loadConversationMessages(conv.id)}
                              className={`w-full p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition ${
                                selectedConversation === conv.id ? 'bg-blue-50 dark:bg-blue-900/30' : ''
                              }`}
                            >
                              <div className="flex items-start justify-between mb-1">
                                <p className="font-medium text-gray-900 dark:text-white text-sm">{conv.contact_name}</p>
                                <span className={`text-xs px-2 py-1 rounded-full ${
                                  conv.status === 'open' 
                                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                    : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                                }`}>
                                  {conv.status}
                                </span>
                              </div>
                              <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">{conv.contact_email}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-500 truncate">{conv.last_message}</p>
                              <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">{conv.message_count} messages</p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                    
                    {/* Messages Panel */}
                    <div className="col-span-2 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                      {selectedConversation ? (
                        <div className="flex flex-col h-[600px]">
                          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                            <h3 className="font-semibold text-gray-900 dark:text-white">Messages</h3>
                          </div>
                          
                          <div className="flex-1 overflow-y-auto p-4 space-y-3">
                            {messages.map(msg => (
                              <div
                                key={msg.id}
                                className={`flex ${msg.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}
                              >
                                <div className={`max-w-md px-4 py-2 rounded-lg ${
                                  msg.direction === 'outbound'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                                }`}>
                                  <p className="text-sm">{msg.content}</p>
                                  <p className="text-xs opacity-75 mt-1">{formatDate(msg.created_at)}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                          
                          <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                            <div className="flex space-x-2">
                              <input
                                type="text"
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && sendMessageInConversation()}
                                placeholder="Type your message..."
                                className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                              />
                              <button
                                onClick={sendMessageInConversation}
                                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
                              >
                                Send
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-[600px] text-gray-400 dark:text-gray-600">
                          Select a conversation to view messages
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
              
              {/* Bookings View */}
              {currentView === 'bookings' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Bookings</h2>
                    <button
                      onClick={loadBookings}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
                    >
                      🔄 Refresh
                    </button>
                  </div>
                  
                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">ID</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Contact</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Service</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Scheduled</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                          {bookings.length === 0 ? (
                            <tr>
                              <td colSpan="5" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                                No bookings found
                              </td>
                            </tr>
                          ) : (
                            bookings.map(booking => (
                              <tr key={booking.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">{booking.id}</td>
                                <td className="px-6 py-4">
                                  <p className="text-sm font-medium text-gray-900 dark:text-white">{booking.contact_name}</p>
                                  <p className="text-xs text-gray-500 dark:text-gray-400">{booking.contact_email}</p>
                                </td>
                                <td className="px-6 py-4">
                                  <p className="text-sm text-gray-900 dark:text-white">{booking.booking_type}</p>
                                  <p className="text-xs text-gray-500 dark:text-gray-400">{booking.duration_minutes} min</p>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">{formatDate(booking.scheduled_at)}</td>
                                <td className="px-6 py-4">
                                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                    booking.status === 'confirmed' 
                                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                      : booking.status === 'pending'
                                      ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                      : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                                  }`}>
                                    {booking.status}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Inventory View */}
              {currentView === 'inventory' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Inventory</h2>
                    <button
                      onClick={loadInventory}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
                    >
                      🔄 Refresh
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {inventory.length === 0 ? (
                      <p className="col-span-full text-center text-gray-500 dark:text-gray-400 py-12">No inventory items yet</p>
                    ) : (
                      inventory.map(item => (
                        <div
                          key={item.id}
                          className={`bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border ${
                            item.stock_status === 'critical'
                              ? 'border-red-500 dark:border-red-800'
                              : item.stock_status === 'low'
                              ? 'border-yellow-500 dark:border-yellow-800'
                              : 'border-gray-200 dark:border-gray-700'
                          }`}
                        >
                          <div className="flex items-start justify-between mb-4">
                            <h3 className="font-semibold text-gray-900 dark:text-white">{item.item_name}</h3>
                            {item.stock_status !== 'ok' && (
                              <span className="text-2xl">⚠️</span>
                            )}
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600 dark:text-gray-400">Quantity:</span>
                              <span className={`font-semibold ${
                                item.stock_status === 'critical' ? 'text-red-600' :
                                item.stock_status === 'low' ? 'text-yellow-600' :
                                'text-green-600'
                              }`}>
                                {item.quantity} {item.unit}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600 dark:text-gray-400">Low threshold:</span>
                              <span className="text-gray-900 dark:text-white">{item.low_stock_threshold}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600 dark:text-gray-400">Per booking:</span>
                              <span className="text-gray-900 dark:text-white">{item.used_per_booking}</span>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
              
              {/* Automation View */}
              {currentView === 'automation' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Automation Logs</h2>
                    <button
                      onClick={loadAutomationLogs}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
                    >
                      🔄 Refresh
                    </button>
                  </div>
                  
                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Event</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Action</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                          {automationLogs.length === 0 ? (
                            <tr>
                              <td colSpan="4" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                                No automation logs yet
                              </td>
                            </tr>
                          ) : (
                            automationLogs.map(log => (
                              <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">{log.event_type}</td>
                                <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">{log.action_type}</td>
                                <td className="px-6 py-4">
                                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                    log.status === 'completed'
                                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                      : log.status === 'failed'
                                      ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                                      : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                  }`}>
                                    {log.status}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                                  {log.executed_at ? formatDate(log.executed_at) : 'Pending'}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Contacts View */}
              {currentView === 'contacts' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Contacts</h2>
                    <button
                      onClick={loadContacts}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
                    >
                      🔄 Refresh
                    </button>
                  </div>
                  
                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Contact</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Source</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Created</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                          {contacts.length === 0 ? (
                            <tr>
                              <td colSpan="5" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                                No contacts found
                              </td>
                            </tr>
                          ) : (
                            contacts.map(contact => (
                              <tr key={contact.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">{contact.name}</td>
                                <td className="px-6 py-4">
                                  <p className="text-sm text-gray-900 dark:text-white">{contact.email}</p>
                                  <p className="text-xs text-gray-500 dark:text-gray-400">{contact.phone}</p>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">{contact.source}</td>
                                <td className="px-6 py-4">
                                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                    contact.status === 'customer'
                                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                      : contact.status === 'contacted'
                                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                      : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                  }`}>
                                    {contact.status}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">{formatDate(contact.created_at)}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
              
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
