import React from "react";
import { useState, useEffect, useRef } from "react";
import moment from "moment";
import { Calendar, momentLocalizer, Views } from "react-big-calendar";
import "react-big-calendar/lib/css/react-big-calendar.css";
import Modal from "react-modal";

// 在這裡實現 fetchGoogleCalendarEvents 函數，使用您的 API 金鑰和日曆 ID
async function fetchGoogleCalendarEvents({ apiKey, calendarId }) {
  // 使用您的 API 金鑰和 calendarId 來調用 Google Calendar API
  // 並返回事件數據
  // 這裡可以使用 fetch 或 axios 來發送 API 請求
  // 請參閱 Google Calendar API 文檔以了解如何調用 API
  // https://developers.google.com/calendar/v3/reference/events/list

  const response = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?key=${apiKey}`
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch Google Calendar events: ${response.statusText}`
    );
  }

  const data = await response.json();

  return data.items || [];
}

export default function Calender({ apiKey, calendarId }) {
  const localizer = momentLocalizer(moment);
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);

  useEffect(() => {
    // 在這裡調用 Google Calendar API 以獲取事件
    fetchGoogleCalendarEvents({ apiKey, calendarId })
      .then((data) => {
        setEvents(data);
      })
      .catch((error) => {
        console.error("Error fetching Google Calendar events:", error);
      });
  }, []);

  // 格式化事件數據以在日曆上顯示
  const formattedEvents = events.map((event) => {
    // 將日期字符串轉換為 moment 對象
    const startDate = moment(event.start.date);
    const endDate = moment(event.end.date);

    // 在 end 的日期上減去一天
    endDate.subtract(23, "hours");

    return {
      title: event.summary,
      start: startDate.toDate(), // 將 moment 對象轉換為 Date 對象
      end: endDate.toDate(),
      // 其他可能的事件屬性，根據您的需要添加
    };
  });

  function formatDateTime(dateTime) {
    return moment(dateTime).format("YYYY.MM.DD (ddd) ");
  }

  // Open the modal when an event is selected
  //彈出視窗
  const handleEventSelect = (event) => {
    setSelectedEvent(event);
  };

  // Close the modal
  const closeModal = () => {
    setSelectedEvent(null);
  };

  return (
    <div className="justify-center p-2 flex items-center ">
      <div className="z-0 flex">
        <Calendar
          localizer={localizer}
          events={formattedEvents}
          startAccessor="start"
          endAccessor="end"
          style={{
            height: 500, // Adjust height based on content
            maxWidth: "800px",
          }}
          className="lg:w-[800px] shadow-md rounded-md"
          eventPropGetter={() => {
            return {
              style: {
                backgroundColor: "#722f16",
                color: "white",
                borderRadius: "6px",
                border: "none",
              },
            };
          }}
          onSelectEvent={handleEventSelect} // Handle event selection
          views={[Views.MONTH, Views.AGENDA]}
        />
      </div>

      {/* Modal for event details */}
      <div className="flex ">
        <Modal
          isOpen={selectedEvent !== null}
          onRequestClose={closeModal}
          contentLabel="Event Details"
          className="b  z-20 items-center flex justify-center  w-auto rounded-md p-2 "
        >
          {selectedEvent && (
            <div className="bg-white shadow-md border-gray-200  border rounded-md mt-10 ">
              <div className="flex justify-between items-center">
                <p className="pl-3 font-noto-serif">{selectedEvent.title}</p>
                <button className="hover:text-red-800" onClick={closeModal}>
                  X
                </button>
              </div>
              <div className=" font-noto-serif bg-gray-200 px-2 h-[2px] rounded-md"></div>

              <div className="my-2 font-noto-serif px-5 pt-4 pb-2">
                <p className="pb-2">
                  開始時間：{formatDateTime(selectedEvent.start)}
                </p>
                <p>結束時間：{formatDateTime(selectedEvent.end)}</p>
              </div>
              <div className="flex justify-end font-noto-serif">
                <button
                  className="bg-red-800 text-white  py-2 rounded-md mx-3 mb-2 hover:bg-red-900"
                  onClick={closeModal}
                >
                  關閉
                </button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
}
