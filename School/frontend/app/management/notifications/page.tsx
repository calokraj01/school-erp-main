"use client";

import { useState, useEffect } from "react";
import { ChevronDown, Edit2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import NotificationService, {
  type Notification,
  type NotificationCreate,
} from "@/lib/api/notification-service";

export default function AddNotificationsPage() {
  // Form state
  const [notificationType, setNotificationType] = useState("Notification Type");
  const [showNotificationTypes, setShowNotificationTypes] = useState(false);
  const [bannerType, setBannerType] = useState("Banner Type");
  const [showBannerTypes, setShowBannerTypes] = useState(false);
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([
    "All",
  ]);
  const [sendDate, setSendDate] = useState("");
  const [expireDate, setExpireDate] = useState("");
  const [showSendDatePicker, setShowSendDatePicker] = useState(false);
  const [showExpireDatePicker, setShowExpireDatePicker] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [editingNotificationId, setEditingNotificationId] = useState<
    number | null
  >(null);

  // Notifications data
  const [upcomingNotifications, setUpcomingNotifications] = useState<
    Notification[]
  >([]);
  const [notificationHistory, setNotificationHistory] = useState<
    Notification[]
  >([]);

  // Initialize notification data
  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const [upcoming, history] = await Promise.all([
        NotificationService.getUpcomingNotifications(),
        NotificationService.getNotificationHistory(),
      ]);
      setUpcomingNotifications(upcoming);
      setNotificationHistory(history);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      toast.error("Failed to load notifications");
    }
  };

  const toggleRecipient = (recipient: string) => {
    if (recipient === "All") {
      if (selectedRecipients.includes("All")) {
        setSelectedRecipients([]);
      } else {
        setSelectedRecipients(["All"]);
      }
      return;
    }

    if (selectedRecipients.includes("All")) {
      setSelectedRecipients([recipient]);
      return;
    }

    if (selectedRecipients.includes(recipient)) {
      setSelectedRecipients(selectedRecipients.filter((r) => r !== recipient));
    } else {
      setSelectedRecipients([...selectedRecipients, recipient]);
    }
  };

  const handleNotificationTypeChange = (type: string) => {
    setNotificationType(type);
    setShowNotificationTypes(false);
  };

  const handleBannerTypeChange = (type: string) => {
    setBannerType(type);
    setShowBannerTypes(false);
  };

  const handleSendDateChange = (date: string) => {
    setSendDate(date);
    setShowSendDatePicker(false);
  };

  const handleExpireDateChange = (date: string) => {
    setExpireDate(date);
    setShowExpireDatePicker(false);
  };

  const validateForm = () => {
    if (!title) {
      toast.error("Please enter a notification title");
      return false;
    }
    if (selectedRecipients.length === 0) {
      toast.error("Please select at least one recipient");
      return false;
    }
    if (notificationType === "Notification Type") {
      toast.error("Please select a notification type");
      return false;
    }
    if (bannerType === "Banner Type") {
      toast.error("Please select a banner type");
      return false;
    }
    if (!sendDate) {
      toast.error("Please select a send date");
      return false;
    }
    if (!expireDate) {
      toast.error("Please select an expire date");
      return false;
    }
    const sendDateObj = new Date(sendDate);
    const expireDateObj = new Date(expireDate);
    if (expireDateObj < sendDateObj) {
      toast.error("Expire date must be after send date");
      return false;
    }
    return true;
  };

  const handleSendNotification = async () => {
    if (!validateForm()) return;
    setIsLoading(true);
    try {
      const notificationData: NotificationCreate = {
        type: notificationType,
        title,
        description,
        bannertype: bannerType.toLowerCase(),
        to: selectedRecipients.includes("All")
          ? "all"
          : selectedRecipients.join(",").toLowerCase(),
        senddate: sendDate,
        enddate: expireDate,
      };
      if (editingNotificationId) {
        await NotificationService.updateNotification(
          editingNotificationId,
          notificationData
        );
        toast.success("Notification updated successfully!");
      } else {
        await NotificationService.createNotification(notificationData);
        toast.success("Notification sent successfully!");
      }
      resetForm();
      fetchNotifications();
    } catch (error) {
      console.error("Error sending notification:", error);
      toast.error("Failed to send notification");
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setSelectedRecipients(["All"]);
    setNotificationType("Notification Type");
    setBannerType("Banner Type");
    setSendDate("");
    setExpireDate("");
    setEditingNotificationId(null);
  };

  const handleDeleteNotification = async (id: number) => {
    if (confirm("Are you sure you want to delete this notification?")) {
      try {
        await NotificationService.deleteNotification(id);
        toast.success("Notification deleted successfully!");
        fetchNotifications();
      } catch (error) {
        console.error("Error deleting notification:", error);
        toast.error("Failed to delete notification");
      }
    }
  };

  const handleEditNotification = async (notification: Notification) => {
    try {
      setTitle(notification.title);
      setDescription(notification.description);
      setNotificationType(notification.type);
      setBannerType(
        notification.bannertype.charAt(0).toUpperCase() +
          notification.bannertype.slice(1)
      );
      if (notification.to === "all") {
        setSelectedRecipients(["All"]);
      } else {
        setSelectedRecipients(
          notification.to
            .split(",")
            .map((r) => r.charAt(0).toUpperCase() + r.slice(1))
        );
      }
      setSendDate(notification.senddate);
      setExpireDate(notification.enddate);
      setEditingNotificationId(notification.notificationid);
      toast.info("Notification loaded for editing");
    } catch (error) {
      console.error("Error loading notification for edit:", error);
      toast.error("Failed to load notification for editing");
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "Invalid Date";
      return `${date.getDate().toString().padStart(2, "0")}/${(
        date.getMonth() + 1
      )
        .toString()
        .padStart(2, "0")}/${date.getFullYear().toString().slice(-2)}`;
    } catch (error) {
      console.error("Error formatting date:", dateString, error);
      return "Error Date";
    }
  };

  return (
    <div className="h-full w-full p-0">
      <div style={{ margin: 12 }}>
        <div className="grid grid-cols-12 gap-4">
          {/* Notification Form */}
          <div className="col-span-12 lg:col-span-7 bg-[#0d2a2d] rounded-md border border-[#0d9488] p-4">
            {/* Notification Type */}
            <div className="flex flex-col sm:flex-row justify-between mb-4 gap-4">
              <div className="relative w-full sm:w-[200px]">
                <div
                  className="flex items-center justify-between text-white cursor-pointer"
                  onClick={() =>
                    setShowNotificationTypes(!showNotificationTypes)
                  }
                >
                  <span className="bg-[#0d2a2d] border border-[#0d9488] rounded-l px-3 py-2 w-full h-10 flex items-center">
                    {notificationType}
                  </span>
                  <div className="bg-[#0d9488] p-2 rounded-r h-10 flex items-center justify-center">
                    <ChevronDown className="h-4 w-4 text-white" />
                  </div>
                </div>
                {showNotificationTypes && (
                  <div className="absolute top-full left-0 mt-1 w-full bg-[#0d2a2d] border border-[#0d9488] rounded-md shadow-lg z-10">
                    {[
                      "Event",
                      "Holiday",
                      "Academic",
                      "Fee",
                      "Transport",
                      "Health",
                      "Maintenance",
                      "Emergency",
                    ].map((type) => (
                      <div
                        key={type}
                        className="px-4 py-2 hover:bg-[#0a2023] cursor-pointer text-white"
                        onClick={() =>
                          handleNotificationTypeChange(type.toLowerCase())
                        }
                      >
                        {type}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Recipient Types */}
            <div className="flex flex-wrap gap-4 mb-4 text-white">
              {["All", "Teacher", "Parent", "Director"].map((recipient) => (
                <label
                  key={recipient}
                  className="flex items-center gap-1 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300 text-[#0d9488] focus:ring-[#0d9488]"
                    checked={selectedRecipients.includes(recipient)}
                    onChange={() => toggleRecipient(recipient)}
                  />
                  <span>{recipient}</span>
                </label>
              ))}
            </div>

            <div className="border-t border-[#0d9488] my-4"></div>

            {/* Title and Description */}
            <div className="mb-4">
              <label className="text-[#0d9488] block mb-2">Title</label>
              <input
                type="text"
                className="w-full bg-[#0d2a2d] border border-[#0d9488] rounded px-3 py-2 text-white mb-4"
                placeholder="Enter notification title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <label className="text-[#0d9488] block mb-2">Description</label>
              <textarea
                className="w-full bg-[#0d2a2d] border border-[#0d9488] rounded px-3 py-2 text-white h-24 mb-4"
                placeholder="Enter notification description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              ></textarea>
            </div>

            {/* Banners and Schedule */}
            <div className="flex flex-col md:flex-row gap-4 mb-4">
              <div className="w-full md:w-1/2">
                <label className="text-[#0d9488] block mb-2">Banner Type</label>
                <div className="mb-4 relative">
                  <div
                    className="flex items-center justify-between text-white cursor-pointer"
                    onClick={() => setShowBannerTypes(!showBannerTypes)}
                  >
                    <span className="bg-[#0d2a2d] border border-[#0d9488] rounded-l px-3 py-2 w-full h-10 flex items-center">
                      {bannerType}
                    </span>
                    <div className="bg-[#0d9488] p-2 rounded-r h-10 flex items-center justify-center">
                      <ChevronDown className="h-4 w-4 text-white" />
                    </div>
                  </div>
                  {showBannerTypes && (
                    <div className="absolute top-full left-0 mt-1 w-full bg-[#0d2a2d] border border-[#0d9488] rounded-md shadow-lg z-10">
                      {["Critical", "Warning", "Info"].map((type) => (
                        <div
                          key={type}
                          className="px-4 py-2 hover:bg-[#0a2023] cursor-pointer text-white"
                          onClick={() => handleBannerTypeChange(type)}
                        >
                          {type}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="w-full md:w-1/2 flex flex-col justify-between">
                <div>
                  <div className="text-white mb-1">Send Date</div>
                  <div className="relative mb-4">
                    <div
                      className="flex items-center justify-between text-white cursor-pointer"
                      onClick={() => setShowSendDatePicker(!showSendDatePicker)}
                    >
                      <span className="bg-[#0d2a2d] border border-[#0d9488] rounded-l px-3 py-2 w-full h-10 flex items-center">
                        {sendDate
                          ? new Date(sendDate).toLocaleDateString()
                          : "Select date"}
                      </span>
                      <div className="bg-[#0d9488] p-2 rounded-r h-10 flex items-center justify-center">
                        <ChevronDown className="h-4 w-4 text-white" />
                      </div>
                    </div>
                    {showSendDatePicker && (
                      <div className="absolute top-full left-0 mt-1 w-full bg-[#0d2a2d] border border-[#0d9488] rounded-md shadow-lg z-10 p-2">
                        <input
                          type="date"
                          className="w-full bg-[#0a2023] text-white p-2 rounded"
                          onChange={(e) => handleSendDateChange(e.target.value)}
                          min={new Date().toISOString().split("T")[0]}
                        />
                      </div>
                    )}
                  </div>

                  <div className="text-white mb-1">Expire Date</div>
                  <div className="relative">
                    <div
                      className="flex items-center justify-between text-white cursor-pointer"
                      onClick={() =>
                        setShowExpireDatePicker(!showExpireDatePicker)
                      }
                    >
                      <span className="bg-[#0d2a2d] border border-[#0d9488] rounded-l px-3 py-2 w-full h-10 flex items-center">
                        {expireDate
                          ? new Date(expireDate).toLocaleDateString()
                          : "Select date"}
                      </span>
                      <div className="bg-[#0d9488] p-2 rounded-r h-10 flex items-center justify-center">
                        <ChevronDown className="h-4 w-4 text-white" />
                      </div>
                    </div>
                    {showExpireDatePicker && (
                      <div className="absolute top-full left-0 mt-1 w-full bg-[#0d2a2d] border border-[#0d9488] rounded-md shadow-lg z-10 p-2">
                        <input
                          type="date"
                          className="w-full bg-[#0a2023] text-white p-2 rounded"
                          onChange={(e) =>
                            handleExpireDateChange(e.target.value)
                          }
                          min={
                            sendDate || new Date().toISOString().split("T")[0]
                          }
                        />
                      </div>
                    )}
                  </div>
                </div>
                <button
                  className="bg-[#00a86b] text-white px-8 py-2 rounded mt-4 w-full disabled:opacity-50"
                  onClick={handleSendNotification}
                  disabled={isLoading}
                >
                  {isLoading
                    ? "Sending..."
                    : editingNotificationId
                    ? "Update"
                    : "Send"}
                </button>
              </div>
            </div>
          </div>

          {/* Notification History - Right Side */}
          <div className="col-span-12 lg:col-span-5 bg-[#0d2a2d] rounded-md border border-[#0d9488] overflow-hidden flex flex-col h-[500px]">
            <div className="bg-[#0d9488] text-white text-center py-2 font-medium">
              Notification History
            </div>
            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-white text-xs">
                <thead className="sticky top-0 bg-[#0d9488]">
                  <tr>
                    <th className="text-left p-2 border-r border-[#0d2a2d]">
                      Title
                    </th>
                    <th className="text-center p-2 border-r border-[#0d2a2d] w-16">
                      To
                    </th>
                    <th className="text-center p-2 border-r border-[#0d2a2d] w-20">
                      Created
                    </th>
                    <th className="text-center p-2 border-r border-[#0d2a2d] w-20">
                      Sent
                    </th>
                    <th className="text-center p-2 border-r border-[#0d2a2d] w-20">
                      Expires
                    </th>
                    <th className="text-center p-2 w-12">Del</th>
                  </tr>
                </thead>
                <tbody>
                  {notificationHistory.length > 0 ? (
                    notificationHistory.map((notification) => (
                      <tr
                        key={notification.notificationid}
                        className="border-b border-[#0d9488] hover:bg-[#0a2023]"
                      >
                        <td
                          className="p-2 border-r border-[#0d9488]"
                          title={notification.title}
                        >
                          <div className="truncate">{notification.title}</div>
                        </td>
                        <td
                          className="p-2 border-r border-[#0d9488] text-center"
                          title={notification.to}
                        >
                          {notification.to.charAt(0).toUpperCase() +
                            notification.to.slice(1)}
                        </td>
                        <td className="p-2 border-r border-[#0d9488] text-center">
                          {formatDate(notification.createddate)}
                        </td>
                        <td className="p-2 border-r border-[#0d9488] text-center">
                          {formatDate(notification.senddate)}
                        </td>
                        <td className="p-2 border-r border-[#0d9488] text-center">
                          {formatDate(notification.enddate)}
                        </td>
                        <td className="p-2 text-center">
                          <button
                            className="text-red-500 hover:text-red-400"
                            onClick={() =>
                              handleDeleteNotification(
                                notification.notificationid
                              )
                            }
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-white">
                        No notification history
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Upcoming Scheduled Notifications - Bottom */}
        <div className="mt-4 bg-[#0d2a2d] rounded-md border border-[#0d9488] overflow-hidden flex flex-col h-[300px]">
          <div className="bg-[#0d9488] text-white text-center py-2 font-medium">
            Upcoming & Active Notifications
          </div>
          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-white text-xs">
              <thead className="sticky top-0 bg-[#0d9488]">
                <tr>
                  <th className="text-left p-2 border-r border-[#0d2a2d]">
                    Title
                  </th>
                  <th className="text-center p-2 border-r border-[#0d2a2d] w-16">
                    To
                  </th>
                  <th className="text-center p-2 border-r border-[#0d2a2d] w-20">
                    Created
                  </th>
                  <th className="text-center p-2 border-r border-[#0d2a2d] w-20">
                    Sent
                  </th>
                  <th className="text-center p-2 border-r border-[#0d2a2d] w-20">
                    Expires
                  </th>
                  <th className="text-center p-2 border-r border-[#0d2a2d] w-12">
                    Edit
                  </th>
                  <th className="text-center p-2 w-12">Del</th>
                </tr>
              </thead>
              <tbody>
                {upcomingNotifications.length > 0 ? (
                  upcomingNotifications.map((notification) => (
                    <tr
                      key={notification.notificationid}
                      className="border-b border-[#0d9488] hover:bg-[#0a2023]"
                    >
                      <td
                        className="p-2 border-r border-[#0d9488]"
                        title={notification.title}
                      >
                        <div className="truncate">{notification.title}</div>
                      </td>
                      <td
                        className="p-2 border-r border-[#0d9488] text-center"
                        title={notification.to}
                      >
                        {notification.to.charAt(0).toUpperCase() +
                          notification.to.slice(1)}
                      </td>
                      <td className="p-2 border-r border-[#0d9488] text-center">
                        {formatDate(notification.createddate)}
                      </td>
                      <td className="p-2 border-r border-[#0d9488] text-center">
                        {formatDate(notification.senddate)}
                      </td>
                      <td className="p-2 border-r border-[#0d9488] text-center">
                        {formatDate(notification.enddate)}
                      </td>
                      <td className="p-2 border-r border-[#0d9488] text-center">
                        <button
                          className="text-[#0d9488] hover:text-teal-400"
                          onClick={() => handleEditNotification(notification)}
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                      </td>
                      <td className="p-2 text-center">
                        <button
                          className="text-red-500 hover:text-red-400"
                          onClick={() =>
                            handleDeleteNotification(
                              notification.notificationid
                            )
                          }
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-white">
                      No upcoming notifications
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
